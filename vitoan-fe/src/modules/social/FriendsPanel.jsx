import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Check,
  MessageCircle,
  Search,
  ShieldBan,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "../../components/ui/icons.jsx";
import { directChatService, friendService } from "../../api/services";
import { useSocket } from "../../context/SocketContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { useDialog } from "../../context/DialogContext.jsx";
import UserAvatar from "../../components/common/UserAvatar.jsx";
import UserName from "../../components/common/UserName.jsx";
import Spinner from "../../components/ui/Spinner.jsx";
import { cn } from "../../lib/utils";
import { GradeBadge } from "./GradeBadge.jsx";
import { timeAgo } from "../notifications/NoticeItem.jsx";

const PANEL_TABS = [
  { key: "friends", label: "Bạn bè" },
  { key: "requests", label: "Lời mời" },
  { key: "discover", label: "Tìm bạn" },
  { key: "blocked", label: "Chặn" },
];

/**
 * Khối Bạn bè & Tìm bạn lớp 1–5 nhỏ gọn đặt ngay bên phải Bảng tin.
 */
export default function FriendsPanel({ grades = [], initialTab = "friends", onTabChange }) {
  const navigate = useNavigate();
  const { isUserOnline, onlineCount, refreshFriendSummary, subscribe } = useSocket();
  const toast = useToast();
  const dialog = useDialog();

  const [tab, setTab] = useState(PANEL_TABS.some((t) => t.key === initialTab) ? initialTab : "friends");
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] });
  const [blocked, setBlocked] = useState([]);
  const [discover, setDiscover] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState("");
  const [friendFilter, setFriendFilter] = useState("");
  const [query, setQuery] = useState("");
  const [discoverGrade, setDiscoverGrade] = useState("");

  useEffect(() => {
    if (PANEL_TABS.some((t) => t.key === initialTab) && initialTab !== tab) {
      setTab(initialTab);
    }
  }, [initialTab, tab]);

  function selectTab(next) {
    setTab(next);
    onTabChange?.(next);
  }

  const loadCore = useCallback(async () => {
    try {
      const [friendsRes, reqRes, blockedRes] = await Promise.all([
        friendService.list(),
        friendService.requests(),
        friendService.blocked(),
      ]);
      setFriends(friendsRes.data || []);
      setRequests(reqRes.data || { incoming: [], outgoing: [] });
      setBlocked(blockedRes.data || []);
    } catch {
      // bỏ qua
    } finally {
      setLoading(false);
    }
  }, []);

  const loadDiscover = useCallback(async (qValue, gValue) => {
    setSearching(true);
    try {
      const res = qValue.trim()
        ? await friendService.search({ q: qValue.trim(), grade: gValue || undefined, limit: 16 })
        : await friendService.suggestions({ grade: gValue || undefined, limit: 12 });
      setDiscover(res.data || []);
    } catch {
      setDiscover([]);
    } finally {
      setSearching(false);
    }
  }, []);

  useEffect(() => {
    loadCore();
  }, [loadCore]);

  useEffect(() => {
    if (tab !== "discover") return undefined;
    const t = setTimeout(() => loadDiscover(query, discoverGrade), query.trim() ? 240 : 0);
    return () => clearTimeout(t);
  }, [tab, query, discoverGrade, loadDiscover]);

  useEffect(() => {
    const refresh = () => {
      loadCore();
      if (tab === "discover") loadDiscover(query, discoverGrade);
    };
    const u1 = subscribe("friend:request", refresh);
    const u2 = subscribe("friend:accepted", refresh);
    const u3 = subscribe("friend:updated", refresh);
    return () => {
      u1();
      u2();
      u3();
    };
  }, [subscribe, loadCore, loadDiscover, tab, query, discoverGrade]);

  async function runAction(idKey, fn, okMsg) {
    setBusyId(idKey);
    try {
      await fn();
      if (okMsg) toast.success(okMsg);
      await Promise.all([loadCore(), refreshFriendSummary()]);
      if (tab === "discover") await loadDiscover(query, discoverGrade);
    } catch (err) {
      toast.error(err.apiMessage || "Thao tác không thành công");
    } finally {
      setBusyId("");
    }
  }

  async function openChat(studentId) {
    setBusyId(`chat-${studentId}`);
    try {
      const res = await directChatService.openConversation(studentId);
      navigate(`/tin-nhan/${res.data.id}`);
    } catch (err) {
      toast.error(err.apiMessage || "Không mở được khung chat");
    } finally {
      setBusyId("");
    }
  }

  async function handleUnfriend(friend) {
    const ok = await dialog.confirm({
      message: `Huỷ kết bạn với ${friend.fullName}?`,
      confirmText: "Huỷ kết bạn",
      cancelText: "Giữ lại",
      danger: true,
    });
    if (!ok) return;
    await runAction(friend.friendshipId, () => friendService.remove(friend.friendshipId), `Đã huỷ kết bạn với ${friend.fullName}`);
  }

  async function handleBlock(student) {
    const ok = await dialog.confirm({
      message: `Chặn ${student.fullName}? Hai bạn sẽ không thấy bài đăng hay nhắn tin cho nhau nữa.`,
      confirmText: "Chặn",
      cancelText: "Thôi",
      danger: true,
    });
    if (!ok) return;
    await runAction(student.id, () => friendService.block(student.id), `Đã chặn ${student.fullName}`);
  }

  const filteredFriends = useMemo(() => {
    const q = friendFilter.trim().toLowerCase();
    return friends
      .map((f) => ({ ...f, isOnline: f.online || isUserOnline(f.id) }))
      .filter((f) => !q || f.fullName.toLowerCase().includes(q) || f.username.toLowerCase().includes(q))
      .sort((a, b) => (a.isOnline !== b.isOnline ? (a.isOnline ? -1 : 1) : a.fullName.localeCompare(b.fullName, "vi")));
  }, [friends, friendFilter, isUserOnline]);

  const incomingCount = requests.incoming.length;

  return (
    <section className="flex flex-col rounded-3xl bg-white p-4 shadow-elevation-1">
      {/* Tiêu đề gọn */}
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-6 w-6" />
          <h2 className="font-display text-lg font-black text-slate-800">Bạn bè lớp 1–5</h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-extrabold text-emerald-700">
          <span className="h-2 w-2 rounded-full bg-emerald-500" />
          {onlineCount} online
        </span>
      </div>

      {/* 4 tab gọn */}
      <div className="mt-3 grid grid-cols-4 gap-1 rounded-2xl bg-slate-100 p-1">
        {PANEL_TABS.map((t) => {
          const active = tab === t.key;
          const badge = t.key === "requests" ? incomingCount : t.key === "friends" ? friends.length : 0;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => selectTab(t.key)}
              className={cn(
                "relative flex items-center justify-center gap-1 rounded-xl px-2 py-1.5 text-xs font-extrabold transition",
                active ? "bg-white text-primary shadow-sm" : "text-slate-500 hover:text-slate-800"
              )}
            >
              <span className="truncate">{t.label}</span>
              {badge > 0 && (
                <span
                  className={cn(
                    "rounded-full px-1.5 text-[10px] font-black",
                    t.key === "requests" ? "bg-rose-500 text-white" : "bg-slate-200/80 text-slate-600"
                  )}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Nội dung */}
      <div className="mt-3 max-h-[calc(100vh-15rem)] space-y-2.5 overflow-y-auto pr-0.5">
        {loading ? (
          <div className="flex justify-center py-8">
            <Spinner />
          </div>
        ) : tab === "friends" ? (
          <>
            {friends.length > 4 && (
              <div className="relative">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={friendFilter}
                  onChange={(e) => setFriendFilter(e.target.value)}
                  placeholder="Tìm bạn bè..."
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-xs font-semibold text-slate-700 focus:border-primary focus:bg-white focus:outline-none"
                />
              </div>
            )}

            {filteredFriends.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 p-5 text-center">
                <p className="text-sm font-bold text-slate-600">
                  {friends.length === 0 ? "Chưa có bạn bè nào" : "Không thấy bạn phù hợp"}
                </p>
                <button
                  type="button"
                  onClick={() => selectTab("discover")}
                  className="mt-2.5 inline-flex items-center gap-1 rounded-full bg-primary px-3.5 py-1.5 text-xs font-extrabold text-white"
                >
                  <UserPlus className="h-3.5 w-3.5" /> Tìm bạn lớp 1–5
                </button>
              </div>
            ) : (
              filteredFriends.map((f) => (
                <div
                  key={f.id}
                  className="flex items-center gap-2.5 rounded-2xl bg-slate-50/75 p-2.5 transition hover:bg-sky-50/60"
                >
                  <Link to={`/trang-ca-nhan/${f.id}`} className="relative shrink-0">
                    <UserAvatar user={f} size="h-10 w-10" decoSize="text-[10px]" showVip={false} />
                    {f.isOnline && (
                      <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link to={`/trang-ca-nhan/${f.id}`} className="block truncate hover:underline">
                      <UserName user={f} className="text-sm" showTitle={false} />
                    </Link>
                    <div className="mt-0.5 flex items-center gap-1.5">
                      <GradeBadge grade={f.grade} className="px-2 py-0 text-[10px]" />
                      <span className={cn("text-[11px] font-bold", f.isOnline ? "text-emerald-600" : "text-slate-400")}>
                        {f.isOnline ? "Online" : "Offline"}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={busyId === `chat-${f.id}`}
                      onClick={() => openChat(f.id)}
                      title="Nhắn tin"
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-violet-100 text-violet-600 transition hover:bg-violet-200 disabled:opacity-50"
                    >
                      <MessageCircle className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === f.friendshipId}
                      onClick={() => handleUnfriend(f)}
                      title="Huỷ kết bạn"
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-400 ring-1 ring-slate-200 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <UserMinus className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === f.id}
                      onClick={() => handleBlock(f)}
                      title="Chặn"
                      className="flex h-8 w-8 items-center justify-center rounded-xl bg-white text-slate-400 ring-1 ring-slate-200 transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <ShieldBan className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </>
        ) : tab === "requests" ? (
          <div className="space-y-3">
            <div>
              <p className="mb-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                Gửi tới em ({requests.incoming.length})
              </p>
              {requests.incoming.length === 0 ? (
                <p className="rounded-2xl bg-slate-50 py-4 text-center text-xs font-semibold text-slate-400">
                  Không có lời mời nào đang chờ
                </p>
              ) : (
                <div className="space-y-2">
                  {requests.incoming.map((item) => {
                    const u = item.user;
                    return (
                      <div key={item.friendshipId} className="rounded-2xl bg-sky-50/70 p-2.5 ring-1 ring-sky-100">
                        <div className="flex items-center gap-2.5">
                          <Link to={`/trang-ca-nhan/${u.id}`} className="shrink-0">
                            <UserAvatar user={u} size="h-10 w-10" decoSize="text-[10px]" showVip={false} />
                          </Link>
                          <div className="min-w-0 flex-1">
                            <Link to={`/trang-ca-nhan/${u.id}`} className="block truncate hover:underline">
                              <UserName user={u} className="text-sm" showTitle={false} />
                            </Link>
                            <div className="mt-0.5 flex items-center gap-1.5">
                              <GradeBadge grade={u.grade} className="px-2 py-0 text-[10px]" />
                              <span className="text-[11px] font-semibold text-slate-400">{timeAgo(item.createdAt)}</span>
                            </div>
                          </div>
                        </div>
                        <div className="mt-2 flex gap-1.5">
                          <button
                            type="button"
                            disabled={busyId === item.friendshipId}
                            onClick={() =>
                              runAction(
                                item.friendshipId,
                                () => friendService.accept(item.friendshipId),
                                `Em và ${u.fullName} đã trở thành bạn bè!`
                              )
                            }
                            className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-emerald-500 py-1.5 text-xs font-extrabold text-white hover:bg-emerald-600"
                          >
                            <Check className="h-3.5 w-3.5" /> Đồng ý
                          </button>
                          <button
                            type="button"
                            disabled={busyId === item.friendshipId}
                            onClick={() =>
                              runAction(item.friendshipId, () => friendService.decline(item.friendshipId), "Đã từ chối")
                            }
                            className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-white py-1.5 text-xs font-extrabold text-slate-600 ring-1 ring-slate-200 hover:bg-rose-50 hover:text-rose-600"
                          >
                            <X className="h-3.5 w-3.5" /> Từ chối
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {requests.outgoing.length > 0 && (
              <div>
                <p className="mb-1.5 text-xs font-extrabold uppercase tracking-wider text-slate-400">
                  Em đã gửi ({requests.outgoing.length})
                </p>
                <div className="space-y-2">
                  {requests.outgoing.map((item) => (
                    <div key={item.friendshipId} className="flex items-center gap-2.5 rounded-2xl bg-slate-50 p-2.5">
                      <Link to={`/trang-ca-nhan/${item.user.id}`} className="shrink-0">
                        <UserAvatar user={item.user} size="h-9 w-9" decoSize="text-[10px]" showVip={false} />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link to={`/trang-ca-nhan/${item.user.id}`} className="block truncate text-xs font-extrabold text-slate-700 hover:underline">
                          {item.user.fullName}
                        </Link>
                        <GradeBadge grade={item.user.grade} className="mt-0.5 px-2 py-0 text-[10px]" />
                      </div>
                      <button
                        type="button"
                        disabled={busyId === item.friendshipId}
                        onClick={() =>
                          runAction(item.friendshipId, () => friendService.remove(item.friendshipId), "Đã huỷ lời mời")
                        }
                        className="rounded-xl bg-white px-2.5 py-1 text-[11px] font-extrabold text-slate-500 ring-1 ring-slate-200 hover:text-rose-600"
                      >
                        Huỷ
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        ) : tab === "discover" ? (
          <div className="space-y-2.5">
            <div className="relative">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Tìm tên hoặc @username..."
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-8 text-xs font-semibold text-slate-800 focus:border-primary focus:bg-white focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery("")}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <div className="flex flex-wrap gap-1">
              <button
                type="button"
                onClick={() => setDiscoverGrade("")}
                className={cn(
                  "rounded-full px-2.5 py-1 text-[11px] font-extrabold transition",
                  !discoverGrade ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                Lớp 1–5
              </button>
              {grades.map((g) => (
                <button
                  key={g._id}
                  type="button"
                  onClick={() => setDiscoverGrade(g._id)}
                  className={cn(
                    "rounded-full px-2.5 py-1 text-[11px] font-extrabold transition",
                    discoverGrade === g._id ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {g.name}
                </button>
              ))}
            </div>

            {searching ? (
              <div className="flex justify-center py-6">
                <Spinner />
              </div>
            ) : discover.length === 0 ? (
              <p className="rounded-2xl bg-slate-50 py-6 text-center text-xs font-semibold text-slate-400">
                Chưa tìm thấy bạn học nào
              </p>
            ) : (
              discover.map((s) => {
                const rel = s.relation || { status: "none" };
                return (
                  <div key={s.id} className="flex items-center gap-2.5 rounded-2xl bg-slate-50/80 p-2.5">
                    <Link to={`/trang-ca-nhan/${s.id}`} className="shrink-0">
                      <UserAvatar user={s} size="h-10 w-10" decoSize="text-[10px]" showVip={false} />
                    </Link>
                    <div className="min-w-0 flex-1">
                      <Link to={`/trang-ca-nhan/${s.id}`} className="block truncate hover:underline">
                        <UserName user={s} className="text-sm" showTitle={false} />
                      </Link>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1">
                        <GradeBadge grade={s.grade} className="px-2 py-0 text-[10px]" />
                        {s.reason && <span className="truncate text-[10px] font-bold text-violet-600">{s.reason}</span>}
                      </div>
                    </div>
                    <div className="shrink-0">
                      {rel.status === "friends" ? (
                        <span className="inline-flex items-center gap-1 rounded-xl bg-emerald-50 px-2.5 py-1.5 text-[11px] font-extrabold text-emerald-700">
                          <UserCheck className="h-3.5 w-3.5" /> Bạn
                        </span>
                      ) : rel.status === "outgoing" ? (
                        <button
                          type="button"
                          disabled={busyId === rel.friendshipId}
                          onClick={() =>
                            runAction(rel.friendshipId, () => friendService.remove(rel.friendshipId), "Đã huỷ lời mời")
                          }
                          className="rounded-xl bg-amber-50 px-2.5 py-1.5 text-[11px] font-extrabold text-amber-700 hover:bg-rose-50 hover:text-rose-600"
                        >
                          Đã gửi
                        </button>
                      ) : rel.status === "incoming" ? (
                        <button
                          type="button"
                          disabled={busyId === rel.friendshipId}
                          onClick={() =>
                            runAction(rel.friendshipId, () => friendService.accept(rel.friendshipId), `Đã kết bạn với ${s.fullName}!`)
                          }
                          className="rounded-xl bg-emerald-500 px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-emerald-600"
                        >
                          Đồng ý
                        </button>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === s.id}
                          onClick={() =>
                            runAction(s.id, () => friendService.sendRequest(s.id), `Đã gửi lời mời tới ${s.fullName}!`)
                          }
                          className="inline-flex items-center gap-1 rounded-xl bg-primary px-2.5 py-1.5 text-[11px] font-extrabold text-white hover:bg-primary-dark"
                        >
                          <UserPlus className="h-3.5 w-3.5" /> Kết bạn
                        </button>
                      )}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        ) : blocked.length === 0 ? (
          <p className="rounded-2xl bg-slate-50 py-6 text-center text-xs font-semibold text-slate-400">
            Em chưa chặn ai cả
          </p>
        ) : (
          blocked.map((item) => (
            <div key={item.friendshipId} className="flex items-center justify-between gap-2 rounded-2xl bg-slate-50 p-2.5">
              <div className="flex min-w-0 items-center gap-2">
                <UserAvatar user={item.user} size="h-9 w-9" decoSize="text-[10px]" showVip={false} />
                <div className="min-w-0">
                  <p className="truncate text-xs font-extrabold text-slate-700">{item.user.fullName}</p>
                  <GradeBadge grade={item.user.grade} className="mt-0.5 px-2 py-0 text-[10px]" />
                </div>
              </div>
              <button
                type="button"
                disabled={busyId === item.user.id}
                onClick={() =>
                  runAction(item.user.id, () => friendService.unblock(item.user.id), `Đã bỏ chặn ${item.user.fullName}`)
                }
                className="rounded-xl bg-white px-2.5 py-1 text-[11px] font-extrabold text-primary ring-1 ring-primary/30 hover:bg-primary/5"
              >
                Bỏ chặn
              </button>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
