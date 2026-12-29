import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import useLockScroll from "../../lib/useLockScroll.js";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import {
  RotateCcw,
  Gem,
  Volume2,
  ChevronLeft,
  Sparkles,
  ThumbsUp,
  ThumbsDown,
  Ear,
  Lightbulb,
  BookOpen,
} from "../../components/ui/icons.jsx";
import { reviewSessionService, subjectService } from "../../api/services";
import { useAuth } from "../../context/AuthContext.jsx";
import Spinner from "../../components/ui/Spinner.jsx";
import Button from "../../components/ui/Button.jsx";
import PageHeader from "../../components/ui/PageHeader.jsx";
import OwlMascot from "../../components/illustrations/OwlMascot.jsx";
import FillBlankPrompt from "./FillBlankPrompt.jsx";
import QuestionImage, { ChoiceImage } from "./QuestionImage.jsx";
import QuestionStage, { choiceGridClass, hasChoiceImages } from "./QuestionStage.jsx";
import { playCorrectSound, playWrongSound } from "../../lib/sound.js";
import { speak, speakQuestionText, speakQuestionAndChoices, stopSpeaking, FILL_TYPES } from "../../lib/speech.js";
import { cn } from "../../lib/utils";

const LETTERS = ["A", "B", "C", "D", "E", "F"];
const DRILL_COUNTS = [3, 5, 10];
const TWO_COL = "grid grid-cols-[minmax(0,1fr)] gap-5 lg:grid-cols-[minmax(0,1fr)_380px]";

const TYPE_LABEL = {
  multiple_choice: "Trắc nghiệm",
  true_false: "Đúng / Sai",
  fill_blank: "Điền khuyết",
  listen_choice: "Nghe & chọn",
  listen_fill: "Nghe & điền",
};

export default function ReviewMistakesPage() {
  const { refreshUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const activeSubject = searchParams.get("mon") || "";
  const [subjects, setSubjects] = useState([]);
  const [summary, setSummary] = useState(null); // { due, totalAll, byLesson, bySubject }

  // Màn hình xem danh sách câu sai cũ của 1 bài trước khi chọn ôn 3 / 5 / 10 câu tương tự
  const [lessonDetail, setLessonDetail] = useState(null); // { lesson, mistakes }
  const [lessonLoading, setLessonLoading] = useState(false);
  const [revealedOld, setRevealedOld] = useState({}); // questionId -> boolean
  const [quickCount, setQuickCount] = useState(5);

  // Phiên làm bài câu hỏi tương tự
  const [questions, setQuestions] = useState(null); // null = chưa bắt đầu
  const [lastSessionArgs, setLastSessionArgs] = useState(null);
  const [idx, setIdx] = useState(0);
  const [value, setValue] = useState("");
  const [feedback, setFeedback] = useState(null);
  const [marks, setMarks] = useState([]);
  const [stats, setStats] = useState({ right: 0, mastered: 0, points: 0 });
  const [hints, setHints] = useState({}); // variantId -> hint text
  const [hintLoading, setHintLoading] = useState(false);
  const [hintError, setHintError] = useState("");
  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState("");
  const [error, setError] = useState("");
  const [finished, setFinished] = useState(false);

  const inActiveQuiz = !!questions && !finished && questions.length > 0;
  useLockScroll(inActiveQuiz);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [questions, finished, idx, lessonDetail]);

  useEffect(() => {
    stopSpeaking();
    setHintError("");
  }, [idx, questions, finished]);

  useEffect(() => {
    subjectService.list().then((r) => setSubjects(r.data || [])).catch(() => {});
  }, []);

  const due = summary?.due ?? null;
  const loadSummary = useCallback(
    () =>
      reviewSessionService
        .summary(activeSubject || undefined)
        .then((r) => setSummary(r.data))
        .catch(() => setSummary({ due: 0, totalAll: 0, byLesson: [], bySubject: [] })),
    [activeSubject]
  );

  useEffect(() => {
    loadSummary();
    return () => stopSpeaking();
  }, [loadSummary]);

  const openLessonMistakes = useCallback(async (lessonId) => {
    setLessonLoading(true);
    setError("");
    setRevealedOld({});
    try {
      const res = await reviewSessionService.lessonMistakes(lessonId);
      setLessonDetail(res.data);
    } catch (e) {
      setError(e.apiMessage || "Không tải được danh sách câu sai của bài này");
    } finally {
      setLessonLoading(false);
    }
  }, []);

  function selectSubject(subjectId) {
    const next = new URLSearchParams(searchParams);
    if (subjectId) next.set("mon", subjectId);
    else next.delete("mon");
    setSearchParams(next, { replace: true });
    setLessonDetail(null);
    setError("");
  }

  async function start(opts = {}) {
    const payload = typeof opts === "string" ? { lesson: opts } : { ...opts };
    if (!payload.sourceQuestion && !payload.lesson && activeSubject) {
      payload.subject = activeSubject;
    }
    const labelCount = payload.count || quickCount;
    setBusy(true);
    setBusyLabel(`Đang tạo ${labelCount} câu hỏi tương tự đa dạng...`);
    setError("");
    try {
      const res = await reviewSessionService.session(payload);
      if (!res.data.questions.length) {
        await loadSummary();
        if (lessonDetail?.lesson?._id) await openLessonMistakes(lessonDetail.lesson._id);
        return;
      }
      setLastSessionArgs(payload);
      setQuestions(res.data.questions);
      setIdx(0);
      setValue("");
      setFeedback(null);
      setMarks([]);
      setHints({});
      setHintError("");
      setFinished(false);
      setStats({ right: 0, mastered: 0, points: 0 });
    } catch (e) {
      setError(e.apiMessage || "Chưa tạo được câu hỏi ôn tập");
    } finally {
      setBusy(false);
      setBusyLabel("");
    }
  }

  // Đến từ nút "Ôn lại" ở trang Thống kê: mở danh sách câu sai cũ của bài đó.
  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const lesson = location.state?.lesson;
    if (!lesson) return;
    navigate(`${location.pathname}${location.search}`, { replace: true, state: null });
    openLessonMistakes(lesson);
  }, [location.state, location.pathname, location.search, navigate, openLessonMistakes]);

  const q = questions?.[idx];
  const isFill = q && FILL_TYPES.includes(q.type);
  const currentHint = q?.variantId ? hints[q.variantId] : "";

  async function handleGetHint() {
    if (!q?.variantId || hints[q.variantId] || hintLoading) return;
    setHintError("");
    setHintLoading(true);
    try {
      const res = await reviewSessionService.hint(q.variantId);
      setHints((h) => ({ ...h, [q.variantId]: res.data.hint }));
    } catch (e) {
      setHintError(e.apiMessage || "Chưa lấy được gợi ý AI lúc này, thử lại nhé.");
    } finally {
      setHintLoading(false);
    }
  }

  async function submit(choiceIdx) {
    if (!q || feedback || busy) return;
    const base = {
      question: q._id,
      variantId: q.variantId,
      subject: activeSubject || undefined,
    };
    const payload = isFill ? { ...base, textAnswer: value.trim() } : { ...base, selectedIndex: choiceIdx };
    if (isFill && !payload.textAnswer) return;
    setBusy(true);
    try {
      const res = (await reviewSessionService.answer(payload)).data;
      setFeedback({ ...res, picked: choiceIdx });
      setMarks((m) => [...m, res.correct]);
      (res.correct ? playCorrectSound : playWrongSound)();
      setStats((s) => ({
        right: s.right + (res.correct ? 1 : 0),
        mastered: s.mastered + (res.mastered ? 1 : 0),
        points: s.points + res.pointsEarned,
      }));
      setSummary((s) => ({ ...(s || { byLesson: [], bySubject: [] }), due: res.totalDue }));
    } catch (e) {
      setError(e.apiMessage || "Không chấm được câu này");
    } finally {
      setBusy(false);
    }
  }

  function next() {
    stopSpeaking();
    if (idx + 1 >= questions.length) {
      setFinished(true);
      loadSummary();
      if (lessonDetail?.lesson?._id) {
        reviewSessionService.lessonMistakes(lessonDetail.lesson._id).then((r) => setLessonDetail(r.data)).catch(() => {});
      }
      refreshUser?.().catch?.(() => {});
      return;
    }
    setIdx(idx + 1);
    setValue("");
    setFeedback(null);
  }

  function exitQuiz() {
    stopSpeaking();
    setQuestions(null);
    setFeedback(null);
    setFinished(false);
    loadSummary();
    if (lessonDetail?.lesson?._id) {
      reviewSessionService.lessonMistakes(lessonDetail.lesson._id).then((r) => setLessonDetail(r.data)).catch(() => {});
    }
  }

  // Cột phải khi vừa ôn xong
  const sidebar = (
    <aside className="space-y-5">
      <section className="rounded-[1.25rem] bg-white p-6 shadow-elevation-1">
        <h2 className="font-display text-xl font-black text-[#0b2340]">Lượt ôn này</h2>
        <div className="mt-3 grid grid-cols-5 gap-2">
          {(questions || []).map((_, i) => (
            <span
              key={i}
              className={cn(
                "flex h-10 items-center justify-center rounded-xl font-display text-base font-black",
                marks[i] === true ? "bg-emerald-500 text-white" : marks[i] === false ? "bg-rose-400 text-white" : "bg-slate-100 text-slate-400"
              )}
            >
              {i + 1}
            </span>
          ))}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-emerald-50 px-2 py-2.5">
            <p className="font-display text-2xl font-black text-emerald-600">{stats.right}</p>
            <p className="text-xs font-bold text-slate-500">câu đúng</p>
          </div>
          <div className="rounded-2xl bg-violet-50 px-2 py-2.5">
            <p className="font-display text-2xl font-black text-violet-600">{stats.mastered}</p>
            <p className="text-xs font-bold text-slate-500">đã nhớ chắc</p>
          </div>
          <div className="rounded-2xl bg-sky-50 px-2 py-2.5">
            <p className="flex items-center justify-center gap-1 font-display text-2xl font-black text-sky-600">
              <Gem className="h-5 w-5" />+{stats.points}
            </p>
            <p className="text-xs font-bold text-slate-500">điểm</p>
          </div>
        </div>
        {due !== null && <p className="mt-4 text-center text-sm font-semibold text-slate-500">Còn <b className="text-slate-700">{due}</b> câu cần ôn</p>}
      </section>
    </aside>
  );

  // ===== Kết thúc một lượt ôn =====
  if (finished) {
    return (
      <div className="page">
        <div className={TWO_COL}>
          <section className="rounded-[1.5rem] bg-white p-8 text-center shadow-elevation-2 sm:p-10">
            <OwlMascot className="mx-auto h-32 w-32" />
            <p className="mt-3 font-display text-4xl font-black text-slate-800">Ôn xong rồi!</p>
            <p className="mt-2 text-lg font-semibold text-slate-500">
              Đúng {stats.right}/{questions.length} câu tương tự · đã nhớ chắc <b className="text-primary">{stats.mastered}</b> câu
            </p>
            {stats.points > 0 && (
              <p className="mx-auto mt-4 flex w-fit items-center gap-1.5 rounded-full bg-sky-50 px-5 py-2 text-lg font-bold text-sky-700">
                <Gem className="h-6 w-6" /> +{stats.points} điểm thưởng
              </p>
            )}
            <p className="mt-4 text-slate-500">
              {due > 0 ? `Còn ${due} câu cần ôn — mỗi lượt sẽ tạo bộ câu hỏi tương tự mới nhé!` : "Em đã ôn hết các câu hay sai. Giỏi quá!"}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              {lessonDetail && (
                <Button onClick={exitQuiz} variant="outline" className="rounded-full px-7 py-3 text-base">
                  <ChevronLeft className="h-5 w-5" /> Về câu sai của bài
                </Button>
              )}
              {due > 0 && (
                <Button
                  onClick={() => start({ ...(lastSessionArgs || {}), sourceQuestion: undefined, count: quickCount, diverseTypes: true })}
                  disabled={busy}
                  className="rounded-full px-8 py-3 text-base"
                >
                  <RotateCcw className="h-5 w-5" /> {busy ? "Đang tạo câu mới..." : `Ôn tiếp (${due} câu)`}
                </Button>
              )}
              <Button to="/" variant="outline" className="rounded-full px-7 py-3 text-base">Về trang chủ</Button>
            </div>
          </section>
          {sidebar}
        </div>
      </div>
    );
  }

  // ===== Đang ôn — Portal ra document.body (z-50) để không bị SiteHeader che khuất =====
  if (inActiveQuiz && q) {
    const choiceImgs = hasChoiceImages(q);
    const hasChoices = !isFill && Array.isArray(q.choices) && q.choices.length > 0;

    const quizOverlay = (
      <div className="fixed inset-0 z-50 flex h-dvh flex-col overflow-hidden bg-gradient-to-b from-violet-50 via-sky-50/70 to-indigo-50">
        {/* Thanh đầu trang đồng bộ với Luyện tập */}
        <div className="shrink-0 bg-gradient-to-r from-violet-500 via-indigo-500 to-sky-500 px-4 py-2.5 shadow-[0_8px_24px_-12px_rgba(99,102,241,0.75)]">
          <div className="mx-auto grid max-w-[92rem] grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 lg:px-8">
            <button
              type="button"
              onClick={exitQuiz}
              title="Dừng ôn"
              className="flex h-10 items-center gap-1.5 rounded-full bg-white/15 px-3 font-bold text-white transition hover:bg-white/25"
            >
              <ChevronLeft className="h-5 w-5" />
              <span className="hidden text-sm sm:inline">Dừng ôn</span>
            </button>

            <div className="min-w-0 text-center text-white">
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2.5 py-0.5 text-xs font-extrabold">
                  <Sparkles className="h-3.5 w-3.5" /> Câu hỏi tương tự
                </span>
                <span className="rounded-full bg-amber-300/95 px-2.5 py-0.5 text-xs font-black text-amber-950">
                  {TYPE_LABEL[q.type] || "Trắc nghiệm"}
                </span>
              </div>
              {q.lessonTitle && <p className="mt-0.5 truncate font-display text-base font-black sm:text-lg">{q.lessonTitle}</p>}
            </div>

            <div className="flex items-center gap-2">
              {stats.points > 0 && (
                <span className="flex h-9 items-center gap-1 rounded-full bg-amber-400 px-3 text-sm font-black text-white shadow">
                  <Gem className="h-4 w-4" /> +{stats.points}
                </span>
              )}
              <span className="flex h-9 items-center rounded-full bg-white px-3.5 font-display text-sm font-black text-indigo-700 shadow-sm">
                {idx + 1}/{questions.length}
              </span>
            </div>
          </div>
        </div>

        {/* Nội dung chính */}
        <div className="mx-auto flex min-h-0 w-full max-w-[92rem] flex-1 flex-col px-3 pb-4 pt-3 sm:px-6 lg:px-8">
          {/* Thanh tiến độ */}
          <div className="mb-3 flex shrink-0 items-center gap-1.5 rounded-2xl bg-white/90 px-3 py-2 shadow-elevation-1">
            {questions.map((_, i) => (
              <span
                key={i}
                className={cn(
                  "h-2.5 flex-1 rounded-full transition-all",
                  marks[i] === true
                    ? "bg-emerald-500"
                    : marks[i] === false
                    ? "bg-rose-400"
                    : i === idx
                    ? "bg-violet-500"
                    : "bg-slate-200"
                )}
              />
            ))}
          </div>

          {/* Thẻ câu hỏi + Nút Cú Gợi ý AI nổi góc phải */}
          <div className="relative mt-2 flex min-h-0 flex-1 flex-col">
            <button
              type="button"
              onClick={handleGetHint}
              disabled={hintLoading}
              aria-label={hintLoading ? "AI đang nghĩ gợi ý..." : "Xin gợi ý từ AI"}
              title="Gợi ý AI"
              className="absolute -right-2 -top-5 z-20 flex h-14 w-14 items-center justify-center rounded-full bg-violet-100 shadow-elevation-2 ring-4 ring-white transition hover:bg-violet-200 disabled:opacity-70 sm:-right-4"
            >
              <OwlMascot className="h-12 w-12" animated shake={hintLoading} />
              <span className="absolute -bottom-2 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-violet-600 px-2 py-0.5 text-xs font-black leading-none text-white shadow">
                Gợi ý
              </span>
            </button>

            <section className="flex min-h-0 flex-1 flex-col overflow-y-auto rounded-3xl bg-white p-4 shadow-elevation-2 sm:p-6">
              {/* Thanh công cụ đọc câu hỏi & đáp án */}
              <div className="flex shrink-0 flex-wrap items-center justify-between gap-2 pr-14">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg font-black text-slate-800">Câu hỏi số {idx + 1}</span>
                  <button
                    type="button"
                    onClick={() => speakQuestionText(q.audioText || q.text)}
                    aria-label="Đọc câu hỏi"
                    title="Đọc câu hỏi"
                    className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-600 transition hover:bg-primary/10 hover:text-primary"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                  {hasChoices && (
                    <button
                      type="button"
                      onClick={() => speakQuestionAndChoices(q)}
                      aria-label="Đọc câu hỏi và các đáp án"
                      title="Đọc câu hỏi và các đáp án"
                      className="flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-extrabold text-sky-700 transition hover:bg-sky-100"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Đọc câu &amp; đáp án
                    </button>
                  )}
                </div>
                <span className="text-xs font-bold text-slate-400">Đúng {stats.right}/{marks.length}</span>
              </div>

              {/* Hộp gợi ý AI + Nút đọc gợi ý AI */}
              {(currentHint || hintError) && (
                <div className="mt-3 flex shrink-0 items-start gap-2.5 rounded-2xl bg-violet-50 px-4 py-3 text-sm font-semibold text-violet-800 ring-1 ring-violet-200 sm:text-base">
                  <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-violet-600" />
                  <p className="min-w-0 flex-1">{currentHint || hintError}</p>
                  {currentHint && (
                    <button
                      type="button"
                      onClick={() => speak(currentHint)}
                      aria-label="Đọc gợi ý AI"
                      title="Đọc gợi ý AI"
                      className="flex shrink-0 items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-extrabold text-violet-700 shadow-sm ring-1 ring-violet-200 transition hover:bg-violet-100"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Đọc gợi ý
                    </button>
                  )}
                </div>
              )}

              {/* Nội dung câu hỏi & các lựa chọn */}
              <div className="mt-4 flex min-h-0 flex-1 flex-col">
                <QuestionStage
                  className="justify-start pt-2 sm:pt-4"
                  imageUrl={q.imageUrl}
                  hasChoiceImages={choiceImgs}
                  prompt={
                    <>
                      {!isFill && <p className="whitespace-pre-line text-xl font-bold leading-snug text-slate-800 sm:text-3xl">{q.text}</p>}
                      {(q.type === "listen_choice" || q.type === "listen_fill") && (
                        <button
                          type="button"
                          onClick={() => speakQuestionText(q.audioText || q.text)}
                          className="mt-3 inline-flex items-center gap-2 rounded-full bg-sky-100 px-5 py-2 font-display text-base font-black text-sky-700 transition hover:bg-sky-200"
                        >
                          <Ear className="h-5 w-5" /> Nghe câu hỏi
                        </button>
                      )}
                      {isFill && (
                        <>
                          <FillBlankPrompt text={q.text} value={value} onChange={setValue} disabled={!!feedback} />
                          {!feedback && (
                            <Button onClick={() => submit()} disabled={!value.trim() || busy} className="mt-5 rounded-full px-8">
                              Kiểm tra
                            </Button>
                          )}
                        </>
                      )}
                    </>
                  }
                  choices={
                    isFill ? null : q.type === "true_false" ? (
                      <div className="grid grid-cols-2 gap-3">
                        {q.choices.map((c, i) => {
                          const isTrueOpt = /^đúng$/i.test(String(c || "").trim());
                          const right = feedback && i === feedback.correctIndex;
                          const wrong = feedback && feedback.picked === i && !feedback.correct;
                          return (
                            <div key={i} className="relative">
                              <button
                                type="button"
                                disabled={!!feedback || busy}
                                onClick={() => submit(i)}
                                className={cn(
                                  "flex w-full flex-col items-center justify-center gap-2 rounded-2xl px-4 py-6 text-xl font-black ring-2 transition",
                                  right && "bg-emerald-50 text-emerald-700 ring-emerald-400",
                                  wrong && "bg-rose-50 text-rose-600 ring-rose-400",
                                  !feedback && "bg-white text-slate-700 shadow-[0_4px_0_0_#e2e8f0] ring-slate-200 hover:-translate-y-0.5 hover:ring-sky-300",
                                  feedback && !right && !wrong && "bg-white text-slate-400 ring-slate-100"
                                )}
                              >
                                {isTrueOpt ? <ThumbsUp className="h-9 w-9" /> : <ThumbsDown className="h-9 w-9" />}
                                {c}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  speak(c);
                                }}
                                aria-label={`Đọc đáp án ${c}`}
                                title={`Đọc đáp án ${c}`}
                                className="absolute bottom-2 right-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-primary/10 hover:text-primary"
                              >
                                <Volume2 className="h-4 w-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className={choiceGridClass(choiceImgs, q.choices.length)}>
                        {q.choices.map((c, i) => {
                          const right = feedback && i === feedback.correctIndex;
                          const wrong = feedback && feedback.picked === i && !feedback.correct;
                          return (
                            <div key={i} className={cn("relative", choiceImgs && "min-h-0")}>
                              <button
                                type="button"
                                disabled={!!feedback || busy}
                                onClick={() => submit(i)}
                                className={cn(
                                  "relative flex min-h-[4.75rem] w-full flex-col items-center justify-center gap-1 rounded-2xl px-14 py-3 text-center text-lg font-bold ring-2 transition sm:text-2xl",
                                  choiceImgs && "h-full min-h-0 px-3 pb-2 pt-10",
                                  right && "bg-emerald-50 text-emerald-700 ring-emerald-400",
                                  wrong && "bg-rose-50 text-rose-600 ring-rose-400",
                                  !feedback && "bg-white text-slate-700 shadow-[0_4px_0_0_#e2e8f0] ring-slate-200 hover:-translate-y-0.5 hover:ring-sky-300",
                                  feedback && !right && !wrong && "bg-white text-slate-400 ring-slate-100"
                                )}
                              >
                                <span
                                  className={cn(
                                    "absolute left-3 flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-sm font-black text-slate-600",
                                    choiceImgs ? "top-2" : "top-1/2 -translate-y-1/2"
                                  )}
                                >
                                  {LETTERS[i]}
                                </span>
                                {q.choiceImages?.[i] && <ChoiceImage src={q.choiceImages[i]} />}
                                {c}
                              </button>
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  speak(c);
                                }}
                                aria-label={`Đọc đáp án ${LETTERS[i]}`}
                                title={`Đọc đáp án ${LETTERS[i]}`}
                                className="absolute bottom-2 right-2 z-10 flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition hover:bg-primary/10 hover:text-primary"
                              >
                                <Volume2 className="h-4 w-4" />
                              </button>
                            </div>
                          );
                        })}
                      </div>
                    )
                  }
                />
              </div>

              {/* Phản hồi sau khi chọn đáp án */}
              {feedback && (
                <div className={cn("mt-4 flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl px-5 py-3.5", feedback.correct ? "bg-emerald-50 ring-1 ring-emerald-200" : "bg-rose-50 ring-1 ring-rose-200")}>
                  <div className="min-w-0 flex-1">
                    <p className={cn("font-display text-lg font-black sm:text-xl", feedback.correct ? "text-emerald-700" : "text-rose-600")}>
                      {feedback.correct
                        ? feedback.mastered
                          ? "Đúng rồi — câu này em đã nhớ chắc!"
                          : `Đúng rồi! Thêm ${feedback.needMore} lần đúng nữa là nhớ chắc`
                        : "Chưa đúng — mình xem lại nhé"}
                    </p>
                    {!feedback.correct && isFill && <p className="mt-1 font-bold text-slate-700">Đáp án đúng: {feedback.correctText}</p>}
                    {feedback.explanation && (
                      <div className="mt-1 flex items-start gap-2">
                        <p className="flex-1 font-semibold text-slate-600">Giải thích: {feedback.explanation}</p>
                        <button
                          type="button"
                          onClick={() => speak(feedback.explanation)}
                          aria-label="Đọc giải thích"
                          title="Đọc giải thích"
                          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-white text-slate-600 shadow-sm hover:text-primary"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )}
                  </div>
                  <Button onClick={next} className="ml-auto rounded-full px-8">
                    {idx + 1 >= questions.length ? "Xong" : "Câu tiếp theo"}
                  </Button>
                </div>
              )}
              {error && <p className="mt-3 shrink-0 text-sm font-semibold text-red-600">{error}</p>}
            </section>
          </div>
        </div>
      </div>
    );

    return createPortal(quizOverlay, document.body);
  }

  // ===== Màn danh sách câu sai cũ của 1 bài học → Chọn ôn 3 / 5 / 10 câu tương tự đa dạng =====
  if (lessonDetail) {
    const { lesson, mistakes } = lessonDetail;
    return (
      <div className="page">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              stopSpeaking();
              setLessonDetail(null);
              setError("");
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-sm font-extrabold text-slate-700 shadow-elevation-1 transition hover:bg-slate-50"
          >
            <ChevronLeft className="h-4 w-4" /> Quay lại danh sách bài cần ôn
          </button>

          {mistakes.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-full bg-white px-3 py-1.5 shadow-elevation-1">
              <span className="pl-1 text-xs font-extrabold text-slate-500">Ôn cả bài này:</span>
              {DRILL_COUNTS.map((n) => (
                <button
                  key={n}
                  type="button"
                  disabled={busy}
                  onClick={() => start({ lesson: lesson._id, count: n, diverseTypes: true })}
                  className="rounded-full bg-violet-100 px-3 py-1 text-xs font-black text-violet-700 transition hover:bg-violet-600 hover:text-white disabled:opacity-50"
                >
                  {n} câu
                </button>
              ))}
            </div>
          )}
        </div>

        <PageHeader
          icon={BookOpen}
          tone="violet"
          title={lesson.title}
          subtitle={`${[lesson.subject?.name, lesson.grade?.name].filter(Boolean).join(" · ")} · Xem lại câu sai cũ rồi chọn ôn 3, 5 hoặc 10 câu tương tự đa dạng`}
        />

        {busy && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-violet-600 px-5 py-3.5 text-white shadow-elevation-2">
            <Spinner />
            <p className="font-bold">{busyLabel || "Đang tạo bộ câu hỏi tương tự đa dạng..."}</p>
          </div>
        )}
        {error && <p className="mt-4 rounded-2xl bg-rose-50 px-4 py-3 text-sm font-bold text-rose-600">{error}</p>}

        {mistakes.length === 0 ? (
          <section className="mt-5 rounded-[1.5rem] bg-white p-10 text-center shadow-elevation-1">
            <OwlMascot className="mx-auto h-28 w-28" />
            <p className="mt-3 font-display text-2xl font-black text-slate-800">Em đã ôn xong hết câu sai của bài này rồi!</p>
            <Button onClick={() => setLessonDetail(null)} className="mt-5 rounded-full px-8">
              Chọn bài khác
            </Button>
          </section>
        ) : (
          <div className="mt-5 space-y-4">
            {mistakes.map((m, i) => {
              const showAns = !!revealedOld[m._id];
              const oldIsFill = FILL_TYPES.includes(m.type);
              const correctDisplay = oldIsFill ? m.correctText : m.choices?.[m.correctIndex];
              return (
                <article key={m._id} className="rounded-[1.5rem] bg-white p-5 shadow-elevation-1 sm:p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="flex h-8 w-8 items-center justify-center rounded-full bg-rose-100 font-display text-sm font-black text-rose-600">
                        {i + 1}
                      </span>
                      <span className="rounded-full bg-rose-50 px-3 py-0.5 text-xs font-extrabold text-rose-600">
                        Sai {m.wrongCount} lần
                      </span>
                      <span className="rounded-full bg-violet-50 px-3 py-0.5 text-xs font-extrabold text-violet-700">
                        Cần đúng thêm {m.needMore} lần
                      </span>
                      <span className="rounded-full bg-slate-100 px-3 py-0.5 text-xs font-bold text-slate-600">
                        {TYPE_LABEL[m.type] || "Câu hỏi"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakQuestionAndChoices(m)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-sky-50 px-3 py-1 text-xs font-extrabold text-sky-700 transition hover:bg-sky-100"
                    >
                      <Volume2 className="h-3.5 w-3.5" /> Đọc câu cũ
                    </button>
                  </div>

                  <div className="mt-3 flex flex-col gap-4 sm:flex-row sm:items-start">
                    {m.imageUrl && (
                      <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-2xl bg-slate-50 ring-1 ring-slate-100 sm:w-48">
                        <QuestionImage src={m.imageUrl} />
                      </div>
                    )}
                    <div className="min-w-0 flex-1">
                      <p className="whitespace-pre-line text-lg font-bold text-slate-800 sm:text-xl">{m.text}</p>
                      {!oldIsFill && m.choices?.length > 0 && (
                        <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                          {m.choices.map((c, ci) => {
                            const isRight = showAns && ci === m.correctIndex;
                            return (
                              <div
                                key={ci}
                                className={cn(
                                  "flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-bold ring-1",
                                  isRight ? "bg-emerald-50 text-emerald-700 ring-emerald-300" : "bg-slate-50 text-slate-600 ring-slate-200/70"
                                )}
                              >
                                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-white text-xs font-black text-slate-500">
                                  {LETTERS[ci]}
                                </span>
                                <span className="min-w-0 flex-1 truncate">{c}</span>
                              </div>
                            );
                          })}
                        </div>
                      )}

                      <div className="mt-3">
                        <button
                          type="button"
                          onClick={() => setRevealedOld((r) => ({ ...r, [m._id]: !r[m._id] }))}
                          className="inline-flex items-center gap-1.5 text-xs font-extrabold text-amber-700 hover:underline"
                        >
                          <Lightbulb className="h-4 w-4" /> {showAns ? "Ẩn đáp án câu cũ" : "Xem lại đáp án & giải thích câu cũ"}
                        </button>
                        {showAns && (
                          <div className="mt-2 rounded-xl bg-amber-50/80 px-4 py-2.5 text-sm font-semibold text-slate-700 ring-1 ring-amber-200">
                            <p className="font-extrabold text-emerald-700">Đáp án đúng: {correctDisplay}</p>
                            {m.explanation && <p className="mt-1">{m.explanation}</p>}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Nút chọn ôn 3 - 5 - 10 câu tương tự đa dạng từ câu sai cũ này */}
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
                    <span className="inline-flex items-center gap-1.5 text-sm font-extrabold text-violet-700">
                      <Sparkles className="h-4 w-4" /> Ôn lại với câu tương tự đa dạng dạng câu hỏi:
                    </span>
                    <div className="flex flex-wrap items-center gap-2">
                      {DRILL_COUNTS.map((n) => (
                        <button
                          key={n}
                          type="button"
                          disabled={busy}
                          onClick={() => start({ sourceQuestion: m._id, count: n, diverseTypes: true })}
                          className="rounded-full bg-gradient-to-r from-violet-500 to-indigo-600 px-4 py-2 text-sm font-black text-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md disabled:opacity-50"
                        >
                          Ôn {n} câu
                        </button>
                      ))}
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    );
  }

  const dueBySubject = new Map((summary?.bySubject || []).map((s) => [String(s.subject), s.count]));
  const totalAll = summary?.totalAll ?? summary?.due ?? 0;

  // ===== Màn giới thiệu =====
  return (
    <div className="page">
      <PageHeader
        icon={RotateCcw}
        tone="violet"
        title="Ôn lại câu sai"
        subtitle="Xem lại câu sai cũ và luyện 3, 5 hoặc 10 câu hỏi tương tự đa dạng dạng câu hỏi"
      />
      <div className="mt-5">
        <section className="rounded-[1.5rem] bg-white p-8 shadow-elevation-1 sm:p-10">
          {subjects.length > 0 && (
            <div className="mb-6 flex flex-wrap items-center gap-2 border-b border-slate-100 pb-5">
              <button
                type="button"
                onClick={() => selectSubject("")}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm font-extrabold transition",
                  !activeSubject ? "bg-violet-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                Tất cả ({totalAll})
              </button>
              {subjects.map((s) => {
                const count = dueBySubject.get(String(s._id)) || 0;
                const active = activeSubject === String(s._id);
                return (
                  <button
                    key={s._id}
                    type="button"
                    onClick={() => selectSubject(String(s._id))}
                    className={cn(
                      "rounded-full px-4 py-1.5 text-sm font-extrabold transition",
                      active ? "bg-violet-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                    )}
                  >
                    {s.name} ({count})
                  </button>
                );
              })}
            </div>
          )}

          {due === null || lessonLoading ? (
            <div className="py-12"><Spinner /></div>
          ) : due === 0 ? (
            <div className="text-center">
              <OwlMascot className="mx-auto h-32 w-32" />
              <p className="mt-3 font-display text-3xl font-black text-slate-800">Em chưa có câu nào cần ôn</p>
              <p className="mt-2 text-lg text-slate-500">
                {activeSubject ? "Môn này chưa có câu sai cần ôn lại. Em có thể chọn môn khác hoặc đi học tiếp nhé!" : "Các câu em làm sai sẽ hiện ở đây."}
              </p>
              <Link to="/" className="mt-6 inline-block rounded-full bg-primary px-8 py-3 text-lg font-black text-white shadow-[0_4px_0_0_#1d4ed8]">Đi học tiếp</Link>
            </div>
          ) : (
            <div className="grid gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
              <div className="text-center sm:px-6">
                <p className="font-display text-8xl font-black leading-none text-violet-600">{due}</p>
                <p className="mt-2 font-display text-xl font-black text-slate-800">câu em cần ôn lại</p>
              </div>
              <div>
                <p className="text-lg font-semibold text-slate-600">+2 điểm mỗi câu đúng</p>
                <p className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold text-violet-700">
                  <Sparkles className="h-4 w-4 shrink-0" />
                  Tạo câu hỏi tương tự đa dạng (Trắc nghiệm, Đúng/Sai, Điền khuyết, Nghe) — không lưu vào ngân hàng đề
                </p>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <span className="text-sm font-bold text-slate-500">Số câu mỗi lượt:</span>
                  {DRILL_COUNTS.map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setQuickCount(n)}
                      className={cn(
                        "rounded-full px-4 py-1.5 text-sm font-black transition",
                        quickCount === n ? "bg-violet-600 text-white shadow-sm" : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                      )}
                    >
                      {n} câu
                    </button>
                  ))}
                </div>
                {error && <p className="mt-3 text-sm font-semibold text-red-600">{error}</p>}
                <div className="mt-5">
                  <Button onClick={() => start({ count: quickCount, diverseTypes: true })} disabled={busy} className="rounded-full px-10 py-3 text-lg">
                    {busy ? (busyLabel || "Đang tạo câu hỏi tương tự...") : `Bắt đầu ôn ${quickCount} câu`}
                  </Button>
                </div>
              </div>
            </div>
          )}

          {summary?.byLesson?.length > 0 && (
            <div className="mt-8 border-t border-slate-100 pt-6">
              <h2 className="font-display text-xl font-black text-[#0b2340]">Phần em cần ôn nhiều nhất</h2>
              <p className="mt-1 text-sm font-semibold text-slate-500">Bấm vào từng bài để xem lại câu sai cũ và chọn ôn 3, 5 hoặc 10 câu tương tự</p>
              <ul className="mt-3 grid gap-2.5 md:grid-cols-2">
                {summary.byLesson.map((l) => (
                  <li key={l.lesson} className="min-w-0">
                    <button
                      type="button"
                      onClick={() => openLessonMistakes(l.lesson)}
                      disabled={busy || lessonLoading}
                      className="flex w-full items-center gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-left transition hover:bg-violet-50 hover:ring-1 hover:ring-violet-200"
                    >
                      <span className="min-w-0 flex-1 break-words font-bold text-slate-800 sm:truncate">{l.title}</span>
                      <span className="shrink-0 rounded-full bg-violet-100 px-3 py-1 text-sm font-extrabold text-violet-700">{l.count} câu →</span>
                    </button>
                  </li>
                ))}
              </ul>
              {due > summary.byLesson.reduce((n, l) => n + l.count, 0) && (
                <p className="mt-3 text-center font-semibold text-slate-500">
                  Và {due - summary.byLesson.reduce((n, l) => n + l.count, 0)} câu nữa ở các bài khác
                </p>
              )}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
