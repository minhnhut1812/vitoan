// Kiểm thử Giai đoạn 4:
// 1. Nền & hiệu ứng theo mùa/lễ hội (auto Noel/Tết + Admin cập nhật realtime)
// 2. Tự động kiểm duyệt nội dung lớp 1–5 vào hàng Chờ duyệt + thông báo
// 3. Admin Duyệt / Không duyệt (thông báo học sinh) + tự động khoá tương tác khi quá 5 lần (>5)
// 4. Học sinh báo cáo vi phạm & Admin xử lý / mở khoá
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
const Post = require("../models/Post");
const PostComment = require("../models/PostComment");
const ContentReport = require("../models/ContentReport");
const Notification = require("../models/Notification");
const SiteThemeConfig = require("../models/SiteThemeConfig");
const { resolveAutoTheme } = require("../services/siteThemeService");

const PASS = "TestMod4@123";
const S1 = "qa_mod_s1_tmp";
const S2 = "qa_mod_s2_tmp";
const ADM = "qa_mod_admin_tmp";

let server;
let baseUrl;
let token1;
let token2;
let adminToken;
let user1;
let user2;
let adminUser;
let prevThemeDoc;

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
  prevThemeDoc = await SiteThemeConfig.findOne({ key: "main" }).lean();
  socketCore.registerHandler(liveRealtime.bindSocket);
  server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  socketCore.attach(server);
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  const grade = await Grade.findOne({}).sort({ order: 1 }).lean();
  await User.deleteMany({ username: { $in: [S1, S2, ADM] } });
  user1 = await User.create({
    fullName: "Học Sinh Vi Phạm QA",
    username: S1,
    password: PASS,
    role: "Student",
    grade: grade?._id,
    isTest: true,
    isActive: true,
    status: "active",
  });
  user2 = await User.create({
    fullName: "Học Sinh Báo Cáo QA",
    username: S2,
    password: PASS,
    role: "Student",
    grade: grade?._id,
    isTest: true,
    isActive: true,
    status: "active",
  });
  adminUser = await User.create({
    fullName: "Quản Trị QA",
    username: ADM,
    password: PASS,
    role: "Admin",
    isTest: true,
    isActive: true,
    status: "active",
  });

  token1 = (await call("POST", "/auth/login", null, { username: S1, password: PASS })).body.data.accessToken;
  token2 = (await call("POST", "/auth/login", null, { username: S2, password: PASS })).body.data.accessToken;
  adminToken = (await call("POST", "/auth/login", null, { username: ADM, password: PASS })).body.data.accessToken;
});

test.after(async () => {
  const ids = [user1?._id, user2?._id, adminUser?._id].filter(Boolean);
  if (ids.length) {
    const postIds = (await Post.find({ author: { $in: ids } }).select("_id").lean()).map((p) => p._id);
    await PostComment.deleteMany({ $or: [{ user: { $in: ids } }, { post: { $in: postIds } }] });
    await Post.deleteMany({ _id: { $in: postIds } });
    await ContentReport.deleteMany({ $or: [{ reporter: { $in: ids } }, { targetUser: { $in: ids } }] });
    await Notification.deleteMany({ user: { $in: ids } });
    await User.deleteMany({ _id: { $in: ids } });
  }
  if (prevThemeDoc) {
    const { _id, ...rest } = prevThemeDoc;
    await SiteThemeConfig.findOneAndUpdate({ key: "main" }, { $set: rest }, { upsert: true });
  } else {
    await SiteThemeConfig.deleteOne({ key: "main" });
  }
  await new Promise((resolve) => server?.close(resolve) || resolve());
  await mongoose.disconnect();
});

test("Giao diện theo mùa / lễ hội: tự động nhận diện Noel/Tết & Admin cập nhật realtime", async () => {
  assert.equal(resolveAutoTheme(new Date(2026, 11, 24)), "christmas");
  assert.equal(resolveAutoTheme(new Date(2026, 0, 28)), "tet");
  assert.equal(resolveAutoTheme(new Date(2026, 8, 20)), "mid_autumn");

  const s1 = ioClient(baseUrl, { auth: { token: token1 }, transports: ["websocket"] });
  await new Promise((resolve, reject) => {
    s1.once("connect", resolve);
    s1.once("connect_error", reject);
  });

  const themeEvt = new Promise((resolve) => s1.once("site:theme_update", resolve));
  const upd = await call("PUT", "/admin/site-theme", adminToken, {
    mode: "manual",
    theme: "tet",
    intensity: "vivid",
    effectsEnabled: true,
    bannerText: "Chúc mừng năm mới!",
  });
  assert.equal(upd.status, 200);
  assert.equal(upd.body.data.activeTheme, "tet");

  const pushed = await themeEvt;
  assert.equal(pushed.activeTheme, "tet");
  assert.equal(pushed.bannerText, "Chúc mừng năm mới!");

  const pub = await call("GET", "/site-theme");
  assert.equal(pub.status, 200);
  assert.equal(pub.body.data.activeTheme, "tet");

  s1.disconnect();
});

test("Kiểm duyệt tự động lớp 1–5, Admin duyệt/từ chối, tự động khoá tương tác khi quá 5 lần vi phạm & Báo cáo", async () => {
  // 1) Bài viết xúc phạm gọi bạn bằng tên con vật ("con chó Ngọc Anh") & bài chứa SĐT → đều phải tự động Chờ duyệt!
  const insult = await call("POST", "/posts", token1, {
    content: "con chó Ngọc Anh",
    visibility: "public",
  });
  assert.equal(insult.status, 201);
  assert.equal(insult.body.data.pendingApproval, true, "Câu 'con chó Ngọc Anh' phải bị giữ ở Chờ duyệt");
  assert.equal(insult.body.data.moderationStatus, "pending");

  // Bài viết chứa số điện thoại cá nhân → tự động chuyển Chờ duyệt & ẩn khỏi feed chung
  const flagged = await call("POST", "/posts", token1, {
    content: "Gọi cho mình số 0912345678 nhé",
    visibility: "public",
  });
  assert.equal(flagged.status, 201);
  assert.equal(flagged.body.data.pendingApproval, true);
  assert.equal(flagged.body.data.moderationStatus, "pending");

  const feed2 = await call("GET", "/posts/feed?scope=all", token2);
  assert.ok(!feed2.body.data.items.some((p) => p.id === flagged.body.data.id), "Bạn khác chưa được thấy bài chờ duyệt");

  // Chính tác giả vẫn thấy trạng thái chờ duyệt trên tường của mình
  const myWall = await call("GET", "/posts/user/me", token1);
  assert.ok(myWall.body.data.items.some((p) => p.id === flagged.body.data.id && p.moderationStatus === "pending"));

  // Admin duyệt bài → hiển thị trên feed
  const appRes = await call("POST", `/admin/moderation/posts/${flagged.body.data.id}/approve`, adminToken);
  assert.equal(appRes.status, 200);
  const feed2After = await call("GET", "/posts/feed?scope=all", token2);
  assert.ok(feed2After.body.data.items.some((p) => p.id === flagged.body.data.id));

  // 2) Học sinh 2 báo cáo bài viết → Admin xác nhận vi phạm (lần vi phạm #1)
  const rep = await call("POST", "/reports", token2, {
    targetType: "post",
    targetId: flagged.body.data.id,
    reason: "personal_info",
    detail: "Có số điện thoại",
  });
  assert.equal(rep.status, 201);

  const resRep = await call("POST", `/admin/moderation/reports/${rep.body.data.id}/resolve`, adminToken, {
    action: "violation",
    note: "Không chia sẻ số điện thoại cá nhân",
  });
  assert.equal(resRep.status, 200);
  assert.equal(resRep.body.data.penalty.violationCount, 1);
  assert.equal(resRep.body.data.penalty.autoMuted, false);

  // 3) Thêm 5 lần đăng bài không hợp lệ bị Admin từ chối → tổng 6 lần (> 5) phải TỰ ĐỘNG KHOÁ TƯƠNG TÁC!
  for (let i = 2; i <= 6; i++) {
    const p = await call("POST", "/posts", token1, {
      content: `Đồ ngu quá lần ${i}`,
      visibility: "public",
    });
    assert.equal(p.status, 201);
    assert.equal(p.body.data.pendingApproval, true);
    const rej = await call("POST", `/admin/moderation/posts/${p.body.data.id}/reject`, adminToken, {
      note: "Ngôn từ công kích bạn học",
    });
    assert.equal(rej.status, 200);
    assert.equal(rej.body.data.penalty.violationCount, i);
    if (i <= 5) {
      assert.equal(rej.body.data.penalty.autoMuted, false, `Lần ${i} chưa khoá`);
    } else {
      assert.equal(rej.body.data.penalty.autoMuted, true, "Quá 5 lần (lần 6) phải tự động khoá tương tác!");
    }
  }

  // Học sinh bị khoá không đăng bài được nữa (403)
  const blockedPost = await call("POST", "/posts", token1, { content: "Thử đăng khi bị khoá" });
  assert.equal(blockedPost.status, 403);

  // Admin mở khoá & reset vi phạm → đăng bài sạch được bình thường
  const unmute = await call("POST", `/admin/moderation/users/${user1._id}/unmute`, adminToken, {
    resetViolations: true,
  });
  assert.equal(unmute.status, 200);
  assert.equal(unmute.body.data.socialViolationCount, 0);

  const cleanPost = await call("POST", "/posts", token1, { content: "Em xin hứa sẽ lịch sự ạ!" });
  assert.equal(cleanPost.status, 201);
  assert.equal(cleanPost.body.data.pendingApproval, false);
});
