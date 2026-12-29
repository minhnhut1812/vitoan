// Kiểm thử bảo mật bài đăng & kiểm duyệt hình ảnh (magic bytes, fail-closed, chặn đường dẫn giả, quét lại ảnh cũ)
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });
process.env.DISABLE_AI_MODERATION = "true";

const mongoose = require("mongoose");
const app = require("../app");
const User = require("../models/User");
const Grade = require("../models/Grade");
const Post = require("../models/Post");
const Notification = require("../models/Notification");
const { detectImageMimeFromBuffer } = require("../middleware/uploadPostImage");
const { evaluateImageBufferSafety, resolvePostImagePath, safeUnlinkPostImage } = require("../utils/socialModeration");

const S1 = "qa_imgsec_s1_tmp";
const S2 = "qa_imgsec_s2_tmp";
const ADM = "qa_imgsec_admin_tmp";
const PASS = "TestImgSec@123";

// Ảnh PNG 1x1 hợp lệ tối thiểu
const TINY_PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64"
);

let server;
let baseUrl;
let token1;
let token2;
let adminToken;
let user1;
let user2;
let adminUser;
const createdImageUrls = [];

async function call(method, url, token, body) {
  const r = await fetch(`${baseUrl}/api${url}`, {
    method,
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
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

  const grade = await Grade.findOne({}).sort({ order: 1 }).lean();
  const olds = await User.find({ username: { $in: [S1, S2, ADM] } }).select("_id").lean();
  if (olds.length) {
    const ids = olds.map((u) => u._id);
    await Promise.all([
      Post.deleteMany({ author: { $in: ids } }),
      Notification.deleteMany({ user: { $in: ids } }),
      User.deleteMany({ _id: { $in: ids } }),
    ]);
  }

  user1 = await User.create({ fullName: "Học Sinh Ảnh 1", username: S1, password: PASS, role: "Student", grade: grade?._id, isTest: true, isActive: true, status: "active" });
  user2 = await User.create({ fullName: "Học Sinh Ảnh 2", username: S2, password: PASS, role: "Student", grade: grade?._id, isTest: true, isActive: true, status: "active" });
  adminUser = await User.create({ fullName: "Admin Ảnh QA", username: ADM, password: PASS, role: "Admin", isTest: true, isActive: true, status: "active" });

  token1 = (await call("POST", "/auth/login", null, { username: S1, password: PASS })).body.data.accessToken;
  token2 = (await call("POST", "/auth/login", null, { username: S2, password: PASS })).body.data.accessToken;
  adminToken = (await call("POST", "/auth/login", null, { username: ADM, password: PASS })).body.data.accessToken;
});

test.after(async () => {
  for (const url of createdImageUrls) safeUnlinkPostImage(url);
  const ids = [user1?._id, user2?._id, adminUser?._id].filter(Boolean);
  if (ids.length) {
    await Promise.all([
      Post.deleteMany({ author: { $in: ids } }),
      Notification.deleteMany({ user: { $in: ids } }),
      User.deleteMany({ _id: { $in: ids } }),
    ]);
  }
  if (server) await new Promise((r) => server.close(r));
  await mongoose.disconnect();
});

test("unit: kiểm tra magic bytes chặn tệp giả mạo ảnh & fail-closed khi tắt AI", async () => {
  assert.equal(detectImageMimeFromBuffer(TINY_PNG), "image/png");
  assert.equal(detectImageMimeFromBuffer(Buffer.from("<html><script>alert(1)</script></html>")), null);

  const spoofRes = await evaluateImageBufferSafety(Buffer.from("<svg onload=alert(1)>"));
  assert.equal(spoofRes.verdict, "block");
  assert.equal(spoofRes.clean, false);

  const pngFailClosed = await evaluateImageBufferSafety(TINY_PNG, { skipCache: true });
  assert.equal(pngFailClosed.verdict, "review");
  assert.equal(pngFailClosed.clean, false);
});

test("API: chặn tệp giả mạo khi upload, chặn URL ảnh không tồn tại, và fail-closed đưa bài có ảnh vào Chờ duyệt", async () => {
  // 1. Upload tệp HTML giả mạo đuôi .jpg → bị chặn 400
  const badForm = new FormData();
  badForm.append("image", new Blob(["<html>not an image</html>"], { type: "image/jpeg" }), "fake.jpg");
  const badRes = await fetch(`${baseUrl}/api/posts/upload-image`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token1}` },
    body: badForm,
  });
  assert.equal(badRes.status, 400);

  // 2. Đăng bài với đường dẫn ảnh không tồn tại trên đĩa → bị chặn 400
  const ghostPost = await call("POST", "/posts", token1, {
    content: "Hôm nay vui quá!",
    images: ["/uploads/posts/khong-ton-tai-12345.jpg"],
    visibility: "public",
  });
  assert.equal(ghostPost.status, 400);

  // 3. Upload ảnh PNG hợp lệ khi AI tắt → thành công với requiresApproval = true
  const goodForm = new FormData();
  goodForm.append("image", new Blob([TINY_PNG], { type: "image/png" }), "ok.png");
  const upRes = await fetch(`${baseUrl}/api/posts/upload-image`, {
    method: "POST",
    headers: { Authorization: `Bearer ${token1}` },
    body: goodForm,
  });
  const upJson = await upRes.json();
  assert.equal(upRes.status, 201);
  assert.ok(upJson.data.url.startsWith("/uploads/posts/"));
  assert.equal(upJson.data.requiresApproval, true);
  createdImageUrls.push(upJson.data.url);

  // 4. Đăng bài có nội dung sạch NHƯNG đính kèm ảnh chưa xác minh → FAIL-CLOSED vào Chờ duyệt & ẩn với học sinh khác
  const created = await call("POST", "/posts", token1, {
    content: "Em khoe hình mới nè!",
    images: [upJson.data.url],
    visibility: "public",
  });
  assert.equal(created.status, 201);
  assert.equal(created.body.data.pendingApproval, true);
  assert.equal(created.body.data.moderationStatus, "pending");

  const feedOther = await call("GET", "/posts/feed", token2);
  assert.equal(feedOther.status, 200);
  assert.ok(!feedOther.body.data.items.some((p) => p.id === created.body.data.id), "Bài có ảnh chưa duyệt không được lộ trên bảng tin bạn khác");

  // 5. Nếu bài có ảnh cũ đang ở trạng thái approved (từ trước khi nâng cấp), Admin bấm Quét lại → tự chuyển về pending
  await Post.updateOne({ _id: created.body.data.id }, { $set: { moderationStatus: "approved", isHidden: false } });
  const scan = await call("POST", "/admin/moderation/scan-existing", adminToken);
  assert.equal(scan.status, 200);
  assert.ok(scan.body.data.flaggedPosts >= 1);
  const afterScan = await Post.findById(created.body.data.id).lean();
  assert.equal(afterScan.moderationStatus, "pending");
  assert.equal(afterScan.isHidden, true);

  // 6. Xoá bài viết → tự dọn tệp ảnh trên đĩa
  const absBefore = resolvePostImagePath(upJson.data.url);
  assert.ok(fs.existsSync(absBefore));
  const del = await call("DELETE", `/posts/${created.body.data.id}`, token1);
  assert.equal(del.status, 200);
  assert.equal(fs.existsSync(absBefore), false, "Xoá bài viết phải xoá luôn tệp ảnh đính kèm");
});
