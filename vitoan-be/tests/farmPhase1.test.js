// Kiểm thử Giai đoạn 1 Game Nông Trại Học Tập ViToan:
// 1. Khởi tạo nông trại (5 ô chậu + gói quà khởi đầu)
// 2. Mua vật phẩm bằng Điểm thưởng học tập (trừ điểm atomic, chặn khi thiếu điểm hoặc chưa đủ cấp)
// 3. Gieo hạt → Tưới nước → Bón phân (chín ngay) → Diệt sâu → Thu hoạch nông sản vào Kho + Xu vàng + Lên cấp
// 4. Nâng cấp / thay chậu (trả chậu cũ về Kho) + Mở khóa ô vườn số 6 khi đạt cấp 2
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

const USERNAME = "qa_farm_p1_tmp";
const PASS = "TestFarm1@123";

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

test.before(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const old = await User.findOne({ username: USERNAME }).select("_id").lean();
  if (old) {
    await Promise.all([
      FarmProfile.deleteMany({ student: old._id }),
      FarmPlot.deleteMany({ student: old._id }),
      FarmInventory.deleteMany({ student: old._id }),
      User.deleteOne({ _id: old._id }),
    ]);
  }

  const grade = await Grade.findOne({}).sort({ order: 1 }).lean();
  student = await User.create({
    fullName: "Nông Dân Nhí QA",
    username: USERNAME,
    password: PASS,
    role: "Student",
    grade: grade?._id,
    points: 50,
    isTest: true,
    isActive: true,
    status: "active",
  });

  const login = await call("POST", "/auth/login", null, { username: USERNAME, password: PASS });
  assert.equal(login.status, 200);
  token = login.body.data.accessToken;
});

test.after(async () => {
  if (student) {
    await Promise.all([
      FarmProfile.deleteMany({ student: student._id }),
      FarmPlot.deleteMany({ student: student._id }),
      FarmInventory.deleteMany({ student: student._id }),
      User.deleteOne({ _id: student._id }),
    ]);
  }
  if (server) await new Promise((r) => server.close(r));
  await mongoose.disconnect();
});

test("GĐ1: Khởi tạo nông trại, mua bằng Điểm thưởng học tập, trồng → tưới → bón phân → diệt sâu → thu hoạch → đổi chậu & mở ô mới", async () => {
  // 1. Lấy trạng thái lần đầu → tự tạo 5 ô chậu + quà khởi đầu
  const init = await call("GET", "/farm/state", token);
  assert.equal(init.status, 200);
  assert.equal(init.body.data.profile.level, 1);
  assert.equal(init.body.data.plots.length, 5);
  assert.equal(init.body.data.userPoints, 50);
  const inv0 = new Map(init.body.data.inventory.map((i) => [i.itemCode, i.quantity]));
  assert.equal(inv0.get("seed_radish"), 3);
  assert.equal(inv0.get("fert_basic"), 2);

  // 2. Chặn mua vật phẩm vượt cấp (seed_carrot cần cấp 2)
  const lockedBuy = await call("POST", "/farm/shop/buy", token, { itemCode: "seed_carrot", quantity: 1 });
  assert.equal(lockedBuy.status, 400);

  // 3. Chặn mua khi không đủ Điểm thưởng (50 điểm không đủ mua 30 hạt giá 2 điểm = 60 điểm)
  const poorBuy = await call("POST", "/farm/shop/buy", token, { itemCode: "seed_radish", quantity: 30 });
  assert.equal(poorBuy.status, 400);

  // 4. Mua 2 hạt Củ Cải (2 * 2 = 4 điểm) → còn 46 điểm học tập, kho có 5 hạt
  const buy = await call("POST", "/farm/shop/buy", token, { itemCode: "seed_radish", quantity: 2 });
  assert.equal(buy.status, 200);
  assert.equal(buy.body.data.state.userPoints, 46);
  const invAfterBuy = new Map(buy.body.data.state.inventory.map((i) => [i.itemCode, i.quantity]));
  assert.equal(invAfterBuy.get("seed_radish"), 5);

  // 5. Gieo hạt vào ô #0 → tưới nước → gắn sâu test & diệt sâu → bón phân (giảm 3 phút → chín ngay!)
  const plant = await call("POST", "/farm/plots/plant", token, { slotIndex: 0, seedCode: "seed_radish" });
  assert.equal(plant.status, 200);
  assert.equal(plant.body.data.state.plots[0].status, "growing");

  const water = await call("POST", "/farm/plots/water", token, { slotIndex: 0 });
  assert.equal(water.status, 200);
  assert.ok(water.body.data.state.plots[0].wateredAt);

  // Giả lập xuất hiện sâu trên ô #0 để kiểm thử Thuốc trừ sâu
  await FarmPlot.updateOne({ student: student._id, slotIndex: 0 }, { $set: { hasPest: true } });
  const spray = await call("POST", "/farm/plots/pesticide", token, { slotIndex: 0, itemCode: "pest_spray" });
  assert.equal(spray.status, 200);
  assert.equal(spray.body.data.state.plots[0].hasPest, false);
  assert.equal(spray.body.data.state.profile.goldCoins, 3);

  // Bón phân dưỡng cơ bản (-3 phút) → Củ Cải (3 phút) chín ngay lập tức!
  const fert = await call("POST", "/farm/plots/fertilize", token, { slotIndex: 0, itemCode: "fert_basic" });
  assert.equal(fert.status, 200);
  assert.equal(fert.body.data.state.plots[0].status, "ready");

  // 6. Thu hoạch ô #0 → nhận 2 Củ Cải vào Kho, cộng Xu vàng + EXP
  const harv = await call("POST", "/farm/plots/harvest", token, { slotIndex: 0 });
  assert.equal(harv.status, 200);
  assert.equal(harv.body.data.harvested.cropCode, "crop_radish");
  assert.equal(harv.body.data.harvested.quantity, 2);
  assert.equal(harv.body.data.state.plots[0].status, "empty");
  const invHarv = new Map(harv.body.data.state.inventory.map((i) => [i.itemCode, i.quantity]));
  assert.equal(invHarv.get("crop_radish"), 2);

  // 7. Đưa nông trại lên Cấp 2 → mua Chậu Gỗ (12 điểm) → đặt vào ô #0 (chậu đất cũ trả về Kho) → mở khóa ô số 6 (10 điểm)
  await FarmProfile.updateOne({ student: student._id }, { $set: { level: 2 } });
  const buyPot = await call("POST", "/farm/shop/buy", token, { itemCode: "pot_wood", quantity: 1 });
  assert.equal(buyPot.status, 200);
  assert.equal(buyPot.body.data.state.userPoints, 34);

  const equip = await call("POST", "/farm/plots/equip-pot", token, { slotIndex: 0, potCode: "pot_wood" });
  assert.equal(equip.status, 200);
  assert.equal(equip.body.data.state.plots[0].potCode, "pot_wood");
  const invPot = new Map(equip.body.data.state.inventory.map((i) => [i.itemCode, i.quantity]));
  assert.equal(invPot.get("pot_clay"), 1, "Chậu đất cũ phải được trả lại Kho");

  const unlock = await call("POST", "/farm/plots/unlock", token);
  assert.equal(unlock.status, 200);
  assert.equal(unlock.body.data.state.profile.unlockedSlots, 6);
  assert.equal(unlock.body.data.state.plots.length, 6);
  assert.equal(unlock.body.data.state.userPoints, 24);
});
