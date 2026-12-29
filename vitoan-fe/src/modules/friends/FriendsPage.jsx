import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import {
  Check,
  MessageCircle,
  Search,
  ShieldBan,
  Sparkles,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "../../components/ui/icons.jsx";
import { friendService, gradeService } from "../../api/services";
import { useSocket } from "../../context/SocketContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { useDialog } from "../../context/DialogContext.jsx";
import UserAvatar from "../../components/common/UserAvatar.jsx";
import UserName from "../../components/common/UserName.jsx";
import Button from "../../components/ui/Button.jsx";
import Spinner from "../../components/ui/Spinner.jsx";
import { Img3D } from "../../lib/icons3d.jsx";
import { cn } from "../../lib/utils";
import { GradeBadge, OnlineStatus } from "../social/GradeBadge.jsx";
import BackButton from "../social/BackButton.jsx";
import { timeAgo } from "../notifications/NoticeItem.jsx";

const TABS = [
  { key: "friends", label: "Bạn bè" },
  { key: "requests", label: "Lời mời" },
  { key: "discover", label: "Tìm bạn lớp 1–5" },
  { key: "blocked", label: "Đã chặn" },
];

function AvatarWithOnline({ user, online, size = "h-14 w-14" }) {
  return (
    <div className="relative shrink-0">
      <UserAvatar user={user} size={size} decoSize="text-sm" />
      {online && (
        <span
          title="Đang trực tuyến"
          className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full bg-emerald-500 ring-2 ring-white"
        />
      )}
    </div>
  );
}

export default function FriendsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = TABS.some((t) => t.key === searchParams.get("tab")) ? searchParams.get("tab") : "friends";
  const [tab, setTab] = useState(initialTab);

  const { isUserOnline, onlineCount, refreshFriendSummary, subscribe } = useSocket();
  const toast = useToast();
  const dialog = useDialog();

  const [grades, setGrades] = useState([]);
  const [friends, setFriends] = useState([]);
  const [requests, setRequests] = useState({ incoming: [], outgoing: [] });
  const [blocked, setBlocked] = useState([]);
  const [suggestions, setSuggestions] = useState([]);
  const [searchResults, setSearchResults] = useState([]);

  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);
  const [busyId, setBusyId] = useState("");

  // Bộ lọc tab Bạn bè
  const [friendFilter, setFriendFilter] = useState("");
  const [friendGrade, setFriendGrade] = useState("");

  // Bộ lọc tab Tìm bạn lớp 1–5
  const [query, setQuery] = useState("");
  const [discoverGrade, setDiscoverGrade] = useState("");

  useEffect(() => {
    const paramTab = searchParams.get("tab");
    if (paramTab && TABS.some((t) => t.key === paramTab) && paramTab !== tab) {
      setTab(paramTab);
    }
  }, [searchParams, tab]);

  function changeTab(next) {
    setTab(next);
    setSearchParams(next === "friends" ? {} : { tab: next }, { replace: true });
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
    } catch (err) {
      toast.error(err.apiMessage || "Không tải được danh sách bạn bè");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  const loadDiscover = useCallback(
    async (qValue, gradeValue) => {
      setSearching(true);
      try {
        if (qValue.trim()) {
          const res = await friendService.search({ q: qValue.trim(), grade: gradeValue || undefined });
          setSearchResults(res.data || []);
        } else {
          const res = await friendService.suggestions({ grade: gradeValue || undefined });
          setSuggestions(res.data || []);
        }
      } catch (err) {
        toast.error(err.apiMessage || "Không tìm được bạn học");
      } finally {
        setSearching(false);
      }
    },
    [toast]
  );

  useEffect(() => {
    gradeService.list().then((res) => setGrades(res.data || [])).catch(() => {});
    loadCore();
  }, [loadCore]);

  useEffect(() => {
    if (tab !== "discover") return undefined;
    const t = setTimeout(() => {
      loadDiscover(query, discoverGrade);
    }, query.trim() ? 250 : 0);
    return () => clearTimeout(t);
  }, [tab, query, discoverGrade, loadDiscover]);

  // Đồng bộ realtime khi có lời mời mới / chấp nhận / huỷ kết bạn.
  useEffect(() => {
    const refreshAll = () => {
      loadCore();
      if (tab === "discover") loadDiscover(query, discoverGrade);
    };
    const u1 = subscribe("friend:request", refreshAll);
    const u2 = subscribe("friend:accepted", refreshAll);
    const u3 = subscribe("friend:updated", refreshAll);
    return () => {
      u1();
      u2();
      u3();
    };
  }, [subscribe, loadCore, loadDiscover, tab, query, discoverGrade]);

  async function runAction(idKey, fn, successMessage) {
    setBusyId(idKey);
    try {
      await fn();
      if (successMessage) toast.success(successMessage);
      await Promise.all([loadCore(), refreshFriendSummary()]);
      if (tab === "discover") await loadDiscover(query, discoverGrade);
    } catch (err) {
      toast.error(err.apiMessage || "Thao tác không thành công");
    } finally {
      setBusyId("");
    }
  }

  async function handleSendRequest(student) {
    setBusyId(student.id);
    try {
      const res = await friendService.sendRequest(student.id);
      if (res.data?.autoAccepted) {
        toast.success(`Em và ${student.fullName} đã trở thành bạn bè!`);
      } else {
        toast.success(`Đã gửi lời mời kết bạn tới ${student.fullName}!`);
      }
      await Promise.all([loadCore(), refreshFriendSummary()]);
      if (tab === "discover") await loadDiscover(query, discoverGrade);
    } catch (err) {
      toast.error(err.apiMessage || "Không gửi được lời mời kết bạn");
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
      message: `Chặn ${student.fullName}? Hai bạn sẽ không thấy trang cá nhân và không gửi lời mời cho nhau nữa.`,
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
      .filter((f) => {
        if (friendGrade && f.grade?._id !== friendGrade) return false;
        if (q && !f.fullName.toLowerCase().includes(q) && !f.username.toLowerCase().includes(q)) return false;
        return true;
      })
      .sort((a, b) => {
        if (a.isOnline !== b.isOnline) return a.isOnline ? -1 : 1;
        return a.fullName.localeCompare(b.fullName, "vi");
      });
  }, [friends, friendFilter, friendGrade, isUserOnline]);

  const discoverList = query.trim() ? searchResults : suggestions;
  const incomingCount = requests.incoming.length;

  return (
    <div className="page pb-12">
      <div className="mb-3 flex items-center justify-between gap-2">
        <BackButton fallbackTo="/" />
        <Link
          to="/cong-dong"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-extrabold text-amber-700 shadow-elevation-1 ring-1 ring-amber-200/80 transition hover:bg-amber-50"
        >
          <Sparkles className="h-4 w-4" /> Bảng tin lớp 1–5
        </Link>
      </div>

      {/* ===== Banner đầu trang ===== */}
      <div
        className="relative overflow-clip rounded-[1.5rem] p-5 sm:p-6"
        style={{ background: "linear-gradient(120deg,#d4ecff 0%,#e7dcff 55%,#ffdcee 100%)" }}
      >
        <div aria-hidden className="pointer-events-none absolute -right-10 -top-14 h-52 w-52 rounded-full bg-white/45 blur-2xl" />
        <div className="relative flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-white/90 shadow-elevation-1">
              <Users className="h-9 w-9" />
            </span>
            <div>
              <p className="text-xs font-extrabold uppercase tracking-wider text-slate-500">Giao lưu liên lớp 1–5</p>
              <h1 className="font-display text-2xl font-black text-slate-800 sm:text-3xl">Bạn bè của em</h1>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/85 px-3 py-1 text-xs font-extrabold text-primary">
                  {friends.length} bạn bè
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-white/85 px-3 py-1 text-xs font-extrabold text-emerald-600">
                  <span className="h-2 w-2 rounded-full bg-emerald-500" />
                  {onlineCount} đang trực tuyến
                </span>
                {incomingCount > 0 && (
                  <button
                    type="button"
                    onClick={() => changeTab("requests")}
                    className="rounded-full bg-rose-500 px-3 py-1 text-xs font-extrabold text-white shadow-sm transition hover:bg-rose-600"
                  >
                    {incomingCount} lời mời mới
                  </button>
                )}
              </div>
            </div>
          </div>

          <Button type="button" onClick={() => changeTab("discover")} className="shrink-0">
            <UserPlus className="h-4 w-4" /> Tìm thêm bạn mới
          </Button>
        </div>
      </div>

      {/* ===== Thanh Tabs ===== */}
      <div className="mt-5 flex flex-wrap gap-2">
        {TABS.map((t) => {
          const active = tab === t.key;
          const badge =
            t.key === "friends"
              ? friends.length
              : t.key === "requests"
              ? incomingCount
              : t.key === "blocked"
              ? blocked.length
              : 0;
          return (
            <button
              key={t.key}
              type="button"
              onClick={() => changeTab(t.key)}
              className={cn(
                "flex items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold transition",
                active
                  ? "bg-primary text-white shadow-[0_6px_16px_-6px_rgba(37,99,235,0.75)]"
                  : "bg-white text-slate-600 shadow-elevation-1 hover:text-primary"
              )}
            >
              {t.label}
              {badge > 0 && (
                <span
                  className={cn(
                    "rounded-full px-2 py-0.5 text-xs font-black",
                    active
                      ? "bg-white/25 text-white"
                      : t.key === "requests"
                      ? "bg-rose-500 text-white"
                      : "bg-slate-100 text-slate-600"
                  )}
                >
                  {badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* ===== Nội dung theo Tab ===== */}
      <div className="mt-6">
        {loading ? (
          <div className="flex justify-center py-16">
            <Spinner />
          </div>
        ) : tab === "friends" ? (
          <div>
            {/* Bộ lọc trong danh sách bạn bè */}
            <div className="flex flex-col gap-3 rounded-3xl bg-white p-4 shadow-elevation-1 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  value={friendFilter}
                  onChange={(e) => setFriendFilter(e.target.value)}
                  placeholder="Lọc trong danh sách bạn bè..."
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-4 text-sm font-semibold text-slate-700 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => setFriendGrade("")}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-extrabold transition",
                    !friendGrade ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  Tất cả
                </button>
                {grades.map((g) => (
                  <button
                    key={g._id}
                    type="button"
                    onClick={() => setFriendGrade(g._id)}
                    className={cn(
                      "rounded-full px-3 py-1.5 text-xs font-extrabold transition",
                      friendGrade === g._id ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    )}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            </div>

            {filteredFriends.length === 0 ? (
              <div className="mt-6 rounded-3xl bg-white p-10 text-center shadow-elevation-1">
                <Users className="mx-auto h-14 w-14 opacity-80" />
                <h2 className="mt-3 font-display text-xl font-black text-slate-800">
                  {friends.length === 0 ? "Em chưa kết bạn với ai" : "Không tìm thấy bạn nào phù hợp"}
                </h2>
                <p className="mt-1 text-sm font-semibold text-slate-500">
                  Hãy tìm và kết bạn với các bạn học lớp 1 đến lớp 5 để cùng thi đua nhé!
                </p>
                <Button type="button" onClick={() => changeTab("discover")} className="mt-5">
                  <UserPlus className="h-4 w-4" /> Khám phá bạn học lớp 1–5
                </Button>
              </div>
            ) : (
              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {filteredFriends.map((f) => (
                  <div
                    key={f.id}
                    className="flex flex-col justify-between gap-4 rounded-3xl bg-white p-5 shadow-elevation-1 transition hover:-translate-y-0.5 hover:shadow-elevation-2"
                  >
                    <div className="flex items-start gap-3.5">
                      <Link to={`/trang-ca-nhan/${f.id}`}>
                        <AvatarWithOnline user={f} online={f.isOnline} />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <Link to={`/trang-ca-nhan/${f.id}`} className="block hover:underline">
                          <UserName user={f} className="text-base" />
                        </Link>
                        <p className="truncate text-xs font-semibold text-slate-400">@{f.username}</p>
                        <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                          <GradeBadge grade={f.grade} />
                          <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-extrabold text-sky-600">
                            <Img3D name="gem" className="h-3.5 w-3.5" /> {(f.points || 0).toLocaleString("vi-VN")}
                          </span>
                        </div>
                        <div className="mt-1.5">
                          <OnlineStatus online={f.isOnline} lastActiveAt={f.lastActiveAt} />
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-3">
                      <Link
                        to={`/trang-ca-nhan/${f.id}`}
                        className="flex-1 rounded-xl bg-primary/10 px-3 py-2 text-center text-xs font-extrabold text-primary transition hover:bg-primary/20"
                      >
                        Trang cá nhân
                      </Link>
                      <button
                        type="button"
                        onClick={() => toast.info("Tính năng nhắn tin & Voice Message sẽ mở ở Giai đoạn 3!")}
                        className="inline-flex items-center gap-1 rounded-xl bg-violet-50 px-3 py-2 text-xs font-extrabold text-violet-600 transition hover:bg-violet-100"
                        title="Sắp ra mắt ở Giai đoạn 3"
                      >
                        <MessageCircle className="h-4 w-4" /> Nhắn tin
                      </button>
                      <button
                        type="button"
                        disabled={busyId === f.friendshipId}
                        onClick={() => handleUnfriend(f)}
                        title="Huỷ kết bạn"
                        className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-500 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                      >
                        <UserMinus className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={busyId === f.id}
                        onClick={() => handleBlock(f)}
                        title="Chặn"
                        className="flex h-8 w-8 items-center justify-center rounded-xl bg-slate-100 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                      >
                        <ShieldBan className="h-4 w-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        ) : tab === "requests" ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            {/* Lời mời đến */}
            <section className="rounded-3xl bg-white p-5 shadow-elevation-1 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-black text-slate-800">
                  Lời mời gửi tới em ({requests.incoming.length})
                </h2>
              </div>
              {requests.incoming.length === 0 ? (
                <p className="py-10 text-center text-sm font-semibold text-slate-400">
                  Chưa có lời mời kết bạn nào đang chờ.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {requests.incoming.map((item) => {
                    const u = item.user;
                    const isOnline = u.online || isUserOnline(u.id);
                    return (
                      <div
                        key={item.friendshipId}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50/80 p-3.5 ring-1 ring-slate-100"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Link to={`/trang-ca-nhan/${u.id}`}>
                            <AvatarWithOnline user={u} online={isOnline} size="h-12 w-12" />
                          </Link>
                          <div className="min-w-0">
                            <Link to={`/trang-ca-nhan/${u.id}`} className="block hover:underline">
                              <UserName user={u} className="text-sm" />
                            </Link>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <GradeBadge grade={u.grade} />
                              <span className="text-xs font-semibold text-slate-400">{timeAgo(item.createdAt)}</span>
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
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
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-emerald-600 disabled:opacity-50"
                          >
                            <Check className="h-4 w-4" /> Đồng ý
                          </button>
                          <button
                            type="button"
                            disabled={busyId === item.friendshipId}
                            onClick={() =>
                              runAction(item.friendshipId, () => friendService.decline(item.friendshipId), "Đã từ chối lời mời")
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-white px-3 py-2 text-xs font-extrabold text-slate-600 ring-1 ring-slate-200 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                          >
                            <X className="h-4 w-4" /> Từ chối
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Lời mời đã gửi */}
            <section className="rounded-3xl bg-white p-5 shadow-elevation-1 sm:p-6">
              <h2 className="font-display text-xl font-black text-slate-800">
                Lời mời em đã gửi ({requests.outgoing.length})
              </h2>
              {requests.outgoing.length === 0 ? (
                <p className="py-10 text-center text-sm font-semibold text-slate-400">
                  Em chưa gửi lời mời kết bạn nào đang chờ.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {requests.outgoing.map((item) => {
                    const u = item.user;
                    return (
                      <div
                        key={item.friendshipId}
                        className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50/80 p-3.5 ring-1 ring-slate-100"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <Link to={`/trang-ca-nhan/${u.id}`}>
                            <UserAvatar user={u} size="h-12 w-12" decoSize="text-xs" />
                          </Link>
                          <div className="min-w-0">
                            <Link to={`/trang-ca-nhan/${u.id}`} className="block hover:underline">
                              <UserName user={u} className="text-sm" />
                            </Link>
                            <div className="mt-1 flex flex-wrap items-center gap-1.5">
                              <GradeBadge grade={u.grade} />
                              <span className="text-xs font-semibold text-slate-400">Đã gửi {timeAgo(item.createdAt)}</span>
                            </div>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busyId === item.friendshipId}
                          onClick={() =>
                            runAction(item.friendshipId, () => friendService.remove(item.friendshipId), "Đã huỷ lời mời kết bạn")
                          }
                          className="rounded-xl bg-white px-3.5 py-2 text-xs font-extrabold text-slate-600 ring-1 ring-slate-200 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                        >
                          Huỷ lời mời
                        </button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>
          </div>
        ) : tab === "discover" ? (
          <div>
            {/* Thanh tìm kiếm + lọc lớp 1–5 */}
            <div className="rounded-3xl bg-white p-5 shadow-elevation-1">
              <div className="relative">
                <Search className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-400" />
                <input
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Nhập tên hoặc @username của bạn học (lớp 1 đến lớp 5)..."
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50 py-3 pl-11 pr-10 text-sm font-semibold text-slate-800 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
                />
                {query && (
                  <button
                    type="button"
                    onClick={() => setQuery("")}
                    aria-label="Xoá từ khoá"
                    className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-slate-400 hover:bg-slate-200 hover:text-slate-600"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Lọc khối lớp:</span>
                <button
                  type="button"
                  onClick={() => setDiscoverGrade("")}
                  className={cn(
                    "rounded-full px-3.5 py-1.5 text-xs font-extrabold transition",
                    !discoverGrade ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  Tất cả lớp 1–5
                </button>
                {grades.map((g) => (
                  <button
                    key={g._id}
                    type="button"
                    onClick={() => setDiscoverGrade(g._id)}
                    className={cn(
                      "rounded-full px-3.5 py-1.5 text-xs font-extrabold transition",
                      discoverGrade === g._id ? "bg-primary text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    )}
                  >
                    {g.name}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-5 flex items-center gap-2">
              <Sparkles className="h-5 w-5" />
              <h2 className="font-display text-lg font-black text-slate-800">
                {query.trim() ? `Kết quả tìm kiếm (${discoverList.length})` : "Gợi ý kết bạn lớp 1–5"}
              </h2>
            </div>

            {searching ? (
              <div className="flex justify-center py-12">
                <Spinner />
              </div>
            ) : discoverList.length === 0 ? (
              <div className="mt-4 rounded-3xl bg-white p-10 text-center shadow-elevation-1">
                <p className="font-display text-lg font-black text-slate-700">Chưa tìm thấy bạn học nào</p>
                <p className="mt-1 text-sm font-semibold text-slate-400">
                  Thử nhập tên khác hoặc chọn "Tất cả lớp 1–5" nhé!
                </p>
              </div>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
                {discoverList.map((s) => {
                  const rel = s.relation || { status: "none" };
                  const isOnline = s.online || isUserOnline(s.id);
                  return (
                    <div
                      key={s.id}
                      className="flex flex-col justify-between gap-4 rounded-3xl bg-white p-5 shadow-elevation-1 transition hover:-translate-y-0.5 hover:shadow-elevation-2"
                    >
                      <div className="flex items-start gap-3.5">
                        <Link to={`/trang-ca-nhan/${s.id}`}>
                          <AvatarWithOnline user={s} online={isOnline} />
                        </Link>
                        <div className="min-w-0 flex-1">
                          <Link to={`/trang-ca-nhan/${s.id}`} className="block hover:underline">
                            <UserName user={s} className="text-base" />
                          </Link>
                          <p className="truncate text-xs font-semibold text-slate-400">@{s.username}</p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                            <GradeBadge grade={s.grade} />
                            <span className="inline-flex items-center gap-1 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-extrabold text-sky-600">
                              <Img3D name="gem" className="h-3.5 w-3.5" /> {(s.points || 0).toLocaleString("vi-VN")}
                            </span>
                          </div>
                          {s.reason && <p className="mt-1.5 text-xs font-bold text-violet-600">{s.reason}</p>}
                          {s.bio && <p className="mt-1 line-clamp-2 text-xs font-semibold text-slate-500">{s.bio}</p>}
                        </div>
                      </div>

                      <div className="flex items-center gap-2 border-t border-slate-100 pt-3">
                        <Link
                          to={`/trang-ca-nhan/${s.id}`}
                          className="rounded-xl bg-slate-100 px-3 py-2 text-xs font-extrabold text-slate-600 transition hover:bg-slate-200"
                        >
                          Xem trang
                        </Link>
                        <div className="flex-1">
                          {rel.status === "friends" ? (
                            <span className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-3 py-2 text-xs font-extrabold text-emerald-700">
                              <UserCheck className="h-4 w-4" /> Đã là bạn bè
                            </span>
                          ) : rel.status === "outgoing" ? (
                            <button
                              type="button"
                              disabled={busyId === rel.friendshipId}
                              onClick={() =>
                                runAction(rel.friendshipId, () => friendService.remove(rel.friendshipId), "Đã huỷ lời mời")
                              }
                              className="w-full rounded-xl bg-amber-50 px-3 py-2 text-xs font-extrabold text-amber-700 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-50"
                            >
                              Đã gửi lời mời · Huỷ
                            </button>
                          ) : rel.status === "incoming" ? (
                            <button
                              type="button"
                              disabled={busyId === rel.friendshipId}
                              onClick={() =>
                                runAction(
                                  rel.friendshipId,
                                  () => friendService.accept(rel.friendshipId),
                                  `Em và ${s.fullName} đã trở thành bạn bè!`
                                )
                              }
                              className="flex w-full items-center justify-center gap-1 rounded-xl bg-emerald-500 px-3 py-2 text-xs font-extrabold text-white transition hover:bg-emerald-600 disabled:opacity-50"
                            >
                              <Check className="h-4 w-4" /> Đồng ý kết bạn
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={busyId === s.id}
                              onClick={() => handleSendRequest(s)}
                              className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-primary px-3 py-2 text-xs font-extrabold text-white shadow-sm transition hover:bg-primary-dark disabled:opacity-50"
                            >
                              <UserPlus className="h-4 w-4" /> Kết bạn
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        ) : (
          /* Tab Đã chặn */
          <section className="rounded-3xl bg-white p-5 shadow-elevation-1 sm:p-6">
            <h2 className="font-display text-xl font-black text-slate-800">Danh sách đã chặn ({blocked.length})</h2>
            <p className="mt-1 text-sm font-semibold text-slate-500">
              Những tài khoản em chặn sẽ không thể xem trang cá nhân, gửi lời mời kết bạn hay nhắn tin cho em.
            </p>
            {blocked.length === 0 ? (
              <p className="py-10 text-center text-sm font-semibold text-slate-400">Em chưa chặn ai cả.</p>
            ) : (
              <div className="mt-4 space-y-3">
                {blocked.map((item) => {
                  const u = item.user;
                  return (
                    <div
                      key={item.friendshipId}
                      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-slate-50 p-3.5"
                    >
                      <div className="flex items-center gap-3">
                        <UserAvatar user={u} size="h-11 w-11" decoSize="text-xs" />
                        <div>
                          <p className="font-display font-bold text-slate-800">{u.fullName}</p>
                          <div className="mt-0.5 flex items-center gap-2">
                            <span className="text-xs font-semibold text-slate-400">@{u.username}</span>
                            <GradeBadge grade={u.grade} />
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        disabled={busyId === u.id}
                        onClick={() =>
                          runAction(u.id, () => friendService.unblock(u.id), `Đã bỏ chặn ${u.fullName}`)
                        }
                        className="rounded-xl bg-white px-4 py-2 text-xs font-extrabold text-primary ring-1 ring-primary/30 transition hover:bg-primary/10 disabled:opacity-50"
                      >
                        Bỏ chặn
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
