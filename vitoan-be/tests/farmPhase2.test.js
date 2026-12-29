// Kiểm thử Giai đoạn 2 Game Nông Trại Học Tập ViToan:
// 1. Quầy Đơn hàng NPC (tự tạo 4 đơn theo cấp, chặn thiếu hàng, giao hàng nhận Xu + EXP + sinh đơn mới, đổi khách)
// 2. Đơn hàng Bạn bè (ký quỹ Xu vàng, hủy hoàn 100% xu, bạn giao hộ chuyển nông sản + cộng Xu/EXP + gửi thông báo)
// 3. Quy đổi 10 Xu vàng = 1 Điểm thưởng học tập & hạn mức ngày chống lạm phát gắn bài học hôm nay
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
const FarmProfile = require("../models/FarmProfile");
const FarmPlot = require("../models/FarmPlot");
const FarmInventory = require("../models/FarmInventory");
const FarmOrder = require("../models/FarmOrder");

const USER1 = "qa_farm_p2_u1";
const USER2 = "qa_farm_p2_u2";
const PASS = "TestFarm2@123";

let server;
let baseUrl;
let token1;
let token2;
let student1;
let student2;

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
    FarmOrder.deleteMany({ $or: [{ owner: { $in: valid } }, { fulfilledBy: { $in: valid } }] }),
    Friendship.deleteMany({ $or: [{ requester: { $in: valid } }, { recipient: { $in: valid } }] }),
    Notification.deleteMany({ user: { $in: valid } }),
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

  const old = await User.find({ username: { $in: [USER1, USER2] } }).select("_id").lean();
  await cleanupUsers(old.map((u) => u._id));

  const grade = await Grade.findOne({}).sort({ order: 1 }).lean();
  student1 = await User.create({
    fullName: "Nông Dân An QA",
    username: USER1,
    password: PASS,
    role: "Student",
    grade: grade?._id,
    points: 20,
    isTest: true,
    isActive: true,
    status: "active",
  });
  student2 = await User.create({
    fullName: "Nông Dân Bình QA",
    username: USER2,
    password: PASS,
    role: "Student",
    grade: grade?._id,
    points: 20,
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

  const [l1, l2] = await Promise.all([
    call("POST", "/auth/login", null, { username: USER1, password: PASS }),
    call("POST", "/auth/login", null, { username: USER2, password: PASS }),
  ]);
  assert.equal(l1.status, 200);
  assert.equal(l2.status, 200);
  token1 = l1.body.data.accessToken;
  token2 = l2.body.data.accessToken;
});

test.after(async () => {
  await cleanupUsers([student1?._id, student2?._id]);
  if (server) await new Promise((r) => server.close(r));
  await mongoose.disconnect();
});

test("GĐ2: Đơn NPC (giao + đổi khách), Đơn Bạn bè (ký quỹ + hủy hoàn xu + giao hộ + thông báo), và Quy đổi 10 Xu = 1 Điểm gắn bài học", async () => {
  // 1. Lấy danh sách đơn hàng ban đầu → có 4 đơn NPC + hạn mức quy đổi mặc định 5 điểm/ngày
  const init = await call("GET", "/farm/orders", token1);
  assert.equal(init.status, 200);
  assert.equal(init.body.data.npcOrders.length, 4);
  assert.equal(init.body.data.exchange.rateGoldPerPoint, 10);
  assert.equal(init.body.data.exchange.dailyLimit, 5);
  assert.equal(init.body.data.exchange.convertedToday, 0);

  const firstNpc = init.body.data.npcOrders[0];

  // 2. Thử giao đơn NPC khi kho chưa có nông sản → 400
  const lack = await call("POST", `/farm/orders/${firstNpc.id}/fulfill`, token1);
  assert.equal(lack.status, 400);

  // 3. Cấp đủ nông sản cho đơn NPC #0 và giao hàng
  for (const row of firstNpc.items) {
    await FarmInventory.updateOne(
      { student: student1._id, itemCode: row.cropCode },
      { $inc: { quantity: row.quantity + 1 }, $setOnInsert: { category: "crop" } },
      { upsert: true }
    );
  }
  const doneNpc = await call("POST", `/farm/orders/${firstNpc.id}/fulfill`, token1);
  assert.equal(doneNpc.status, 200);
  assert.equal(doneNpc.body.data.rewardGold, firstNpc.rewardGold);
  assert.equal(doneNpc.body.data.state.profile.goldCoins, firstNpc.rewardGold);
  assert.equal(doneNpc.body.data.state.profile.stats.totalOrdersCompleted, 1);
  assert.equal(doneNpc.body.data.orders.npcOrders.length, 4, "Phải tự sinh đơn NPC mới thay thế để luôn đủ 4 đơn");
  assert.ok(!doneNpc.body.data.orders.npcOrders.some((o) => o.id === firstNpc.id));

  // 4. Đổi khách NPC (skip)
  const skipTarget = doneNpc.body.data.orders.npcOrders[0];
  const skipped = await call("POST", `/farm/orders/${skipTarget.id}/skip`, token1);
  assert.equal(skipped.status, 200);
  assert.equal(skipped.body.data.orders.npcOrders.length, 4);
  assert.ok(!skipped.body.data.orders.npcOrders.some((o) => o.id === skipTarget.id));

  // 5. Đơn hàng Bạn bè: student2 ký quỹ xu đặt mua → hủy đơn → hoàn lại 100% xu vàng
  await call("GET", "/farm/state", token2);
  await FarmProfile.updateOne({ student: student2._id }, { $set: { goldCoins: 100 } });

  const createCancel = await call("POST", "/farm/orders/friend", token2, { cropCode: "crop_radish", quantity: 3 });
  assert.equal(createCancel.status, 201);
  const myOrder1 = createCancel.body.data.orders.myFriendOrders[0];
  assert.ok(myOrder1);
  assert.equal(createCancel.body.data.state.profile.goldCoins, 100 - myOrder1.rewardGold);

  const cancelled = await call("DELETE", `/farm/orders/${myOrder1.id}`, token2);
  assert.equal(cancelled.status, 200);
  assert.equal(cancelled.body.data.state.profile.goldCoins, 100, "Hủy đơn phải hoàn đủ 100% xu vàng đã ký quỹ");

  // 6. student2 đăng đơn mới → student2 tự giao bị chặn (400) → student1 nhìn thấy & giao giúp!
  const createFriend = await call("POST", "/farm/orders/friend", token2, { cropCode: "crop_radish", quantity: 2 });
  assert.equal(createFriend.status, 201);
  const friendOrder = createFriend.body.data.orders.myFriendOrders[0];

  const selfFulfill = await call("POST", `/farm/orders/${friendOrder.id}/fulfill`, token2);
  assert.equal(selfFulfill.status, 400);

  const list1 = await call("GET", "/farm/orders", token1);
  assert.equal(list1.status, 200);
  assert.ok(list1.body.data.friendOrders.some((o) => o.id === friendOrder.id), "Bạn bè phải nhìn thấy đơn của nhau");

  // Cấp 5 Củ Cải cho student1 để giao giúp student2
  await FarmInventory.updateOne(
    { student: student1._id, itemCode: "crop_radish" },
    { $set: { quantity: 5, category: "crop" } },
    { upsert: true }
  );
  const goldBeforeHelp = (await FarmProfile.findOne({ student: student1._id }).lean()).goldCoins;
  const helped = await call("POST", `/farm/orders/${friendOrder.id}/fulfill`, token1);
  assert.equal(helped.status, 200);
  assert.equal(helped.body.data.state.profile.goldCoins, goldBeforeHelp + friendOrder.rewardGold);
  assert.equal(helped.body.data.state.profile.stats.totalFriendHelps, 1);

  const inv1Radish = await FarmInventory.findOne({ student: student1._id, itemCode: "crop_radish" }).lean();
  const inv2Radish = await FarmInventory.findOne({ student: student2._id, itemCode: "crop_radish" }).lean();
  assert.equal(inv1Radish.quantity, 3);
  assert.equal(inv2Radish.quantity, 2, "Nông sản phải được chuyển vào kho người đặt mua");

  // Kiểm tra thông báo gửi cho student2
  await new Promise((r) => setTimeout(r, 80));
  const notif = await Notification.findOne({ user: student2._id, type: "farm_order_fulfilled" }).lean();
  assert.ok(notif, "Phải gửi thông báo farm_order_fulfilled cho người đặt mua");

  // 7. Quy đổi 10 Xu vàng = 1 Điểm thưởng học tập & hạn mức chống lạm phát
  await FarmProfile.updateOne({ student: student1._id }, { $set: { goldCoins: 120 } });
  await User.updateOne({ _id: student1._id }, { $set: { points: 20 } });

  // Chưa học bài nào hôm nay → hạn mức chỉ 5 điểm → đòi đổi 6 điểm phải bị chặn (400)
  const overLimit = await call("POST", "/farm/exchange", token1, { points: 6 });
  assert.equal(overLimit.status, 400);

  // Đổi 5 điểm (-50 xu vàng, +5 điểm thưởng học tập) → thành công
  const ex1 = await call("POST", "/farm/exchange", token1, { points: 5 });
  assert.equal(ex1.status, 200);
  assert.equal(ex1.body.data.spentGold, 50);
  assert.equal(ex1.body.data.convertedPoints, 5);
  assert.equal(ex1.body.data.state.profile.goldCoins, 70);
  assert.equal(ex1.body.data.state.userPoints, 25);
  assert.equal(ex1.body.data.exchange.remainingToday, 0);

  // Thử đổi thêm 1 điểm khi đã hết hạn mức → bị chặn (400)
  const overAgain = await call("POST", "/farm/exchange", token1, { points: 1 });
  assert.equal(overAgain.status, 400);

  // Giả lập học sinh hoàn thành 1 bài luyện tập hôm nay → mở thêm +5 điểm hạn mức (tổng 10 điểm/ngày)!
  const lesson = await Lesson.findOne({}).select("_id").lean();
  await Attempt.create({
    student: student1._id,
    lesson: lesson?._id || new mongoose.Types.ObjectId(),
    score: 10,
    totalQuestions: 10,
    durationSeconds: 60,
  });

  const ordersAfterStudy = await call("GET", "/farm/orders", token1);
  assert.equal(ordersAfterStudy.body.data.exchange.studySessionsToday, 1);
  assert.equal(ordersAfterStudy.body.data.exchange.dailyLimit, 10);
  assert.equal(ordersAfterStudy.body.data.exchange.remainingToday, 5);

  const ex2 = await call("POST", "/farm/exchange", token1, { points: 5 });
  assert.equal(ex2.status, 200);
  assert.equal(ex2.body.data.state.profile.goldCoins, 20);
  assert.equal(ex2.body.data.state.userPoints, 30);
});
