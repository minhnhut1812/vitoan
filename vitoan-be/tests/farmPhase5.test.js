// Kiểm thử Giai đoạn 5 & nâng cấp Nông Trại Học Tập ViToan:
// 1. Thao tác đồng loạt cho tất cả chậu (gieo hết, tưới hết, diệt sâu hết, bón phân hết, thu hoạch hết)
// 2. Trợ lực Học tập rút ngắn thời gian cây lớn & chăm nuôi toàn bộ Pet + nhiệm vụ chăm Pet + warmReadyAt live
// 3. Thăm vườn bạn bè, tưới/bắt sâu hộ (+5 xu +8 EXP + thông báo) & giới hạn 1 lần/bạn/ngày
// 4. Khoe Nông trại lên Bảng tin 1 chạm (attachment.kind === "farm_milestone")
// 5. Trang Quản trị Admin /api/admin/farm (overview, catalog, config)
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
const Friendship = require("../models/Friendship");
const Notification = require("../models/Notification");
const Post = require("../models/Post");
const FarmProfile = require("../models/FarmProfile");
const FarmPlot = require("../models/FarmPlot");
const FarmInventory = require("../models/FarmInventory");
const FarmPet = require("../models/FarmPet");
const FarmJourney30 = require("../models/FarmJourney30");
const FarmDailyQuestClaim = require("../models/FarmDailyQuestClaim");
const FarmConfig = require("../models/FarmConfig");

const U1 = "qa_farm_p5_u1";
const U2 = "qa_farm_p5_u2";
const ADM = "qa_farm_p5_admin";
const PASS = "TestFarm5@123";

let server;
let baseUrl;
let token1;
let token2;
let adminToken;
let student1;
let student2;
let adminUser;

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

async function cleanupUsers(ids) {
  const valid = ids.filter(Boolean);
  if (!valid.length) return;
  await Promise.all([
    FarmProfile.deleteMany({ student: { $in: valid } }),
    FarmPlot.deleteMany({ student: { $in: valid } }),
    FarmInventory.deleteMany({ student: { $in: valid } }),
    FarmPet.deleteMany({ student: { $in: valid } }),
    FarmJourney30.deleteMany({ student: { $in: valid } }),
    FarmDailyQuestClaim.deleteMany({ student: { $in: valid } }),
    Friendship.deleteMany({ $or: [{ requester: { $in: valid } }, { recipient: { $in: valid } }] }),
    Notification.deleteMany({ user: { $in: valid } }),
    Post.deleteMany({ author: { $in: valid } }),
    Attempt.deleteMany({ student: { $in: valid } }),
    User.deleteMany({ _id: { $in: valid } }),
  ]);
}

test.before(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const old = await User.find({ username: { $in: [U1, U2, ADM] } }).select("_id").lean();
  await cleanupUsers(old.map((u) => u._id));

  const grade = await Grade.findOne({}).sort({ order: 1 }).lean();
  student1 = await User.create({
    fullName: "Nông Dân P5 An",
    username: U1,
    password: PASS,
    role: "Student",
    grade: grade?._id,
    points: 50,
    isTest: true,
    isActive: true,
    status: "active",
  });
  student2 = await User.create({
    fullName: "Nông Dân P5 Bình",
    username: U2,
    password: PASS,
    role: "Student",
    grade: grade?._id,
    points: 50,
    isTest: true,
    isActive: true,
    status: "active",
  });
  adminUser = await User.create({
    fullName: "Admin Farm QA",
    username: ADM,
    password: PASS,
    role: "Admin",
    isTest: true,
    isActive: true,
    status: "active",
  });

  await Friendship.create({
    requester: student1._id,
    recipient: student2._id,
    pairKey: Friendship.makePairKey(student1._id, student2._id),
    status: "accepted",
  });

  const [l1, l2, la] = await Promise.all([
    call("POST", "/auth/login", null, { username: U1, password: PASS }),
    call("POST", "/auth/login", null, { username: U2, password: PASS }),
    call("POST", "/auth/login", null, { username: ADM, password: PASS }),
  ]);
  token1 = l1.body.data.accessToken;
  token2 = l2.body.data.accessToken;
  adminToken = la.body.data.accessToken;
});

test.after(async () => {
  await cleanupUsers([student1?._id, student2?._id, adminUser?._id]);
  await FarmConfig.deleteMany({ key: "default" });
  if (server) await new Promise((r) => server.close(r));
  await mongoose.disconnect();
});

test("GĐ5 + Nâng cấp: Thao tác đồng loạt, Trợ lực Học tập (cây & Pet), Thăm vườn bạn, Khoe Bảng tin & Admin Nông trại", async () => {
  // 1. Thao tác đồng loạt cho tất cả chậu (gieo hết → tưới hết → diệt sâu hết → bón phân hết → thu hoạch hết)
  await call("GET", "/farm/state", token1);
  await FarmInventory.updateOne({ student: student1._id, itemCode: "seed_radish" }, { $set: { quantity: 5 } });
  await FarmInventory.updateOne({ student: student1._id, itemCode: "fert_basic" }, { $set: { quantity: 5 } });
  await FarmInventory.updateOne({ student: student1._id, itemCode: "pest_spray" }, { $set: { quantity: 5 } });

  const plantAll = await call("POST", "/farm/plots/batch", token1, { action: "plant_all", itemCode: "seed_radish" });
  assert.equal(plantAll.status, 200);
  assert.equal(plantAll.body.data.affected, 5);

  const waterAll = await call("POST", "/farm/plots/batch", token1, { action: "water_all" });
  assert.equal(waterAll.status, 200);
  assert.equal(waterAll.body.data.affected, 5);

  await FarmPlot.updateMany({ student: student1._id, slotIndex: { $in: [0, 1] } }, { $set: { hasPest: true } });
  const pestAll = await call("POST", "/farm/plots/batch", token1, { action: "pesticide_all", itemCode: "pest_spray" });
  assert.equal(pestAll.status, 200);
  assert.equal(pestAll.body.data.affected, 2);

  const fertAll = await call("POST", "/farm/plots/batch", token1, { action: "fertilize_all", itemCode: "fert_basic" });
  assert.equal(fertAll.status, 200);
  assert.equal(fertAll.body.data.affected, 5);

  const harvestAll = await call("POST", "/farm/plots/batch", token1, { action: "harvest_all" });
  assert.equal(harvestAll.status, 200);
  assert.equal(harvestAll.body.data.affected, 5);
  assert.equal(harvestAll.body.data.totalYield, 10);

  // 2. Trợ lực Học tập (Nước tưới Tri thức) + Pet warmReadyAt live + Nhiệm vụ chăm Pet
  // Trồng 1 cây dài hơn (Hoa Hướng Dương 12 phút) & tạo 1 Pet trưởng thành + 1 trứng đang ấp
  await Promise.all([
    FarmInventory.updateOne({ student: student1._id, itemCode: "seed_sunflower" }, { $set: { quantity: 2, category: "seed" } }, { upsert: true }),
    FarmInventory.updateOne({ student: student1._id, itemCode: "egg_bee_pup" }, { $set: { quantity: 1, category: "pet_egg" } }, { upsert: true }),
    FarmInventory.updateOne({ student: student1._id, itemCode: "pet_food_fish" }, { $set: { quantity: 2, category: "pet_food" } }, { upsert: true }),
  ]);
  await call("POST", "/farm/plots/plant", token1, { slotIndex: 0, seedCode: "seed_sunflower" });
  const eggRes = await call("POST", "/farm/pets/hatch", token1, { eggCode: "egg_bee_pup" });
  const eggId = eggRes.body.data.pet.id;
  const warmRes = await call("POST", `/farm/pets/${eggId}/warm`, token1);
  assert.equal(warmRes.status, 200);
  assert.ok(warmRes.body.data.petsState.pets[0].warmReadyAt, "Phải trả warmReadyAt ISO để đồng hồ đếm ngược chạy mượt từng giây!");

  // Thêm 1 Pet trưởng thành đang hơi đói/mệt
  const catPet = await FarmPet.create({
    student: student1._id,
    speciesCode: "white_cat",
    eggCode: "egg_white_cat",
    nickname: "Mèo Bông",
    stage: "adult",
    hatchAt: new Date(Date.now() - 10_000),
    hunger: 50,
    happiness: 50,
    energy: 50,
  });
  await call("POST", `/farm/pets/${catPet._id}/feed`, token1, { itemCode: "pet_food_fish" });

  // Chưa học bài → study-boost bị chặn (400)
  assert.equal((await call("POST", "/farm/quests/study-boost", token1, { mode: "garden" })).status, 400);

  // Làm 2 bài học thật hôm nay → có 2 lượt Trợ lực Học tập + mở khóa daily_pet_care (1 warm + 1 feed = 2!)
  const lesson = await Lesson.findOne({}).select("_id").lean();
  await Attempt.create([
    { student: student1._id, lesson: lesson?._id || new mongoose.Types.ObjectId(), score: 10, totalQuestions: 10 },
    { student: student1._id, lesson: lesson?._id || new mongoose.Types.ObjectId(), score: 9, totalQuestions: 10 },
  ]);

  const qRes = await call("GET", "/farm/quests", token1);
  assert.equal(qRes.body.data.studyBoost.available, 2);
  assert.equal(qRes.body.data.dailyQuests.find((q) => q.code === "daily_pet_care").canClaim, true);
  assert.equal((await call("POST", "/farm/quests/daily/daily_pet_care/claim", token1)).status, 200);

  // Dùng lượt 1 cho vườn (rút ngắn thời gian cây lớn) & lượt 2 cho Pet (hồi +25 cả 3 chỉ số)
  const plotBefore = await FarmPlot.findOne({ student: student1._id, slotIndex: 0 }).lean();
  const boostGarden = await call("POST", "/farm/quests/study-boost", token1, { mode: "garden" });
  assert.equal(boostGarden.status, 200);
  assert.equal(boostGarden.body.data.boostedPlots, 1);
  const plotAfter = await FarmPlot.findOne({ student: student1._id, slotIndex: 0 }).lean();
  assert.ok(new Date(plotAfter.readyAt).getTime() < new Date(plotBefore.readyAt).getTime());

  const boostPet = await call("POST", "/farm/quests/study-boost", token1, { mode: "pet" });
  assert.equal(boostPet.status, 200);
  const catAfter = await FarmPet.findById(catPet._id).lean();
  assert.equal(catAfter.happiness, 75);
  assert.equal(catAfter.energy, 75);

  // 3. Thăm vườn bạn bè & tưới hộ (+5 xu +8 EXP + thông báo + chặn giúp lại trong ngày)
  await call("GET", "/farm/state", token2);
  await call("POST", "/farm/plots/plant", token2, { slotIndex: 0, seedCode: "seed_radish" });

  const friendsList = await call("GET", "/farm/friends", token1);
  assert.equal(friendsList.status, 200);
  assert.equal(friendsList.body.data.friends.length, 1);
  assert.equal(friendsList.body.data.friends[0].needWaterCount, 1);

  const visit = await call("GET", `/farm/friends/${student2._id}`, token1);
  assert.equal(visit.status, 200);
  assert.equal(visit.body.data.plots.length, 5);

  const goldBeforeHelp = (await FarmProfile.findOne({ student: student1._id }).lean()).goldCoins;
  const helped = await call("POST", `/farm/friends/${student2._id}/help`, token1, { slotIndex: 0, action: "water" });
  assert.equal(helped.status, 200);
  assert.equal(helped.body.data.state.profile.goldCoins, goldBeforeHelp + 5);
  assert.equal(helped.body.data.visit.helpedToday, true);

  // Chặn giúp lại cùng 1 bạn trong ngày
  assert.equal((await call("POST", `/farm/friends/${student2._id}/help`, token1, { slotIndex: 0, action: "water" })).status, 400);

  await new Promise((r) => setTimeout(r, 80));
  const helpNotif = await Notification.findOne({ user: student2._id, type: "farm_friend_help" }).lean();
  assert.ok(helpNotif, "Phải gửi thông báo farm_friend_help khi bạn ghé thăm chăm vườn hộ");

  // 4. Khoe Nông trại lên Bảng tin 1 chạm
  const shared = await call("POST", "/farm/share", token1, {});
  assert.equal(shared.status, 201);
  assert.equal(shared.body.data.post.attachment.kind, "farm_milestone");
  assert.ok(shared.body.data.post.attachment.snapshot.level >= 1);

  // 5. Quản trị Admin Nông trại (/api/admin/farm)
  assert.equal((await call("GET", "/admin/farm/overview", token1)).status, 403);

  const ov = await call("GET", "/admin/farm/overview", adminToken);
  assert.equal(ov.status, 200);
  assert.ok(ov.body.data.summary.totalFarmers >= 2);

  const cat = await call("GET", "/admin/farm/catalog", adminToken);
  assert.equal(cat.status, 200);
  assert.ok(cat.body.data.length >= 20);

  const radishOrig = cat.body.data.find((i) => i.code === "seed_radish");
  const patched = await call("PATCH", "/admin/farm/catalog/seed_radish", adminToken, { pricePoints: 3 });
  assert.equal(patched.status, 200);
  assert.equal(patched.body.data.pricePoints, 3);
  await call("PATCH", "/admin/farm/catalog/seed_radish", adminToken, { pricePoints: radishOrig.pricePoints });

  const cfgRes = await call("PUT", "/admin/farm/config", adminToken, { goldPerPoint: 12, friendHelpGoldReward: 7 });
  assert.equal(cfgRes.status, 200);
  assert.equal(cfgRes.body.data.goldPerPoint, 12);
  assert.equal(cfgRes.body.data.friendHelpGoldReward, 7);
});
