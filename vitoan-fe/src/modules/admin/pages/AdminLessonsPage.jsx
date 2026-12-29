import { useEffect, useState, useRef } from "react";
import { useSearchParams } from "react-router-dom";
import { X } from "lucide-react";
import { gradeService, subjectService, lessonService, chapterService } from "../../../api/services";
import Button from "../../../components/ui/Button.jsx";
import Spinner from "../../../components/ui/Spinner.jsx";
import { AdminPage, Card, inputClass } from "../components/adminUi.jsx";
import { cn } from "../../../lib/utils";
import { useDialog } from "../../../context/DialogContext.jsx";
import ExcelButtons from "../components/ExcelButtons.jsx";
import { cellStr, readRows, saveSheet, stamp } from "../../../lib/excelIO";
import { Tabs, CHAPTER_LABEL, LESSON_LABEL, prefixOf, isLessonMissing } from "../components/lessonShared.jsx";
import LessonPanel from "../components/LessonPanel.jsx";
import ChapterPanel from "../components/ChapterPanel.jsx";

// Cột tệp Excel bài học (cột "readonly" là mã/thông tin tham khảo — đừng sửa).
const LESSON_COLUMNS = [
  { header: "Mã bài (đừng sửa; để trống = thêm bài mới)", width: 26, readonly: true },
  { header: "Học kỳ (1/2)", width: 10 },
  { header: "Chủ đề", width: 38 },
  { header: "Tên bài học", width: 40 },
  { header: "Mô tả ngắn", width: 36 },
  { header: "Thứ tự", width: 8 },
  { header: "Hiện cho học sinh (có/không)", width: 14 },
  { header: "Cho khách học thử (có/không)", width: 14 },
  { header: "Số câu ngẫu nhiên mỗi lượt luyện tập (0 = tất cả)", width: 18 },
  { header: "Lý thuyết", width: 60 },
  { header: "Ví dụ (mỗi dòng một ví dụ)", width: 40 },
  { header: "Link video", width: 36 },
  { header: "Số câu hỏi (chỉ để xem)", width: 12, readonly: true },
];
const yesNo = (v) => (v ? "có" : "không");

async function renumber(list, update, label) {
  await Promise.all(
    list.map((item, i) => {
      const patch = {};
      if (item.order !== i + 1) patch.order = i + 1;
      if (label.re.test(item.title)) {
        const title = prefixOf(label, i + 1) + item.title.replace(label.re, "");
        if (title !== item.title) patch.title = title;
      }
      return Object.keys(patch).length ? update(item._id, patch) : null;
    })
  );
}

// Đổi chỗ phần tử i với i+dir rồi đánh số lại.
async function moveItem(list, index, dir, update, label) {
  const target = index + dir;
  if (target < 0 || target >= list.length) return;
  const next = [...list];
  [next[index], next[target]] = [next[target], next[index]];
  await renumber(next, update, label);
}

// Di chuyển phần tử từ vị trí fromIndex sang toIndex rồi đánh số lại.
async function reorderItem(list, fromIndex, toIndex, update, label) {
  if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) return;
  const next = [...list];
  const [removed] = next.splice(fromIndex, 1);
  next.splice(toIndex, 0, removed);
  await renumber(next, update, label);
}

// Danh sách chủ đề theo thứ tự thật: học kỳ 1 trước, học kỳ 2 sau.
const sortChapters = (list) => [...list].sort((a, b) => (a.semester || 1) - (b.semester || 1) || a.order - b.order);

export default function AdminLessonsPage() {
  const dialog = useDialog();
  const [searchParams, setSearchParams] = useSearchParams();
  const [grades, setGrades] = useState([]);
  const [subjects, setSubjects] = useState([]);
  const [chapters, setChapters] = useState([]);
  const [lessons, setLessons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadingLessons, setLoadingLessons] = useState(false);
  const [chapterForm, setChapterForm] = useState(null);
  const [lessonForm, setLessonForm] = useState(null);
  const [onlyMissing, setOnlyMissing] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const isDraggingRef = useRef(false);
  const [dragChapterInfo, setDragChapterInfo] = useState(null);
  const [dragOverChapterId, setDragOverChapterId] = useState(null);
  const [dragLessonInfo, setDragLessonInfo] = useState(null);
  const [dragOverLessonId, setDragOverLessonId] = useState(null);
  const [jumpOrderModal, setJumpOrderModal] = useState(null);
  const [jumpTargetOrder, setJumpTargetOrder] = useState("");

  useEffect(() => {
    if (jumpOrderModal) {
      setJumpTargetOrder(String(jumpOrderModal.currentIndex + 1));
    }
  }, [jumpOrderModal]);

  const subjectId = searchParams.get("mon") || subjects[0]?._id || "";
  const gradeId = searchParams.get("lop") || grades[0]?._id || "";
  const chapterId = searchParams.get("chu-de") || "";
  const highlightLessonId = searchParams.get("bai") || "";
  const activeChapter = chapters.find((c) => c._id === chapterId) || null;
  const subject = subjects.find((s) => s._id === subjectId);
  const grade = grades.find((g) => g._id === gradeId);

  async function setParams(next, { replace = true } = {}) {
    const merged = { mon: subjectId, lop: gradeId, "chu-de": chapterId, ...next };
    Object.keys(merged).forEach((k) => !merged[k] && delete merged[k]);
    setSearchParams(merged, { replace });
  }

  useEffect(() => {
    Promise.all([gradeService.list(), subjectService.list()]).then(([gradesRes, subjectsRes]) => {
      setGrades(gradesRes.data);
      setSubjects(subjectsRes.data);
      setLoading(false);
    });
  }, []);

  async function loadChapters() {
    if (!subjectId || !gradeId) return;
    const res = await chapterService.list({ subject: subjectId, grade: gradeId });
    setChapters(res.data);
  }

  async function loadLessons() {
    if (!chapterId) {
      setLessons([]);
      return;
    }
    setLoadingLessons(true);
    const res = await lessonService.list({ chapter: chapterId, withCounts: 1 });
    setLessons(res.data);
    setLoadingLessons(false);
  }

  useEffect(() => {
    loadChapters();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subjectId, gradeId]);

  useEffect(() => {
    loadLessons();
    setLessonForm(null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapterId]);

  useEffect(() => {
    if (!chapterId && chapters.length > 0) setParams({ "chu-de": chapters[0]._id }, { replace: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [chapters, chapterId]);

  async function run(fn) {
    setBusy(true);
    setError("");
    try {
      await fn();
    } catch (err) {
      setError(err.apiMessage || "Có lỗi xảy ra");
    } finally {
      setBusy(false);
    }
  }

  async function saveChapter(e) {
    e.preventDefault();
    run(async () => {
      const payload = { title: chapterForm.title.trim(), semester: chapterForm.semester, subject: subjectId, grade: gradeId };
      if (chapterForm._id) await chapterService.update(chapterForm._id, payload);
      else {
        const res = await chapterService.create({ ...payload, order: chapters.length + 1 });
        setParams({ "chu-de": res.data._id });
      }
      setChapterForm(null);
      await loadChapters();
    });
  }

  async function deleteChapter(chapter) {
    if (chapter.lessonCount > 0) {
      dialog.alert(`Chủ đề "${chapter.title}" còn ${chapter.lessonCount} bài học. Hãy xoá hoặc chuyển các bài học sang chủ đề khác trước.`);
      return;
    }
    if (!(await dialog.confirm({ message: `Xoá chủ đề "${chapter.title}"?`, danger: true, confirmText: "Xoá" }))) return;
    run(async () => {
      await chapterService.remove(chapter._id);
      setParams({ "chu-de": "" }, { replace: true });
      await renumber(sortChapters(chapters).filter((c) => c._id !== chapter._id), chapterService.update, CHAPTER_LABEL);
      await loadChapters();
    });
  }

  // Đánh số toàn môn/lớp (HK1 rồi HK2) để thứ tự không bị trộn giữa hai học kỳ.
  async function moveChapter(list, index, dir) {
    run(async () => {
      const all = sortChapters(chapters);
      await moveItem(all, all.findIndex((c) => c._id === list[index]._id), dir, chapterService.update, CHAPTER_LABEL);
      await loadChapters();
    });
  }

  async function reorderChapter(list, fromIndex, toIndex) {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= list.length || toIndex >= list.length) return;
    run(async () => {
      const all = sortChapters(chapters);
      const allFrom = all.findIndex((c) => c._id === list[fromIndex]._id);
      const allTo = all.findIndex((c) => c._id === list[toIndex]._id);
      if (allFrom === -1 || allTo === -1) return;
      await reorderItem(all, allFrom, allTo, chapterService.update, CHAPTER_LABEL);
      await loadChapters();
    });
  }

  async function saveLesson(e) {
    e.preventDefault();
    run(async () => {
      const targetChapter = lessonForm.chapter || chapterId;
      const payload = {
        title: lessonForm.title.trim(),
        description: lessonForm.description,
        isPublished: lessonForm.isPublished,
        isTrial: lessonForm.isTrial,
        randomQuestionCount: Math.max(0, Number(lessonForm.randomQuestionCount) || 0),
        subject: subjectId,
        grade: gradeId,
        chapter: targetChapter,
      };
      if (lessonForm._id) {
        // Chuyển sang chủ đề khác → đưa xuống cuối chủ đề mới.
        if (targetChapter !== chapterId) payload.order = 9999;
        await lessonService.update(lessonForm._id, payload);
      } else {
        await lessonService.create({ ...payload, order: lessons.length + 1 });
      }
      setLessonForm(null);
      await Promise.all([loadLessons(), loadChapters()]);
    });
  }

  async function deleteLesson(lesson) {
    if (!(await dialog.confirm({ message: `Xoá bài học "${lesson.title}"? Toàn bộ ${lesson.questionCount} câu hỏi của bài học cũng bị xoá.`, danger: true, confirmText: "Xoá" }))) return;
    run(async () => {
      await lessonService.remove(lesson._id);
      await renumber(lessons.filter((l) => l._id !== lesson._id), lessonService.update, LESSON_LABEL);
      await Promise.all([loadLessons(), loadChapters()]);
    });
  }

  async function exportLessons() {
    const res = await lessonService.exportRows({ subject: subjectId, grade: gradeId });
    const rows = res.data.map((l) => [l._id, l.semester, l.chapter, l.title, l.description, l.order, yesNo(l.isPublished), yesNo(l.isTrial), l.randomQuestionCount, l.content, (l.examples || []).join("\n"), l.videoUrl, l.questionCount]);
    await saveSheet(`bai-hoc-${subject?.name || "mon"}-${grade?.name || "lop"}-${stamp()}.xlsx`, LESSON_COLUMNS, rows);
  }

  async function importLessonsFile(file) {
    const parsed = await readRows(file);
    if (!parsed.length) throw new Error("Tệp không có dòng nào.");
    const rows = parsed.map(({ cells: c, row }) => ({
      row,
      _id: cellStr(c[0]),
      semester: cellStr(c[1]),
      chapter: cellStr(c[2]),
      title: cellStr(c[3]),
      description: cellStr(c[4]),
      order: cellStr(c[5]),
      isPublished: cellStr(c[6]),
      isTrial: cellStr(c[7]),
      randomQuestionCount: cellStr(c[8]),
      content: c[9] === null || c[9] === undefined ? "" : String(c[9]),
      examples: cellStr(c[10]).split(/\r?\n/),
      videoUrl: cellStr(c[11]),
    }));
    const res = await lessonService.importRows({ subject: subjectId, grade: gradeId, rows });
    return res.data;
  }

  function moveLesson(index, dir) {
    run(async () => {
      await moveItem(lessons, index, dir, lessonService.update, LESSON_LABEL);
      await loadLessons();
    });
  }

  function reorderLesson(fromIndex, toIndex) {
    if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0 || fromIndex >= lessons.length || toIndex >= lessons.length) return;
    run(async () => {
      await reorderItem(lessons, fromIndex, toIndex, lessonService.update, LESSON_LABEL);
      await loadLessons();
    });
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Spinner />
      </div>
    );
  }

  const shownLessons = onlyMissing ? lessons.filter(isLessonMissing) : lessons;
  const missingCount = lessons.filter(isLessonMissing).length;

  return (
    <AdminPage
      title="Bài học & chủ đề"
      subtitle="Chọn Môn → Lớp → Chủ đề, rồi bấm vào một bài học để soạn lý thuyết, video, câu hỏi và bài luyện tập."
      actions={
        <ExcelButtons
          onExport={exportLessons}
          onImport={importLessonsFile}
          onDone={() => Promise.all([loadChapters(), loadLessons()])}
          importHint={`Nhập bài học cho ${subject?.name || ""} ${grade?.name || ""}: dòng có mã chỉ cập nhật nếu đã sửa, dòng không có mã là bài mới`}
        />
      }
    >
      <Card className="space-y-2.5 p-4">
        <div className="flex flex-wrap items-center gap-3">
          <span className="w-12 shrink-0 font-bold text-slate-400">Môn</span>
          <Tabs items={subjects} value={subjectId} onChange={(id) => setParams({ mon: id, "chu-de": "" })} getLabel={(s) => s.name} />
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <span className="w-12 shrink-0 font-bold text-slate-400">Lớp</span>
          <Tabs items={grades} value={gradeId} onChange={(id) => setParams({ lop: id, "chu-de": "" })} getLabel={(g) => g.name} />
        </div>
      </Card>

      {error && <p className="mt-3 rounded-xl bg-red-50 px-4 py-2.5 font-semibold text-red-600">{error}</p>}

      <div className="mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[360px_minmax(0,1fr)]">
        {/* ── Chủ đề ── */}
        <ChapterPanel
          busy={busy}
          chapterForm={chapterForm}
          chapterId={chapterId}
          chapters={chapters}
          deleteChapter={deleteChapter}
          dragChapterInfo={dragChapterInfo}
          dragOverChapterId={dragOverChapterId}
          grade={grade}
          isDraggingRef={isDraggingRef}
          moveChapter={moveChapter}
          reorderChapter={reorderChapter}
          saveChapter={saveChapter}
          setChapterForm={setChapterForm}
          setDragChapterInfo={setDragChapterInfo}
          setDragOverChapterId={setDragOverChapterId}
          setJumpOrderModal={setJumpOrderModal}
          setParams={setParams}
          subject={subject}
        />

        {/* ── Bài học ── */}
        <LessonPanel
          activeChapter={activeChapter}
          busy={busy}
          chapterId={chapterId}
          chapters={chapters}
          deleteLesson={deleteLesson}
          dragLessonInfo={dragLessonInfo}
          dragOverLessonId={dragOverLessonId}
          grade={grade}
          highlightLessonId={highlightLessonId}
          isDraggingRef={isDraggingRef}
          lessonForm={lessonForm}
          lessons={lessons}
          loadingLessons={loadingLessons}
          missingCount={missingCount}
          moveLesson={moveLesson}
          onlyMissing={onlyMissing}
          reorderLesson={reorderLesson}
          saveLesson={saveLesson}
          setDragLessonInfo={setDragLessonInfo}
          setDragOverLessonId={setDragOverLessonId}
          setJumpOrderModal={setJumpOrderModal}
          setLessonForm={setLessonForm}
          setOnlyMissing={setOnlyMissing}
          shownLessons={shownLessons}
          subject={subject}
        />
      </div>
      {jumpOrderModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-sm"
          onClick={() => setJumpOrderModal(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white p-5 shadow-2xl ring-1 ring-slate-200 animate-in fade-in zoom-in-95 duration-150"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="font-display text-lg font-bold text-slate-800">
                Đổi vị trí {jumpOrderModal.type === "chapter" ? "chủ đề" : "bài học"}
              </h3>
              <button
                type="button"
                onClick={() => setJumpOrderModal(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault();
                const target = Number(jumpTargetOrder);
                if (target >= 1 && target <= jumpOrderModal.max) {
                  const targetIdx = target - 1;
                  if (targetIdx !== jumpOrderModal.currentIndex) {
                    if (jumpOrderModal.type === "chapter") {
                      reorderChapter(jumpOrderModal.list, jumpOrderModal.currentIndex, targetIdx);
                    } else {
                      reorderLesson(jumpOrderModal.currentIndex, targetIdx);
                    }
                  }
                  setJumpOrderModal(null);
                }
              }}
              className="mt-4 space-y-4"
            >
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-400">
                  {jumpOrderModal.type === "chapter" ? "Chủ đề" : "Bài học"} đang chọn
                </p>
                <p className="mt-1 font-bold text-slate-700 line-clamp-2">{jumpOrderModal.title}</p>
                <p className="mt-1 text-sm text-slate-500">
                  Vị trí hiện tại: <span className="font-bold text-primary">{jumpOrderModal.currentIndex + 1}</span> / {jumpOrderModal.max}
                </p>
              </div>

              <div>
                <label className="block text-sm font-bold text-slate-700">
                  Nhập vị trí mới (1 – {jumpOrderModal.max}):
                </label>
                <div className="mt-1.5 flex items-center gap-2">
                  <input
                    type="number"
                    min={1}
                    max={jumpOrderModal.max}
                    value={jumpTargetOrder}
                    onChange={(e) => setJumpTargetOrder(e.target.value)}
                    className={cn(inputClass, "w-28 text-center text-lg font-bold")}
                    autoFocus
                    onFocus={(e) => e.target.select()}
                  />
                  <span className="text-sm text-slate-400">
                    (1: đầu tiên, {jumpOrderModal.max}: cuối cùng)
                  </span>
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <Button type="button" variant="outline" onClick={() => setJumpOrderModal(null)}>
                  Huỷ
                </Button>
                <Button
                  type="submit"
                  disabled={
                    busy ||
                    !jumpTargetOrder ||
                    Number(jumpTargetOrder) < 1 ||
                    Number(jumpTargetOrder) > jumpOrderModal.max
                  }
                >
                  Chuyển vị trí
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminPage>
  );
}
