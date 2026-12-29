// Kiểm thử Giai đoạn 1: Socket.IO dùng chung + Online Presence + Thông báo realtime + Bạn bè & Trang cá nhân liên lớp 1–5.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });
const mongoose = require("mongoose");
const { io: ioClient } = require("../../vitoan-fe/node_modules/socket.io-client");

const app = require("../app");
const socketCore = require("../services/socket");
const liveRealtime = require("../services/arena/liveRealtime");
const User = require("../models/User");
const Grade = require("../models/Grade");
const Friendship = require("../models/Friendship");
const Notification = require("../models/Notification");

const PASS = "TestSocial@123";
const U1 = "qa_social_g1_tmp";
const U2 = "qa_social_g5_tmp";

let server;
let baseUrl;
let token1;
let token2;
let user1;
let user2;
let grade1;
let grade5;

async function call(method, url, token, body) {
  const r = await fetch(`${baseUrl}/api${url}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await r.json().catch(() => null);
  return { status: r.status, body: json };
}

test.before(async () => {
  await mongoose.connect(process.env.MONGO_URI);
  socketCore.registerHandler(liveRealtime.bindSocket);
  server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  socketCore.attach(server);
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const grades = await Grade.find({}).sort({ order: 1 }).lean();
  assert.ok(grades.length >= 2, "Cần ít nhất 2 khối lớp trong DB");
  grade1 = grades[0];
  grade5 = grades[grades.length - 1];

  await User.deleteMany({ username: { $in: [U1, U2] } });
  user1 = await User.create({
    fullName: "Bé Lớp Một QA",
    username: U1,
    email: "qa_social_g1_tmp@example.com",
    password: PASS,
    role: "Student",
    grade: grade1._id,
    isTest: true,
    isActive: true,
    status: "active",
  });
  user2 = await User.create({
    fullName: "Anh Lớp Năm QA",
    username: U2,
    email: "qa_social_g5_tmp@example.com",
    password: PASS,
    role: "Student",
    grade: grade5._id,
    isTest: true,
    isActive: true,
    status: "active",
  });

  const l1 = await call("POST", "/auth/login", null, { username: U1, password: PASS });
  const l2 = await call("POST", "/auth/login", null, { username: U2, password: PASS });
  assert.equal(l1.status, 200);
  assert.equal(l2.status, 200);
  token1 = l1.body.data.accessToken;
  token2 = l2.body.data.accessToken;
});

test.after(async () => {
  const ids = [user1?._id, user2?._id].filter(Boolean);
  if (ids.length) {
    await Friendship.deleteMany({ $or: [{ requester: { $in: ids } }, { recipient: { $in: ids } }] });
    await Notification.deleteMany({ user: { $in: ids } });
    await User.deleteMany({ _id: { $in: ids } });
  }
  await new Promise((resolve) => server?.close(resolve) || resolve());
  await mongoose.disconnect();
});

test("Hồ sơ công khai liên lớp 1–5: cập nhật bio và ẩn thông tin nhạy cảm", async () => {
  const upd = await call("PUT", "/profiles/me/social", token1, {
    bio: "Em thích học Toán lớp 1!",
    socialSettings: { allowFriendRequests: true },
  });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.data.user.bio, "Em thích học Toán lớp 1!");

  // Lớp 5 xem trang cá nhân của Lớp 1
  const prof = await call("GET", `/profiles/${user1._id}`, token2);
  assert.equal(prof.status, 200);
  assert.equal(prof.body.data.isMe, false);
  assert.equal(prof.body.data.user.bio, "Em thích học Toán lớp 1!");
  assert.equal(prof.body.data.user.grade._id, String(grade1._id));
  assert.equal(prof.body.data.user.email, undefined, "Không được lộ email");
  assert.equal(prof.body.data.user.password, undefined, "Không được lộ mật khẩu");
});

test("Kết bạn liên lớp 1–5 + Realtime Notification + Online Presence", async () => {
  // Tìm kiếm xuyên lớp 1–5
  const search = await call("GET", `/friends/search?q=${encodeURIComponent("Lớp Năm QA")}`, token1);
  assert.equal(search.status, 200);
  assert.ok(search.body.data.some((u) => u.id === String(user2._id)), "Phải tìm thấy bạn lớp 5");

  // Kết nối Socket.IO cho user2 để nhận thông báo & lời mời realtime
  const s2 = ioClient(baseUrl, { auth: { token: token2 }, transports: ["websocket"] });
  await new Promise((resolve, reject) => {
    s2.once("connect", resolve);
    s2.once("connect_error", reject);
  });

  const notifPromise = new Promise((resolve) => s2.once("notification:new", resolve));
  const reqEventPromise = new Promise((resolve) => s2.once("friend:request", resolve));

  // User1 gửi lời mời kết bạn cho User2
  const send = await call("POST", "/friends/request", token1, { recipientId: String(user2._id) });
  assert.equal(send.status, 201);
  assert.equal(send.body.data.status, "outgoing");
  const friendshipId = send.body.data.friendshipId;

  const [notif, reqEvt] = await Promise.all([notifPromise, reqEventPromise]);
  assert.equal(notif.type, "friend_request");
  assert.equal(reqEvt.fromUserId, String(user1._id));

  // User2 xem danh sách lời mời và đồng ý
  const reqs = await call("GET", "/friends/requests", token2);
  assert.equal(reqs.status, 200);
  assert.ok(reqs.body.data.incoming.some((r) => r.friendshipId === friendshipId));

  const accept = await call("POST", `/friends/${friendshipId}/accept`, token2);
  assert.equal(accept.status, 200);
  assert.equal(accept.body.data.status, "friends");

  // User1 kiểm tra danh sách bạn bè: phải thấy User2 đang online = true!
  const friends1 = await call("GET", "/friends", token1);
  assert.equal(friends1.status, 200);
  const f2 = friends1.body.data.find((f) => f.id === String(user2._id));
  assert.ok(f2, "User2 phải nằm trong danh sách bạn bè của User1");
  assert.equal(f2.online, true, "User2 đang mở socket phải hiển thị online=true");

  // Kết nối Socket.IO cho User1 và kiểm tra presence:sync
  const s1 = ioClient(baseUrl, { auth: { token: token1 }, transports: ["websocket"] });
  await new Promise((resolve, reject) => {
    s1.once("connect", resolve);
    s1.once("connect_error", reject);
  });
  const syncRes = await new Promise((resolve) => s1.emit("presence:sync", null, resolve));
  assert.equal(syncRes.ok, true);
  assert.ok(syncRes.onlineFriendIds.includes(String(user2._id)));

  // Đóng socket User2 → User1 nhận presence:update online=false
  const offPromise = new Promise((resolve) => s1.once("presence:update", resolve));
  s2.disconnect();
  const offEvt = await offPromise;
  assert.equal(offEvt.userId, String(user2._id));
  assert.equal(offEvt.online, false);

  s1.disconnect();

  // Huỷ kết bạn
  const rem = await call("DELETE", `/friends/${friendshipId}`, token1);
  assert.equal(rem.status, 200);
  const friendsAfter = await call("GET", "/friends", token1);
  assert.equal(friendsAfter.body.data.length, 0);
});

test("Chặn và bỏ chặn học sinh", async () => {
  const blk = await call("POST", `/friends/block/${user2._id}`, token1);
  assert.equal(blk.status, 200);

  // User2 không xem được trang cá nhân và không gửi được lời mời kết bạn
  const prof = await call("GET", `/profiles/${user1._id}`, token2);
  assert.equal(prof.status, 404);
  const req = await call("POST", "/friends/request", token2, { recipientId: String(user1._id) });
  assert.equal(req.status, 403);

  // User1 thấy trong danh sách đã chặn và bỏ chặn được
  const listBlk = await call("GET", "/friends/blocked", token1);
  assert.equal(listBlk.status, 200);
  assert.ok(listBlk.body.data.some((b) => b.user.id === String(user2._id)));

  const unblk = await call("DELETE", `/friends/block/${user2._id}`, token1);
  assert.equal(unblk.status, 200);

  const profAfter = await call("GET", `/profiles/${user1._id}`, token2);
  assert.equal(profAfter.status, 200);
});
