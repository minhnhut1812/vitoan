const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env"), override: true });
const mongoose = require("mongoose");
const User = require("../models/User");
const Grade = require("../models/Grade");
const Subject = require("../models/Subject");
const Chapter = require("../models/Chapter");
const Lesson = require("../models/Lesson");
const Question = require("../models/Question");
const ReviewContent = require("../models/ReviewContent");
const LessonProgress = require("../models/LessonProgress");
const PracticeProgress = require("../models/PracticeProgress");
const PracticeSet = require("../models/PracticeSet");
const Test = require("../models/Test");
const Attempt = require("../models/Attempt");
const TestAttempt = require("../models/TestAttempt");
const CheckIn = require("../models/CheckIn");
const Badge = require("../models/Badge");
const StudentBadge = require("../models/StudentBadge");

const { gradeAnswer, isFillType } = require("../utils/grading");
const { vnDayKey, prevDayKey, rewardForStreak } = require("../utils/checkin");
const { VIDEO_BUCKET_SECONDS, videoBucketTotal } = require("../utils/progress");
const { checkAndAwardBadges } = require("../controllers/attemptController");
const { learningStatus } = require("../controllers/testController");

const POINTS_PER_CORRECT = 10;
const PERFECT_BONUS = 20;
const TEST_POINTS_PER_CORRECT = 15;
const TEST_PERFECT_BONUS = 30;
const VN_OFFSET_MS = 7 * 60 * 60 * 1000;

// Deterministic PRNG (Mulberry32) so results are reproducible and well-balanced
function createRng(seed) {
  let a = seed >>> 0;
  return function rng() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = createRng(20261204);
const randInt = (min, max) => min + Math.floor(rng() * (max - min + 1));
const pick = (arr) => arr[Math.floor(rng() * arr.length)];
const shuffle = (arr) => {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
};

// Build a Date corresponding to YYYY-MM-DD HH:MM:SS in UTC+7 (Vietnam time)
function vnDateTime(dayKey, hour, minute, second = 0) {
  const [y, m, d] = dayKey.split("-").map(Number);
  const utcMs = Date.UTC(y, m - 1, d, hour, minute, second) - VN_OFFSET_MS;
  return new Date(utcMs);
}

// Build a genuine answer object for a question (verified with gradeAnswer)
function buildAnswer(question, shouldBeCorrect) {
  const type = question.type || "multiple_choice";
  let raw;

  if (isFillType(type)) {
    if (shouldBeCorrect) {
      raw = { question: question._id, selectedIndex: -1, selectedIndexes: [], textAnswer: String(question.correctText || "").trim() };
    } else {
      const right = String(question.correctText || "").trim();
      let wrong;
      if (/^\d+$/.test(right)) {
        const n = parseInt(right, 10);
        wrong = String(n > 0 ? n + (rng() < 0.5 ? 1 : -1) : n + 2);
      } else if (right.length > 2) {
        wrong = right.slice(0, -1);
      } else {
        wrong = right === "a" ? "e" : "a";
      }
      raw = { question: question._id, selectedIndex: -1, selectedIndexes: [], textAnswer: wrong };
    }
  } else if (type === "multi_choice") {
    const right = [...new Set((question.correctIndexes || []).map(Number))].sort((a, b) => a - b);
    const totalChoices = (question.choices || []).length || 4;
    if (shouldBeCorrect && right.length > 0) {
      raw = { question: question._id, selectedIndex: -1, selectedIndexes: right, textAnswer: "" };
    } else {
      const wrongSet = [];
      for (let i = 0; i < totalChoices; i++) {
        if (!right.includes(i)) {
          wrongSet.push(i);
          break;
        }
      }
      if (wrongSet.length === 0) wrongSet.push(0);
      raw = { question: question._id, selectedIndex: -1, selectedIndexes: wrongSet, textAnswer: "" };
    }
  } else {
    const totalChoices = (question.choices || []).length || (type === "true_false" ? 2 : 4);
    const rightIdx = Number(question.correctIndex ?? 0);
    if (shouldBeCorrect) {
      raw = { question: question._id, selectedIndex: rightIdx, selectedIndexes: [], textAnswer: "" };
    } else {
      const wrongOptions = [];
      for (let i = 0; i < totalChoices; i++) {
        if (i !== rightIdx) wrongOptions.push(i);
      }
      const wrongIdx = wrongOptions.length ? pick(wrongOptions) : (rightIdx + 1) % 2;
      raw = { question: question._id, selectedIndex: wrongIdx, selectedIndexes: [], textAnswer: "" };
    }
  }

  const correct = gradeAnswer(question, raw);
  return { ...raw, correct };
}

async function upsertLessonProgress(studentId, lessonId, reviewContent, timestamp) {
  const hasVideo = !!reviewContent?.videoUrl;
  const hasTheory = !!(reviewContent?.content || reviewContent?.examples?.length);
  if (!hasVideo && !hasTheory) return;

  const existing = await LessonProgress.findOne({ student: studentId, lesson: lessonId });
  const duration = hasVideo ? 300 : 0;
  const totalBuckets = hasVideo ? videoBucketTotal(duration) : 0;
  const buckets = hasVideo ? Array.from({ length: totalBuckets }, (_, idx) => idx) : [];

  if (existing) {
    const update = {
      updatedAt: timestamp,
    };
    if (hasVideo && !existing.videoDone) {
      update.videoDuration = duration;
      update.videoPosition = duration;
      update.videoSeconds = duration;
      update.videoBuckets = buckets;
      update.videoDone = true;
    }
    if (hasTheory && !existing.theoryDone) {
      update.theoryDone = true;
    }
    await LessonProgress.collection.updateOne({ _id: existing._id }, { $set: update });
  } else {
    await LessonProgress.collection.insertOne({
      student: studentId,
      lesson: lessonId,
      videoBuckets: buckets,
      videoPosition: duration,
      videoDuration: duration,
      videoSeconds: duration,
      videoDone: hasVideo,
      theoryDone: hasTheory,
      adminCompleted: false,
      createdAt: timestamp,
      updatedAt: timestamp,
      __v: 0,
    });
  }
}

async function recordRealPracticeAttempt(student, lessonId, questions, reviewContent, accuracyTarget, timestamp) {
  // 1. Study lesson (video + theory) a couple minutes before practicing
  const studyTime = new Date(timestamp.getTime() - randInt(120, 360) * 1000);
  await upsertLessonProgress(student._id, lessonId, reviewContent, studyTime);

  // 2. Grade real answers for every question in this lesson
  const gradedAnswers = questions.map((q) => {
    const isRight = rng() < accuracyTarget;
    return buildAnswer(q, isRight);
  });
  const score = gradedAnswers.filter((a) => a.correct).length;
  const totalQuestions = gradedAnswers.length;
  const durationSeconds = totalQuestions * randInt(12, 24) + randInt(5, 25);

  // 3. Calculate exact points earned relative to previous best on this lesson
  const previous = await Attempt.find({
    student: student._id,
    lesson: lessonId,
    practiceSet: { $exists: false },
  })
    .select("score totalQuestions")
    .lean();
  const prevBest = previous.reduce((m, a) => Math.max(m, a.score), 0);
  const hadPerfect = previous.some((a) => a.totalQuestions > 0 && a.score === a.totalQuestions);
  let pointsEarned = Math.max(0, score - prevBest) * POINTS_PER_CORRECT;
  if (score === totalQuestions && totalQuestions > 0 && !hadPerfect) pointsEarned += PERFECT_BONUS;

  // 4. Insert attempt preserving exact historical timestamp
  await Attempt.collection.insertOne({
    student: student._id,
    lesson: lessonId,
    answers: gradedAnswers,
    score,
    totalQuestions,
    durationSeconds,
    createdAt: timestamp,
    updatedAt: timestamp,
    __v: 0,
  });

  // 5. Update student points & clean any stale in-progress practice
  if (pointsEarned > 0) {
    await User.collection.updateOne({ _id: student._id }, { $inc: { points: pointsEarned } });
  }
  await PracticeProgress.deleteOne({ student: student._id, lesson: lessonId, practiceSet: null });

  return { score, totalQuestions, pointsEarned };
}

async function recordRealTestAttempt(student, test, questionMap, accuracyTarget, timestamp) {
  const gradedAnswers = test.questions.map((qid) => {
    const q = questionMap.get(String(qid));
    if (!q) {
      return { question: qid, selectedIndex: -1, selectedIndexes: [], textAnswer: "", correct: false };
    }
    const isRight = rng() < accuracyTarget;
    return buildAnswer(q, isRight);
  });

  const score = gradedAnswers.filter((a) => a.correct).length;
  const totalQuestions = gradedAnswers.length;
  const durationSeconds = totalQuestions * randInt(25, 42) + randInt(15, 60);

  const previous = await TestAttempt.find({ student: student._id, test: test._id })
    .select("score totalQuestions")
    .lean();
  const prevBest = previous.reduce((m, a) => Math.max(m, a.score), 0);
  const hadPerfect = previous.some((a) => a.totalQuestions > 0 && a.score === a.totalQuestions);
  let pointsEarned = Math.max(0, score - prevBest) * TEST_POINTS_PER_CORRECT;
  if (totalQuestions > 0 && score === totalQuestions && !hadPerfect) pointsEarned += TEST_PERFECT_BONUS;

  await TestAttempt.collection.insertOne({
    student: student._id,
    test: test._id,
    answers: gradedAnswers,
    score,
    totalQuestions,
    durationSeconds,
    createdAt: timestamp,
    updatedAt: timestamp,
    __v: 0,
  });

  if (pointsEarned > 0) {
    await User.collection.updateOne({ _id: student._id }, { $inc: { points: pointsEarned } });
  }

  return { score, totalQuestions, pointsEarned };
}

async function recordRealCheckIn(studentId, dayKey, timestamp) {
  const prev = await CheckIn.findOne({ student: studentId, dayKey: prevDayKey(dayKey) }).lean();
  const streak = prev ? prev.streak + 1 : 1;
  const exists = await CheckIn.findOne({ student: studentId, dayKey }).lean();
  if (exists) {
    if (exists.streak !== streak) {
      await CheckIn.collection.updateOne({ _id: exists._id }, { $set: { streak } });
    }
    return false;
  }

  const rewardPoints = rewardForStreak(streak);

  await CheckIn.collection.insertOne({
    student: studentId,
    dayKey,
    streak,
    rewardPoints,
    createdAt: timestamp,
    updatedAt: timestamp,
    __v: 0,
  });
  await User.collection.updateOne({ _id: studentId }, { $inc: { points: rewardPoints } });
  return true;
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("[seed-real] Connected to MongoDB.");

  const now = new Date();
  const todayKey = vnDayKey(now);
  const nowVnMs = now.getTime() + VN_OFFSET_MS;
  const nowVnDate = new Date(nowVnMs);
  const currentVnHour = nowVnDate.getUTCHours();
  const currentVnMin = nowVnDate.getUTCMinutes();
  console.log(`[seed-real] Now (VN): ${todayKey} ${String(currentVnHour).padStart(2, "0")}:${String(currentVnMin).padStart(2, "0")}`);

  // 1. Clean old empty-answer dummy attempts/testattempts from Nov 20-26
  const delAtt = await Attempt.deleteMany({ "answers.0": { $exists: false } });
  const delTestAtt = await TestAttempt.deleteMany({ "answers.0": { $exists: false } });
  console.log(`[seed-real] Cleaned old empty-answer records: ${delAtt.deletedCount} attempts, ${delTestAtt.deletedCount} testattempts.`);

  // 2. Load Lớp 1 curriculum (lessons, questions, review contents, active tests)
  const lop1 = await Grade.findOne({ order: 1 }).lean();
  if (!lop1) throw new Error("Grade 1 not found");

  const lessons = await Lesson.find({ grade: lop1._id, isPublished: true }).select("_id title chapter order subject").sort({ order: 1 }).lean();
  const allQuestions = await Question.find({ lesson: { $in: lessons.map((l) => l._id) } }).sort({ order: 1 }).lean();
  const questionsByLesson = new Map();
  for (const q of allQuestions) {
    const k = String(q.lesson);
    if (!questionsByLesson.has(k)) questionsByLesson.set(k, []);
    questionsByLesson.get(k).push(q);
  }
  const usableLessons = lessons.filter((l) => (questionsByLesson.get(String(l._id)) || []).length >= 5);

  const reviewContents = await ReviewContent.find({ lesson: { $in: usableLessons.map((l) => l._id) } }).lean();
  const reviewMap = new Map(reviewContents.map((r) => [String(r.lesson), r]));

  const tests = await Test.find({ grade: lop1._id, isActive: true }).lean();
  const usableTests = tests.filter((t) => (t.questions || []).length >= 5);
  const allTestQIds = [...new Set(usableTests.flatMap((t) => t.questions.map((id) => String(id))))];
  const testQuestions = await Question.find({ _id: { $in: allTestQIds } }).lean();
  const testQuestionMap = new Map(testQuestions.map((q) => [String(q._id), q]));

  // Map each test to its scope lesson IDs
  const testScopeLessons = new Map();
  for (const t of usableTests) {
    const scopeIds = [...new Set(
      t.questions
        .map((qid) => testQuestionMap.get(String(qid))?.lesson)
        .filter(Boolean)
        .map((id) => String(id))
    )];
    testScopeLessons.set(String(t._id), scopeIds);
  }

  console.log(`[seed-real] Loaded ${usableLessons.length} Lớp 1 lessons with questions, ${usableTests.length} active tests.`);

  // Build 7-day key list: [6 days ago, ..., today]
  const days = [];
  for (let i = 6; i >= 0; i--) {
    days.push(vnDayKey(new Date(now.getTime() - i * 24 * 3600 * 1000)));
  }
  console.log("[seed-real] 7-day window:", days.join(", "));

  // 3. Create 6 realistic new Lớp 1 student accounts distributed across the 7 days
  const newStudentSpecs = [
    { username: "hs.minhkhoi25", fullName: "Nguyễn Minh Khôi", dayIndex: 0, hour: 9, min: 15, skill: 0.85 },
    { username: "hs.khanhan26", fullName: "Trần Khánh An", dayIndex: 1, hour: 8, min: 40, skill: 0.90 },
    { username: "hs.quangminh27", fullName: "Lê Quang Minh", dayIndex: 1, hour: 15, min: 20, skill: 0.78 },
    { username: "hs.baongoc28", fullName: "Phạm Bảo Ngọc", dayIndex: 3, hour: 10, min: 5, skill: 0.88 },
    { username: "hs.thienan29", fullName: "Hoàng Thiên Ân", dayIndex: 4, hour: 14, min: 30, skill: 0.82 },
    { username: "hs.tuongvy30", fullName: "Vũ Tường Vy", dayIndex: 6, hour: Math.max(5, Math.min(6, currentVnHour - 1)), min: 15, skill: 0.92 },
  ];

  const createdNewStudents = [];
  for (const spec of newStudentSpecs) {
    const signupDay = days[spec.dayIndex];
    const signupTime = vnDateTime(signupDay, spec.hour, spec.min, randInt(10, 50));
    let user = await User.findOne({ username: spec.username });
    if (!user) {
      user = await User.create({
        fullName: spec.fullName,
        username: spec.username,
        password: "Hocsinh@123",
        role: "Student",
        grade: lop1._id,
        points: 0,
        status: "active",
        isActive: true,
        isTest: false,
        onboarded: true,
        dailyGoal: 3,
      });
    }
    await User.collection.updateOne(
      { _id: user._id },
      { $set: { createdAt: signupTime, updatedAt: signupTime, grade: lop1._id, status: "active", isActive: true, isTest: false, onboarded: true } }
    );
    const fresh = await User.findById(user._id).lean();
    createdNewStudents.push({ ...fresh, _signupDayIndex: spec.dayIndex, _skill: spec.skill });
  }
  console.log(`[seed-real] Ready ${createdNewStudents.length} new student accounts across the 7 days.`);

  // 4. Load existing real Lớp 1 students (exclude isTest: true)
  const existingStudents = await User.find({
    role: "Student",
    grade: lop1._id,
    isTest: { $ne: true },
    username: { $nin: newStudentSpecs.map((s) => s.username) },
  }).lean();

  // Ensure hocsinh1 and hocsinh2 have clean active status & numeric points
  for (const s of existingStudents) {
    if (s.status !== "active" || typeof s.points !== "number") {
      await User.collection.updateOne(
        { _id: s._id },
        { $set: { status: "active", isActive: true, points: typeof s.points === "number" ? s.points : 0 } }
      );
    }
  }

  // Assign each student a realistic skill profile (0.72 - 0.96)
  const allPool = [
    ...existingStudents.map((s) => ({
      ...s,
      _signupDayIndex: -1,
      _skill: s.username === "hocsinh1" ? 0.88 : 0.72 + rng() * 0.24,
    })),
    ...createdNewStudents,
  ];

  // Prioritize key demo accounts (hocsinh1, hocsinh2, minhnhut18111, sim.minhan01..sim.ducanh06) + new students
  const spotlightUsernames = new Set([
    "hocsinh1",
    "hocsinh2",
    "minhnhut18111",
    "sim.minhan01",
    "sim.baochau02",
    "sim.giahan03",
    "sim.quockhanh04",
    "sim.thuha05",
    "sim.ducanh06",
    "sim.ngocdiep07",
    "sim.tuankiet08",
    "sim.phuonglinh09",
    "sim.hainam10",
    "sim.khavy11",
    "sim.giabao12",
    "sim.maianh13",
    "zitnguyen",
    ...newStudentSpecs.map((s) => s.username),
  ]);
  const activePool = allPool.filter((s) => spotlightUsernames.has(s.username));
  const hocsinh1 = activePool.find((s) => s.username === "hocsinh1");
  const hocsinh2 = activePool.find((s) => s.username === "hocsinh2");

  // Helper to generate a valid timestamp within a day (strictly <= now - 2 min for today)
  function randomTimestampOnDay(dayIndex, afterDate = null) {
    const dayKey = days[dayIndex];
    const isToday = dayIndex === 6;
    let minMs, maxMs;
    if (isToday) {
      minMs = vnDateTime(dayKey, Math.max(5, currentVnHour - 2), 0, 0).getTime();
      maxMs = now.getTime() - 2 * 60 * 1000;
      if (minMs >= maxMs) minMs = maxMs - 45 * 60 * 1000;
    } else {
      minMs = vnDateTime(dayKey, 8, 0, 0).getTime();
      maxMs = vnDateTime(dayKey, 20, 45, 0).getTime();
    }
    if (afterDate && afterDate.getTime() + 60 * 1000 > minMs) {
      minMs = Math.min(maxMs - 60 * 1000, afterDate.getTime() + 60 * 1000);
    }
    if (minMs >= maxMs) return new Date(maxMs);
    return new Date(minMs + Math.floor(rng() * (maxMs - minMs)));
  }

  // Daily plan: [dayIndex 0..6]
  const dailyPlan = [
    { practice: 18, tests: 6, checkins: 10 }, // 2026-11-28 (T7)
    { practice: 22, tests: 8, checkins: 12 }, // 2026-11-29 (CN)
    { practice: 14, tests: 5, checkins: 9 },  // 2026-11-30 (T2)
    { practice: 16, tests: 6, checkins: 10 }, // 2026-12-01 (T3)
    { practice: 19, tests: 7, checkins: 11 }, // 2026-12-02 (T4)
    { practice: 17, tests: 6, checkins: 10 }, // 2026-12-03 (T5)
    { practice: 11, tests: 4, checkins: 8 },  // 2026-12-04 (T6 - Hôm nay)
  ];

  // Track last activity time per student for lastLoginAt
  const lastActiveMap = new Map();
  const touchStudent = (sid, ts) => {
    const key = String(sid);
    const prev = lastActiveMap.get(key);
    if (!prev || ts > prev) lastActiveMap.set(key, ts);
  };

  let totalPracticeCreated = 0;
  let totalTestsCreated = 0;
  let totalCheckInsCreated = 0;

  // Ensure hocsinh1 unlocks & practices a clean small topic test ("Chủ đề 2" or "Chủ đề 4", 3 lessons) on days 0-2 so hocsinh1 has real test history too!
  const smallTopicTests = usableTests
    .filter((t) => t.testType === "topic" && (testScopeLessons.get(String(t._id)) || []).length <= 4)
    .sort((a, b) => (testScopeLessons.get(String(a._id))?.length || 99) - (testScopeLessons.get(String(b._id))?.length || 99));

  // Pre-seed hocsinh1's 3-lesson topic path on day 0-1 so hocsinh1 naturally unlocks topic tests
  const hs1TestTarget = smallTopicTests[0];
  const hs1ScopeLessons = hs1TestTarget ? (testScopeLessons.get(String(hs1TestTarget._id)) || []) : [];

  for (let d = 0; d < 7; d++) {
    const dayKey = days[d];
    const plan = dailyPlan[d];
    const eligibleStudents = activePool.filter((s) => s._signupDayIndex <= d);
    const dayActiveStudents = new Set();

    // --- A. Practice Attempts ---
    let practiceDone = 0;

    // Guarantee spotlight students study regularly (especially hocsinh1 every day so streak = 7!)
    const guaranteedToday = [];
    if (hocsinh1) guaranteedToday.push(hocsinh1);
    if (hocsinh2 && d % 2 === 0) guaranteedToday.push(hocsinh2);
    // Any student who signed up on day d does at least 1 practice right after signup
    for (const ns of createdNewStudents) {
      if (ns._signupDayIndex === d) guaranteedToday.push(ns);
    }

    // For hocsinh1 on day 0..2, ensure they practice hs1ScopeLessons first so hs1TestTarget is unlocked
    if (hocsinh1 && d === 0 && hs1ScopeLessons.length > 0) {
      for (let idx = 0; idx < hs1ScopeLessons.length; idx++) {
        const lid = hs1ScopeLessons[idx];
        const qs = questionsByLesson.get(lid);
        if (!qs?.length) continue;
        const ts = vnDateTime(dayKey, 9 + idx * 2, randInt(5, 45), randInt(0, 59));
        await recordRealPracticeAttempt(hocsinh1, new mongoose.Types.ObjectId(lid), qs, reviewMap.get(lid), hocsinh1._skill, ts);
        touchStudent(hocsinh1._id, ts);
        dayActiveStudents.add(String(hocsinh1._id));
        practiceDone++;
        totalPracticeCreated++;
      }
    }

    for (const st of guaranteedToday) {
      if (st === hocsinh1 && d === 0 && hs1ScopeLessons.length > 0) continue;
      const lesson = pick(usableLessons);
      const qs = questionsByLesson.get(String(lesson._id));
      const ts = randomTimestampOnDay(d, st._signupDayIndex === d ? st.createdAt : null);
      await recordRealPracticeAttempt(st, lesson._id, qs, reviewMap.get(String(lesson._id)), st._skill, ts);
      touchStudent(st._id, ts);
      dayActiveStudents.add(String(st._id));
      practiceDone++;
      totalPracticeCreated++;
    }

    // Fill remaining practice count for day d across eligible students
    while (practiceDone < plan.practice) {
      const st = pick(eligibleStudents);
      const lesson = pick(usableLessons);
      const qs = questionsByLesson.get(String(lesson._id));
      const ts = randomTimestampOnDay(d, st._signupDayIndex === d ? st.createdAt : null);
      await recordRealPracticeAttempt(st, lesson._id, qs, reviewMap.get(String(lesson._id)), st._skill, ts);
      touchStudent(st._id, ts);
      dayActiveStudents.add(String(st._id));
      practiceDone++;
      totalPracticeCreated++;
    }

    // --- B. Test Attempts (ONLY tests unlocked for that student!) ---
    let testsDone = 0;
    const statusCache = new Map();

    // Ensure hocsinh1 takes hs1TestTarget on day 1 and day 6 (today!) to show improvement & history
    if (hocsinh1 && hs1TestTarget && (d === 1 || d === 6)) {
      const ls = await learningStatus(hs1TestTarget, hocsinh1._id, statusCache);
      if (!ls.locked) {
        const ts = randomTimestampOnDay(d);
        const targetAcc = d === 1 ? 0.8 : 0.95; // shows real improvement over time!
        await recordRealTestAttempt(hocsinh1, hs1TestTarget, testQuestionMap, targetAcc, ts);
        touchStudent(hocsinh1._id, ts);
        dayActiveStudents.add(String(hocsinh1._id));
        testsDone++;
        totalTestsCreated++;
      }
    }

    let safetyGuard = 0;
    while (testsDone < plan.tests && safetyGuard < 200) {
      safetyGuard++;
      const st = pick(eligibleStudents);
      // Try finding an unlocked test for this student
      const shuffledTests = shuffle(usableTests);
      let chosenTest = null;
      for (const t of shuffledTests) {
        const ls = await learningStatus(t, st._id, statusCache);
        if (!ls.locked) {
          chosenTest = t;
          break;
        }
      }
      if (!chosenTest) continue;
      const ts = randomTimestampOnDay(d, st._signupDayIndex === d ? st.createdAt : null);
      await recordRealTestAttempt(st, chosenTest, testQuestionMap, st._skill, ts);
      touchStudent(st._id, ts);
      dayActiveStudents.add(String(st._id));
      testsDone++;
      totalTestsCreated++;
    }

    // --- C. Check-Ins (consecutive streak, real rewardPoints) ---
    // Prioritize students who were active today + hocsinh1 (7-day streak!)
    const checkinCandidates = [
      ...(hocsinh1 ? [hocsinh1] : []),
      ...eligibleStudents.filter((s) => dayActiveStudents.has(String(s._id)) && s !== hocsinh1),
      ...shuffle(eligibleStudents.filter((s) => !dayActiveStudents.has(String(s._id)))),
    ];

    let checkInsTodayCount = await CheckIn.countDocuments({ dayKey });
    for (const st of checkinCandidates) {
      if (checkInsTodayCount >= plan.checkins) break;
      const ts = randomTimestampOnDay(d, st._signupDayIndex === d ? st.createdAt : null);
      const inserted = await recordRealCheckIn(st._id, dayKey, ts);
      if (inserted) {
        touchStudent(st._id, ts);
        checkInsTodayCount++;
        totalCheckInsCreated++;
      }
    }

    console.log(`[seed-real] Day ${dayKey}: +${practiceDone} practice, +${testsDone} tests, checkins=${checkInsTodayCount}`);
  }

  // 5. Award any newly earned badges & update lastLoginAt for every active student
  let totalBadgesAwarded = 0;
  for (const [sid, lastTs] of lastActiveMap.entries()) {
    await User.collection.updateOne(
      { _id: new mongoose.Types.ObjectId(sid) },
      { $set: { lastLoginAt: lastTs } }
    );
    const awarded = await checkAndAwardBadges(new mongoose.Types.ObjectId(sid));
    totalBadgesAwarded += awarded.length;
  }

  console.log(`[seed-real] DONE! Added: ${totalPracticeCreated} practice attempts, ${totalTestsCreated} test attempts, ${totalCheckInsCreated} check-ins, ${totalBadgesAwarded} new badges.`);
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("[seed-real] Error:", err);
  process.exit(1);
});
