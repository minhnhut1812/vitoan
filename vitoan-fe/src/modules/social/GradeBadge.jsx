import { GraduationCap } from "../../components/ui/icons.jsx";
import { timeAgo } from "../notifications/NoticeItem.jsx";
import { cn } from "../../lib/utils";

const GRADE_PILL = [
  "bg-emerald-50 text-emerald-700 ring-emerald-200",
  "bg-sky-50 text-sky-700 ring-sky-200",
  "bg-amber-50 text-amber-700 ring-amber-200",
  "bg-violet-50 text-violet-700 ring-violet-200",
  "bg-pink-50 text-pink-700 ring-pink-200",
];

export function GradeBadge({ grade, className }) {
  if (!grade?.name) return null;
  const idx = Math.max(0, (Number(grade.order) || 1) - 1) % GRADE_PILL.length;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-extrabold ring-1",
        GRADE_PILL[idx],
        className
      )}
    >
      <GraduationCap className="h-3.5 w-3.5 shrink-0" />
      {grade.name}
    </span>
  );
}

export function OnlineStatus({ online, lastActiveAt, compact = false }) {
  if (online) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-600">
        <span className="h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-200" />
        Đang trực tuyến
      </span>
    );
  }
  if (compact) return null;
  return (
    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-400">
      <span className="h-2 w-2 rounded-full bg-slate-300" />
      {lastActiveAt ? `Hoạt động ${timeAgo(lastActiveAt)}` : "Ngoại tuyến"}
    </span>
  );
}
