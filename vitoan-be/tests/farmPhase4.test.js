// Kiểm thử Giai đoạn 4 Game Nông Trại Học Tập ViToan:
// 1. Ấp Trứng Pet (Cún Ong, Mèo Trắng, Chim Cánh Cụt), Ủ ấm rút ngắn thời gian nở & tự nở khi đến giờ
// 2. Chăm sóc Pet: Cho ăn, Chơi đồ chơi, Trang bị Giường Mây, Nghỉ ngơi hồi năng lượng, Đổi tên
// 3. Buff thực tế khi Pet đạt >= 60% chỉ số: Đuổi sâu -50%, +20% Xu vàng giao Đơn hàng, +15% EXP & Quà mỗi ngày của Chim Cánh Cụt
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const mongoose = require("mongoose");
const app = require("../app");
const User = require("../models/User");
const Grade = require("../models/Grade");
const FarmProfile = require("../models/FarmProfile");
const FarmPlot = require("../models/FarmPlot");
const FarmInventory = require("../models/FarmInventory");
const FarmOrder = require("../models/FarmOrder");
const FarmPet = require("../models/FarmPet");

const USERNAME = "qa_farm_p4_tmp";
const PASS = "TestFarm4@123";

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
    FarmOrder.deleteMany({ $or: [{ owner: id }, { fulfilledBy: id }] }),
    FarmPet.deleteMany({ student: id }),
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
    fullName: "Chủ Vườn Pet QA",
    username: USERNAME,
    password: PASS,
    role: "Student",
    grade: grade?._id,
    points: 200,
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

test("GĐ4: Ấp trứng, ủ ấm, cho ăn/chơi/đặt giường/ngủ/đổi tên, quà Chim Cánh Cụt & Buff +20% Xu Đơn hàng", async () => {
  // 1. Trạng thái Pet ban đầu trống
  const init = await call("GET", "/farm/pets", token);
  assert.equal(init.status, 200);
  assert.equal(init.body.data.pets.length, 0);
  assert.equal(init.body.data.activeBuffs.activePetCount, 0);

  // Cấp bộ đồ Pet vào Kho (như nhận từ Shop hoặc Hành trình 30 ngày)
  await Promise.all([
    FarmInventory.updateOne({ student: student._id, itemCode: "egg_bee_pup" }, { $set: { quantity: 1, category: "pet_egg" } }, { upsert: true }),
    FarmInventory.updateOne({ student: student._id, itemCode: "egg_white_cat" }, { $set: { quantity: 1, category: "pet_egg" } }, { upsert: true }),
    FarmInventory.updateOne({ student: student._id, itemCode: "egg_penguin" }, { $set: { quantity: 1, category: "pet_egg" } }, { upsert: true }),
    FarmInventory.updateOne({ student: student._id, itemCode: "pet_food_fish" }, { $set: { quantity: 3, category: "pet_food" } }, { upsert: true }),
    FarmInventory.updateOne({ student: student._id, itemCode: "pet_toy_ball" }, { $set: { quantity: 3, category: "pet_toy" } }, { upsert: true }),
    FarmInventory.updateOne({ student: student._id, itemCode: "pet_bed_cloud" }, { $set: { quantity: 1, category: "pet_bed" } }, { upsert: true }),
  ]);

  // 2. Đặt ấp Trứng Cún Ong + Ủ ấm rút ngắn 5 phút + chặn ủ ấm liên tiếp trong cooldown
  const h1 = await call("POST", "/farm/pets/hatch", token, { eggCode: "egg_bee_pup" });
  assert.equal(h1.status, 201);
  const beeId = h1.body.data.pet.id;
  assert.equal(h1.body.data.pet.stage, "egg");
  const hatchBefore = new Date(h1.body.data.pet.hatchAt).getTime();

  const warmed = await call("POST", `/farm/pets/${beeId}/warm`, token);
  assert.equal(warmed.status, 200);
  const hatchAfter = new Date(warmed.body.data.petsState.pets[0].hatchAt).getTime();
  assert.ok(hatchBefore - hatchAfter >= 4 * 60 * 1000, "Ủ ấm phải giảm ~5 phút thời gian nở");
  assert.equal((await call("POST", `/farm/pets/${beeId}/warm`, token)).status, 400);

  // 3. Tua đến giờ nở → tự động nở thành Cún Ong trưởng thành + bật Buff giảm 50% sâu!
  await FarmPet.updateOne({ _id: beeId }, { $set: { hatchAt: new Date(Date.now() - 1000) } });
  const grown = await call("GET", "/farm/pets", token);
  assert.equal(grown.body.data.pets[0].stage, "adult");
  assert.equal(grown.body.data.pets[0].healthy, true);
  assert.equal(grown.body.data.activeBuffs.pestReducePct, 50);

  // 4. Giả lập bé đói/buồn/mệt (< 60%) → Buff tạm tắt → chăm Cho ăn, Chơi, Đặt giường Mây, Nghỉ ngơi, Đổi tên
  await FarmPet.updateOne({ _id: beeId }, { $set: { hunger: 40, happiness: 40, energy: 40 } });
  const tired = await call("GET", "/farm/pets", token);
  assert.equal(tired.body.data.pets[0].healthy, false);
  assert.equal(tired.body.data.activeBuffs.pestReducePct, 0);
  assert.ok(tired.body.data.pets[0].primaryNeed);

  // Chưa đặt giường thì chưa thể ngủ trưa (400)
  assert.equal((await call("POST", `/farm/pets/${beeId}/rest`, token)).status, 400);

  const fed = await call("POST", `/farm/pets/${beeId}/feed`, token, { itemCode: "pet_food_fish" });
  assert.equal(fed.status, 200);
  assert.equal(fed.body.data.petsState.pets[0].hunger, 75);

  const played = await call("POST", `/farm/pets/${beeId}/play`, token, { itemCode: "pet_toy_ball" });
  assert.equal(played.status, 200);
  assert.equal(played.body.data.petsState.pets[0].happiness, 75);

  const bedded = await call("POST", `/farm/pets/${beeId}/equip-bed`, token, { itemCode: "pet_bed_cloud" });
  assert.equal(bedded.status, 200);
  assert.equal(bedded.body.data.petsState.pets[0].equippedBedCode, "pet_bed_cloud");
  assert.equal(bedded.body.data.petsState.pets[0].energy, 80);
  assert.equal(bedded.body.data.petsState.activeBuffs.pestReducePct, 50, "Chăm lại >= 60% phải bật lại Buff!");

  await FarmPet.updateOne({ _id: beeId }, { $set: { energy: 55 } });
  const rested = await call("POST", `/farm/pets/${beeId}/rest`, token);
  assert.equal(rested.status, 200);
  assert.equal(rested.body.data.petsState.pets[0].energy, 95);

  const renamed = await call("PATCH", `/farm/pets/${beeId}/rename`, token, { nickname: "Bông Ong" });
  assert.equal(renamed.status, 200);
  assert.equal(renamed.body.data.petsState.pets[0].nickname, "Bông Ong");

  // 5. Ấp thêm Mèo Trắng (+20% Xu đơn hàng) & Chim Cánh Cụt (+15% EXP + Quà mỗi ngày)
  const hCat = await call("POST", "/farm/pets/hatch", token, { eggCode: "egg_white_cat" });
  const hPeng = await call("POST", "/farm/pets/hatch", token, { eggCode: "egg_penguin" });
  assert.equal(hCat.status, 201);
  assert.equal(hPeng.status, 201);
  const pengId = hPeng.body.data.pet.id;

  await FarmPet.updateMany(
    { student: student._id, stage: "egg" },
    { $set: { hatchAt: new Date(Date.now() - 1000) } }
  );

  const all3 = await call("GET", "/farm/pets", token);
  assert.equal(all3.body.data.activeBuffs.activePetCount, 3);
  assert.equal(all3.body.data.activeBuffs.pestReducePct, 50);
  assert.equal(all3.body.data.activeBuffs.orderGoldBonusPct, 20);
  assert.equal(all3.body.data.activeBuffs.expBonusPct, 15);

  // Nhận quà mỗi ngày từ Chim Cánh Cụt & chống nhận trùng trong ngày
  const gift1 = await call("POST", `/farm/pets/${pengId}/gift`, token);
  assert.equal(gift1.status, 200);
  assert.equal(gift1.body.data.state.profile.goldCoins, 15);
  assert.equal((await call("POST", `/farm/pets/${pengId}/gift`, token)).status, 400);

  // 6. Kiểm chứng Buff +20% Xu vàng Mèo Trắng thực sự cộng thêm vào Đơn hàng NPC!
  const orders = await call("GET", "/farm/orders", token);
  const npcOrder = orders.body.data.npcOrders[0];
  for (const row of npcOrder.items) {
    await FarmInventory.updateOne(
      { student: student._id, itemCode: row.cropCode },
      { $set: { quantity: row.quantity + 2, category: "crop" } },
      { upsert: true }
    );
  }
  const fulfilled = await call("POST", `/farm/orders/${npcOrder.id}/fulfill`, token);
  assert.equal(fulfilled.status, 200);
  const expectedBonus = Math.max(1, Math.round(npcOrder.rewardGold * 0.2));
  assert.equal(fulfilled.body.data.petGoldBonus, expectedBonus, "Mèo Trắng khỏe mạnh phải thưởng thêm +20% Xu đơn hàng");
  assert.equal(fulfilled.body.data.rewardGold, npcOrder.rewardGold + expectedBonus);
});
