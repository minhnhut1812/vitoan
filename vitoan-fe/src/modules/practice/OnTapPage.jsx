import { useEffect, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { BookOpen, RotateCcw } from "../../components/ui/icons.jsx";
import { reviewSessionService, subjectService } from "../../api/services";
import { useAuth } from "../../context/AuthContext.jsx";
import Spinner from "../../components/ui/Spinner.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import { Img3D } from "../../lib/icons3d.jsx";
import LoadError from "../../components/ui/LoadError.jsx";

const SUBJECT_STYLES = {
  toan: { bg: "from-sky-100 via-blue-50 to-indigo-100", icons: ["abacus", "numbers"], sub: "Số, hình, đo lường", btn: "from-sky-400 to-blue-500" },
  "tieng-viet": { bg: "from-amber-100 via-orange-50 to-pink-100", icons: ["openBook", "letters"], sub: "Chính tả, từ và câu, đọc hiểu", btn: "from-amber-400 to-orange-500" },
};

export default function OnTapPage() {
  const { user } = useAuth();
  const [subjects, setSubjects] = useState([]);
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadFail, setLoadFail] = useState("");

  useEffect(() => {
    Promise.all([
      subjectService.list(),
      reviewSessionService.summary().catch(() => ({ data: { due: 0, bySubject: [] } })),
    ])
      .then(([subRes, revRes]) => {
        setSubjects(subRes.data || []);
        setSummary(revRes.data || { due: 0, bySubject: [] });
        setLoading(false);
      })
      .catch((err) => setLoadFail(err.apiMessage || "Không thể tải dữ liệu"));
  }, []);

  if (loadFail) return <LoadError message={loadFail} />;

  if (!user?.grade) {
    return <Navigate to="/chon-lop" replace />;
  }

  if (loading) {
    return (
      <div className="flex min-h-[70vh] items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const dueBySubject = new Map((summary?.bySubject || []).map((s) => [String(s.subject), s.count]));
  const totalDue = summary?.totalAll ?? summary?.due ?? 0;

  return (
    <div className="page">
      <PageHeader
        icon={BookOpen}
        tone="green"
        title={`Ôn tập — ${user.grade.name}`}
        subtitle="Chọn môn học để ôn lại câu sai với bộ câu hỏi tương tự mới"
      />

      <div className="mt-6 grid grid-cols-1 gap-6 sm:grid-cols-2">
        {subjects.map((subject) => {
          const style = SUBJECT_STYLES[subject.slug] || { bg: "from-green-100 to-lime-100", icons: ["books"], sub: "", btn: "from-primary to-sky-500" };
          const subjectDue = dueBySubject.get(String(subject._id)) || 0;
          return (
            <Link
              key={subject._id}
              to={`/on-lai-cau-sai?mon=${subject._id}`}
              className={`group relative flex items-center gap-5 overflow-clip rounded-[1.5rem] bg-gradient-to-br p-6 shadow-elevation-2 transition hover:-translate-y-1 ${style.bg}`}
            >
              <span aria-hidden className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/50 blur-2xl" />
              <div className="relative flex shrink-0 items-end">
                <Img3D name={style.icons[0]} className="h-20 w-20 transition duration-300 group-hover:-rotate-6 group-hover:scale-110" />
                {style.icons[1] && <Img3D name={style.icons[1]} className="-ml-6 h-12 w-12 transition duration-300 group-hover:rotate-6" />}
              </div>
              <span className="relative flex min-w-0 flex-1 flex-col items-start">
                <span className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-2xl font-black text-[#0b2340]">{subject.name}</span>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-extrabold ${subjectDue > 0 ? "bg-violet-600 text-white" : "bg-white/80 text-emerald-700"}`}>
                    {subjectDue > 0 ? `${subjectDue} câu cần ôn` : "Chưa có câu sai"}
                  </span>
                </span>
                {style.sub && <span className="mt-0.5 font-semibold text-slate-600">{style.sub}</span>}
                <span className={`mt-3 rounded-full bg-gradient-to-r px-5 py-2 font-black text-white shadow-md ${style.btn}`}>
                  Ôn lại câu sai →
                </span>
              </span>
            </Link>
          );
        })}
      </div>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[1.5rem] bg-white p-5 shadow-elevation-1">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-600">
            <RotateCcw className="h-6 w-6" />
          </span>
          <div>
            <p className="font-display text-lg font-black text-[#0b2340]">Ôn tổng hợp tất cả các môn</p>
            <p className="text-sm font-semibold text-slate-500">
              {totalDue > 0
                ? `Em đang có ${totalDue} câu cần ôn lại — hệ thống sẽ tạo câu hỏi tương tự mới cho mỗi lượt.`
                : "Em chưa có câu sai nào cần ôn. Làm thêm bài luyện tập hoặc kiểm tra nhé!"}
            </p>
          </div>
        </div>
        <Link
          to="/on-lai-cau-sai"
          className="rounded-full bg-violet-600 px-6 py-2.5 font-black text-white shadow-[0_4px_0_0_#5b21b6] transition hover:-translate-y-0.5 active:translate-y-0.5"
        >
          Vào Ôn lại câu sai →
        </Link>
      </div>
    </div>
  );
}
