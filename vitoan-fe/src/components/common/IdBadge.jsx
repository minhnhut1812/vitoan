import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { cn } from "../../lib/utils";

/**
 * Sao chép văn bản vào clipboard với cơ chế dự phòng tương thích cao:
 * 1. navigator.clipboard.writeText (nếu có và trong secure context)
 * 2. document.execCommand('copy') với textarea ẩn (hoạt động tốt trên HTTP, IP LAN, v.v.)
 */
export async function copyToClipboard(text) {
  if (!text) return false;
  const str = String(text).trim();

  // 1. Thử navigator.clipboard
  if (navigator?.clipboard?.writeText && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(str);
      return true;
    } catch {}
  }

  // 2. Dự phòng bằng textarea + execCommand('copy')
  try {
    const textArea = document.createElement("textarea");
    textArea.value = str;
    textArea.style.position = "fixed";
    textArea.style.top = "0";
    textArea.style.left = "0";
    textArea.style.width = "2em";
    textArea.style.height = "2em";
    textArea.style.padding = "0";
    textArea.style.border = "none";
    textArea.style.outline = "none";
    textArea.style.boxShadow = "none";
    textArea.style.background = "transparent";
    textArea.setAttribute("readonly", "");
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const successful = document.execCommand("copy");
    textArea.remove();
    if (successful) return true;
  } catch {}

  return false;
}

// Nút nhỏ "Copy ID" — chỉ hiện với Admin/Manager (hoặc always=true), để lấy ID dán vào ô "Tra cứu ID" của trang quản trị.
export default function IdBadge({ id, label = "ID", className, always = false }) {
  const { user } = useAuth();
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  if (!id || (!always && user?.role !== "Admin" && user?.role !== "Manager")) return null;

  async function copy(e) {
    e.preventDefault();
    e.stopPropagation();
    const ok = await copyToClipboard(id);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
      toast?.push?.(`Đã copy ID ${label.toLowerCase()}: ${id}`, "success");
    } else {
      window.prompt("Sao chép ID thủ công (Ctrl+C):", String(id));
    }
  }

  return (
    <button
      type="button"
      onClick={copy}
      title={`Copy ID ${label.toLowerCase()}: ${id}`}
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-md px-1.5 py-0.5 text-xs font-semibold transition active:scale-95 cursor-pointer",
        copied
          ? "bg-emerald-100 text-emerald-800 ring-1 ring-emerald-300 font-bold"
          : "bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-800",
        className
      )}
    >
      {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
      {copied ? "Đã copy" : "Copy ID"}
    </button>
  );
}

