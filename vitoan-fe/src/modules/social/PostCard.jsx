import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, Clock, Flag, Globe, Heart, Lock, MessageCircle, Send, Trash2, Users, X } from "../../components/ui/icons.jsx";
import { postService } from "../../api/services";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { useDialog } from "../../context/DialogContext.jsx";
import UserAvatar from "../../components/common/UserAvatar.jsx";
import UserName from "../../components/common/UserName.jsx";
import Spinner from "../../components/ui/Spinner.jsx";
import { assetUrl } from "../../lib/assetUrl.js";
import { cn } from "../../lib/utils";
import { GradeBadge } from "./GradeBadge.jsx";
import ShareAttachmentCard from "./ShareAttachmentCard.jsx";
import ReportModal from "./ReportModal.jsx";
import { timeAgo } from "../notifications/NoticeItem.jsx";

const REACTIONS = [
  { key: "like", emoji: "👍", label: "Thích", activeCls: "bg-sky-100 text-sky-700 ring-sky-300" },
  { key: "love", emoji: "❤️", label: "Yêu thích", activeCls: "bg-rose-100 text-rose-600 ring-rose-300" },
  { key: "fire", emoji: "🔥", label: "Quá đỉnh", activeCls: "bg-orange-100 text-orange-600 ring-orange-300" },
  { key: "clap", emoji: "👏", label: "Chúc mừng", activeCls: "bg-amber-100 text-amber-700 ring-amber-300" },
  { key: "wow", emoji: "😮", label: "Wow", activeCls: "bg-violet-100 text-violet-700 ring-violet-300" },
];

const VISIBILITY_META = {
  public: { label: "Cộng đồng lớp 1–5", Icon: Globe },
  friends: { label: "Bạn bè", Icon: Users },
  private: { label: "Chỉ mình em", Icon: Lock },
};

export default function PostCard({ post: initialPost, onDeleted, defaultOpenComments = false, highlighted = false }) {
  const { user } = useAuth();
  const toast = useToast();
  const dialog = useDialog();

  const [post, setPost] = useState(initialPost);
  const [reactBusy, setReactBusy] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState("");
  const [reportTarget, setReportTarget] = useState(null); // { targetType, targetId, targetLabel }

  // Bình luận
  const [commentsOpen, setCommentsOpen] = useState(defaultOpenComments);
  const [comments, setComments] = useState([]);
  const [loadingComments, setLoadingComments] = useState(false);
  const [commentsLoaded, setCommentsLoaded] = useState(false);
  const [commentText, setCommentText] = useState("");
  const [replyTo, setReplyTo] = useState(null); // { id, fullName }
  const [sendingComment, setSendingComment] = useState(false);

  useEffect(() => {
    setPost(initialPost);
  }, [initialPost]);

  async function loadComments() {
    setLoadingComments(true);
    try {
      const res = await postService.comments(post.id);
      setComments(res.data || []);
      setCommentsLoaded(true);
    } catch (err) {
      toast.error(err.apiMessage || "Không tải được bình luận");
    } finally {
      setLoadingComments(false);
    }
  }

  useEffect(() => {
    if (commentsOpen && !commentsLoaded) {
      loadComments();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [commentsOpen, commentsLoaded, post.id]);

  async function handleReact(type) {
    if (reactBusy) return;
    setReactBusy(true);
    try {
      const res = await postService.react(post.id, type);
      setPost((p) => ({
        ...p,
        myReaction: res.data.myReaction,
        reactionCounts: res.data.reactionCounts,
        reactionTotal: res.data.reactionTotal,
      }));
    } catch (err) {
      toast.error(err.apiMessage || "Không thả được cảm xúc");
    } finally {
      setReactBusy(false);
    }
  }

  async function handleDeletePost() {
    const ok = await dialog.confirm({
      message: "Xoá bài viết này? Mọi bình luận và cảm xúc kèm theo cũng sẽ bị xoá.",
      confirmText: "Xoá bài",
      cancelText: "Giữ lại",
      danger: true,
    });
    if (!ok) return;
    try {
      await postService.remove(post.id);
      toast.success("Đã xoá bài viết");
      onDeleted?.(post.id);
    } catch (err) {
      toast.error(err.apiMessage || "Không xoá được bài viết");
    }
  }

  async function handleCommentSubmit(e) {
    e.preventDefault();
    if (!commentText.trim()) return;
    setSendingComment(true);
    try {
      const res = await postService.createComment(post.id, {
        text: commentText.trim(),
        parentComment: replyTo?.id || null,
      });
      if (res.data?.pendingApproval) {
        toast.info("Bình luận của em có yếu tố cần kiểm tra nên đang Chờ thầy/cô duyệt!");
      } else {
        setComments((prev) => [...prev, res.data.comment]);
        setPost((p) => ({ ...p, commentCount: res.data.commentCount }));
      }
      setCommentText("");
      setReplyTo(null);
    } catch (err) {
      toast.error(err.apiMessage || "Không gửi được bình luận");
    } finally {
      setSendingComment(false);
    }
  }

  async function handleCommentLike(c) {
    try {
      const res = await postService.toggleCommentLike(c.id);
      setComments((prev) =>
        prev.map((item) => (item.id === c.id ? { ...item, liked: res.data.liked, likeCount: res.data.likeCount } : item))
      );
    } catch {
      // bỏ qua
    }
  }

  async function handleDeleteComment(c) {
    try {
      const res = await postService.deleteComment(c.id);
      setComments((prev) => prev.filter((item) => item.id !== c.id && item.parentComment !== c.id));
      setPost((p) => ({ ...p, commentCount: res.data.commentCount }));
    } catch (err) {
      toast.error(err.apiMessage || "Không xoá được bình luận");
    }
  }

  const vis = VISIBILITY_META[post.visibility] || VISIBILITY_META.public;
  const VisIcon = vis.Icon;

  const topComments = comments.filter((c) => !c.parentComment);
  const repliesByParent = new Map();
  for (const c of comments) {
    if (!c.parentComment) continue;
    const arr = repliesByParent.get(c.parentComment) || [];
    arr.push(c);
    repliesByParent.set(c.parentComment, arr);
  }

  const activeReactionSummary = REACTIONS.filter((r) => (post.reactionCounts?.[r.key] || 0) > 0);

  return (
    <article
      className={cn(
        "rounded-3xl bg-white p-5 shadow-elevation-1 transition",
        highlighted && "ring-2 ring-primary/60"
      )}
    >
      {/* Đầu bài viết */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Link to={`/trang-ca-nhan/${post.author?.id}`} className="shrink-0">
            <UserAvatar user={post.author} size="h-12 w-12" decoSize="text-xs" />
          </Link>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <Link to={`/trang-ca-nhan/${post.author?.id}`} className="hover:underline">
                <UserName user={post.author} className="text-base" />
              </Link>
              <GradeBadge grade={post.authorGrade || post.author?.grade} />
            </div>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-400">
              <span>{timeAgo(post.createdAt)}</span>
              <span>·</span>
              <span className="inline-flex items-center gap-1" title={vis.label}>
                <VisIcon className="h-3.5 w-3.5" /> {vis.label}
              </span>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1">
          {String(post.author?.id) !== String(user?.id) && (
            <button
              type="button"
              onClick={() => setReportTarget({ targetType: "post", targetId: post.id, targetLabel: "bài viết" })}
              title="Báo cáo vi phạm"
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-50 hover:text-rose-500"
            >
              <Flag className="h-4 w-4" />
            </button>
          )}
          {post.canDelete && (
            <button
              type="button"
              onClick={handleDeletePost}
              title="Xoá bài viết"
              className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {/* Trạng thái kiểm duyệt (chỉ hiện cho tác giả khi đang chờ duyệt / bị từ chối) */}
      {post.moderationStatus === "pending" && (
        <div className="mt-3 flex items-start gap-2 rounded-2xl bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p>Bài viết đang chờ thầy/cô duyệt (chỉ mình em thấy bài này).</p>
            {post.moderationReasons?.length > 0 && (
              <p className="mt-0.5 font-semibold text-amber-700">Lý do kiểm tra: {post.moderationReasons.join("; ")}</p>
            )}
          </div>
        </div>
      )}
      {post.moderationStatus === "rejected" && (
        <div className="mt-3 flex items-start gap-2 rounded-2xl bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700 ring-1 ring-rose-200">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
          <div>
            <p>Bài viết không được duyệt hiển thị trên Bảng tin.</p>
            {post.moderationNote && <p className="mt-0.5 font-semibold">Ghi chú từ thầy/cô: {post.moderationNote}</p>}
          </div>
        </div>
      )}

      {/* Nội dung chữ */}
      {post.content && (
        <p className="mt-3 whitespace-pre-line break-words text-[15px] font-semibold leading-relaxed text-slate-700">
          {post.content}
        </p>
      )}

      {/* Thẻ khoe thành tích xác thực */}
      {post.attachment && (
        <div className="mt-3">
          <ShareAttachmentCard attachment={post.attachment} />
        </div>
      )}

      {/* Ảnh đính kèm */}
      {post.images?.length > 0 && (
        <div
          className={cn(
            "mt-3 grid gap-2",
            post.images.length === 1 ? "grid-cols-1" : "grid-cols-2"
          )}
        >
          {post.images.map((url) => (
            <button
              key={url}
              type="button"
              onClick={() => setLightboxUrl(assetUrl(url))}
              className={cn(
                "overflow-hidden rounded-2xl bg-slate-100 ring-1 ring-slate-200/70 transition hover:opacity-95",
                post.images.length === 1 ? "max-h-96" : "aspect-[4/3]"
              )}
            >
              <img src={assetUrl(url)} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

      {/* Dòng tổng số cảm xúc & bình luận */}
      {(post.reactionTotal > 0 || post.commentCount > 0) && (
        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-500">
          <div className="flex flex-wrap items-center gap-1.5">
            {activeReactionSummary.map((r) => (
              <span key={r.key} className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2 py-0.5">
                <span>{r.emoji}</span>
                <span>{post.reactionCounts[r.key]}</span>
              </span>
            ))}
          </div>
          {post.commentCount > 0 && (
            <button
              type="button"
              onClick={() => setCommentsOpen((o) => !o)}
              className="hover:text-primary hover:underline"
            >
              {post.commentCount} bình luận
            </button>
          )}
        </div>
      )}

      {/* Thanh thả cảm xúc & nút bình luận */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {REACTIONS.map((r) => {
            const active = post.myReaction === r.key;
            return (
              <button
                key={r.key}
                type="button"
                disabled={reactBusy}
                onClick={() => handleReact(r.key)}
                title={r.label}
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs font-extrabold transition active:scale-[0.94]",
                  active ? cn("ring-1", r.activeCls) : "bg-slate-50 text-slate-600 hover:bg-slate-100"
                )}
              >
                <span className="text-sm leading-none">{r.emoji}</span>
                <span className="hidden sm:inline">{r.label}</span>
              </button>
            );
          })}
        </div>

        <button
          type="button"
          onClick={() => setCommentsOpen((o) => !o)}
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold transition",
            commentsOpen ? "bg-primary/10 text-primary" : "bg-slate-50 text-slate-600 hover:bg-slate-100"
          )}
        >
          <MessageCircle className="h-4 w-4" /> Bình luận {post.commentCount > 0 ? `(${post.commentCount})` : ""}
        </button>
      </div>

      {/* Khu vực bình luận */}
      {commentsOpen && (
        <div className="mt-4 space-y-3 border-t border-slate-100 pt-4">
          {loadingComments ? (
            <div className="flex justify-center py-4">
              <Spinner />
            </div>
          ) : topComments.length === 0 ? (
            <p className="py-2 text-center text-xs font-semibold text-slate-400">
              Chưa có bình luận nào. Hãy gửi lời chúc mừng đầu tiên nhé!
            </p>
          ) : (
            <div className="space-y-3">
              {topComments.map((c) => {
                const replies = repliesByParent.get(c.id) || [];
                return (
                  <div key={c.id} className="space-y-2">
                    <div className="flex items-start gap-2.5">
                      <Link to={`/trang-ca-nhan/${c.user?.id}`} className="shrink-0">
                        <UserAvatar user={c.user} size="h-8 w-8" decoSize="text-[10px]" showVip={false} />
                      </Link>
                      <div className="min-w-0 flex-1">
                        <div className="inline-block max-w-full rounded-2xl rounded-tl-sm bg-slate-50 px-3.5 py-2 ring-1 ring-slate-100">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <Link to={`/trang-ca-nhan/${c.user?.id}`} className="hover:underline">
                              <UserName user={c.user} className="text-xs" showTitle={false} />
                            </Link>
                            {c.user?.grade?.name && (
                              <span className="rounded-full bg-white px-1.5 py-0.5 text-[10px] font-extrabold text-slate-500">
                                {c.user.grade.name}
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 break-words text-sm font-semibold text-slate-700">{c.text}</p>
                        </div>
                        <div className="mt-1 flex flex-wrap items-center gap-3 px-1 text-[11px] font-bold text-slate-400">
                          <span>{timeAgo(c.createdAt)}</span>
                          <button
                            type="button"
                            onClick={() => handleCommentLike(c)}
                            className={cn("inline-flex items-center gap-1 hover:text-rose-500", c.liked && "text-rose-500")}
                          >
                            <Heart className={cn("h-3 w-3", c.liked && "fill-current")} />
                            Thích {c.likeCount > 0 ? `(${c.likeCount})` : ""}
                          </button>
                          <button
                            type="button"
                            onClick={() => setReplyTo({ id: c.id, fullName: c.user?.fullName || "bạn" })}
                            className="hover:text-primary"
                          >
                            Trả lời
                          </button>
                          {c.canDelete && (
                            <button type="button" onClick={() => handleDeleteComment(c)} className="hover:text-rose-600">
                              Xoá
                            </button>
                          )}
                          {String(c.user?.id) !== String(user?.id) && (
                            <button
                              type="button"
                              onClick={() => setReportTarget({ targetType: "comment", targetId: c.id, targetLabel: "bình luận" })}
                              className="hover:text-rose-500"
                            >
                              Báo cáo
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Trả lời 1 cấp */}
                    {replies.length > 0 && (
                      <div className="ml-9 space-y-2 border-l-2 border-slate-100 pl-3">
                        {replies.map((r) => (
                          <div key={r.id} className="flex items-start gap-2">
                            <Link to={`/trang-ca-nhan/${r.user?.id}`} className="shrink-0">
                              <UserAvatar user={r.user} size="h-7 w-7" decoSize="text-[9px]" showVip={false} />
                            </Link>
                            <div className="min-w-0 flex-1">
                              <div className="inline-block max-w-full rounded-2xl rounded-tl-sm bg-slate-50 px-3 py-1.5 ring-1 ring-slate-100">
                                <Link to={`/trang-ca-nhan/${r.user?.id}`} className="hover:underline">
                                  <UserName user={r.user} className="text-xs" showTitle={false} />
                                </Link>
                                <p className="mt-0.5 break-words text-xs font-semibold text-slate-700">{r.text}</p>
                              </div>
                              <div className="mt-1 flex items-center gap-3 px-1 text-[11px] font-bold text-slate-400">
                                <span>{timeAgo(r.createdAt)}</span>
                                <button
                                  type="button"
                                  onClick={() => handleCommentLike(r)}
                                  className={cn("inline-flex items-center gap-1 hover:text-rose-500", r.liked && "text-rose-500")}
                                >
                                  <Heart className={cn("h-3 w-3", r.liked && "fill-current")} />
                                  {r.likeCount > 0 ? r.likeCount : "Thích"}
                                </button>
                                {r.canDelete && (
                                  <button type="button" onClick={() => handleDeleteComment(r)} className="hover:text-rose-600">
                                    Xoá
                                  </button>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {/* Ô nhập bình luận */}
          <form onSubmit={handleCommentSubmit} className="pt-1">
            {replyTo && (
              <div className="mb-1.5 flex items-center justify-between rounded-xl bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
                <span>Đang trả lời {replyTo.fullName}</span>
                <button type="button" onClick={() => setReplyTo(null)} className="text-sky-500 hover:text-sky-800">
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}
            <div className="flex items-center gap-2">
              <UserAvatar user={user} size="h-8 w-8" decoSize="text-[10px]" showVip={false} />
              <input
                value={commentText}
                onChange={(e) => setCommentText(e.target.value)}
                maxLength={500}
                placeholder={replyTo ? `Trả lời ${replyTo.fullName}...` : "Viết lời chúc mừng hoặc bình luận..."}
                className="flex-1 rounded-full border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-slate-800 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
              />
              <button
                type="submit"
                disabled={sendingComment || !commentText.trim()}
                aria-label="Gửi bình luận"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary text-white shadow-sm transition hover:bg-primary-dark disabled:opacity-40"
              >
                <Send className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Lightbox xem ảnh lớn */}
      {lightboxUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/80 p-4 backdrop-blur-sm"
          onClick={() => setLightboxUrl("")}
        >
          <button
            type="button"
            onClick={() => setLightboxUrl("")}
            aria-label="Đóng ảnh"
            className="absolute right-4 top-4 flex h-10 w-10 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow"
          >
            <X className="h-5 w-5" />
          </button>
          <img
            src={lightboxUrl}
            alt=""
            onClick={(e) => e.stopPropagation()}
            className="max-h-[88vh] max-w-[92vw] rounded-2xl object-contain shadow-2xl"
          />
        </div>
      )}

      <ReportModal
        open={!!reportTarget}
        onClose={() => setReportTarget(null)}
        targetType={reportTarget?.targetType}
        targetId={reportTarget?.targetId}
        targetLabel={reportTarget?.targetLabel}
      />
    </article>
  );
}
