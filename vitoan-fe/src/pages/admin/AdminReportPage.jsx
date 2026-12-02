import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { AlertTriangle, ChevronDown, ArrowUpDown, ArrowUp, ArrowDown, Search, Filter, RotateCcw } from "lucide-react";
import { adminStatsService, gradeService } from "../../api/services";
import Spinner from "../../components/ui/Spinner.jsx";
import { cn } from "../../lib/utils";
import { AdminHeader, Card, adminPageClass, inputClass } from "../../components/admin/adminUi.jsx";

function daysAgo(date) {
  if (!date) return null;
  return Math.floor((Date.now() - new Date(date).getTime()) / 86400000);
}

function lastActiveText(date) {
  const d = daysAgo(date);
  if (d === null) return "Chưa học";
  if (d <= 0) return "Hôm nay";
  return `${d} ngày trước`;
}

function StudentDetail({ id }) {
  const [data, setData] = useState(null);
  useEffect(() => {
    adminStatsService.studentReport(id).then((r) => setData(r.data)).catch(() => setData({ remarks: ["Không tải được báo cáo"], weakLessons: [], frequentWrongQuestions: [] }));
  }, [id]);
  if (!data) return <div className="py-4"><Spinner /></div>;
  return (
    <div className="grid gap-4 bg-slate-50 px-4 py-4 md:grid-cols-2">
      <div>
        <p className="text-sm font-black uppercase tracking-wide text-slate-400">Nhận xét tự động</p>
        <ul className="mt-2 space-y-1.5 text-sm text-slate-700">
          {data.remarks.map((r, i) => (
            <li key={i}>• {r}</li>
          ))}
        </ul>
        {data.totalAnswered > 0 && <p className="mt-2 text-sm text-slate-500">Đã trả lời {data.totalAnswered} câu, đúng {data.correctPercent}%.</p>}
      </div>
      <div>
        <p className="text-sm font-black uppercase tracking-wide text-slate-400">Bài học em hay sai</p>
        {data.weakLessons.length === 0 ? (
          <p className="mt-2 text-sm text-slate-500">Chưa có bài nào sai đáng kể.</p>
        ) : (
          <ul className="mt-2 space-y-1.5 text-sm">
            {data.weakLessons.map((g) => (
              <li key={g.lesson} className="flex items-center justify-between gap-3">
                <Link to={`/admin/bai-hoc/${g.lesson}/cau-hoi`} className="min-w-0 truncate font-semibold text-primary hover:underline">
                  {g.title}
                </Link>
                <span className="shrink-0 font-bold text-rose-600">
                  sai {g.wrongPercent}% ({g.wrong}/{g.total})
                </span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

export default function AdminReportPage() {
  const [grades, setGrades] = useState([]);
  const [grade, setGrade] = useState(null); // null = chưa chọn xong; mặc định Lớp 1 (khối đang triển khai)
  const [data, setData] = useState(null);
  const [open, setOpen] = useState(null);

  useEffect(() => {
    gradeService.list().then((r) => {
      setGrades(r.data);
      setGrade([...r.data].sort((a, b) => (a.order || 0) - (b.order || 0))[0]?._id || "");
    });
  }, []);

  useEffect(() => {
    if (grade === null) return;
    setData(null);
    setOpen(null);
    adminStatsService.report({ grade: grade || undefined }).then((r) => setData(r.data));
  }, [grade]);

  const [scoreFilter, setScoreFilter] = useState("all"); // 'all' | 'weak' (<50) | 'average' (50-79) | 'good' (>=80) | 'none'
  const [sortOrder, setSortOrder] = useState("default"); // 'default' | 'asc' | 'desc'
  const [activityFilter, setActivityFilter] = useState("all"); // 'all' | 'active' | 'inactive'
  const [searchQuery, setSearchQuery] = useState("");

  const students = data?.students || [];
  const active = students.filter((s) => daysAgo(s.lastActiveAt) !== null && daysAgo(s.lastActiveAt) <= 7).length;
  const inactive = students.filter((s) => daysAgo(s.lastActiveAt) === null || daysAgo(s.lastActiveAt) > 7).length;

  const filteredStudents = useMemo(() => {
    let list = [...students];

    // 0. Lọc theo tình trạng học (Học 7 ngày / Cần nhắc nhở)
    if (activityFilter === "active") {
      list = list.filter((s) => daysAgo(s.lastActiveAt) !== null && daysAgo(s.lastActiveAt) <= 7);
    } else if (activityFilter === "inactive") {
      list = list.filter((s) => daysAgo(s.lastActiveAt) === null || daysAgo(s.lastActiveAt) > 7);
    }

    // 1. Tìm theo tên hoặc username
    if (searchQuery.trim()) {
      const q = searchQuery.trim().toLowerCase();
      list = list.filter(
        (s) =>
          s.fullName?.toLowerCase().includes(q) ||
          s.username?.toLowerCase().includes(q)
      );
    }

    // 2. Lọc theo khoảng % câu đúng
    if (scoreFilter === "weak") {
      list = list.filter((s) => s.avgPercent !== null && s.avgPercent < 50);
    } else if (scoreFilter === "average") {
      list = list.filter((s) => s.avgPercent !== null && s.avgPercent >= 50 && s.avgPercent < 80);
    } else if (scoreFilter === "good") {
      list = list.filter((s) => s.avgPercent !== null && s.avgPercent >= 80);
    } else if (scoreFilter === "none") {
      list = list.filter((s) => s.avgPercent === null);
    }

    // 3. Sắp xếp % câu đúng
    if (sortOrder === "asc") {
      list.sort((a, b) => {
        if (a.avgPercent === null) return 1;
        if (b.avgPercent === null) return -1;
        return a.avgPercent - b.avgPercent;
      });
    } else if (sortOrder === "desc") {
      list.sort((a, b) => {
        if (a.avgPercent === null) return 1;
        if (b.avgPercent === null) return -1;
        return b.avgPercent - a.avgPercent;
      });
    }

    return list;
  }, [students, activityFilter, scoreFilter, sortOrder, searchQuery]);

  return (
    <div className={adminPageClass}>
      <AdminHeader
        className="mb-0"
        title="Báo cáo học tập"
        subtitle="Ai đang học đều, ai cần nhắc nhở, và những bài học cả lớp hay làm sai. Tài khoản thử nghiệm không được tính."
      />

      <div className="mt-5 flex flex-wrap gap-2">
        {[{ _id: "", name: "Tất cả lớp" }, ...grades].map((g) => (
          <button key={g._id} type="button" onClick={() => setGrade(g._id)} className={cn("pill", grade === g._id && "pill-active")}>
            {g.name}
          </button>
        ))}
      </div>

      <Card className="mt-4 bg-sky-50/60 p-4 ring-sky-100">
        <p className="font-display font-black text-sky-800">Cách đọc báo cáo</p>
        <ul className="mt-1.5 space-y-1 text-sm text-slate-600">
          <li>• <b>Số lượt làm bài</b>: số lần học sinh nộp bài luyện tập; phần “… bài kiểm tra” là số lần nộp bài kiểm tra (chủ đề, giữa kỳ, cuối kỳ).</li>
          <li>• <b>% câu đúng TB</b>: tổng số câu đúng chia tổng số câu đã làm (gộp luyện tập và kiểm tra), không phải điểm trung bình các lượt.</li>
          <li>• <b>Bài đã đạt</b>: số bài học đạt từ 80% ở bài luyện tập trở lên nên được đánh dấu “Đã học”.</li>
          <li>• <b>Học lần cuối</b>: lần gần nhất có nộp bài; quá 7 ngày hoặc chưa học bị tính là “cần nhắc nhở”.</li>
          <li>• Bấm vào một học sinh để xem nhận xét tự động và các bài/câu em hay sai, nhóm theo bài học.</li>
        </ul>
      </Card>

      {!data ? (
        <div className="mt-10 flex justify-center"><Spinner /></div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-3 gap-3">
            {[
              { id: "all", label: "Tất cả học sinh", value: students.length, tone: "text-slate-800", ring: "ring-2 ring-primary bg-primary/5 border-primary/30" },
              { id: "active", label: "Học trong 7 ngày qua", value: active, tone: "text-emerald-600", ring: "ring-2 ring-emerald-500 bg-emerald-50/70 border-emerald-300" },
              { id: "inactive", label: "Cần nhắc nhở", value: inactive, tone: "text-amber-600", ring: "ring-2 ring-amber-500 bg-amber-50/80 border-amber-400" },
            ].map((x) => {
              const isSelected = activityFilter === x.id;
              return (
                <button
                  key={x.id}
                  type="button"
                  onClick={() => {
                    const next = activityFilter === x.id && x.id !== "all" ? "all" : x.id;
                    setActivityFilter(next);
                  }}
                  className={cn(
                    "group relative rounded-2xl border bg-white p-4 text-center transition-all hover:shadow-elevation-2 active:scale-[0.98]",
                    isSelected ? x.ring : "border-slate-200/80 hover:border-slate-300 shadow-elevation-1"
                  )}
                  title={`Bấm để ${isSelected ? "bỏ lọc" : "xem danh sách " + x.label}`}
                >
                  <p className={cn("font-display text-3xl font-black transition-transform group-hover:scale-105", x.tone)}>
                    {x.value}
                  </p>
                  <p className="mt-1 text-sm font-semibold text-slate-600">{x.label}</p>
                  <span
                    className={cn(
                      "mt-1.5 inline-block rounded-full px-2 py-0.5 text-[11px] font-bold transition",
                      isSelected ? "bg-white text-slate-800 shadow-sm ring-1 ring-black/5" : "text-slate-400 group-hover:text-primary"
                    )}
                  >
                    {isSelected ? "● Đang lọc danh sách này" : "Bấm để lọc danh sách →"}
                  </span>
                </button>
              );
            })}
          </div>

          <Card className="mt-5 p-5">
            <h2 className="flex items-center gap-2 font-display text-lg font-black text-slate-800">
              <AlertTriangle className="h-5 w-5 text-amber-500" /> Bài học cả lớp hay sai
            </h2>
            {data.weakLessons.length === 0 ? (
              <p className="mt-2 text-sm text-slate-500">Chưa đủ dữ liệu (cần ít nhất 20 câu đã làm ở một bài) hoặc chưa có bài nào sai nhiều.</p>
            ) : (
              <ul className="mt-3 space-y-2">
                {data.weakLessons.map((l) => (
                  <li key={l.lesson} className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                    <Link to={`/admin/bai-hoc/${l.lesson}/cau-hoi`} className="font-bold text-primary hover:underline">
                      {l.title}
                    </Link>
                    <span className="text-slate-400">{l.context}</span>
                    <span className="ml-auto font-bold text-rose-600">
                      sai {l.wrongPercent}% · {l.students} em · {l.answered} câu
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-xs text-slate-400">Gợi ý: bài sai nhiều có thể do đáp án nhập nhầm, câu hỏi mơ hồ hoặc phần lý thuyết chưa đủ rõ — mở bài để xem lại.</p>
          </Card>

          {/* Thanh công cụ lọc % câu đúng, tìm kiếm & sắp xếp */}
          <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-white p-3.5 shadow-elevation-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative min-w-[220px]">
                <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  className={cn(inputClass, "py-1.5 pl-9 text-sm")}
                  placeholder="Tìm học sinh, @username..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {/* Lọc theo khoảng % câu đúng */}
              <div className="flex items-center gap-1.5">
                <Filter className="h-4 w-4 text-slate-400" />
                <select
                  className={cn(inputClass, "w-auto py-1.5 text-sm font-semibold text-slate-700")}
                  value={scoreFilter}
                  onChange={(e) => setScoreFilter(e.target.value)}
                >
                  <option value="all">Mọi mức % đúng</option>
                  <option value="weak">Dưới 50% (Học sinh yếu)</option>
                  <option value="average">50% - 79% (Trung bình - Khá)</option>
                  <option value="good">Từ 80% trở lên (Đạt chuẩn / Giỏi)</option>
                  <option value="none">Chưa làm bài nào</option>
                </select>
              </div>

              {/* Sắp xếp theo % câu đúng */}
              <div className="flex items-center gap-1.5">
                <ArrowUpDown className="h-4 w-4 text-slate-400" />
                <select
                  className={cn(inputClass, "w-auto py-1.5 text-sm font-semibold text-slate-700")}
                  value={sortOrder}
                  onChange={(e) => setSortOrder(e.target.value)}
                >
                  <option value="default">Mặc định (Học gần nhất)</option>
                  <option value="asc">% Đúng tăng dần (Thấp → Cao ↑)</option>
                  <option value="desc">% Đúng giảm dần (Cao → Thấp ↓)</option>
                </select>
              </div>

              {(activityFilter !== "all" || scoreFilter !== "all" || sortOrder !== "default" || searchQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setActivityFilter("all");
                    setScoreFilter("all");
                    setSortOrder("default");
                    setSearchQuery("");
                  }}
                  className="flex items-center gap-1 rounded-xl px-2.5 py-1.5 text-xs font-bold text-slate-500 hover:bg-slate-100 hover:text-slate-800"
                  title="Đặt lại bộ lọc"
                >
                  <RotateCcw className="h-3.5 w-3.5" /> Đặt lại
                </button>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
              {activityFilter === "inactive" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-amber-800">
                  ⚠️ Cần nhắc nhở ({inactive} em)
                  <button type="button" onClick={() => setActivityFilter("all")} className="ml-0.5 font-black text-amber-700 hover:text-amber-950" title="Bỏ lọc">×</button>
                </span>
              )}
              {activityFilter === "active" && (
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-0.5 text-emerald-800">
                  ✓ Học trong 7 ngày ({active} em)
                  <button type="button" onClick={() => setActivityFilter("all")} className="ml-0.5 font-black text-emerald-700 hover:text-emerald-950" title="Bỏ lọc">×</button>
                </span>
              )}
              <span className="text-slate-400">
                Hiển thị <span className="font-extrabold text-primary">{filteredStudents.length}</span> / {students.length} em
              </span>
            </div>
          </div>

          <Card className="mt-3 overflow-clip">
            <div className="hidden grid-cols-[minmax(0,2fr)_80px_80px_100px_100px_120px_32px] gap-3 border-b border-slate-100 px-4 py-3 text-xs font-black uppercase tracking-wide text-slate-400 md:grid">
              <span>Học sinh</span>
              <span>Lớp</span>
              <span>Số lượt làm bài</span>
              <button
                type="button"
                onClick={() => {
                  if (sortOrder === "default") setSortOrder("desc");
                  else if (sortOrder === "desc") setSortOrder("asc");
                  else setSortOrder("default");
                }}
                className="flex items-center gap-1 text-left uppercase tracking-wide transition hover:text-primary"
                title="Bấm để đổi chiều sắp xếp: Cao → Thấp hoặc Thấp → Cao"
              >
                <span>% câu đúng TB</span>
                {sortOrder === "desc" && <ArrowDown className="h-3.5 w-3.5 text-primary" />}
                {sortOrder === "asc" && <ArrowUp className="h-3.5 w-3.5 text-primary" />}
                {sortOrder === "default" && <ArrowUpDown className="h-3 w-3 opacity-40" />}
              </button>
              <span>Bài đã đạt</span>
              <span>Học lần cuối</span>
              <span />
            </div>

            {filteredStudents.length === 0 && (
              <div className="p-8 text-center">
                <p className="text-sm font-semibold text-slate-500">Không tìm thấy học sinh nào phù hợp với bộ lọc.</p>
                {(activityFilter !== "all" || scoreFilter !== "all" || sortOrder !== "default" || searchQuery) && (
                  <button
                    type="button"
                    onClick={() => {
                      setActivityFilter("all");
                      setScoreFilter("all");
                      setSortOrder("default");
                      setSearchQuery("");
                    }}
                    className="mt-2 inline-flex items-center gap-1 text-xs font-bold text-primary hover:underline"
                  >
                    <RotateCcw className="h-3.5 w-3.5" /> Xóa bộ lọc để xem tất cả
                  </button>
                )}
              </div>
            )}

            {filteredStudents.map((s) => {
              const idle = daysAgo(s.lastActiveAt) === null || daysAgo(s.lastActiveAt) > 7;
              return (
                <div key={s.id} className="border-b border-slate-100 last:border-0">
                  <button
                    type="button"
                    onClick={() => setOpen(open === s.id ? null : s.id)}
                    className="grid w-full grid-cols-2 items-center gap-x-3 gap-y-1 px-4 py-3 text-left text-sm hover:bg-slate-50 md:grid-cols-[minmax(0,2fr)_80px_80px_100px_100px_120px_32px]"
                  >
                    <span className="col-span-2 min-w-0 md:col-span-1">
                      <span className="block truncate font-bold text-slate-800">{s.fullName}</span>
                      <span className="block truncate text-xs text-slate-400">@{s.username}</span>
                    </span>
                    <span className="text-slate-600">{s.grade || "—"}</span>
                    <span className="text-slate-600">{s.attempts} lượt{s.testAttempts > 0 && ` · ${s.testAttempts} bài kiểm tra`}</span>
                    <span className={cn("font-bold", s.avgPercent === null ? "text-slate-300" : s.avgPercent >= 80 ? "text-emerald-600" : s.avgPercent >= 50 ? "text-amber-600" : "text-rose-600")}>
                      {s.avgPercent === null ? "—" : `${s.avgPercent}%`}
                    </span>
                    <span className="text-slate-600">{s.lessonsPassed} bài</span>
                    <span className={cn("font-semibold", idle ? "text-amber-600" : "text-slate-600")}>{lastActiveText(s.lastActiveAt)}</span>
                    <ChevronDown className={cn("hidden h-4 w-4 text-slate-400 transition md:block", open === s.id && "rotate-180")} />
                  </button>
                  {open === s.id && <StudentDetail id={s.id} />}
                </div>
              );
            })}
          </Card>
        </>
      )}
    </div>
  );
}
