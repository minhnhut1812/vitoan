// Kiểm thử Giai đoạn 3 + thông báo bạn bè đăng bài / thích bình luận:
// Chat 1–1 (Text, Sticker, Voice Message), realtime typing/reaction/recall, và Mời thách đấu liên lớp 1–5.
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
const { bindChatSocket } = require("../services/socket/chatHandler");
const User = require("../models/User");
const Grade = require("../models/Grade");
const Subject = require("../models/Subject");
const Friendship = require("../models/Friendship");
const Post = require("../models/Post");
const PostComment = require("../models/PostComment");
const Notification = require("../models/Notification");
const DirectConversation = require("../models/DirectConversation");
const DirectMessage = require("../models/DirectMessage");
const ArenaChallenge = require("../models/ArenaChallenge");
const ArenaRun = require("../models/ArenaRun");

const PASS = "TestChat3@123";
const U1 = "qa_chat_g1_tmp";
const U2 = "qa_chat_g5_tmp";

let server;
let baseUrl;
let token1;
let token2;
let user1;
let user2;
let grade1;
let grade5;
let subject;
const uploadedVoices = [];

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
  socketCore.registerHandler(bindChatSocket);
  server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  socketCore.attach(server);
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const grades = await Grade.find({}).sort({ order: 1 }).lean();
  const subjects = await Subject.find({}).lean();
  assert.ok(grades.length >= 2);
  assert.ok(subjects.length >= 1);
  grade1 = grades[0];
  grade5 = grades[grades.length - 1];
  subject = subjects[0];

  await User.deleteMany({ username: { $in: [U1, U2] } });
  user1 = await User.create({
    fullName: "Bé Chat Lớp 1",
    username: U1,
    password: PASS,
    role: "Student",
    grade: grade1._id,
    isTest: true,
    isActive: true,
    status: "active",
  });
  user2 = await User.create({
    fullName: "Anh Chat Lớp 5",
    username: U2,
    password: PASS,
    role: "Student",
    grade: grade5._id,
    isTest: true,
    isActive: true,
    status: "active",
  });

  token1 = (await call("POST", "/auth/login", null, { username: U1, password: PASS })).body.data.accessToken;
  token2 = (await call("POST", "/auth/login", null, { username: U2, password: PASS })).body.data.accessToken;
});

test.after(async () => {
  const ids = [user1?._id, user2?._id].filter(Boolean);
  if (ids.length) {
    const convIds = (await DirectConversation.find({ participants: { $in: ids } }).select("_id").lean()).map((c) => c._id);
    await DirectMessage.deleteMany({ conversation: { $in: convIds } });
    await DirectConversation.deleteMany({ _id: { $in: convIds } });
    await ArenaChallenge.deleteMany({ $or: [{ creator: { $in: ids } }, { opponent: { $in: ids } }] });
    await ArenaRun.deleteMany({ student: { $in: ids } });
    const postIds = (await Post.find({ author: { $in: ids } }).select("_id").lean()).map((p) => p._id);
    await PostComment.deleteMany({ post: { $in: postIds } });
    await Post.deleteMany({ _id: { $in: postIds } });
    await Friendship.deleteMany({ $or: [{ requester: { $in: ids } }, { recipient: { $in: ids } }] });
    await Notification.deleteMany({ user: { $in: ids } });
    await User.deleteMany({ _id: { $in: ids } });
  }
  for (const rel of uploadedVoices) {
    const abs = path.join(__dirname, "..", rel.replace(/^\//, ""));
    if (fs.existsSync(abs)) fs.unlinkSync(abs);
  }
  await new Promise((resolve) => server?.close(resolve) || resolve());
  await mongoose.disconnect();
});

test("Quyền nhắn tin: chưa kết bạn không nhắn được; kết bạn xong có thông báo khi bạn đăng bài & thích bình luận", async () => {
  // Chưa là bạn bè → 403
  const denied = await call("POST", "/messages/conversations", token1, { userId: String(user2._id) });
  assert.equal(denied.status, 403);

  // Kết bạn lớp 1 ↔ lớp 5
  const req = await call("POST", "/friends/request", token1, { recipientId: String(user2._id) });
  assert.equal(req.status, 201);
  const acc = await call("POST", `/friends/${req.body.data.friendshipId}/accept`, token2);
  assert.equal(acc.status, 200);

  // Kết nối socket cho User2 để nhận thông báo friend_post khi User1 đăng bài
  const s2 = ioClient(baseUrl, { auth: { token: token2 }, transports: ["websocket"] });
  await new Promise((resolve, reject) => {
    s2.once("connect", resolve);
    s2.once("connect_error", reject);
  });

  const friendPostNotif = new Promise((resolve) => s2.once("notification:new", resolve));
  const post = (await call("POST", "/posts", token1, { content: "Em vừa học xong bài mới!", visibility: "public" })).body.data;
  const n1 = await friendPostNotif;
  assert.equal(n1.type, "friend_post");

  // User2 bình luận → User1 thích bình luận → User2 nhận thông báo comment_like
  const cmt = (await call("POST", `/posts/${post.id}/comments`, token2, { text: "Cố lên em!" })).body.data.comment;
  const likeNotif = new Promise((resolve) => s2.once("notification:new", resolve));
  await call("POST", `/posts/comments/${cmt.id}/like`, token1);
  const n2 = await likeNotif;
  assert.equal(n2.type, "comment_like");

  s2.disconnect();
});

test("Chat 1–1 realtime: Text, Sticker, Voice Message, Reaction, Thu hồi & Mời thách đấu liên lớp 1–5", async () => {
  const convRes = await call("POST", "/messages/conversations", token1, { userId: String(user2._id) });
  assert.equal(convRes.status, 200);
  const convId = convRes.body.data.id;

  const s1 = ioClient(baseUrl, { auth: { token: token1 }, transports: ["websocket"] });
  const s2 = ioClient(baseUrl, { auth: { token: token2 }, transports: ["websocket"] });
  await Promise.all([
    new Promise((res, rej) => {
      s1.once("connect", res);
      s1.once("connect_error", rej);
    }),
    new Promise((res, rej) => {
      s2.once("connect", res);
      s2.once("connect_error", rej);
    }),
  ]);

  // 1) Text chat realtime + unread summary
  const msgPromise = new Promise((resolve) => s2.once("chat:message", resolve));
  const sentText = await call("POST", `/messages/conversations/${convId}/messages`, token1, {
    type: "text",
    text: "Chào anh lớp 5 ạ!",
  });
  assert.equal(sentText.status, 201);
  const receivedText = await msgPromise;
  assert.equal(receivedText.message.text, "Chào anh lớp 5 ạ!");

  const sum2 = await call("GET", "/messages/summary", token2);
  assert.equal(sum2.status, 200);
  assert.ok(sum2.body.data.unreadCount >= 1);

  // 2) Typing indicator
  const typingPromise = new Promise((resolve) => s2.once("chat:typing", resolve));
  s1.emit("chat:typing", { conversationId: convId, toUserId: String(user2._id), typing: true });
  const typingEvt = await typingPromise;
  assert.equal(typingEvt.typing, true);

  // 3) Sticker Cú ViToan
  const sentSticker = await call("POST", `/messages/conversations/${convId}/messages`, token2, {
    type: "sticker",
    stickerId: "owl_cheer",
  });
  assert.equal(sentSticker.status, 201);
  assert.equal(sentSticker.body.data.stickerId, "owl_cheer");

  // 4) Upload Voice Message & gửi tin nhắn thoại
  const fakeAudio = Buffer.from("OggS\x00\x02\x00\x00\x00\x00\x00\x00\x00\x00", "binary");
  const fd = new FormData();
  fd.append("voice", new Blob([fakeAudio], { type: "audio/webm" }), "hello.webm");
  const upVoice = await fetch(`${baseUrl}/api/messages/upload-voice`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token1}` },
    body: fd,
  });
  const upVoiceJson = await upVoice.json();
  assert.equal(upVoice.status, 201);
  assert.match(upVoiceJson.data.url, /^\/uploads\/voices\/.+\.webm$/);
  uploadedVoices.push(upVoiceJson.data.url);

  const sentVoice = await call("POST", `/messages/conversations/${convId}/messages`, token1, {
    type: "voice",
    mediaUrl: upVoiceJson.data.url,
    durationSec: 6,
  });
  assert.equal(sentVoice.status, 201);
  assert.equal(sentVoice.body.data.durationSec, 6);

  // 5) Reaction & thu hồi tin nhắn
  const reactRes = await call("POST", `/messages/${sentText.body.data.id}/react`, token2, { emoji: "❤️" });
  assert.equal(reactRes.status, 200);
  assert.equal(reactRes.body.data.reactions.length, 1);

  const delRes = await call("DELETE", `/messages/${sentText.body.data.id}`, token1);
  assert.equal(delRes.status, 200);

  // 6) Mời thách đấu Đấu trường trực tuyến 1–1 liên lớp 1 ↔ lớp 5 qua khung chat
  const inviteRes = await call("POST", `/messages/conversations/${convId}/challenge`, token2, {
    subjectId: String(subject._id),
    mode: "live",
  });
  assert.equal(inviteRes.status, 201);
  const chMeta = inviteRes.body.data.message.challenge;
  assert.equal(chMeta.live, true);
  assert.equal(chMeta.crossGrade, true);
  assert.equal(chMeta.friendly, true);
  assert.equal(chMeta.gradeId, String(grade1._id), "Mặc định tự chọn đề lớp thấp hơn (Lớp 1) để công bằng");

  // User1 (lớp 1) chấp nhận lời mời trực tuyến → User2 nhận chat:challenge_update
  const updatePromise = new Promise((resolve) => s2.once("chat:challenge_update", resolve));
  const accLive = await call("POST", `/messages/challenges/${chMeta.challengeId}/accept`, token1);
  assert.equal(accLive.status, 200);
  const updEvt = await updatePromise;
  assert.equal(updEvt.status, "accepted");

  // Tải lại danh sách tin nhắn → thẻ thách đấu phải cập nhật status=accepted & đánh dấu đã đọc
  const msgs2 = await call("GET", `/messages/conversations/${convId}/messages`, token2);
  assert.equal(msgs2.status, 200);
  const inviteMsg = msgs2.body.data.items.find((m) => m.type === "challenge_invite");
  assert.equal(inviteMsg.challenge.status, "accepted");

  s1.disconnect();
  s2.disconnect();
});
