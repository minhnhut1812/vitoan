import { useEffect, useState } from "react";
import { Swords, X } from "../../components/ui/icons.jsx";
import { gradeService, subjectService } from "../../api/services";
import { useAuth } from "../../context/AuthContext.jsx";
import Button from "../../components/ui/Button.jsx";
import { cn } from "../../lib/utils";

/**
 * Hộp thoại mời thách đấu Đấu trường ngay trong khung chat (hỗ trợ xuyên lớp 1–5).
 */
export default function ChallengeInviteModal({ open, onClose, opponent, opponentOnline, onSubmit, busy }) {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [grades, setGrades] = useState([]);
  const [subjectId, setSubjectId] = useState("");
  const [gradeId, setGradeId] = useState("");
  const [mode, setMode] = useState(opponentOnline ? "live" : "duel");

  useEffect(() => {
    if (!open) return;
    setMode(opponentOnline ? "live" : "duel");
    Promise.all([subjectService.list(), gradeService.list()])
      .then(([sRes, gRes]) => {
        const sList = sRes.data || [];
        const gList = gRes.data || [];
        setSubjects(sList);
        setGrades(gList);
        setSubjectId((prev) => prev || sList[0]?._id || "");

        // Mặc định chọn lớp thấp hơn giữa 2 bạn để công bằng khi khác lớp 1–5.
        const myG = user?.grade;
        const oppG = opponent?.grade;
        let defGrade = myG?._id || oppG?._id || gList[0]?._id || "";
        if (myG?._id && oppG?._id) {
          defGrade = (myG.order || 1) <= (oppG.order || 1) ? myG._id : oppG._id;
        }
        setGradeId(defGrade);
      })
      .catch(() => {});
  }, [open, opponent, opponentOnline, user?.grade]);

  if (!open) return null;

  const isCrossGrade =
    !!user?.grade?._id && !!opponent?.grade?._id && String(user.grade._id) !== String(opponent.grade._id);

  function handleConfirm(e) {
    e.preventDefault();
    if (!subjectId || !gradeId) return;
    onSubmit?.({ subjectId, gradeId, mode });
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
          <h2 className="flex items-center gap-2 font-display text-xl font-black text-slate-800">
            <Swords className="h-6 w-6 text-violet-600" /> Mời {opponent?.fullName} thách đấu
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleConfirm} className="mt-4 space-y-4">
          {/* Chọn chế độ */}
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Hình thức đấu</p>
            <div className="mt-2 grid grid-cols-2 gap-2">
              {[
                {
                  key: "live",
                  title: "Đấu trực tuyến 1–1",
                  desc: "Cả hai cùng vào phòng, ai bấm đúng nhanh hơn thắng!",
                },
                {
                  key: "duel",
                  title: "Đấu lần lượt",
                  desc: "Em chơi trước 10 câu, bạn rảnh vào đấu sau.",
                },
              ].map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setMode(m.key)}
                  className={cn(
                    "rounded-2xl p-3 text-left ring-2 transition",
                    mode === m.key
                      ? "bg-violet-50 ring-violet-500"
                      : "bg-slate-50 ring-transparent hover:bg-slate-100"
                  )}
                >
                  <p className="font-display text-sm font-black text-slate-800">{m.title}</p>
                  <p className="mt-0.5 text-[11px] font-semibold text-slate-500">{m.desc}</p>
                </button>
              ))}
            </div>
          </div>

          {/* Chọn môn */}
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Chọn môn</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {subjects.map((s) => (
                <button
                  key={s._id}
                  type="button"
                  onClick={() => setSubjectId(s._id)}
                  className={cn(
                    "rounded-full px-4 py-2 text-sm font-extrabold transition",
                    subjectId === s._id
                      ? "bg-primary text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {s.name}
                </button>
              ))}
            </div>
          </div>

          {/* Chọn bộ đề khối lớp 1–5 */}
          <div>
            <p className="text-xs font-extrabold uppercase tracking-wider text-slate-400">Bộ đề khối lớp (1–5)</p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {grades.map((g) => (
                <button
                  key={g._id}
                  type="button"
                  onClick={() => setGradeId(g._id)}
                  className={cn(
                    "rounded-full px-3 py-1.5 text-xs font-extrabold transition",
                    gradeId === g._id
                      ? "bg-amber-500 text-white shadow-sm"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {g.name}
                </button>
              ))}
            </div>
            {isCrossGrade && (
              <p className="mt-2 rounded-xl bg-amber-50 px-3 py-2 text-xs font-bold text-amber-800 ring-1 ring-amber-200">
                Em ({user?.grade?.name}) và {opponent?.fullName} ({opponent?.grade?.name}) khác lớp — hệ thống tự gợi ý đề lớp thấp hơn để công bằng (trận giao hữu không lệch BXH khối).
              </p>
            )}
          </div>

          <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Thôi
            </Button>
            <Button type="submit" disabled={busy || !subjectId || !gradeId}>
              <Swords className="h-4 w-4" /> {busy ? "Đang tạo..." : mode === "live" ? "Gửi lời mời trực tuyến" : "Gửi & Chơi ngay"}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
