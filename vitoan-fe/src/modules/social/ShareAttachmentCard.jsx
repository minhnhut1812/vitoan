import { Img3D } from "../../lib/icons3d.jsx";
import { cn } from "../../lib/utils";

const BADGE_ICON = {
  lessons_completed: "books",
  perfect_score: "hundred",
  streak: "fire",
  points_reached: "medal",
};

const REWARD_ICON = {
  frame: "picture",
  avatar: "smile",
  title: "goldMedal",
  name_color: "palette",
  vip: "crown",
  other: "gift",
};

export function defaultShareCaption(attachment) {
  if (!attachment?.kind || !attachment?.snapshot) return "";
  const s = attachment.snapshot;
  if (attachment.kind === "attempt") {
    return `Mình vừa hoàn thành "${s.title}" đạt ${s.score}/${s.total} câu đúng (${s.percent}%)! Cùng luyện tập nhé!`;
  }
  if (attachment.kind === "test_attempt") {
    return `Mình vừa làm xong bài kiểm tra "${s.title}" được ${s.score}/${s.total} câu đúng (${s.percent}%)!`;
  }
  if (attachment.kind === "arena_challenge") {
    if (s.result === "win") {
      return `Mình vừa thắng trận Đấu trường môn ${s.subjectName} với tỉ số ${s.myScore} – ${s.theirScore} trước ${s.opponentName}!`;
    }
    if (s.result === "draw") {
      return `Trận Đấu trường môn ${s.subjectName} cực căng với ${s.opponentName} — hoà ${s.myScore} – ${s.theirScore}!`;
    }
    return `Vừa có một trận Đấu trường môn ${s.subjectName} rất vui với ${s.opponentName} (${s.myScore} – ${s.theirScore})!`;
  }
  if (attachment.kind === "arena_run") {
    return `Mình vừa đạt ${s.score}/${s.total} câu đúng ở Đấu trường môn ${s.subjectName}! Ai muốn thi đấu không?`;
  }
  if (attachment.kind === "reward") {
    return `Mình vừa đổi được món quà "${s.name}" cực xịn trong cửa hàng ViToan!`;
  }
  if (attachment.kind === "badge") {
    return `Mình vừa mở khoá huy hiệu "${s.name}"! Cố gắng mỗi ngày nhé các bạn!`;
  }
  if (attachment.kind === "farm_milestone") {
    return `Nông trại ViToan của mình đã đạt Cấp ${s.level} với ${s.unlockedSlots} chậu cây và ${s.petsCount || 0} thú cưng! Ghé thăm vườn mình nhé!`;
  }
  return "";
}

export default function ShareAttachmentCard({ attachment, compact = false }) {
  if (!attachment?.kind || !attachment?.snapshot) return null;
  const { kind, snapshot: s } = attachment;

  if (kind === "attempt" || kind === "test_attempt") {
    const isTest = kind === "test_attempt";
    const pct = Number(s.percent) || (s.total ? Math.round((s.score / s.total) * 100) : 0);
    const stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0;
    return (
      <div
        className={cn(
          "overflow-hidden rounded-2xl bg-gradient-to-br ring-1",
          isTest ? "from-violet-50 via-white to-sky-50 ring-violet-200" : "from-sky-50 via-white to-emerald-50 ring-sky-200",
          compact ? "p-3" : "p-4"
        )}
      >
        <div className="flex items-center gap-3.5">
          <span
            className={cn(
              "flex shrink-0 items-center justify-center rounded-2xl shadow-sm",
              isTest ? "bg-violet-100" : "bg-sky-100",
              compact ? "h-12 w-12" : "h-14 w-14"
            )}
          >
            <Img3D name={isTest ? "clipboard" : "openBook"} className={compact ? "h-8 w-8" : "h-9 w-9"} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span
                className={cn(
                  "rounded-full px-2 py-0.5 text-[11px] font-extrabold uppercase tracking-wide",
                  isTest ? "bg-violet-600 text-white" : "bg-primary text-white"
                )}
              >
                {isTest ? "Kết quả kiểm tra" : "Kết quả luyện tập"}
              </span>
              {s.subjectName && <span className="text-xs font-bold text-slate-500">{s.subjectName}</span>}
              {s.gradeName && <span className="text-xs font-bold text-slate-400">· {s.gradeName}</span>}
            </div>
            <p className="mt-1 line-clamp-1 font-display text-base font-black text-slate-800">{s.title}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-extrabold">
              <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-700">
                Đúng {s.score}/{s.total} ({pct}%)
              </span>
              {stars > 0 && (
                <span className="text-amber-500" aria-label={`${stars} sao`}>
                  {"★".repeat(stars)}
                  <span className="text-slate-200">{"★".repeat(3 - stars)}</span>
                </span>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (kind === "arena_challenge" || kind === "arena_run") {
    const isDuel = kind === "arena_challenge";
    const badgeCls = !isDuel
      ? "bg-indigo-600 text-white"
      : s.result === "win"
      ? "bg-amber-500 text-white"
      : s.result === "draw"
      ? "bg-sky-500 text-white"
      : "bg-slate-600 text-white";
    const badgeLabel = !isDuel
      ? "Đấu trường luyện tập"
      : s.result === "win"
      ? "Chiến thắng Đấu trường"
      : s.result === "draw"
      ? "Hoà Đấu trường"
      : "Trận Đấu trường";

    return (
      <div
        className={cn(
          "overflow-hidden rounded-2xl bg-gradient-to-br from-amber-50 via-white to-rose-50 ring-1 ring-amber-200",
          compact ? "p-3" : "p-4"
        )}
      >
        <div className="flex items-center gap-3.5">
          <span
            className={cn(
              "flex shrink-0 items-center justify-center rounded-2xl bg-amber-100 shadow-sm",
              compact ? "h-12 w-12" : "h-14 w-14"
            )}
          >
            <Img3D name={isDuel && s.result === "win" ? "trophy" : "sword"} className={compact ? "h-8 w-8" : "h-9 w-9"} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide", badgeCls)}>
                {badgeLabel}
              </span>
              {s.subjectName && <span className="text-xs font-bold text-slate-500">{s.subjectName}</span>}
              {s.live && <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-extrabold text-rose-600">Trực tuyến</span>}
            </div>
            {isDuel ? (
              <p className="mt-1 font-display text-base font-black text-slate-800">
                Tỉ số {s.myScore} – {s.theirScore} <span className="font-bold text-slate-500">với {s.opponentName}</span>
              </p>
            ) : (
              <p className="mt-1 font-display text-base font-black text-slate-800">
                Đạt {s.score}/{s.total} câu đúng
              </p>
            )}
            <div className="mt-1 flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
              {s.maxCombo >= 3 && <span className="rounded-full bg-orange-100 px-2 py-0.5 text-orange-700">🔥 Chuỗi {s.maxCombo} câu đúng</span>}
              {s.gradeName && <span>{s.gradeName}</span>}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (kind === "reward") {
    const iconName = REWARD_ICON[s.rewardType] || "gift";
    return (
      <div
        className={cn(
          "overflow-hidden rounded-2xl bg-gradient-to-br from-pink-50 via-white to-fuchsia-50 ring-1 ring-pink-200",
          compact ? "p-3" : "p-4"
        )}
      >
        <div className="flex items-center gap-3.5">
          <span
            className={cn(
              "flex shrink-0 items-center justify-center rounded-2xl bg-pink-100 shadow-sm",
              compact ? "h-12 w-12" : "h-14 w-14"
            )}
          >
            <Img3D name={iconName} className={compact ? "h-8 w-8" : "h-9 w-9"} />
          </span>
          <div className="min-w-0 flex-1">
            <span className="rounded-full bg-pink-500 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white">
              Quà tặng mới đổi
            </span>
            <p className="mt-1 line-clamp-1 font-display text-base font-black text-slate-800">{s.name}</p>
            <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs font-bold text-slate-500">
              {s.pointsSpent > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-sky-100 px-2 py-0.5 text-sky-700">
                  <Img3D name="gem" className="h-3.5 w-3.5" /> {s.pointsSpent} điểm
                </span>
              )}
              {s.description && <span className="line-clamp-1">{s.description}</span>}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (kind === "badge") {
    const iconName = BADGE_ICON[s.conditionType] || "medal";
    return (
      <div
        className={cn(
          "overflow-hidden rounded-2xl bg-gradient-to-br from-amber-50 via-yellow-50/40 to-white ring-1 ring-amber-200",
          compact ? "p-3" : "p-4"
        )}
      >
        <div className="flex items-center gap-3.5">
          <span
            className={cn(
              "flex shrink-0 items-center justify-center rounded-2xl bg-amber-100 shadow-sm",
              compact ? "h-12 w-12" : "h-14 w-14"
            )}
          >
            <Img3D name={iconName} className={compact ? "h-8 w-8" : "h-9 w-9"} />
          </span>
          <div className="min-w-0 flex-1">
            <span className="rounded-full bg-amber-500 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white">
              Huy hiệu vừa đạt
            </span>
            <p className="mt-1 line-clamp-1 font-display text-base font-black text-slate-800">{s.name}</p>
            {s.description && <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-slate-500">{s.description}</p>}
          </div>
        </div>
      </div>
    );
  }

  if (kind === "farm_milestone") {
    return (
      <div
        className={cn(
          "overflow-hidden rounded-2xl bg-gradient-to-br from-emerald-50 via-lime-50/70 to-amber-50 ring-1 ring-emerald-200",
          compact ? "p-3" : "p-4"
        )}
      >
        <div className="flex items-center gap-3.5">
          <span
            className={cn(
              "flex shrink-0 items-center justify-center rounded-2xl bg-emerald-100 shadow-sm",
              compact ? "h-12 w-12" : "h-14 w-14"
            )}
          >
            <Img3D name="seedling" className={compact ? "h-8 w-8" : "h-9 w-9"} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="rounded-full bg-emerald-600 px-2.5 py-0.5 text-[11px] font-extrabold uppercase tracking-wide text-white">
                Nông trại Học tập ViToan
              </span>
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-black text-amber-800">
                ⭐ Cấp {s.level || 1}
              </span>
            </div>
            <p className="mt-1 font-display text-base font-black text-emerald-950">
              {s.unlockedSlots || 5} chậu cây · {s.totalHarvests || 0} vụ thu hoạch · {s.petsCount || 0} thú cưng
            </p>
            {(s.petNames || []).length > 0 && (
              <p className="mt-0.5 text-xs font-bold text-emerald-700">
                🐾 Đàn Pet: {s.petNames.join(", ")}
              </p>
            )}
          </div>
        </div>
      </div>
    );
  }

  return null;
}
