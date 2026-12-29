import { useState } from "react";
import { Flag, X } from "../../components/ui/icons.jsx";
import { reportService } from "../../api/services";
import { useToast } from "../../context/ToastContext.jsx";
import Button from "../../components/ui/Button.jsx";
import { cn } from "../../lib/utils";

const REASONS = [
  { key: "inappropriate_language", label: "Ngôn từ chưa lịch sự / thô tục" },
  { key: "bullying", label: "Trêu chọc hoặc bắt nạt bạn bè" },
  { key: "unsafe_content", label: "Nội dung chưa phù hợp lứa tuổi lớp 1–5" },
  { key: "personal_info", label: "Chia sẻ số điện thoại / thông tin riêng tư" },
  { key: "spam", label: "Đăng lặp / làm phiền" },
  { key: "other", label: "Lý do khác" },
];

export default function ReportModal({ open, onClose, targetType, targetId, targetLabel = "nội dung này" }) {
  const toast = useToast();
  const [reason, setReason] = useState("inappropriate_language");
  const [detail, setDetail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  if (!open || !targetType || !targetId) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await reportService.create({ targetType, targetId, reason, detail });
      toast.success(res.message || "Đã gửi báo cáo tới thầy/cô quản trị!");
      setDetail("");
      onClose?.();
    } catch (err) {
      toast.error(err.apiMessage || "Không gửi được báo cáo lúc này");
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
        className="w-full max-w-md rounded-3xl bg-white p-5 shadow-2xl sm:p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="flex items-center gap-2 font-display text-lg font-black text-slate-800">
            <Flag className="h-5 w-5 text-rose-500" /> Báo cáo {targetLabel}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <p className="mt-1 text-xs font-semibold text-slate-500">
          Thầy/cô quản trị sẽ kiểm tra để giữ môi trường học tập lớp 1–5 luôn thân thiện và an toàn.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 space-y-3">
          <div className="space-y-1.5">
            {REASONS.map((r) => (
              <button
                key={r.key}
                type="button"
                onClick={() => setReason(r.key)}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-2xl px-3.5 py-2.5 text-left text-xs font-extrabold ring-1 transition",
                  reason === r.key
                    ? "bg-rose-50 text-rose-700 ring-rose-300"
                    : "bg-slate-50 text-slate-600 ring-slate-200/70 hover:bg-slate-100"
                )}
              >
                <span
                  className={cn(
                    "h-3.5 w-3.5 shrink-0 rounded-full border-2",
                    reason === r.key ? "border-rose-500 bg-rose-500" : "border-slate-300"
                  )}
                />
                {r.label}
              </button>
            ))}
          </div>

          <textarea
            rows={2}
            maxLength={400}
            value={detail}
            onChange={(e) => setDetail(e.target.value)}
            placeholder="Mô tả thêm nếu em muốn (không bắt buộc)..."
            className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-800 focus:border-primary focus:bg-white focus:outline-none"
          />

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
            <Button type="button" variant="outline" onClick={onClose}>
              Huỷ
            </Button>
            <Button type="submit" disabled={submitting} className="bg-rose-500 hover:bg-rose-600">
              {submitting ? "Đang gửi..." : "Gửi báo cáo"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
