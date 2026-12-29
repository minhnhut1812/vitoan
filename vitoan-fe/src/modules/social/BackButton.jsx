import { useNavigate } from "react-router-dom";
import { ArrowLeft } from "../../components/ui/icons.jsx";
import { cn } from "../../lib/utils";

/**
 * Nút lùi thống nhất cho các trang Giao lưu (Trang cá nhân, Bạn bè, Bảng tin…).
 * Nếu có lịch sử trước đó thì quay lại trang trước, ngược lại đi tới fallbackTo.
 */
export default function BackButton({ fallbackTo = "/", label = "Quay lại", className }) {
  const navigate = useNavigate();

  function handleBack() {
    if (window.history.state && typeof window.history.state.idx === "number" && window.history.state.idx > 0) {
      navigate(-1);
    } else {
      navigate(fallbackTo);
    }
  }

  return (
    <button
      type="button"
      onClick={handleBack}
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full bg-white/90 px-3.5 py-1.5 text-sm font-extrabold text-slate-600 shadow-elevation-1 ring-1 ring-slate-200/70 transition hover:bg-white hover:text-primary active:scale-[0.96]",
        className
      )}
    >
      <ArrowLeft className="h-4 w-4 shrink-0" />
      <span>{label}</span>
    </button>
  );
}
