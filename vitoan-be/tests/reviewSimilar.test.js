// Kiểm thử Ôn lại câu sai với câu hỏi tương tự tạm thời (không lưu vào DB) + lọc theo môn
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });
process.env.DISABLE_AI_SIMILAR = "true";

const mongoose = require("mongoose");
const app = require("../app");
const User = require("../models/User");
const Grade = require("../models/Grade");
const Subject = require("../models/Subject");
const Lesson = require("../models/Lesson");
const Question = require("../models/Question");
const Attempt = require("../models/Attempt");
const ReviewLog = require("../models/ReviewLog");
const reviewService = require("../services/reviewService");
const { tryArithmeticVariant, validateAiVariant } = require("../services/ai/similarQuestions");

const USERNAME = "qa_review_similar_tmp";
const PASS = "TestReview@123";

let server;
let baseUrl;
let token;
let student;
let toanSubject;
let tvSubject;
let mathQuestion;
let tvQuestion;
let createdQuestionIds = [];

async function call(method, url, authToken, body) {
  const r = await fetch(`${baseUrl}/api${url}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(authToken ? { Authorization: `Bearer ${authToken}` } : {}),
    },
    body: body !== undefined ? JSON.stringify(body) : undefined,
  });
  const json = await r.json().catch(() => null);
  return { status: r.status, body: json };
}

test.before(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  const { port } = server.address();
  baseUrl = `http://127.0.0.1:${port}`;

  // Dọn dữ liệu cũ nếu có
  const old = await User.findOne({ username: USERNAME });
  if (old) {
    await Promise.all([
      Attempt.deleteMany({ student: old._id }),
      ReviewLog.deleteMany({ student: old._id }),
      User.deleteOne({ _id: old._id }),
    ]);
  }

  const grade1 = await Grade.findOne().sort({ order: 1 }).lean();
  const subjects = await Subject.find().lean();
  toanSubject = subjects.find((s) => s.slug === "toan") || subjects[0];
  tvSubject = subjects.find((s) => s.slug === "tieng-viet") || subjects[1] || subjects[0];

  const [mathLesson, tvLesson] = await Promise.all([
    Lesson.findOne({ grade: grade1._id, subject: toanSubject._id, isPublished: { $ne: false } }).lean(),
    Lesson.findOne({ grade: grade1._id, subject: tvSubject._id, isPublished: { $ne: false } }).lean(),
  ]);
  assert.ok(mathLesson, "Cần ít nhất 1 bài Toán để chạy test");
  assert.ok(tvLesson, "Cần ít nhất 1 bài Tiếng Việt để chạy test");

  // Tạo học sinh tạm và đăng nhập lấy accessToken
  student = await User.create({
    username: USERNAME,
    password: PASS,
    fullName: "Học Sinh Ôn Tập Test",
    role: "Student",
    grade: grade1._id,
    isTest: true,
    isActive: true,
    status: "active",
  });
  const login = await call("POST", "/auth/login", null, { username: USERNAME, password: PASS });
  assert.equal(login.status, 200);
  token = login.body.data.accessToken;

  // Tạo 2 câu hỏi tạm cho 2 môn khác nhau và ghi nhận học sinh làm sai
  mathQuestion = await Question.create({
    lesson: mathLesson._id,
    type: "multiple_choice",
    text: "Tính: 3 + 4 = ?",
    choices: ["6", "7", "8", "9"],
    correctIndex: 1,
    explanation: "3 + 4 = 7",
  });
  tvQuestion = await Question.create({
    lesson: tvLesson._id,
    type: "fill_blank",
    text: "Điền chữ còn thiếu: con ___èo",
    correctText: "m",
    explanation: "con mèo",
  });
  createdQuestionIds = [mathQuestion._id, tvQuestion._id];

  await Attempt.create({
    student: student._id,
    lesson: mathLesson._id,
    score: 0,
    totalQuestions: 1,
    answers: [{ question: mathQuestion._id, selectedIndex: 0, correct: false }],
  });
  await Attempt.create({
    student: student._id,
    lesson: tvLesson._id,
    score: 0,
    totalQuestions: 1,
    answers: [{ question: tvQuestion._id, textAnswer: "n", correct: false }],
  });
});

test.after(async () => {
  if (student) {
    await Promise.all([
      Attempt.deleteMany({ student: student._id }),
      ReviewLog.deleteMany({ student: student._id }),
      User.deleteOne({ _id: student._id }),
    ]);
  }
  if (createdQuestionIds.length) {
    await Question.deleteMany({ _id: { $in: createdQuestionIds } });
  }
  if (server) await new Promise((r) => server.close(r));
  await mongoose.disconnect();
});

test("unit: sinh câu tương tự số học đổi số và tính đúng đáp án", () => {
  const origMc = {
    type: "multiple_choice",
    text: "Tính: 5 + 3 = ?",
    choices: ["7", "8", "9", "10"],
    correctIndex: 1,
  };
  const v1 = tryArithmeticVariant(origMc);
  assert.ok(v1);
  assert.notEqual(v1.text, origMc.text);
  assert.equal(v1.choices.length, 4);
  assert.equal(new Set(v1.choices).size, 4);
  const m = v1.text.match(/(\d+)\s*\+\s*(\d+)/);
  assert.ok(m);
  assert.equal(Number(v1.choices[v1.correctIndex]), Number(m[1]) + Number(m[2]));

  const origFill = {
    type: "fill_blank",
    text: "Điền số thích hợp: 9 - 2 = ___",
    correctText: "7",
  };
  const v2 = tryArithmeticVariant(origFill);
  assert.ok(v2);
  assert.notEqual(v2.text, origFill.text);
  assert.ok(v2.text.includes("___"));
  const m2 = v2.text.match(/(\d+)\s*-\s*(\d+)/);
  assert.ok(m2);
  assert.equal(Number(v2.correctText), Number(m2[1]) - Number(m2[2]));
});

test("unit: validateAiVariant từ chối câu trùng nguyên văn hoặc nhắc hình bên khi không có ảnh", () => {
  const orig = {
    type: "multiple_choice",
    text: "Tính: 2 + 2 = ?",
    choices: ["3", "4", "5", "6"],
    correctIndex: 1,
    imageUrl: "/uploads/demo.png",
  };
  assert.equal(validateAiVariant(orig, { text: "Tính: 2 + 2 = ?", choices: ["3", "4", "5", "6"], correctIndex: 1 }), null);
  assert.equal(validateAiVariant(orig, { text: "Nhìn hình bên có mấy hình vuông?", choices: ["1", "2", "3", "4"], correctIndex: 1 }), null);

  const ok = validateAiVariant(orig, {
    text: "Tính: 4 + 3 = ?",
    choices: ["6", "7", "8", "9"],
    correctIndex: 1,
    explanation: "4 + 3 = 7",
  });
  assert.ok(ok);
  assert.equal(ok.imageUrl, "");
  assert.equal(ok.choices[ok.correctIndex], "7");
});

test("API: lọc summary theo môn, sinh câu tương tự KHÔNG lưu DB, chấm đúng bằng variantId và nhớ chắc sau 2 lần đúng", async () => {
  // 1. Summary tổng & summary lọc theo môn Toán
  const sumAll = await call("GET", "/practice-review/summary", token);
  assert.equal(sumAll.status, 200);
  assert.equal(sumAll.body.data.due, 2);
  assert.equal(sumAll.body.data.totalAll, 2);
  assert.ok(Array.isArray(sumAll.body.data.bySubject));

  const sumToan = await call("GET", `/practice-review/summary?subject=${toanSubject._id}`, token);
  assert.equal(sumToan.status, 200);
  assert.equal(sumToan.body.data.due, 1);
  assert.equal(sumToan.body.data.totalAll, 2);

  // 2. Đếm số lượng Question trong DB TRƯỚC khi tạo phiên ôn
  const countBefore = await Question.countDocuments();

  // 3. Mở phiên ôn môn Toán → sinh câu hỏi tương tự tạm thời
  const sess1 = await call("POST", "/practice-review/session", token, { subject: String(toanSubject._id) });
  assert.equal(sess1.status, 200);
  assert.equal(sess1.body.data.questions.length, 1);

  const q1 = sess1.body.data.questions[0];
  assert.equal(String(q1._id), String(mathQuestion._id));
  assert.equal(q1.isSimilar, true);
  assert.ok(q1.variantId, "Phải có variantId cho câu hỏi tương tự");
  assert.notEqual(q1.text, mathQuestion.text, "Không được lặp lại y chang câu sai gốc");
  assert.ok(!("correctIndex" in q1) && !("correctText" in q1), "Không được lộ đáp án");

  // Kiểm tra chắc chắn KHÔNG lưu thêm bất kỳ Question nào vào DB
  assert.equal(await Question.countDocuments(), countBefore, "Câu hỏi tương tự không được lưu vào DB");

  // 4. Trả lời đúng lần 1 dựa trên biến thể tạm trong RAM
  const stored1 = reviewService._ephemeralVariants.get(q1.variantId);
  assert.ok(stored1, "Biến thể phải tồn tại trong bộ nhớ tạm");
  const ans1 = await call("POST", "/practice-review/answer", token, {
    question: q1._id,
    variantId: q1.variantId,
    selectedIndex: stored1.question.correctIndex,
    subject: String(toanSubject._id),
  });
  assert.equal(ans1.status, 200);
  assert.equal(ans1.body.data.correct, true);
  assert.equal(ans1.body.data.pointsEarned, 2);
  assert.equal(ans1.body.data.mastered, false);
  assert.equal(ans1.body.data.needMore, 1);

  // Không cho dùng lại variantId đã chấm
  const replay = await call("POST", "/practice-review/answer", token, {
    question: q1._id,
    variantId: q1.variantId,
    selectedIndex: stored1.question.correctIndex,
  });
  assert.equal(replay.status, 404);

  // 5. Mở phiên ôn lần 2 cho môn Toán → trả lời đúng lần 2 → nhớ chắc (mastered = true)
  const sess2 = await call("POST", "/practice-review/session", token, { subject: String(toanSubject._id) });
  assert.equal(sess2.status, 200);
  assert.equal(sess2.body.data.questions.length, 1);
  const q2 = sess2.body.data.questions[0];
  assert.notEqual(q2.text, mathQuestion.text);
  const stored2 = reviewService._ephemeralVariants.get(q2.variantId);
  assert.ok(stored2);

  const ans2 = await call("POST", "/practice-review/answer", token, {
    question: q2._id,
    variantId: q2.variantId,
    selectedIndex: stored2.question.correctIndex,
    subject: String(toanSubject._id),
  });
  assert.equal(ans2.status, 200);
  assert.equal(ans2.body.data.correct, true);
  assert.equal(ans2.body.data.mastered, true);
  assert.equal(ans2.body.data.needMore, 0);
  assert.equal(ans2.body.data.totalDue, 0);

  // Đếm lại Question trong DB SAU toàn bộ phiên ôn → hoàn toàn không đổi
  assert.equal(await Question.countDocuments(), countBefore, "Không có câu hỏi ôn tập nào được lưu vào DB");
});

test("API: xem câu sai cũ của bài, sinh 5 câu tương tự đa dạng dạng câu, lấy gợi ý AI và hoàn tất trọn 5 câu không lỗi", async () => {
  // Lấy lại lessonId của câu Tiếng Việt (vẫn đang trong hàng đợi cần ôn) và thêm lại 1 lần sai cho câu Toán để test bộ 5 câu số học đa dạng
  await Attempt.create({
    student: student._id,
    lesson: mathQuestion.lesson,
    score: 0,
    totalQuestions: 1,
    answers: [{ question: mathQuestion._id, selectedIndex: 0, correct: false }],
  });

  // 1. Lấy danh sách câu sai cũ của bài Toán
  const lm = await call("GET", `/practice-review/lesson/${mathQuestion.lesson}/mistakes`, token);
  assert.equal(lm.status, 200);
  assert.equal(lm.body.data.mistakes.length, 1);
  assert.equal(String(lm.body.data.mistakes[0]._id), String(mathQuestion._id));
  assert.equal(lm.body.data.mistakes[0].text, mathQuestion.text);

  const countBefore = await Question.countDocuments();

  // 2. Từ câu sai cũ này → sinh 5 câu tương tự đa dạng dạng câu hỏi
  const drill = await call("POST", "/practice-review/session", token, {
    sourceQuestion: String(mathQuestion._id),
    count: 5,
    diverseTypes: true,
  });
  assert.equal(drill.status, 200);
  assert.equal(drill.body.data.mode, "similar_drill");
  assert.equal(drill.body.data.questions.length, 5);
  const uniqueTypes = new Set(drill.body.data.questions.map((q) => q.type));
  assert.ok(uniqueTypes.size >= 4, `Kỳ vọng ít nhất 4 dạng câu khác nhau, nhận được: ${[...uniqueTypes].join(", ")}`);
  assert.equal(await Question.countDocuments(), countBefore, "5 câu tương tự đa dạng không được lưu vào DB");

  // 3. Lấy gợi ý AI cho câu tương tự đầu tiên
  const firstQ = drill.body.data.questions[0];
  const hintRes = await call("POST", "/practice-review/hint", token, { variantId: firstQ.variantId });
  assert.equal(hintRes.status, 200);
  assert.ok(typeof hintRes.body.data.hint === "string" && hintRes.body.data.hint.length > 5);

  // 4. Trả lời đúng trọn bộ 5 câu (dù câu 2 đã nhớ chắc, câu 3-5 vẫn chấm 200 mượt mà và không bị cày thêm điểm)
  for (let i = 0; i < drill.body.data.questions.length; i++) {
    const q = drill.body.data.questions[i];
    const stored = reviewService._ephemeralVariants.get(q.variantId);
    assert.ok(stored);
    const isFill = stored.question.type === "fill_blank" || stored.question.type === "listen_fill";
    const ansPayload = isFill
      ? { question: q._id, variantId: q.variantId, textAnswer: stored.question.correctText }
      : { question: q._id, variantId: q.variantId, selectedIndex: stored.question.correctIndex };
    const res = await call("POST", "/practice-review/answer", token, ansPayload);
    assert.equal(res.status, 200, `Câu ${i + 1}/5 phải chấm thành công`);
    assert.equal(res.body.data.correct, true);
    if (i < 2) assert.equal(res.body.data.pointsEarned, 2);
    else assert.equal(res.body.data.pointsEarned, 0);
  }

  assert.equal(await Question.countDocuments(), countBefore, "DB Question vẫn hoàn toàn không đổi");
});
