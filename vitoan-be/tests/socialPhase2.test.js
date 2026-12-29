// Kiểm thử Giai đoạn 2: Bảng tin lớp 1–5, đăng bài khoe thành tích xác thực, tải ảnh, thả cảm xúc, bình luận & kiểm duyệt cơ bản.
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
const fs = require("fs");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });
const mongoose = require("mongoose");
const { io: ioClient } = require("../../vitoan-fe/node_modules/socket.io-client");

const app = require("../app");
const socketCore = require("../services/socket");
const liveRealtime = require("../services/arena/liveRealtime");
const User = require("../models/User");
const Grade = require("../models/Grade");
const Lesson = require("../models/Lesson");
const Attempt = require("../models/Attempt");
const Post = require("../models/Post");
const PostReaction = require("../models/PostReaction");
const PostComment = require("../models/PostComment");
const Friendship = require("../models/Friendship");
const Notification = require("../models/Notification");

const PASS = "TestSocial2@123";
const U1 = "qa_post_g1_tmp";
const U2 = "qa_post_g5_tmp";

let server;
let baseUrl;
let token1;
let token2;
let user1;
let user2;
let grade1;
let grade5;
let sampleAttempt;
const uploadedFiles = [];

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
  assert.ok(grades.length >= 2);
  grade1 = grades[0];
  grade5 = grades[grades.length - 1];

  await User.deleteMany({ username: { $in: [U1, U2] } });
  user1 = await User.create({
    fullName: "Bé Đăng Bài Lớp 1",
    username: U1,
    password: PASS,
    role: "Student",
    grade: grade1._id,
    isTest: true,
    isActive: true,
    status: "active",
  });
  user2 = await User.create({
    fullName: "Bạn Tương Tác Lớp 5",
    username: U2,
    password: PASS,
    role: "Student",
    grade: grade5._id,
    isTest: true,
    isActive: true,
    status: "active",
  });

  const lesson = await Lesson.findOne({}).select("_id").lean();
  if (lesson) {
    sampleAttempt = await Attempt.create({
      student: user1._id,
      lesson: lesson._id,
      score: 9,
      totalQuestions: 10,
      durationSeconds: 75,
    });
  }

  token1 = (await call("POST", "/auth/login", null, { username: U1, password: PASS })).body.data.accessToken;
  token2 = (await call("POST", "/auth/login", null, { username: U2, password: PASS })).body.data.accessToken;
});

test.after(async () => {
  const ids = [user1?._id, user2?._id].filter(Boolean);
  if (ids.length) {
    const postIds = (await Post.find({ author: { $in: ids } }).select("_id").lean()).map((p) => p._id);
    await PostReaction.deleteMany({ $or: [{ user: { $in: ids } }, { post: { $in: postIds } }] });
    await PostComment.deleteMany({ $or: [{ user: { $in: ids } }, { post: { $in: postIds } }] });
    await Post.deleteMany({ _id: { $in: postIds } });
    await Friendship.deleteMany({ $or: [{ requester: { $in: ids } }, { recipient: { $in: ids } }] });
    await Notification.deleteMany({ user: { $in: ids } });
    if (sampleAttempt) await Attempt.deleteOne({ _id: sampleAttempt._id });
    await User.deleteMany({ _id: { $in: ids } });
  }
  for (const rel of uploadedFiles) {
    const abs = path.join(__dirname, "..", rel.replace(/^\//, ""));
    if (fs.existsSync(abs)) fs.unlinkSync(abs);
  }
  await new Promise((resolve) => server?.close(resolve) || resolve());
  await mongoose.disconnect();
});

test("Đăng bài khoe kết quả luyện tập xác thực, tải ảnh và chống giả mạo thành tích", async () => {
  // Tải ảnh 1x1 PNG hợp lệ
  const pngBytes = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=",
    "base64"
  );
  const fd = new FormData();
  fd.append("image", new Blob([pngBytes], { type: "image/png" }), "test.png");
  const upRes = await fetch(`${baseUrl}/api/posts/upload-image`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token1}` },
    body: fd,
  });
  const upJson = await upRes.json();
  assert.equal(upRes.status, 201);
  assert.match(upJson.data.url, /^\/uploads\/posts\/.+\.png$/);
  uploadedFiles.push(upJson.data.url);

  // User2 không được giả mạo khoe Attempt của User1
  if (sampleAttempt) {
    const spoof = await call("POST", "/posts", token2, {
      content: "Khoe ké",
      attachment: { kind: "attempt", refId: String(sampleAttempt._id) },
    });
    assert.equal(spoof.status, 404);
  }

  // User1 kiểm tra danh sách thành tích khoe được
  const sh = await call("GET", "/posts/shareable", token1);
  assert.equal(sh.status, 200);
  if (sampleAttempt) {
    assert.ok(sh.body.data.practice.some((p) => p.refId === String(sampleAttempt._id)));
  }

  // User1 đăng bài kèm ảnh & kết quả thật
  const created = await call("POST", "/posts", token1, {
    content: "Hôm nay em làm được 9/10 câu Toán!",
    images: [upJson.data.url],
    visibility: "public",
    attachment: sampleAttempt ? { kind: "attempt", refId: String(sampleAttempt._id) } : null,
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.images.length, 1);
  if (sampleAttempt) {
    assert.equal(created.body.data.attachment.kind, "attempt");
    assert.equal(created.body.data.attachment.snapshot.score, 9);
  }

  // Bài có yếu tố không phù hợp lớp 1–5 sẽ tự động chuyển sang trạng thái Chờ duyệt (ẩn khỏi cộng đồng)
  const bad = await call("POST", "/posts", token1, { content: "dm bài này" });
  assert.equal(bad.status, 201);
  assert.equal(bad.body.data.pendingApproval, true);
  assert.equal(bad.body.data.moderationStatus, "pending");
});

test("Bảng tin lớp 1–5, thả 5 cảm xúc, bình luận/trả lời 1 cấp & thông báo realtime", async () => {
  // User1 tạo 1 bài public và 1 bài friends-only
  const pubPost = (
    await call("POST", "/posts", token1, { content: "Chào các bạn lớp 1-5!", visibility: "public" })
  ).body.data;
  const frPost = (
    await call("POST", "/posts", token1, { content: "Chỉ bạn bè thấy nhé", visibility: "friends" })
  ).body.data;

  // User2 (lớp 5, chưa kết bạn) chỉ thấy bài public trên feed chung và tường của User1
  const feed2 = await call("GET", `/posts/feed?scope=all&grade=${grade1._id}`, token2);
  assert.equal(feed2.status, 200);
  assert.ok(feed2.body.data.items.some((p) => p.id === pubPost.id));
  assert.ok(!feed2.body.data.items.some((p) => p.id === frPost.id));

  // Kết nối socket cho User1 để kiểm tra thông báo realtime khi User2 thả cảm xúc & bình luận
  const s1 = ioClient(baseUrl, { auth: { token: token1 }, transports: ["websocket"] });
  await new Promise((resolve, reject) => {
    s1.once("connect", resolve);
    s1.once("connect_error", reject);
  });

  const reactNotif = new Promise((resolve) => s1.once("notification:new", resolve));
  const r1 = await call("POST", `/posts/${pubPost.id}/react`, token2, { type: "fire" });
  assert.equal(r1.status, 200);
  assert.equal(r1.body.data.myReaction, "fire");
  assert.equal(r1.body.data.reactionCounts.fire, 1);
  const nReact = await reactNotif;
  assert.equal(nReact.type, "post_reaction");

  // Đổi sang clap, rồi bấm lại để bỏ cảm xúc
  const r2 = await call("POST", `/posts/${pubPost.id}/react`, token2, { type: "clap" });
  assert.equal(r2.body.data.reactionCounts.fire, 0);
  assert.equal(r2.body.data.reactionCounts.clap, 1);
  const r3 = await call("POST", `/posts/${pubPost.id}/react`, token2, { type: "clap" });
  assert.equal(r3.body.data.myReaction, null);
  assert.equal(r3.body.data.reactionTotal, 0);

  // Bình luận & trả lời 1 cấp
  const cmtNotif = new Promise((resolve) => s1.once("notification:new", resolve));
  const c1 = await call("POST", `/posts/${pubPost.id}/comments`, token2, { text: "Giỏi quá em ơi!" });
  assert.equal(c1.status, 201);
  assert.equal(c1.body.data.commentCount, 1);
  const nCmt = await cmtNotif;
  assert.equal(nCmt.type, "post_comment");

  const reply = await call("POST", `/posts/${pubPost.id}/comments`, token1, {
    text: "Em cảm ơn anh nhiều ạ!",
    parentComment: c1.body.data.comment.id,
  });
  assert.equal(reply.status, 201);
  assert.equal(reply.body.data.comment.parentComment, c1.body.data.comment.id);
  assert.equal(reply.body.data.commentCount, 2);

  // Thích bình luận
  const likeC = await call("POST", `/posts/comments/${c1.body.data.comment.id}/like`, token1);
  assert.equal(likeC.status, 200);
  assert.equal(likeC.body.data.liked, true);
  assert.equal(likeC.body.data.likeCount, 1);

  // Xoá bình luận gốc sẽ kéo xoá cả câu trả lời
  const delC = await call("DELETE", `/posts/comments/${c1.body.data.comment.id}`, token1);
  assert.equal(delC.status, 200);
  assert.equal(delC.body.data.commentCount, 0);

  s1.disconnect();

  // Xoá bài viết
  const delP = await call("DELETE", `/posts/${pubPost.id}`, token1);
  assert.equal(delP.status, 200);
  const afterDel = await call("GET", `/posts/${pubPost.id}`, token2);
  assert.equal(afterDel.status, 404);
});
