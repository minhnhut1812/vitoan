import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  AlertTriangle,
  Award,
  Check,
  Edit3,
  Flag,
  Gamepad2,
  MessageCircle,
  Settings,
  ShieldBan,
  Sparkles,
  Trophy,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "../../components/ui/icons.jsx";
import ReportModal from "./ReportModal.jsx";
import { directChatService, friendService, postService, socialProfileService } from "../../api/services";
import { useAuth } from "../../context/AuthContext.jsx";
import { useSocket } from "../../context/SocketContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { useDialog } from "../../context/DialogContext.jsx";
import UserAvatar from "../../components/common/UserAvatar.jsx";
import UserName from "../../components/common/UserName.jsx";
import Button from "../../components/ui/Button.jsx";
import Spinner from "../../components/ui/Spinner.jsx";
import { Img3D } from "../../lib/icons3d.jsx";
import { GradeBadge, OnlineStatus } from "./GradeBadge.jsx";
import BackButton from "./BackButton.jsx";
import PostComposer from "./PostComposer.jsx";
import PostCard from "./PostCard.jsx";

const BADGE_ICON = {
  lessons_completed: "books",
  perfect_score: "hundred",
  streak: "fire",
  points_reached: "medal",
};

export default function PublicProfilePage() {
  const { userId } = useParams();
  const targetParam = userId || "me";
  const navigate = useNavigate();
  const { user: authUser, refreshUser } = useAuth();
  const { isUserOnline, refreshFriendSummary, subscribe } = useSocket();
  const toast = useToast();
  const dialog = useDialog();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notFoundErr, setNotFoundErr] = useState("");
  const [busy, setBusy] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);

  // Chỉnh sửa giới thiệu nhanh (khi là trang của chính mình)
  const [editingBio, setEditingBio] = useState(false);
  const [bioDraft, setBioDraft] = useState("");
  const [allowRequests, setAllowRequests] = useState(true);
  const [savingBio, setSavingBio] = useState(false);

  // Tường cá nhân (bài đăng của học sinh này)
  const [wallPosts, setWallPosts] = useState([]);
  const [wallCursor, setWallCursor] = useState(null);
  const [wallLoading, setWallLoading] = useState(false);
  const [wallLoadingMore, setWallLoadingMore] = useState(false);

  const loadWall = useCallback(async (uid, reset = true, cursor = "") => {
    if (!uid) return;
    if (reset) setWallLoading(true);
    else setWallLoadingMore(true);
    try {
      const res = await postService.userPosts(uid, { cursor: cursor || undefined, limit: 8 });
      const items = res.data?.items || [];
      setWallPosts((prev) => (reset ? items : [...prev, ...items]));
      setWallCursor(res.data?.nextCursor || null);
    } catch {
      if (reset) setWallPosts([]);
    } finally {
      setWallLoading(false);
      setWallLoadingMore(false);
    }
  }, []);

  const load = useCallback(async () => {
    setNotFoundErr("");
    try {
      const res = await socialProfileService.get(targetParam);
      setData(res.data);
      setBioDraft(res.data?.user?.bio || "");
      setAllowRequests(res.data?.user?.socialSettings?.allowFriendRequests !== false);
      if (res.data?.user?.id) loadWall(res.data.user.id, true, "");
    } catch (err) {
      setData(null);
      setNotFoundErr(err.apiMessage || "Không tìm thấy trang cá nhân này");
    } finally {
      setLoading(false);
    }
  }, [targetParam, loadWall]);

  useEffect(() => {
    setLoading(true);
    setEditingBio(false);
    load();
  }, [load]);

  useEffect(() => {
    const refresh = () => load();
    const u1 = subscribe("friend:request", refresh);
    const u2 = subscribe("friend:accepted", refresh);
    const u3 = subscribe("friend:updated", refresh);
    return () => {
      u1();
      u2();
      u3();
    };
  }, [subscribe, load]);

  async function saveSocialInfo(e) {
    e.preventDefault();
    setSavingBio(true);
    try {
      await socialProfileService.updateMySocial({
        bio: bioDraft,
        socialSettings: { allowFriendRequests: allowRequests },
      });
      await Promise.all([load(), refreshUser()]);
      setEditingBio(false);
      toast.success("Đã cập nhật giới thiệu trang cá nhân!");
    } catch (err) {
      toast.error(err.apiMessage || "Không lưu được thay đổi");
    } finally {
      setSavingBio(false);
    }
  }

  async function act(fn, okMsg) {
    setBusy(true);
    try {
      await fn();
      if (okMsg) toast.success(okMsg);
      await Promise.all([load(), refreshFriendSummary()]);
    } catch (err) {
      toast.error(err.apiMessage || "Thao tác thất bại");
    } finally {
      setBusy(false);
    }
  }

  async function handleUnfriend() {
    if (!data?.relation?.friendshipId) return;
    const ok = await dialog.confirm({
      message: `Huỷ kết bạn với ${data.user.fullName}?`,
      confirmText: "Huỷ kết bạn",
      cancelText: "Giữ lại",
      danger: true,
    });
    if (!ok) return;
    await act(() => friendService.remove(data.relation.friendshipId), `Đã huỷ kết bạn với ${data.user.fullName}`);
  }

  async function handleBlock() {
    const ok = await dialog.confirm({
      message: `Chặn ${data.user.fullName}? Bạn ấy sẽ không thể xem trang cá nhân hoặc gửi lời mời cho em nữa.`,
      confirmText: "Chặn",
      cancelText: "Thôi",
      danger: true,
    });
    if (!ok) return;
    setBusy(true);
    try {
      await friendService.block(data.user.id);
      await refreshFriendSummary();
      toast.success(`Đã chặn ${data.user.fullName}`);
      navigate("/ban-be");
    } catch (err) {
      toast.error(err.apiMessage || "Không chặn được");
    } finally {
      setBusy(false);
    }
  }

  if (loading) {
    return (
      <div className="page flex justify-center py-20">
        <Spinner />
      </div>
    );
  }

  if (notFoundErr || !data) {
    return (
      <div className="page py-16">
        <div className="mx-auto max-w-lg rounded-3xl bg-white p-8 text-center shadow-elevation-1">
          <Users className="mx-auto h-14 w-14 opacity-70" />
          <h1 className="mt-3 font-display text-2xl font-black text-slate-800">{notFoundErr || "Không tìm thấy trang cá nhân"}</h1>
          <p className="mt-1 text-sm font-semibold text-slate-500">
            Trang cá nhân có thể không tồn tại hoặc đang bị giới hạn hiển thị.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Button type="button" onClick={() => navigate("/ban-be")}>
              Về danh sách bạn bè
            </Button>
          </div>
        </div>
      </div>
    );
  }

  const { user: profileUser, isMe, relation, stats, badges, friendsPreview, mutualFriends } = data;
  const online = isMe || profileUser.online || isUserOnline(profileUser.id);

  return (
    <div className="page pb-12">
      <div className="mb-3 flex items-center justify-between gap-2">
        <BackButton fallbackTo="/ban-be" />
        <Link
          to="/cong-dong"
          className="inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-xs font-extrabold text-amber-700 shadow-elevation-1 ring-1 ring-amber-200/80 transition hover:bg-amber-50"
        >
          <Sparkles className="h-4 w-4" /> Bảng tin lớp 1–5
        </Link>
      </div>

      {/* ===== Bìa & Thông tin chính ===== */}
      <div
        className="relative overflow-clip rounded-[1.5rem] p-5 shadow-elevation-1 sm:p-7"
        style={{ background: "linear-gradient(125deg,#d4ecff 0%,#e7dcff 52%,#ffdcee 100%)" }}
      >
        <div aria-hidden className="pointer-events-none absolute -right-12 -top-16 h-64 w-64 rounded-full bg-white/45 blur-2xl" />
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
            <div className="relative shrink-0 rounded-full bg-white p-1.5 shadow-lg">
              <UserAvatar user={profileUser} size="h-24 w-24" decoSize="text-xl" />
              {online && (
                <span
                  title="Đang trực tuyến"
                  className="absolute bottom-1 right-1 h-4 w-4 rounded-full bg-emerald-500 ring-2 ring-white"
                />
              )}
            </div>

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <GradeBadge grade={profileUser.grade} className="bg-white/90" />
                <span className="rounded-full bg-white/85 px-2.5 py-0.5 text-xs font-bold text-slate-500">
                  @{profileUser.username}
                </span>
                <span className="rounded-full bg-white/85 px-2.5 py-0.5">
                  <OnlineStatus online={online} lastActiveAt={profileUser.lastActiveAt} />
                </span>
              </div>

              <h1 className="mt-2 font-display text-2xl font-black sm:text-3xl">
                <UserName user={profileUser} className="whitespace-normal break-words text-2xl sm:text-3xl" />
              </h1>

              {profileUser.bio ? (
                <p className="mt-1.5 max-w-2xl text-sm font-semibold text-slate-700">{profileUser.bio}</p>
              ) : isMe ? (
                <p className="mt-1.5 text-sm font-semibold italic text-slate-500">
                  Em chưa viết lời giới thiệu — bấm "Sửa giới thiệu" để kể chút về mình nhé!
                </p>
              ) : null}
            </div>
          </div>

          {/* Nút hành động */}
          <div className="flex flex-wrap items-center gap-2.5">
            {isMe ? (
              <>
                <Button type="button" variant="outline" onClick={() => setEditingBio((v) => !v)} className="bg-white/90">
                  <Edit3 className="h-4 w-4" /> {editingBio ? "Đóng" : "Sửa giới thiệu"}
                </Button>
                <Link
                  to="/ho-so"
                  className="inline-flex items-center gap-1.5 rounded-2xl bg-white/90 px-4 py-2.5 text-sm font-extrabold text-slate-700 shadow-sm ring-1 ring-white transition hover:bg-white hover:text-primary"
                >
                  <Settings className="h-4 w-4" /> Cài đặt hồ sơ
                </Link>
              </>
            ) : (
              <>
                {relation.status === "none" && (
                  <Button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      act(
                        () => friendService.sendRequest(profileUser.id),
                        `Đã gửi lời mời kết bạn tới ${profileUser.fullName}!`
                      )
                    }
                  >
                    <UserPlus className="h-4 w-4" /> Kết bạn
                  </Button>
                )}

                {relation.status === "outgoing" && (
                  <Button
                    type="button"
                    variant="outline"
                    disabled={busy}
                    onClick={() => act(() => friendService.remove(relation.friendshipId), "Đã huỷ lời mời kết bạn")}
                    className="bg-white/90"
                  >
                    <X className="h-4 w-4" /> Đã gửi lời mời · Huỷ
                  </Button>
                )}

                {relation.status === "incoming" && (
                  <>
                    <Button
                      type="button"
                      disabled={busy}
                      onClick={() =>
                        act(
                          () => friendService.accept(relation.friendshipId),
                          `Em và ${profileUser.fullName} đã trở thành bạn bè!`
                        )
                      }
                    >
                      <Check className="h-4 w-4" /> Đồng ý kết bạn
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      disabled={busy}
                      onClick={() => act(() => friendService.decline(relation.friendshipId), "Đã từ chối lời mời")}
                      className="bg-white/90"
                    >
                      Từ chối
                    </Button>
                  </>
                )}

                {relation.status === "friends" && (
                  <>
                    <span className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-500 px-4 py-2.5 text-sm font-extrabold text-white shadow-sm">
                      <UserCheck className="h-4 w-4" /> Bạn bè
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={async () => {
                        setBusy(true);
                        try {
                          const res = await directChatService.openConversation(profileUser.id);
                          navigate(`/tin-nhan/${res.data.id}`);
                        } catch (err) {
                          toast.error(err.apiMessage || "Không mở được khung chat");
                        } finally {
                          setBusy(false);
                        }
                      }}
                      className="inline-flex items-center gap-1.5 rounded-2xl bg-white/90 px-4 py-2.5 text-sm font-extrabold text-violet-600 shadow-sm transition hover:bg-white disabled:opacity-50"
                    >
                      <MessageCircle className="h-4 w-4" /> Nhắn tin
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={handleUnfriend}
                      title="Huỷ kết bạn"
                      className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/85 text-slate-500 shadow-sm transition hover:bg-rose-50 hover:text-rose-600"
                    >
                      <UserMinus className="h-4 w-4" />
                    </button>
                  </>
                )}

                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setReportOpen(true)}
                  title="Báo cáo tài khoản này"
                  className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/85 text-slate-400 shadow-sm transition hover:bg-rose-50 hover:text-rose-500"
                >
                  <Flag className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleBlock}
                  title="Chặn tài khoản này"
                  className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/85 text-slate-400 shadow-sm transition hover:bg-rose-50 hover:text-rose-600"
                >
                  <ShieldBan className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        </div>

        {/* Form sửa giới thiệu & quyền riêng tư nhanh */}
        {isMe && editingBio && (
          <form onSubmit={saveSocialInfo} className="relative mt-5 rounded-2xl bg-white/95 p-4 shadow-elevation-1">
            <label htmlFor="bio-input" className="block text-sm font-extrabold text-slate-700">
              Lời giới thiệu ngắn (tối đa 200 ký tự)
            </label>
            <textarea
              id="bio-input"
              rows={2}
              maxLength={200}
              value={bioDraft}
              onChange={(e) => setBioDraft(e.target.value)}
              placeholder="Ví dụ: Mình thích giải Toán đố và Đấu trường ViToan!"
              className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
            <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
              <label className="flex cursor-pointer items-center gap-2 text-sm font-bold text-slate-600">
                <input
                  type="checkbox"
                  checked={allowRequests}
                  onChange={(e) => setAllowRequests(e.target.checked)}
                  className="h-4 w-4 rounded accent-primary"
                />
                Cho phép các bạn lớp 1–5 gửi lời mời kết bạn
              </label>
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-slate-400">{bioDraft.length}/200</span>
                <Button type="button" variant="outline" onClick={() => setEditingBio(false)}>
                  Huỷ
                </Button>
                <Button type="submit" disabled={savingBio}>
                  {savingBio ? "Đang lưu..." : "Lưu giới thiệu"}
                </Button>
              </div>
            </div>
          </form>
        )}
      </div>

      {/* ===== Thống kê nhanh ===== */}
      <div className="mt-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="rounded-3xl bg-white p-4 shadow-elevation-1">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
            <Img3D name="gem" className="h-4 w-4" /> Điểm thưởng
          </div>
          <p className="mt-2 font-display text-2xl font-black text-sky-600">
            {(stats.points || 0).toLocaleString("vi-VN")}
          </p>
          <p className="text-xs font-semibold text-slate-400">{stats.practiceCount} lượt luyện tập</p>
        </div>

        <div className="rounded-3xl bg-white p-4 shadow-elevation-1">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
            <Gamepad2 className="h-4 w-4" /> Đấu trường
          </div>
          <p className="mt-2 font-display text-2xl font-black text-violet-600">
            {stats.arenaTier?.name || "Tập sự"}
          </p>
          <p className="text-xs font-semibold text-slate-400">
            {stats.arenaRating} điểm · {stats.arenaWins} trận thắng
          </p>
        </div>

        <div className="rounded-3xl bg-white p-4 shadow-elevation-1">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
            <Users className="h-4 w-4" /> Bạn bè
          </div>
          <p className="mt-2 font-display text-2xl font-black text-emerald-600">{stats.friendCount}</p>
          <p className="text-xs font-semibold text-slate-400">
            {isMe ? "Kết nối lớp 1–5" : stats.mutualFriendCount > 0 ? `${stats.mutualFriendCount} bạn chung` : "Khối tiểu học 1–5"}
          </p>
        </div>

        <div className="rounded-3xl bg-white p-4 shadow-elevation-1">
          <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wider text-slate-400">
            <Award className="h-4 w-4" /> Huy hiệu
          </div>
          <p className="mt-2 font-display text-2xl font-black text-amber-500">{stats.badgesCount}</p>
          <p className="text-xs font-semibold text-slate-400">Thành tích đã mở khoá</p>
        </div>
      </div>

      {/* ===== Nội dung 2 cột: Cột trái (Huy hiệu & Bạn bè) · Cột phải (Tường cá nhân GĐ2) ===== */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-5">
          {/* Huy hiệu */}
          <section className="rounded-3xl bg-white p-5 shadow-elevation-1 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-black text-slate-800">
                <Trophy className="h-6 w-6" /> Tủ huy hiệu
              </h2>
              {isMe && (
                <Link to="/thanh-tich" className="text-xs font-extrabold text-primary hover:underline">
                  Xem tất cả
                </Link>
              )}
            </div>
            {badges.length === 0 ? (
              <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm font-semibold text-slate-400">
                Chưa có huy hiệu nào được mở khoá.
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {badges.map((b) => (
                  <div
                    key={b.id}
                    title={b.description || b.name}
                    className="flex flex-col items-center gap-1.5 rounded-2xl bg-amber-50/70 p-3 text-center ring-1 ring-amber-100"
                  >
                    <Img3D name={BADGE_ICON[b.conditionType] || "medal"} className="h-9 w-9" />
                    <span className="line-clamp-2 text-xs font-extrabold text-slate-700">{b.name}</span>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Bạn bè chung (nếu đang xem trang người khác) */}
          {!isMe && mutualFriends.length > 0 && (
            <section className="rounded-3xl bg-white p-5 shadow-elevation-1 sm:p-6">
              <h2 className="font-display text-lg font-black text-slate-800">
                Bạn chung ({stats.mutualFriendCount})
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {mutualFriends.map((mf) => (
                  <Link
                    key={mf.id}
                    to={`/trang-ca-nhan/${mf.id}`}
                    className="flex flex-col items-center gap-1.5 rounded-2xl bg-slate-50 p-3 text-center transition hover:bg-primary/5"
                  >
                    <UserAvatar user={mf} size="h-12 w-12" decoSize="text-xs" />
                    <span className="line-clamp-1 text-xs font-extrabold text-slate-700">{mf.fullName}</span>
                    {mf.grade?.name && <span className="text-[11px] font-bold text-slate-400">{mf.grade.name}</span>}
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Danh sách bạn bè xem nhanh */}
          <section className="rounded-3xl bg-white p-5 shadow-elevation-1 sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-display text-lg font-black text-slate-800">
                <Users className="h-6 w-6" /> Bạn bè ({stats.friendCount})
              </h2>
              {isMe && (
                <Link to="/ban-be" className="text-xs font-extrabold text-primary hover:underline">
                  Quản lý bạn bè
                </Link>
              )}
            </div>
            {friendsPreview.length === 0 ? (
              <p className="mt-4 rounded-2xl bg-slate-50 px-4 py-6 text-center text-sm font-semibold text-slate-400">
                {isMe ? "Hãy kết bạn với các bạn lớp 1–5 ở mục Bạn bè nhé!" : "Chưa có bạn bè nào."}
              </p>
            ) : (
              <div className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                {friendsPreview.map((fp) => (
                  <Link
                    key={fp.id}
                    to={`/trang-ca-nhan/${fp.id}`}
                    className="flex flex-col items-center gap-1.5 rounded-2xl bg-slate-50 p-3 text-center transition hover:bg-primary/5"
                  >
                    <div className="relative">
                      <UserAvatar user={fp} size="h-12 w-12" decoSize="text-xs" />
                      {(fp.online || isUserOnline(fp.id)) && (
                        <span className="absolute bottom-0 right-0 h-3 w-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                      )}
                    </div>
                    <span className="line-clamp-1 text-xs font-extrabold text-slate-700">{fp.fullName}</span>
                    {fp.grade?.name && <span className="text-[11px] font-bold text-slate-400">{fp.grade.name}</span>}
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Cột phải: Tường cá nhân */}
        <div className="space-y-4 lg:col-span-7">
          {isMe && authUser?.socialMutedUntil && new Date(authUser.socialMutedUntil) > new Date() && (
            <div className="flex items-start gap-2.5 rounded-3xl bg-rose-50 p-4 text-sm font-bold text-rose-700 ring-1 ring-rose-200">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" />
              <div>
                <p>
                  Tài khoản đang tạm khoá quyền đăng bài/bình luận/nhắn tin đến{" "}
                  {new Date(authUser.socialMutedUntil).toLocaleString("vi-VN")}.
                </p>
                {authUser.socialMuteReason && <p className="mt-0.5 text-xs font-semibold">Lý do: {authUser.socialMuteReason}</p>}
                <p className="mt-1 text-xs font-semibold text-rose-600">Em vẫn vào học bài, ôn tập và làm kiểm tra bình thường nhé!</p>
              </div>
            </div>
          )}
          {isMe && (
            <PostComposer
              onCreated={(newPost) => setWallPosts((prev) => [newPost, ...prev])}
              placeholder="Chia sẻ một khoảnh khắc học tập, quà tặng hoặc trận Đấu trường trên tường của em..."
            />
          )}

          <div className="flex items-center justify-between px-1">
            <h2 className="flex items-center gap-2 font-display text-xl font-black text-slate-800">
              <Sparkles className="h-6 w-6" /> Tường cá nhân
            </h2>
            <Link to="/cong-dong" className="text-xs font-extrabold text-primary hover:underline">
              Xem Bảng tin lớp 1–5 →
            </Link>
          </div>

          {wallLoading ? (
            <div className="flex justify-center py-10">
              <Spinner />
            </div>
          ) : wallPosts.length === 0 ? (
            <div className="rounded-3xl bg-white p-8 text-center shadow-elevation-1">
              <Sparkles className="mx-auto h-11 w-11 opacity-75" />
              <p className="mt-3 font-display text-lg font-black text-slate-700">Chưa có bài viết nào trên tường</p>
              <p className="mx-auto mt-1 max-w-md text-sm font-semibold text-slate-500">
                {isMe
                  ? "Hãy viết bài hoặc bấm \"Khoe thành tích\" để chia sẻ kết quả học tập, quà tặng và trận Đấu trường nhé!"
                  : `${profileUser.fullName} chưa chia sẻ bài viết công khai nào.`}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {wallPosts.map((p) => (
                <PostCard
                  key={p.id}
                  post={p}
                  onDeleted={(pid) => setWallPosts((prev) => prev.filter((item) => item.id !== pid))}
                />
              ))}
              {wallCursor && (
                <div className="flex justify-center pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={wallLoadingMore}
                    onClick={() => loadWall(profileUser.id, false, wallCursor)}
                    className="bg-white"
                  >
                    {wallLoadingMore ? "Đang tải..." : "Xem thêm bài viết"}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>
      </div>
      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        targetType="user"
        targetId={profileUser.id}
        targetLabel={`tài khoản ${profileUser.fullName}`}
      />
    </div>
  );
}
