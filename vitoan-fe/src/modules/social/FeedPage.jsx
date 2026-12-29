import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { Globe, MessageCircle, Sparkles, Users } from "../../components/ui/icons.jsx";
import { gradeService, postService } from "../../api/services";
import { useSocket } from "../../context/SocketContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import Spinner from "../../components/ui/Spinner.jsx";
import Button from "../../components/ui/Button.jsx";
import { cn } from "../../lib/utils";
import BackButton from "./BackButton.jsx";
import PostComposer from "./PostComposer.jsx";
import PostCard from "./PostCard.jsx";
import FriendsPanel from "./FriendsPanel.jsx";

/**
 * Giao diện Cộng đồng thu nhỏ (gộp gọn Bảng tin + Bạn bè lớp 1–5):
 * - Ưu tiên hiển thị ngay các bài đăng ở đầu trang (thanh lọc gọn + khung đăng bài 1 dòng).
 * - Cột phải tích hợp quản lý Bạn bè / Lời mời / Tìm bạn lớp 1–5, không thừa khoảng trống.
 */
export default function FeedPage({ defaultMobileView = "feed" }) {
  const [searchParams, setSearchParams] = useSearchParams();
  const focusPostId = searchParams.get("post") || "";
  const panelParam = searchParams.get("panel") || searchParams.get("tab") || "";
  const { friendSummary, chatUnreadCount } = useSocket();
  const toast = useToast();

  const [mobileView, setMobileView] = useState(panelParam ? "friends" : defaultMobileView);
  const [friendsTab, setFriendsTab] = useState(panelParam || "friends");
  const [scope, setScope] = useState("all"); // all | friends
  const [gradeId, setGradeId] = useState("");
  const [grades, setGrades] = useState([]);
  const [posts, setPosts] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [focusedPost, setFocusedPost] = useState(null);

  useEffect(() => {
    if (panelParam) {
      setFriendsTab(panelParam);
      setMobileView("friends");
    }
  }, [panelParam]);

  useEffect(() => {
    gradeService.list().then((res) => setGrades(res.data || [])).catch(() => {});
  }, []);

  useEffect(() => {
    if (!focusPostId) {
      setFocusedPost(null);
      return;
    }
    setMobileView("feed");
    postService
      .getOne(focusPostId)
      .then((res) => setFocusedPost(res.data))
      .catch(() => setFocusedPost(null));
  }, [focusPostId]);

  const loadFeed = useCallback(
    async (reset = true, cursor = "") => {
      if (reset) setLoading(true);
      else setLoadingMore(true);
      try {
        const res = await postService.feed({
          scope,
          grade: gradeId || undefined,
          cursor: cursor || undefined,
          limit: 10,
        });
        const items = res.data?.items || [];
        setPosts((prev) => (reset ? items : [...prev, ...items]));
        setNextCursor(res.data?.nextCursor || null);
      } catch (err) {
        toast.error(err.apiMessage || "Không tải được bảng tin");
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [scope, gradeId, toast]
  );

  useEffect(() => {
    loadFeed(true, "");
  }, [loadFeed]);

  function handleCreated(newPost) {
    if (newPost?.pendingApproval) return;
    setPosts((prev) => [newPost, ...prev]);
  }

  function handleDeleted(postId) {
    setPosts((prev) => prev.filter((p) => p.id !== postId));
    if (focusedPost?.id === postId) {
      setFocusedPost(null);
      setSearchParams({}, { replace: true });
    }
  }

  const displayedPosts = focusedPost ? posts.filter((p) => p.id !== focusedPost.id) : posts;
  const incomingCount = friendSummary?.incomingCount || 0;

  return (
    <div className="page pb-14 pt-3">
      {/* ===== Thanh điều khiển 1 hàng cực gọn: vào là thấy bài đăng ngay ===== */}
      <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-3xl bg-white/90 px-3.5 py-2.5 shadow-elevation-1 backdrop-blur">
        <div className="flex flex-wrap items-center gap-2">
          <BackButton fallbackTo="/" />
          <span className="hidden h-5 w-px bg-slate-200 sm:inline-block" />
          <h1 className="flex items-center gap-1.5 font-display text-lg font-black text-slate-800 sm:text-xl">
            <Sparkles className="h-5 w-5" /> Cộng đồng lớp 1–5
          </h1>
          <div className="flex items-center gap-1 rounded-full bg-slate-100 p-0.5">
            {[
              { key: "all", label: "Tất cả", Icon: Globe },
              { key: "friends", label: "Bạn bè", Icon: Users },
            ].map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setScope(t.key)}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-extrabold transition",
                  scope === t.key ? "bg-primary text-white shadow-sm" : "text-slate-600 hover:text-primary"
                )}
              >
                <t.Icon className="h-3.5 w-3.5" /> {t.label}
              </button>
            ))}
          </div>
        </div>

        {/* Bộ lọc lớp 1–5 + nút mở Tin nhắn nhanh */}
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={() => setGradeId("")}
            className={cn(
              "rounded-full px-2.5 py-1 text-xs font-extrabold transition",
              !gradeId ? "bg-amber-500 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            )}
          >
            L1–5
          </button>
          {grades.map((g) => (
            <button
              key={g._id}
              type="button"
              onClick={() => setGradeId(g._id)}
              className={cn(
                "rounded-full px-2.5 py-1 text-xs font-extrabold transition",
                gradeId === g._id ? "bg-amber-500 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              )}
            >
              {g.name}
            </button>
          ))}
          <Link
            to="/tin-nhan"
            className="relative ml-1 inline-flex items-center gap-1.5 rounded-full bg-violet-50 px-3 py-1 text-xs font-extrabold text-violet-700 ring-1 ring-violet-200 transition hover:bg-violet-100"
          >
            <MessageCircle className="h-3.5 w-3.5" /> Tin nhắn
            {chatUnreadCount > 0 && (
              <span className="rounded-full bg-rose-500 px-1.5 text-[10px] font-black text-white">
                {chatUnreadCount}
              </span>
            )}
          </Link>
        </div>
      </div>

      {/* Chuyển nhanh Bảng tin / Bạn bè trên màn hình nhỏ */}
      <div className="mt-3 grid grid-cols-2 gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileView("feed")}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-2xl py-2 text-sm font-extrabold transition",
            mobileView === "feed" ? "bg-primary text-white shadow-sm" : "bg-white text-slate-600 shadow-elevation-1"
          )}
        >
          <Sparkles className="h-4 w-4" /> Bảng tin
        </button>
        <button
          type="button"
          onClick={() => setMobileView("friends")}
          className={cn(
            "flex items-center justify-center gap-1.5 rounded-2xl py-2 text-sm font-extrabold transition",
            mobileView === "friends" ? "bg-primary text-white shadow-sm" : "bg-white text-slate-600 shadow-elevation-1"
          )}
        >
          <Users className="h-4 w-4" /> Bạn bè
          {incomingCount > 0 && (
            <span className="rounded-full bg-rose-500 px-1.5 text-xs font-black text-white">{incomingCount}</span>
          )}
        </button>
      </div>

      {/* ===== Bố cục 2 cột kiểu mạng xã hội thu nhỏ: Trái = Bảng tin · Phải = Bạn bè & Tìm bạn ===== */}
      <div className="mt-4 grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
        {/* Cột chính: Khung đăng bài 1 dòng + Luồng bài đăng ngay phía dưới */}
        <div className={cn("space-y-4 lg:col-span-7 xl:col-span-8", mobileView !== "feed" && "hidden lg:block")}>
          <PostComposer compact onCreated={handleCreated} />

          {focusedPost && (
            <div className="space-y-2">
              <div className="flex items-center justify-between px-1">
                <p className="text-xs font-extrabold uppercase tracking-wider text-primary">Bài viết từ thông báo</p>
                <button
                  type="button"
                  onClick={() => {
                    setFocusedPost(null);
                    setSearchParams({}, { replace: true });
                  }}
                  className="text-xs font-bold text-slate-400 hover:text-slate-600"
                >
                  Đóng ghim
                </button>
              </div>
              <PostCard post={focusedPost} onDeleted={handleDeleted} defaultOpenComments highlighted />
            </div>
          )}

          {loading ? (
            <div className="flex justify-center py-12">
              <Spinner />
            </div>
          ) : displayedPosts.length === 0 && !focusedPost ? (
            <div className="rounded-3xl bg-white p-8 text-center shadow-elevation-1">
              <Sparkles className="mx-auto h-11 w-11 opacity-80" />
              <h2 className="mt-2 font-display text-lg font-black text-slate-800">Chưa có bài viết nào ở đây</h2>
              <p className="mt-1 text-sm font-semibold text-slate-500">
                {scope === "friends"
                  ? "Các bạn bè của em chưa đăng bài nào. Hãy đăng bài hoặc kết thêm bạn ở khung bên phải nhé!"
                  : "Hãy là người đầu tiên khoe kết quả học tập, quà tặng hoặc trận Đấu trường hôm nay!"}
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {displayedPosts.map((p) => (
                <PostCard key={p.id} post={p} onDeleted={handleDeleted} />
              ))}

              {nextCursor && (
                <div className="flex justify-center pt-1">
                  <Button
                    type="button"
                    variant="outline"
                    disabled={loadingMore}
                    onClick={() => loadFeed(false, nextCursor)}
                    className="bg-white"
                  >
                    {loadingMore ? "Đang tải thêm..." : "Xem thêm bài viết"}
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Cột phải cố định: Bạn bè / Lời mời / Tìm bạn lớp 1–5 */}
        <aside className={cn("lg:sticky lg:top-20 lg:col-span-5 xl:col-span-4", mobileView !== "friends" && "hidden lg:block")}>
          <FriendsPanel grades={grades} initialTab={friendsTab} onTabChange={setFriendsTab} />
        </aside>
      </div>
    </div>
  );
}
