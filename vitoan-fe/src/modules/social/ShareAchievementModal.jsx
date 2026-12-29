import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Globe, Sparkles, Users, X } from "../../components/ui/icons.jsx";
import { postService } from "../../api/services";
import { useToast } from "../../context/ToastContext.jsx";
import Button from "../../components/ui/Button.jsx";
import ShareAttachmentCard, { defaultShareCaption } from "./ShareAttachmentCard.jsx";
import { cn } from "../../lib/utils";

/**
 * Hộp thoại "Khoe lên Bảng tin" 1 chạm từ trang Kết quả, Đấu trường, Đổi quà, Thành tích.
 */
export default function ShareAchievementModal({ open, onClose, attachment, onShared }) {
  const toast = useToast();
  const navigate = useNavigate();
  const [content, setContent] = useState("");
  const [visibility, setVisibility] = useState("public");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (open && attachment) {
      setContent(defaultShareCaption(attachment));
      setVisibility("public");
    }
  }, [open, attachment]);

  if (!open || !attachment) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await postService.create({
        content,
        visibility,
        attachment: { kind: attachment.kind, refId: attachment.refId },
      });
      toast.success("Đã đăng khoe lên Bảng tin lớp 1–5!");
      onShared?.(res.data);
      onClose?.();
    } catch (err) {
      toast.error(err.apiMessage || "Không đăng bài được lúc này");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-3xl bg-white p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="flex items-center gap-2 font-display text-xl font-black text-slate-800">
            <Sparkles className="h-6 w-6" /> Khoe thành tích lên Bảng tin
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <ShareAttachmentCard attachment={attachment} />

          <div>
            <label htmlFor="share-caption" className="block text-sm font-extrabold text-slate-700">
              Lời nhắn gửi các bạn (có thể sửa lại)
            </label>
            <textarea
              id="share-caption"
              rows={3}
              maxLength={1000}
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Viết vài lời chia sẻ cảm xúc của em..."
              className="mt-1.5 w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-semibold text-slate-800 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20"
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex gap-2">
              {[
                { key: "public", label: "Cộng đồng lớp 1–5", Icon: Globe },
                { key: "friends", label: "Chỉ bạn bè", Icon: Users },
              ].map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setVisibility(opt.key)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-extrabold transition",
                    visibility === opt.key
                      ? "bg-primary/15 text-primary ring-2 ring-primary/30"
                      : "bg-slate-100 text-slate-500 hover:bg-slate-200"
                  )}
                >
                  <opt.Icon className="h-3.5 w-3.5" /> {opt.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                onClose?.();
                navigate("/cong-dong");
              }}
              className="text-xs font-extrabold text-primary hover:underline"
            >
              Mở Bảng tin →
            </button>
          </div>

          <div className="flex justify-end gap-2.5 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Để sau
            </Button>
            <Button type="submit" disabled={submitting}>
              {submitting ? "Đang đăng..." : "Đăng khoe ngay"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
