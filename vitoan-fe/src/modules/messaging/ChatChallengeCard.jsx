import { Swords, Trophy } from "../../components/ui/icons.jsx";
import { cn } from "../../lib/utils";

/**
 * Thẻ mời thách đấu tương tác ngay bên trong khung chat 1–1.
 */
export default function ChatChallengeCard({
  challenge,
  opponentName,
  onAcceptLive,
  onEnterLive,
  onAcceptDuel,
  onDecline,
  onCancel,
  busy,
}) {
  if (!challenge) return null;
  const { status, live, iAmCreator, subjectName, gradeName, crossGrade, myScore, theirScore, creatorScore, result } = challenge;

  const isClosed = ["declined", "cancelled", "expired"].includes(status);

  return (
    <div
      className={cn(
        "w-72 max-w-[78vw] overflow-hidden rounded-3xl p-4 shadow-sm ring-1",
        status === "done"
          ? "bg-gradient-to-br from-amber-50 via-white to-emerald-50 ring-amber-200"
          : isClosed
          ? "bg-slate-50 ring-slate-200"
          : "bg-gradient-to-br from-violet-50 via-white to-sky-50 ring-violet-200"
      )}
    >
      <div className="flex items-center gap-2">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl bg-violet-100 text-violet-600">
          {status === "done" ? <Trophy className="h-5 w-5" /> : <Swords className="h-5 w-5" />}
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1">
            <span className="rounded-full bg-violet-600 px-2 py-0.5 text-[10px] font-extrabold uppercase text-white">
              {live ? "Đấu trực tuyến 1–1" : "Thách đấu lần lượt"}
            </span>
            {crossGrade && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-extrabold text-amber-800">
                Liên lớp
              </span>
            )}
          </div>
          <p className="mt-0.5 truncate font-display text-sm font-black text-slate-800">
            {subjectName} {gradeName ? `· Đề ${gradeName}` : ""}
          </p>
        </div>
      </div>

      {/* Trạng thái & nút tương tác */}
      <div className="mt-3">
        {status === "done" ? (
          <div className="rounded-2xl bg-white/90 px-3 py-2 text-center ring-1 ring-amber-200/80">
            <p className="font-display text-sm font-black text-slate-800">
              {result === "win" ? "🎉 Em thắng trận này!" : result === "draw" ? "🤝 Hai bạn hoà nhau!" : `${opponentName} thắng trận này`}
            </p>
            <p className="mt-0.5 text-xs font-extrabold text-slate-600">
              Tỉ số: Em {myScore ?? 0} – {theirScore ?? 0} {opponentName}
            </p>
          </div>
        ) : isClosed ? (
          <p className="rounded-xl bg-slate-200/70 px-3 py-1.5 text-center text-xs font-bold text-slate-500">
            {status === "declined"
              ? "Lời mời đã bị từ chối"
              : status === "cancelled"
              ? "Lời mời đã được huỷ"
              : "Lời mời đã hết hạn"}
          </p>
        ) : live && status === "waiting" ? (
          iAmCreator ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-violet-700">Đang chờ {opponentName} nhận lời…</span>
              <button
                type="button"
                disabled={busy}
                onClick={() => onCancel?.(challenge)}
                className="rounded-xl bg-white px-3 py-1.5 text-xs font-extrabold text-slate-600 ring-1 ring-slate-200 hover:bg-rose-50 hover:text-rose-600"
              >
                Huỷ
              </button>
            </div>
          ) : (
            <div className="flex gap-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => onAcceptLive?.(challenge)}
                className="flex-1 rounded-xl bg-violet-600 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-violet-700 disabled:opacity-50"
              >
                Nhận lời &amp; Vào đấu
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => onDecline?.(challenge)}
                className="rounded-xl bg-white px-3 py-2 text-xs font-extrabold text-slate-600 ring-1 ring-slate-200 hover:bg-rose-50 hover:text-rose-600"
              >
                Từ chối
              </button>
            </div>
          )
        ) : live && status === "accepted" ? (
          <button
            type="button"
            onClick={() => onEnterLive?.(challenge)}
            className="w-full rounded-xl bg-emerald-500 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-emerald-600"
          >
            ⚔️ Vào phòng đấu ngay!
          </button>
        ) : !live && status === "waiting" ? (
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-500">
              {iAmCreator ? "Em hãy hoàn thành lượt chơi 10 câu" : `${opponentName} đang chơi lượt đầu…`}
            </span>
            {iAmCreator && (
              <button
                type="button"
                disabled={busy}
                onClick={() => onCancel?.(challenge)}
                className="rounded-xl bg-white px-2.5 py-1 text-xs font-extrabold text-slate-500 ring-1 ring-slate-200 hover:text-rose-600"
              >
                Huỷ
              </button>
            )}
          </div>
        ) : !live && status === "open" ? (
          iAmCreator ? (
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-violet-700">
                Em đạt {creatorScore ?? 0}/10 · Chờ {opponentName} đấu
              </span>
              <button
                type="button"
                disabled={busy}
                onClick={() => onCancel?.(challenge)}
                className="rounded-xl bg-white px-2.5 py-1 text-xs font-extrabold text-slate-500 ring-1 ring-slate-200 hover:text-rose-600"
              >
                Huỷ
              </button>
            </div>
          ) : (
            <div className="space-y-2">
              <p className="text-xs font-bold text-slate-600">
                {opponentName} đã đạt {creatorScore ?? 0}/10 câu đúng! Em có dám nhận lời không?
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onAcceptDuel?.(challenge)}
                  className="flex-1 rounded-xl bg-primary py-2 text-xs font-extrabold text-white shadow-sm hover:bg-primary-dark"
                >
                  Chấp nhận đấu
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => onDecline?.(challenge)}
                  className="rounded-xl bg-white px-3 py-2 text-xs font-extrabold text-slate-600 ring-1 ring-slate-200 hover:bg-rose-50 hover:text-rose-600"
                >
                  Từ chối
                </button>
              </div>
            </div>
          )
        ) : (
          <p className="text-xs font-bold text-sky-700">Trận đấu đang diễn ra…</p>
        )}
      </div>
    </div>
  );
}
