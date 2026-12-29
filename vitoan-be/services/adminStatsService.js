// ============================================================================
// TỔNG QUAN TRANG QUẢN TRỊ: số liệu, hoạt động 7 ngày, việc cần để ý.
// ============================================================================
const User = require("../models/User");
const Lesson = require("../models/Lesson");
const Question = require("../models/Question");
const PracticeSet = require("../models/PracticeSet");
const Test = require("../models/Test");
const Attempt = require("../models/Attempt");
const TestAttempt = require("../models/TestAttempt");
const CheckIn = require("../models/CheckIn");
const Article = require("../models/Article");
const RewardRedemption = require("../models/RewardRedemption");
const Reward = require("../models/Reward");
const { vnDayKey } = require("../utils/vnDate");

const DAY_MS = 24 * 3600 * 1000;
const ACTIVITY_DAYS = 7;
const INACTIVE_DAYS = 14;
const MIN_TEST_QUESTIONS = 8; // đề dưới số câu này bị cảnh báo
const RECENT_STUDENTS = 6;

// Đếm bản ghi theo ngày (giờ VN) kể từ `since`.
async function countByDay(Model, since, excludeStudents = []) {
  const match = { createdAt: { $gte: since } };
  if (excludeStudents.length) match.student = { $nin: excludeStudents };
  const rows = await Model.aggregate([
    { $match: match },
    { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "+07:00" } }, count: { $sum: 1 } } },
  ]);
  return Object.fromEntries(rows.map((r) => [r._id, r.count]));
}

// Những việc admin cần để ý: bài chưa có câu hỏi, đề quá ngắn, quà hết hàng, học sinh bỏ học.
async function attentionItems(testers = []) {
  const studentFilter = testers.length ? { student: { $nin: testers } } : {};
  const [perLesson, publishedLessons, tests, rewardsOut, recentActive, students] = await Promise.all([
    Question.aggregate([{ $group: { _id: "$lesson", n: { $sum: 1 } } }]),
    Lesson.find({ isPublished: true }).select("title grade subject order").populate("grade", "name order").populate("subject", "name").lean(),
    Test.find({ isActive: true }).select("title questions grade subject").populate("grade", "name order").populate("subject", "name").lean(),
    Reward.find({ isActive: true, stock: 0 }).select("name").lean(),
    Attempt.distinct("student", { createdAt: { $gte: new Date(Date.now() - INACTIVE_DAYS * DAY_MS) }, ...studentFilter }),
    User.countDocuments({ role: "Student", status: "active", isTest: { $ne: true } }),
  ]);
  const withQuestions = new Set(perLesson.map((r) => String(r._id)));
  const emptyLessons = publishedLessons.filter((l) => !withQuestions.has(String(l._id)));
  const thinTests = tests.filter((t) => (t.questions || []).length < MIN_TEST_QUESTIONS);

  // Sắp xếp bài học thiếu câu hỏi theo thứ tự lớp 1 đến 5
  const getGradeOrder = (x) => {
    if (typeof x.grade?.order === "number") return x.grade.order;
    const m = (x.grade?.name || "").match(/\d+/);
    return m ? parseInt(m[0], 10) : 999;
  };
  emptyLessons.sort((a, b) => {
    const gA = getGradeOrder(a);
    const gB = getGradeOrder(b);
    if (gA !== gB) return gA - gB;
    const sA = a.subject?.name || "";
    const sB = b.subject?.name || "";
    if (sA !== sB) return sA.localeCompare(sB, "vi");
    return (a.order || 0) - (b.order || 0);
  });

  const label = (x) => [x.grade?.name, x.subject?.name].filter(Boolean).join(" · ");
  const items = [];
  if (emptyLessons.length)
    items.push({
      key: "empty-lessons",
      level: "warn",
      title: `${emptyLessons.length} bài học đang hiện nhưng chưa có câu hỏi`,
      hint: "Học sinh vào bài không có gì để luyện tập.",
      to: `/admin/bai-hoc/${emptyLessons[0]._id}/cau-hoi`,
      samples: emptyLessons.slice(0, 4).map((l) => ({ text: `${label(l)} — ${l.title}`, to: `/admin/bai-hoc/${l._id}/cau-hoi` })),
    });
  if (thinTests.length)
    items.push({
      key: "thin-tests",
      level: "warn",
      title: `${thinTests.length} bài kiểm tra có dưới ${MIN_TEST_QUESTIONS} câu`,
      hint: "Đề quá ngắn nên điểm không phản ánh đúng năng lực.",
      to: "/admin/kiem-tra",
      samples: thinTests.slice(0, 4).map((t) => ({ text: `${t.title} (${(t.questions || []).length} câu)`, to: `/admin/kiem-tra?edit=${t._id}` })),
    });
  if (rewardsOut.length)
    items.push({
      key: "rewards-out",
      level: "info",
      title: `${rewardsOut.length} phần quà đang hiện nhưng đã hết hàng`,
      hint: "Ẩn hoặc nhập thêm số lượng để học sinh không bấm đổi bị báo hết.",
      to: "/admin/doi-diem",
      samples: rewardsOut.slice(0, 4).map((r) => ({ text: r.name, to: "/admin/doi-diem" })),
    });
  const inactive = Math.max(0, students - recentActive.length);
  if (students > 0 && inactive / students > 0.5)
    items.push({
      key: "inactive",
      level: "info",
      title: `${inactive}/${students} học sinh chưa làm bài nào trong 14 ngày qua`,
      hint: "Cân nhắc đăng tin, thêm nhiệm vụ hoặc quà để kéo các em quay lại.",
      to: "/admin/tai-khoan",
      samples: [],
    });
  return items;
}

async function overview() {
  const startOfToday = new Date();
  startOfToday.setHours(0, 0, 0, 0);

  // Loại trừ tài khoản thử nghiệm (isTest: true) khỏi thống kê quản trị viên
  const testers = await User.find({ isTest: true }).distinct("_id");
  const nonTesterStudent = testers.length ? { student: { $nin: testers } } : {};

  const [
    totalStudents,
    totalAdmins,
    totalLessons,
    totalQuestions,
    totalPracticeSets,
    totalTests,
    practiceAttemptsToday,
    testAttemptsToday,
    recentStudents,
    checkinsToday,
    totalArticles,
    totalRedemptions,
  ] = await Promise.all([
    User.countDocuments({ role: "Student", isTest: { $ne: true } }),
    User.countDocuments({ role: { $in: ["Manager", "Admin"] } }),
    Lesson.countDocuments(),
    Question.countDocuments(),
    PracticeSet.countDocuments(),
    Test.countDocuments(),
    Attempt.countDocuments({ createdAt: { $gte: startOfToday }, ...nonTesterStudent }),
    TestAttempt.countDocuments({ createdAt: { $gte: startOfToday }, ...nonTesterStudent }),
    User.find({ role: "Student", isTest: { $ne: true } }).sort({ createdAt: -1 }).limit(RECENT_STUDENTS).populate("grade", "name"),
    CheckIn.countDocuments({ dayKey: vnDayKey(), ...nonTesterStudent }),
    Article.countDocuments(),
    RewardRedemption.countDocuments(),
  ]);

  // Hoạt động 7 ngày gần nhất: lượt luyện tập + lượt kiểm tra + học sinh mới
  const since = new Date(Date.now() - ACTIVITY_DAYS * DAY_MS);
  const [practiceByDay, testByDay, signupByDay] = await Promise.all([
    countByDay(Attempt, since, testers),
    countByDay(TestAttempt, since, testers),
    User.aggregate([
      { $match: { role: "Student", isTest: { $ne: true }, createdAt: { $gte: since } } },
      { $group: { _id: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: "+07:00" } }, count: { $sum: 1 } } },
    ]).then((rows) => Object.fromEntries(rows.map((r) => [r._id, r.count]))),
  ]);
  const activity = Array.from({ length: ACTIVITY_DAYS }, (_, i) => {
    const day = vnDayKey(new Date(Date.now() - (ACTIVITY_DAYS - 1 - i) * DAY_MS));
    return { day, practice: practiceByDay[day] || 0, tests: testByDay[day] || 0, signups: signupByDay[day] || 0 };
  });

  return {
    totalStudents,
    totalAdmins,
    totalLessons,
    totalQuestions,
    totalPracticeSets,
    totalTests,
    attemptsToday: practiceAttemptsToday + testAttemptsToday,
    checkinsToday,
    totalArticles,
    totalRedemptions,
    activity,
    attention: await attentionItems(testers),
    recentStudents: recentStudents.map((s) => ({
      id: s._id,
      fullName: s.fullName,
      username: s.username,
      avatarUrl: s.avatarUrl,
      grade: s.grade,
      createdAt: s.createdAt,
    })),
  };
}

module.exports = { overview };
