// Kiểm thử phân tách 3 vai trò Admin:
// 1. Quản trị viên học tập (Manager): chỉ vào Tài liệu, Báo cáo, Học tập (403 ở Vận hành & Tạo tài khoản)
// 2. Vận hành viên (Operator): chỉ vào Vận hành cơ chế hệ thống (403 ở Học tập & Tạo tài khoản)
// 3. Admin tổng (Admin): vào toàn bộ cả 2 khu + Tạo/quản lý tất cả tài khoản (gồm Operator) + Backup
const test = require("node:test");
const assert = require("node:assert/strict");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "..", ".env"), quiet: true });

const mongoose = require("mongoose");
const app = require("../app");
const User = require("../models/User");
const seedAdmin = require("../scripts/seedAdmin");

const TMP_ADM = "qa_rbac_admin_tmp";
const TMP_MGR = "qa_rbac_mgr_tmp";
const TMP_OPS = "qa_rbac_ops_tmp";
const TMP_CREATED_OPS = "qa_rbac_new_ops_tmp";
const PASS = "TestRbac@123";

let server;
let baseUrl;
let adminToken;
let mgrToken;
let opsToken;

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
  await seedAdmin(); // đảm bảo tài khoản mặc định admin / quantri / vanhanh đã có trong DB

  server = await new Promise((resolve) => {
    const s = app.listen(0, "127.0.0.1", () => resolve(s));
  });
  baseUrl = `http://127.0.0.1:${server.address().port}`;

  await User.deleteMany({ username: { $in: [TMP_ADM, TMP_MGR, TMP_OPS, TMP_CREATED_OPS] } });

  await User.create([
    { fullName: "Admin Tổng QA", username: TMP_ADM, password: PASS, role: "Admin", isTest: true, isActive: true, status: "active" },
    { fullName: "Quản trị Học tập QA", username: TMP_MGR, password: PASS, role: "Manager", isTest: true, isActive: true, status: "active" },
    { fullName: "Vận hành viên QA", username: TMP_OPS, password: PASS, role: "Operator", isTest: true, isActive: true, status: "active" },
  ]);

  const [la, lm, lo] = await Promise.all([
    call("POST", "/auth/login", null, { username: TMP_ADM, password: PASS }),
    call("POST", "/auth/login", null, { username: TMP_MGR, password: PASS }),
    call("POST", "/auth/login", null, { username: TMP_OPS, password: PASS }),
  ]);
  assert.equal(la.status, 200);
  assert.equal(lm.status, 200);
  assert.equal(lo.status, 200);
  adminToken = la.body.data.accessToken;
  mgrToken = lm.body.data.accessToken;
  opsToken = lo.body.data.accessToken;
});

test.after(async () => {
  await User.deleteMany({ username: { $in: [TMP_ADM, TMP_MGR, TMP_OPS, TMP_CREATED_OPS] } });
  if (server) await new Promise((r) => server.close(r));
  await mongoose.disconnect();
});

test("Phân tách RBAC 3 vai trò: Quản trị viên học tập (Manager), Vận hành viên (Operator) và Admin tổng (Admin)", async () => {
  // 0. Tài khoản mặc định vanhanh & quantri đã được seed sẵn trong DB
  const seededOps = await User.findOne({ username: "vanhanh" }).select("username role status").lean();
  const seededMgr = await User.findOne({ username: "quantri" }).select("username role status").lean();
  assert.equal(seededOps?.role, "Operator", "Phải có tài khoản mặc định vanhanh (Operator)");
  assert.equal(seededMgr?.role, "Manager", "Phải có tài khoản mặc định quantri (Manager)");

  // 1. Quản trị viên học tập (Manager): được vào học tập/báo cáo, bị chặn vận hành & quản lý tài khoản
  assert.equal((await call("GET", "/admin/stats", mgrToken)).status, 200);
  assert.equal((await call("GET", "/admin/report", mgrToken)).status, 200);
  assert.equal((await call("GET", "/admin/comments", mgrToken)).status, 200);
  assert.equal((await call("GET", "/questions", mgrToken)).status, 200);

  assert.equal((await call("GET", "/admin/farm/overview", mgrToken)).status, 403);
  assert.equal((await call("GET", "/admin/arena", mgrToken)).status, 403);
  assert.equal((await call("GET", "/admin/redemptions", mgrToken)).status, 403);
  assert.equal((await call("GET", "/admin/moderation/summary", mgrToken)).status, 403);
  assert.equal((await call("GET", "/admin/site-theme", mgrToken)).status, 403);
  assert.equal((await call("GET", "/users", mgrToken)).status, 403);
  assert.equal((await call("GET", "/admin/backup", mgrToken)).status, 403);

  // 2. Vận hành viên (Operator): được vào vận hành cơ chế hệ thống, bị chặn học tập/báo cáo & quản lý tài khoản
  assert.equal((await call("GET", "/admin/stats", opsToken)).status, 200);
  assert.equal((await call("GET", "/admin/farm/overview", opsToken)).status, 200);
  assert.equal((await call("GET", "/admin/arena", opsToken)).status, 200);
  assert.equal((await call("GET", "/admin/redemptions", opsToken)).status, 200);
  assert.equal((await call("GET", "/admin/moderation/summary", opsToken)).status, 200);
  assert.equal((await call("GET", "/admin/site-theme", opsToken)).status, 200);

  assert.equal((await call("GET", "/admin/report", opsToken)).status, 403);
  assert.equal((await call("GET", "/admin/comments", opsToken)).status, 403);
  assert.equal((await call("GET", "/questions", opsToken)).status, 403);
  assert.equal((await call("GET", "/practice-sets", opsToken)).status, 403);
  assert.equal((await call("GET", "/users", opsToken)).status, 403);
  assert.equal((await call("GET", "/admin/backup", opsToken)).status, 403);

  // 3. Admin tổng (Admin): vào toàn bộ cả 2 khu + xem & tạo tài khoản Vận hành viên
  assert.equal((await call("GET", "/admin/report", adminToken)).status, 200);
  assert.equal((await call("GET", "/admin/farm/overview", adminToken)).status, 200);
  assert.equal((await call("GET", "/admin/arena", adminToken)).status, 200);
  assert.equal((await call("GET", "/users", adminToken)).status, 200);

  const rolesMine = await call("GET", "/users/roles/mine", adminToken);
  assert.equal(rolesMine.status, 200);
  assert.deepEqual(rolesMine.body.data.assignable, ["Student", "Manager", "Operator", "Admin"]);

  const createdOps = await call("POST", "/users", adminToken, {
    fullName: "Vận hành viên Mới QA",
    username: TMP_CREATED_OPS,
    password: PASS,
    role: "Operator",
  });
  assert.equal(createdOps.status, 201);
  assert.equal(createdOps.body.data.role, "Operator");
});
