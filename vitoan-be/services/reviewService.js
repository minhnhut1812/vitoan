// ============================================================================
// ÔN LẠI CÂU SAI: câu từng sai mà chưa đúng liên tiếp đủ 2 lần thì còn phải ôn.
// Mỗi lượt ôn sẽ sinh CÂU HỎI TƯƠNG TỰ tạm thời trong bộ nhớ (không lưu DB).
// Hỗ trợ xem câu sai cũ của từng bài và ôn 3 / 5 / 10 câu tương tự đa dạng dạng câu hỏi.
// ============================================================================
const crypto = require("crypto");
const Attempt = require("../models/Attempt");
const TestAttempt = require("../models/TestAttempt");
const ReviewLog = require("../models/ReviewLog");
const Question = require("../models/Question");
const Lesson = require("../models/Lesson");
const User = require("../models/User");
const { gradeAnswer } = require("../utils/grading");
const { notFound } = require("../utils/httpError");
const { generateSimilarQuestions, generateDiverseSimilarSet } = require("./ai/similarQuestions");
const { requestHint } = require("./aiAssistService");

const MASTER_STREAK = 2; // đúng liên tiếp 2 lần sau lần sai cuối → coi như đã nhớ
const POINTS_PER_CORRECT = 2; // ôn đúng một câu được 2 điểm
const TOP_LESSONS = 6;
const SESSION_LIMIT = 10; // mỗi lượt ôn tối đa 10 câu hỏi tương tự
const VARIANT_TTL_MS = 2 * 60 * 60 * 1000; // giữ biến thể câu hỏi trong RAM tối đa 2 giờ
const MAX_EPHEMERAL_VARIANTS = 5000;

// Lưu tạm câu hỏi tương tự trong bộ nhớ (KHÔNG lưu vào MongoDB) để chấm đáp án & gợi ý AI.
// variantId -> { studentId, originalQuestionId, question, hint?, createdAt }
const ephemeralVariants = new Map();

function pruneVariants() {
  const cutoff = Date.now() - VARIANT_TTL_MS;
  for (const [id, entry] of ephemeralVariants) {
    if (entry.createdAt < cutoff) ephemeralVariants.delete(id);
  }
  if (ephemeralVariants.size > MAX_EPHEMERAL_VARIANTS) {
    const excess = ephemeralVariants.size - MAX_EPHEMERAL_VARIANTS;
    let removed = 0;
    for (const id of ephemeralVariants.keys()) {
      ephemeralVariants.delete(id);
      if (++removed >= excess) break;
    }
  }
}

// Đề gửi xuống: không có đáp án.
const publicQuestion = (variant, orig, variantId) => ({
  _id: orig._id,
  variantId,
  isSimilar: true,
  lessonTitle: orig.lesson?.title || "",
  sourceText: orig.text || "",
  type: variant.type,
  text: variant.text,
  audioText: variant.audioText || "",
  imageUrl: variant.imageUrl || "",
  choices: variant.choices || [],
  choiceImages: variant.choiceImages || [],
});

// Hàng đợi câu cần ôn: gom mọi lần trả lời (luyện tập, kiểm tra, ôn tập) theo câu.
async function reviewQueue(studentId) {
  const [attempts, tests, logs] = await Promise.all([
    Attempt.find({ student: studentId }).select("answers createdAt").lean(),
    TestAttempt.find({ student: studentId }).select("answers createdAt").lean(),
    ReviewLog.find({ student: studentId }).select("question correct createdAt").lean(),
  ]);
  const events = new Map(); // questionId -> [{ t, correct }]
  const push = (q, t, correct) => {
    const key = String(q);
    if (!events.has(key)) events.set(key, []);
    events.get(key).push({ t: new Date(t).getTime(), correct });
  };
  for (const a of attempts) for (const x of a.answers) push(x.question, a.createdAt, !!x.correct);
  for (const a of tests) for (const x of a.answers) push(x.question, a.createdAt, !!x.correct);
  for (const l of logs) push(l.question, l.createdAt, !!l.correct);

  const due = [];
  for (const [question, list] of events) {
    list.sort((a, b) => a.t - b.t);
    let lastWrong = -1;
    list.forEach((e, i) => {
      if (!e.correct) lastWrong = i;
    });
    if (lastWrong < 0) continue; // chưa từng sai
    const correctAfter = list.length - 1 - lastWrong;
    if (correctAfter >= MASTER_STREAK) continue; // đã nhớ
    due.push({ question, wrongCount: list.filter((e) => !e.correct).length, lastWrongAt: list[lastWrong].t, correctAfter });
  }
  const usable = await onlyMyGrade(studentId, due);
  return usable.sort((a, b) => b.wrongCount - a.wrongCount || b.lastWrongAt - a.lastWrongAt);
}

async function onlyMyGrade(studentId, due) {
  if (!due.length) return due;
  const [user, questions] = await Promise.all([
    User.findById(studentId).select("grade").lean(),
    Question.find({ _id: { $in: due.map((d) => d.question) } }).select("lesson").lean(),
  ]);
  const filter = { _id: { $in: questions.map((q) => q.lesson).filter(Boolean) }, isPublished: { $ne: false } };
  if (user?.grade) filter.grade = user.grade;
  const lessons = new Set((await Lesson.find(filter).select("_id").lean()).map((l) => String(l._id)));
  const ok = new Set(questions.filter((q) => lessons.has(String(q.lesson))).map((q) => String(q._id)));
  return due.filter((d) => ok.has(String(d.question)));
}

async function filterDueBySubject(due, subjectId) {
  if (!subjectId || !due.length) return due;
  const qs = await Question.find({ _id: { $in: due.map((d) => d.question) } }).select("lesson").lean();
  const lessonIds = [...new Set(qs.map((q) => q.lesson).filter(Boolean).map(String))];
  const subjectLessons = new Set(
    (await Lesson.find({ _id: { $in: lessonIds }, subject: subjectId }).select("_id").lean()).map((l) => String(l._id))
  );
  const ok = new Set(qs.filter((q) => subjectLessons.has(String(q.lesson))).map((q) => String(q._id)));
  return due.filter((d) => ok.has(String(d.question)));
}

// Tổng quan: bao nhiêu câu cần ôn, gom theo môn và theo bài để em thấy mình yếu phần nào.
async function summary(studentId, subjectId) {
  const allDue = await reviewQueue(studentId);
  if (!allDue.length) {
    return { due: 0, totalAll: 0, byLesson: [], bySubject: [] };
  }
  const qs = await Question.find({ _id: { $in: allDue.map((d) => d.question) } }).select("lesson").lean();
  const lessonOf = new Map(qs.filter((q) => q.lesson).map((q) => [String(q._id), String(q.lesson)]));
  const lessonIds = [...new Set(lessonOf.values())];
  const lessonDocs = await Lesson.find({ _id: { $in: lessonIds } }).select("title subject").lean();
  const lessonMeta = new Map(lessonDocs.map((l) => [String(l._id), { title: l.title, subject: l.subject ? String(l.subject) : "" }]));

  const subjectTally = new Map();
  const filteredDue = [];
  for (const d of allDue) {
    const lId = lessonOf.get(String(d.question));
    const meta = lId ? lessonMeta.get(lId) : null;
    if (meta?.subject) {
      subjectTally.set(meta.subject, (subjectTally.get(meta.subject) || 0) + 1);
    }
    if (!subjectId || meta?.subject === String(subjectId)) {
      filteredDue.push(d);
    }
  }

  const lessonTally = new Map();
  for (const d of filteredDue) {
    const lId = lessonOf.get(String(d.question));
    if (lId) lessonTally.set(lId, (lessonTally.get(lId) || 0) + 1);
  }
  const top = [...lessonTally.entries()].sort((a, b) => b[1] - a[1]).slice(0, TOP_LESSONS);

  return {
    due: filteredDue.length,
    totalAll: allDue.length,
    byLesson: top.map(([id, count]) => ({ lesson: id, title: lessonMeta.get(id)?.title || "", count })),
    bySubject: [...subjectTally.entries()].map(([subject, count]) => ({ subject, count })),
  };
}

// Danh sách câu sai cũ của một bài học để học sinh xem lại trước khi chọn ôn 3 / 5 / 10 câu tương tự.
async function lessonMistakes(studentId, lessonId) {
  const lesson = await Lesson.findById(lessonId)
    .select("title subject grade")
    .populate([
      { path: "subject", select: "name" },
      { path: "grade", select: "name" },
    ])
    .lean();
  if (!lesson) throw notFound("Không tìm thấy bài học");

  const due = await reviewQueue(studentId);
  const dueMap = new Map(due.map((d) => [String(d.question), d]));
  const ids = due.map((d) => d.question);

  const qs = await Question.find({ _id: { $in: ids }, lesson: lessonId, type: { $ne: "multi_choice" } })
    .select("type text audioText imageUrl choices choiceImages correctIndex correctText explanation difficulty")
    .lean();

  const mistakes = qs
    .map((q) => {
      const meta = dueMap.get(String(q._id));
      return {
        _id: q._id,
        type: q.type,
        text: q.text,
        audioText: q.audioText || "",
        imageUrl: q.imageUrl || "",
        choices: q.choices || [],
        choiceImages: q.choiceImages || [],
        correctIndex: q.correctIndex,
        correctText: q.correctText || "",
        explanation: q.explanation || "",
        difficulty: q.difficulty || "easy",
        wrongCount: meta?.wrongCount || 1,
        correctAfter: meta?.correctAfter || 0,
        needMore: Math.max(1, MASTER_STREAK - (meta?.correctAfter || 0)),
      };
    })
    .sort((a, b) => b.wrongCount - a.wrongCount);

  return { lesson, mistakes };
}

function registerVariants(studentId, origList, variants) {
  return origList.map((orig, i) => {
    const variant = variants[i];
    const variantId = crypto.randomUUID();
    ephemeralVariants.set(variantId, {
      studentId: String(studentId),
      originalQuestionId: String(orig._id),
      question: variant,
      createdAt: Date.now(),
    });
    return publicQuestion(variant, orig, variantId);
  });
}

// Một phiên ôn: sinh câu hỏi TƯƠNG TỰ tạm thời (không lưu DB).
// - Nếu có sourceQuestion: sinh `count` (3 / 5 / 10) câu tương tự đa dạng dạng câu hỏi từ đúng câu sai cũ đó.
// - Nếu có lesson / subject: sinh tối đa `count` (mặc định SESSION_LIMIT = 10) câu tương tự.
async function startSession(studentId, options = {}) {
  pruneVariants();
  const opts = typeof options === "string" ? { lesson: options } : (options || {});
  const { lesson: lessonId, subject: subjectId, sourceQuestion, count, diverseTypes } = opts;

  const requestedCount = count !== undefined && count !== null && count !== ""
    ? Math.max(1, Math.min(SESSION_LIMIT, Number(count) || 5))
    : null;

  // Chế độ 1: Ôn 3 / 5 / 10 câu tương tự đa dạng từ 1 câu sai cũ cụ thể
  if (sourceQuestion) {
    const due = await reviewQueue(studentId);
    if (!due.some((d) => String(d.question) === String(sourceQuestion))) {
      throw notFound("Câu này không còn nằm trong danh sách cần ôn");
    }
    const orig = await Question.findById(sourceQuestion)
      .populate({
        path: "lesson",
        select: "title subject grade",
        populate: [
          { path: "subject", select: "name" },
          { path: "grade", select: "name" },
        ],
      })
      .lean();
    if (!orig) throw notFound("Không tìm thấy câu hỏi gốc");

    const drillCount = requestedCount || 5;
    const siblingPool = orig.lesson?._id
      ? await Question.find({
          lesson: orig.lesson._id,
          _id: { $ne: orig._id },
          type: { $ne: "multi_choice" },
        })
          .select("lesson type text audioText imageUrl choices choiceImages correctIndex correctText explanation")
          .limit(12)
          .lean()
      : [];

    const variants = await generateDiverseSimilarSet(orig, drillCount, siblingPool);
    const origList = Array.from({ length: variants.length }, () => orig);
    const questions = registerVariants(studentId, origList, variants);
    return {
      questions,
      totalDue: due.length,
      mode: "similar_drill",
      sourceQuestion: { _id: orig._id, text: orig.text, lessonTitle: orig.lesson?.title || "" },
    };
  }

  // Chế độ 2: Ôn theo bài / theo môn / tổng hợp
  let due = await reviewQueue(studentId);
  if (subjectId) {
    due = await filterDueBySubject(due, subjectId);
  }
  if (lessonId) {
    const ofLesson = await Question.find({ _id: { $in: due.map((d) => d.question) }, lesson: lessonId }).select("_id").lean();
    const wanted = new Set(ofLesson.map((q) => String(q._id)));
    due = due.filter((d) => wanted.has(String(d.question)));
  }

  const ids = due.map((d) => d.question);
  const rawQuestions = await Question.find({ _id: { $in: ids } })
    .populate({
      path: "lesson",
      select: "title subject grade",
      populate: [
        { path: "subject", select: "name" },
        { path: "grade", select: "name" },
      ],
    })
    .lean();

  const byId = new Map(rawQuestions.map((q) => [String(q._id), q]));
  const eligible = ids.map((id) => byId.get(String(id))).filter((q) => q && q.type !== "multi_choice");
  if (!eligible.length) {
    return { questions: [], totalDue: due.length };
  }

  let selected;
  if (requestedCount) {
    selected = [];
    for (let i = 0; i < requestedCount; i++) {
      if (i < eligible.length) selected.push(eligible[i]);
      else if (diverseTypes) selected.push(eligible[i % eligible.length]);
      else break;
    }
  } else {
    selected = eligible.slice(0, SESSION_LIMIT);
  }

  const selectedLessonIds = [...new Set(selected.map((q) => q.lesson?._id || q.lesson).filter(Boolean))];
  const selectedIds = [...new Set(selected.map((q) => q._id))];
  const siblingPool = selectedLessonIds.length
    ? await Question.find({
        lesson: { $in: selectedLessonIds },
        _id: { $nin: selectedIds },
        type: { $ne: "multi_choice" },
      })
        .select("lesson type text audioText imageUrl choices choiceImages correctIndex correctText explanation")
        .limit(selectedLessonIds.length * 8)
        .lean()
    : [];

  const variants = await generateSimilarQuestions(selected, siblingPool, { diverseTypes: !!diverseTypes });
  const questions = registerVariants(studentId, selected, variants);

  return { questions, totalDue: due.length };
}

function buildFallbackHint(question) {
  if (!question) return "Em hãy đọc thật kỹ đề bài và kiểm tra từng chi tiết nhỏ nhé!";
  if (question.type === "true_false") {
    return "Em hãy đọc chậm lại nhận định trong đề và kiểm tra xem điều đó có khớp với kiến thức mình đã học không nhé!";
  }
  if (question.type === "fill_blank" || question.type === "listen_fill") {
    return "Em hãy đọc kỹ phần trước và sau chỗ trống, nhẩm lại quy tắc rồi điền thật cẩn thận nhé!";
  }
  return "Em hãy đọc kỹ câu hỏi, loại trừ những phương án chắc chắn chưa hợp lý rồi chọn đáp án phù hợp nhất nhé!";
}

// Gợi ý AI cho câu hỏi tương tự trong RAM (không lộ đáp án).
async function getVariantHint(studentId, variantId) {
  pruneVariants();
  const key = String(variantId || "");
  const entry = ephemeralVariants.get(key);
  if (!entry || entry.studentId !== String(studentId)) {
    throw notFound("Không tìm thấy câu hỏi ôn tập này");
  }
  if (entry.hint) return { hint: entry.hint };

  let hint = "";
  if (process.env.DISABLE_AI_SIMILAR !== "true" && (process.env.GEMINI_API_KEY || "").trim()) {
    try {
      hint = await requestHint(entry.question);
    } catch (err) {
      console.warn("[reviewService] Hint fallback:", err.message);
    }
  }
  entry.hint = hint || buildFallbackHint(entry.question);
  return { hint: entry.hint };
}

// Trả lời một câu ôn: chấm theo câu hỏi tương tự trong RAM, ghi ReviewLog cho câu gốc, cộng điểm.
async function answer(studentId, body) {
  pruneVariants();
  let originalQuestionId;
  let gradingTarget;
  let usedVariantId = null;

  if (body?.variantId) {
    const key = String(body.variantId);
    const entry = ephemeralVariants.get(key);
    if (!entry || entry.studentId !== String(studentId)) {
      throw notFound("Phiên câu hỏi ôn tập đã hết hạn, em hãy bắt đầu lại lượt ôn nhé");
    }
    originalQuestionId = entry.originalQuestionId;
    gradingTarget = entry.question;
    usedVariantId = key;
  } else {
    const q = await Question.findById(body?.question);
    if (!q) throw notFound("Không tìm thấy câu hỏi");
    originalQuestionId = q._id;
    gradingTarget = q;
  }

  const queue = await reviewQueue(studentId);
  const wasStillDue = queue.some((d) => String(d.question) === String(originalQuestionId));
  // Legacy callers (không có variantId): chỉ cho chấm câu đang nằm trong danh sách cần ôn.
  // Với variantId (đã xác thực lúc tạo phiên): cho phép hoàn tất hết bộ 3/5/10 câu dù câu gốc vừa đạt nhớ chắc ở câu trước.
  if (!usedVariantId && !wasStillDue) {
    throw notFound("Câu này không nằm trong danh sách cần ôn");
  }

  if (usedVariantId) ephemeralVariants.delete(usedVariantId);

  const correct = gradeAnswer(gradingTarget, body);
  const paid = correct && wasStillDue; // cộng điểm khi câu gốc vẫn đang cần ôn (tránh cày điểm sau khi đã nhớ chắc)
  await ReviewLog.create({ student: studentId, question: originalQuestionId, correct, paid });
  if (paid) await User.updateOne({ _id: studentId }, { $inc: { points: POINTS_PER_CORRECT } });

  const allDue = await reviewQueue(studentId);
  const filteredDue = body?.subject ? await filterDueBySubject(allDue, body.subject) : allDue;
  const stillDue = allDue.find((d) => String(d.question) === String(originalQuestionId));
  return {
    correct,
    correctIndex: gradingTarget.correctIndex,
    correctText: gradingTarget.correctText,
    explanation: gradingTarget.explanation || "",
    mastered: correct && !stillDue,
    needMore: correct && stillDue ? MASTER_STREAK - stillDue.correctAfter : 0,
    pointsEarned: paid ? POINTS_PER_CORRECT : 0,
    totalDue: filteredDue.length,
  };
}

module.exports = {
  MASTER_STREAK,
  SESSION_LIMIT,
  reviewQueue,
  summary,
  lessonMistakes,
  startSession,
  getVariantHint,
  answer,
  _ephemeralVariants: ephemeralVariants,
};
