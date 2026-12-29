// Kiểm thử Giai đoạn 3 Game Nông Trại Học Tập ViToan:
// 1. Nhiệm vụ Nông trại Hàng ngày (Học bài, Chăm vườn, Thu hoạch, Đơn hàng) + Rương thưởng đặc biệt (3/4 NV)
// 2. Chuỗi Nhiệm vụ Học tập 30 Ngày đồng bộ từ bài học thật (tặng đủ 8 nhóm vật phẩm: hạt, phân, thuốc, chậu, trứng/đồ ăn/giường/đồ chơi Pet)
// 3. Chống nhận trùng & mở Chu kỳ 30 Ngày tiếp theo
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const mongoose = require("mongoose");
const app = require("../app");
const User = require("../models/User");
const Grade = require("../models/Grade");
const Lesson = require("../models/Lesson");
const Attempt = require("../models/Attempt");
const FarmProfile = require("../models/FarmProfile");
const FarmPlot = require("../models/FarmPlot");
const FarmInventory = require("../models/FarmInventory");
const FarmJourney30 = require("../models/FarmJourney30");
const FarmDailyQuestClaim = require("../models/FarmDailyQuestClaim");

const USERNAME = "qa_farm_p3_tmp";
const PASS = "TestFarm3@123";

let server;
let baseUrl;
let token;
let student;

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

async function cleanupUser(id) {
  if (!id) return;
  await Promise.all([
    FarmProfile.deleteMany({ student: id }),
    FarmPlot.deleteMany({ student: id }),
    FarmInventory.deleteMany({ student: id }),
    FarmJourney30.deleteMany({ student: id }),
    FarmDailyQuestClaim.deleteMany({ student: id }),
    Attempt.deleteMany({ student: id }),
    User.deleteOne({ _id: id }),
  ]);
}

test.before(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const old = await User.findOne({ username: USERNAME }).select("_id").lean();
  await cleanupUser(old?._id);

  const grade = await Grade.findOne({}).sort({ order: 1 }).lean();
  student = await User.create({
    fullName: "Học Sinh Chăm Chỉ QA",
    username: USERNAME,
    password: PASS,
    role: "Student",
    grade: grade?._id,
    points: 30,
    isTest: true,
    isActive: true,
    status: "active",
  });

  const login = await call("POST", "/auth/login", null, { username: USERNAME, password: PASS });
  assert.equal(login.status, 200);
  token = login.body.data.accessToken;
});

test.after(async () => {
  await cleanupUser(student?._id);
  if (server) await new Promise((r) => server.close(r));
  await mongoose.disconnect();
});

test("GĐ3: Nhiệm vụ Ngày + Rương thưởng đặc biệt & Hành trình Học tập 30 Ngày đủ 8 loại vật phẩm + chống nhận trùng", async () => {
  // 1. Lấy danh sách nhiệm vụ ban đầu → đủ 4 nhiệm vụ ngày, 30 mốc hành trình chứa đủ cả 8 nhóm vật phẩm
  const init = await call("GET", "/farm/quests", token);
  assert.equal(init.status, 200);
  assert.equal(init.body.data.dailyQuests.length, 5);
  assert.equal(init.body.data.journey30.days.length, 30);
  assert.equal(init.body.data.journey30.completedDays, 0);

  const rewardedCategories = new Set();
  for (const d of init.body.data.journey30.days) {
    for (const it of d.rewards.items) rewardedCategories.add(it.category);
  }
  for (const expected of ["seed", "fertilizer", "pesticide", "pot", "pet_egg", "pet_food", "pet_bed", "pet_toy"]) {
    assert.ok(rewardedCategories.has(expected), `Hành trình 30 ngày phải có phần thưởng nhóm ${expected}`);
  }

  // 2. Chặn nhận khi chưa hoàn thành bài học
  assert.equal((await call("POST", "/farm/quests/daily/daily_study/claim", token)).status, 400);
  assert.equal((await call("POST", "/farm/quests/journey/1/claim", token)).status, 400);

  // 3. Làm 1 bài luyện tập thật hôm nay → mở khóa daily_study & Ngày 1 của hành trình 30 ngày
  const lesson = await Lesson.findOne({}).select("_id").lean();
  await Attempt.create({
    student: student._id,
    lesson: lesson?._id || new mongoose.Types.ObjectId(),
    score: 9,
    totalQuestions: 10,
    durationSeconds: 45,
  });

  const afterStudy = await call("GET", "/farm/quests", token);
  assert.equal(afterStudy.body.data.todayStudied, true);
  assert.equal(afterStudy.body.data.journey30.completedDays, 1);
  assert.equal(afterStudy.body.data.journey30.days[0].canClaim, true);
  assert.equal(afterStudy.body.data.dailyQuests.find((q) => q.code === "daily_study").canClaim, true);

  // Nhận thưởng daily_study & kiểm tra chống nhận trùng
  const claimStudy = await call("POST", "/farm/quests/daily/daily_study/claim", token);
  assert.equal(claimStudy.status, 200);
  assert.equal(claimStudy.body.data.rewards.gold, 15);
  assert.equal((await call("POST", "/farm/quests/daily/daily_study/claim", token)).status, 400);

  // Nhận thưởng Ngày 1 Hành trình 30 ngày & kiểm tra chống nhận trùng / vượt mốc
  const claimDay1 = await call("POST", "/farm/quests/journey/1/claim", token);
  assert.equal(claimDay1.status, 200);
  assert.equal((await call("POST", "/farm/quests/journey/1/claim", token)).status, 400);
  assert.equal((await call("POST", "/farm/quests/journey/2/claim", token)).status, 400);

  // 4. Thực hiện chăm vườn & thu hoạch 2 vụ → hoàn thành daily_care (3/3), daily_harvest (2/2) → mở Rương thưởng 3/4!
  assert.equal((await call("POST", "/farm/plots/plant", token, { slotIndex: 0, seedCode: "seed_radish" })).status, 200);
  assert.equal((await call("POST", "/farm/plots/water", token, { slotIndex: 0 })).status, 200);
  assert.equal((await call("POST", "/farm/plots/fertilize", token, { slotIndex: 0, itemCode: "fert_basic" })).status, 200);
  assert.equal((await call("POST", "/farm/plots/harvest", token, { slotIndex: 0 })).status, 200);

  assert.equal((await call("POST", "/farm/plots/plant", token, { slotIndex: 1, seedCode: "seed_radish" })).status, 200);
  assert.equal((await call("POST", "/farm/plots/fertilize", token, { slotIndex: 1, itemCode: "fert_basic" })).status, 200);
  assert.equal((await call("POST", "/farm/plots/harvest", token, { slotIndex: 1 })).status, 200);

  const qAfterFarm = await call("GET", "/farm/quests", token);
  assert.equal(qAfterFarm.body.data.dailyQuests.find((q) => q.code === "daily_care").canClaim, true);
  assert.equal(qAfterFarm.body.data.dailyQuests.find((q) => q.code === "daily_harvest").canClaim, true);
  assert.equal(qAfterFarm.body.data.dailyBonus.canClaim, true, "Đạt 3/4 nhiệm vụ ngày phải mở Rương thưởng đặc biệt");

  assert.equal((await call("POST", "/farm/quests/daily/daily_care/claim", token)).status, 200);
  assert.equal((await call("POST", "/farm/quests/daily/daily_harvest/claim", token)).status, 200);
  const claimBonus = await call("POST", "/farm/quests/daily/daily_bonus_all/claim", token);
  assert.equal(claimBonus.status, 200);
  assert.equal((await call("POST", "/farm/quests/daily/daily_bonus_all/claim", token)).status, 400);

  // Kiểm tra đồ thưởng (Hạt Dâu Tây & Đồ ăn Pet) đã nằm trong Kho
  const invMap = new Map(claimBonus.body.data.state.inventory.map((i) => [i.itemCode, i.quantity]));
  assert.ok((invMap.get("seed_strawberry") || 0) >= 1);
  assert.ok((invMap.get("pet_food_fish") || 0) >= 2);

  // 5. Mô phỏng hoàn thành đủ 30 ngày học → nhận mốc Ngày 15 (Trứng Cún Ong), Ngày 20 (Giường Mây), Ngày 30 (Chậu Rồng + Trứng Cánh Cụt) → sang Chu kỳ #2
  const fake30Days = Array.from({ length: 30 }, (_, i) => `2026-11-${String(i + 1).padStart(2, "0")}`);
  await FarmJourney30.updateOne({ student: student._id }, { $set: { studyDayKeys: fake30Days } });

  const c15 = await call("POST", "/farm/quests/journey/15/claim", token);
  assert.equal(c15.status, 200);
  const c20 = await call("POST", "/farm/quests/journey/20/claim", token);
  assert.equal(c20.status, 200);
  const c30 = await call("POST", "/farm/quests/journey/30/claim", token);
  assert.equal(c30.status, 200);

  const invEnd = new Map(c30.body.data.state.inventory.map((i) => [i.itemCode, i.quantity]));
  assert.equal(invEnd.get("egg_bee_pup"), 1, "Ngày 15 phải tặng Trứng Cún Ong");
  assert.equal(invEnd.get("pet_bed_cloud"), 1, "Ngày 20 phải tặng Giường Mây Pet");
  assert.equal(invEnd.get("pot_dragon"), 1, "Ngày 30 phải tặng Chậu Rồng Vàng");
  assert.equal(invEnd.get("egg_penguin"), 1, "Ngày 30 phải tặng Trứng Chim Cánh Cụt");

  // Đánh dấu đã nhận hết 30 ngày → mở Chu kỳ 30 ngày lần 2
  const all30 = Array.from({ length: 30 }, (_, i) => i + 1);
  await FarmJourney30.updateOne({ student: student._id }, { $set: { claimedDays: all30 } });
  const nextCycle = await call("POST", "/farm/quests/journey/next-cycle", token);
  assert.equal(nextCycle.status, 200);
  assert.equal(nextCycle.body.data.quests.journey30.cycleNumber, 2);
});
