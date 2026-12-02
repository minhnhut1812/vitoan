require("dotenv").config({ override: true });
const mongoose = require("mongoose");
const User = require("../models/User");
const Lesson = require("../models/Lesson");
const Test = require("../models/Test");
const Attempt = require("../models/Attempt");
const TestAttempt = require("../models/TestAttempt");
const CheckIn = require("../models/CheckIn");
const { vnDayKey } = require("../utils/checkin");

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("[seed] Đã kết nối MongoDB thành công.");

  const students = await User.find({ role: "Student", status: "active" });
  if (students.length === 0) {
    console.error("[seed] Không tìm thấy học sinh nào.");
    process.exit(1);
  }

  const lessons = await Lesson.find({ isPublished: true }).select("_id");
  const tests = await Test.find({ isActive: true }).select("_id questions");

  if (lessons.length === 0 || tests.length === 0) {
    console.error("[seed] Không đủ bài học hoặc bài kiểm tra.");
    process.exit(1);
  }

  const now = new Date();
  console.log(`[seed] Thời gian hiện tại: ${now.toISOString()} (${vnDayKey(now)})`);

  // Phân bổ lượt làm bài cho 7 ngày qua (từ 6 ngày trước đến hôm nay)
  // [ngày 6 trước, ngày 5 trước, ..., hôm nay]
  const pattern = [
    { practice: 10, tests: 4 }, // Thứ 6
    { practice: 18, tests: 7 }, // Thứ 7
    { practice: 22, tests: 9 }, // CN
    { practice: 14, tests: 5 }, // Thứ 2
    { practice: 16, tests: 6 }, // Thứ 3
    { practice: 15, tests: 4 }, // Thứ 4
    { practice: 12, tests: 5 }, // Thứ 5 (Hôm nay)
  ];

  const newAttempts = [];
  const newTestAttempts = [];
  const newCheckIns = [];

  for (let i = 0; i < 7; i++) {
    const daysAgo = 6 - i;
    const dateObj = new Date(now.getTime() - daysAgo * 24 * 3600 * 1000);
    const dayKey = vnDayKey(dateObj);
    const { practice, tests: testCount } = pattern[i];

    console.log(`[seed] Tạo dữ liệu cho ngày ${dayKey}: ${practice} luyện tập, ${testCount} kiểm tra`);

    // 1. Tạo Attempts (Luyện tập)
    for (let p = 0; p < practice; p++) {
      const student = students[Math.floor(Math.random() * students.length)];
      const lesson = lessons[Math.floor(Math.random() * lessons.length)];
      const hour = 8 + Math.floor(Math.random() * 13); // 8:00 - 20:00
      const minute = Math.floor(Math.random() * 60);
      const second = Math.floor(Math.random() * 60);

      // Tạo thời gian cụ thể trong ngày (UTC+7)
      const recordDate = new Date(dateObj);
      recordDate.setHours(hour, minute, second, 0);

      const totalQuestions = 10;
      const score = Math.floor(Math.random() * 4) + 7; // 7 - 10 điểm
      const durationSeconds = Math.floor(Math.random() * 180) + 90; // 90 - 270s

      newAttempts.push({
        student: student._id,
        lesson: lesson._id,
        answers: [],
        score,
        totalQuestions,
        durationSeconds,
        createdAt: recordDate,
        updatedAt: recordDate,
      });
    }

    // 2. Tạo TestAttempts (Kiểm tra)
    for (let t = 0; t < testCount; t++) {
      const student = students[Math.floor(Math.random() * students.length)];
      const test = tests[Math.floor(Math.random() * tests.length)];
      const hour = 9 + Math.floor(Math.random() * 12);
      const minute = Math.floor(Math.random() * 60);
      const second = Math.floor(Math.random() * 60);

      const recordDate = new Date(dateObj);
      recordDate.setHours(hour, minute, second, 0);

      const totalQuestions = test.questions?.length || 10;
      const score = Math.max(1, totalQuestions - Math.floor(Math.random() * 3));
      const durationSeconds = Math.floor(Math.random() * 400) + 200;

      newTestAttempts.push({
        student: student._id,
        test: test._id,
        answers: [],
        score,
        totalQuestions,
        durationSeconds,
        createdAt: recordDate,
        updatedAt: recordDate,
      });
    }

    // 3. Tạo CheckIn (Điểm danh)
    // Chọn 4-8 học sinh điểm danh mỗi ngày
    const checkedInCount = Math.floor(Math.random() * 5) + 4;
    const shuffledStudents = [...students].sort(() => Math.random() - 0.5).slice(0, checkedInCount);
    for (const st of shuffledStudents) {
      newCheckIns.push({
        student: st._id,
        dayKey,
        streak: Math.floor(Math.random() * 5) + 1,
        rewardPoints: 10,
        createdAt: new Date(dateObj),
        updatedAt: new Date(dateObj),
      });
    }
  }

  // Cập nhật ngày tạo cho 3 học sinh gần nhất để có thống kê "học sinh mới" trong 7 ngày
  const recentStudents = await User.find({ role: "Student" }).sort({ createdAt: -1 }).limit(3);
  if (recentStudents[0]) {
    recentStudents[0].createdAt = new Date(now.getTime() - 1 * 24 * 3600 * 1000);
    await recentStudents[0].save();
  }
  if (recentStudents[1]) {
    recentStudents[1].createdAt = new Date(now.getTime() - 3 * 24 * 3600 * 1000);
    await recentStudents[1].save();
  }
  if (recentStudents[2]) {
    recentStudents[2].createdAt = new Date(now.getTime() - 5 * 24 * 3600 * 1000);
    await recentStudents[2].save();
  }

  // Chèn vào MongoDB
  const insAttempts = await Attempt.insertMany(newAttempts);
  console.log(`[seed] Đã thêm thành công ${insAttempts.length} bản ghi vào collection 'attempts'`);

  const insTestAttempts = await TestAttempt.insertMany(newTestAttempts);
  console.log(`[seed] Đã thêm thành công ${insTestAttempts.length} bản ghi vào collection 'testattempts'`);

  // Thêm checkins (bỏ qua nếu trùng student + dayKey)
  let checkInSuccess = 0;
  for (const c of newCheckIns) {
    try {
      await CheckIn.updateOne(
        { student: c.student, dayKey: c.dayKey },
        { $setOnInsert: c },
        { upsert: true }
      );
      checkInSuccess++;
    } catch {}
  }
  console.log(`[seed] Đã cập nhật ${checkInSuccess} bản ghi vào collection 'checkins'`);

  console.log("[seed] Hoàn tất nạp dữ liệu hoạt động 7 ngày vào MongoDB!");
  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("[seed] Lỗi khi thêm dữ liệu:", err);
  process.exit(1);
});
