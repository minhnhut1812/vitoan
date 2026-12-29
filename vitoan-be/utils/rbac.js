// ============================================================================
// PHÂN QUYỀN HỆ THỐNG VITOAN (RBAC 4 VAI TRÒ):
// - Student  (level 0)  : Học sinh
// - Manager  (level 50) : Quản trị viên học tập (Bài học, Tài liệu, Câu hỏi, Kiểm tra, Báo cáo học tập)
// - Operator (level 50) : Vận hành viên (Đấu trường, Nông trại, Nhiệm vụ, Huy hiệu, Đổi quà, Kiểm duyệt, Giao diện mùa, Thông báo)
// - Admin    (level 100): Admin tổng (Xem & thao tác toàn bộ + Tạo/quản lý tất cả tài khoản + Sao lưu/khôi phục)
// ============================================================================

const ROLES = {
  Student: { level: 0, label: "Học sinh" },
  Manager: { level: 50, label: "Quản trị viên học tập" },
  Operator: { level: 50, label: "Vận hành viên" },
  Admin: { level: 100, label: "Admin tổng" },
};

const STAFF_ROLE_SET = new Set(["Manager", "Operator", "Admin"]);

const ROLE_PERMISSIONS = {
  Student: [],
  Manager: [
    "dashboard.view",
    "content.manage",
    "learning.manage", // lớp/môn, bài học, ngân hàng câu hỏi, kiểm tra, tin tức/tài liệu, bình luận bài học
    "reports.view", // thống kê, báo cáo học tập
  ],
  Operator: [
    "dashboard.view",
    "operations.manage", // đấu trường, nông trại, nhiệm vụ, huy hiệu, đổi quà, đơn đổi quà, giao diện mùa, thông báo chung
    "community.moderate", // kiểm duyệt cộng đồng & xử lý báo cáo vi phạm
  ],
  Admin: [
    "dashboard.view",
    "content.manage",
    "learning.manage",
    "reports.view",
    "operations.manage",
    "community.moderate",
    "students.manage",
    "accounts.manage", // tạo/sửa/khoá mọi tài khoản (Học sinh, Quản trị viên học tập, Vận hành viên, Admin tổng)
    "staff.manage",
    "system.backup", // sao lưu / khôi phục dữ liệu
  ],
};

const ROLE_NAMES = Object.keys(ROLES);
const TOP_LEVEL = Math.max(...ROLE_NAMES.map((r) => ROLES[r].level));

function roleOf(userOrRole) {
  const role = typeof userOrRole === "string" ? userOrRole : userOrRole?.role;
  return ROLES[role] ? role : null;
}

function levelOf(userOrRole) {
  const role = roleOf(userOrRole);
  return role ? ROLES[role].level : -1;
}

// Có phải nhân sự khu quản trị (Quản trị viên học tập / Vận hành viên / Admin tổng) không.
function isStaff(userOrRole) {
  return STAFF_ROLE_SET.has(roleOf(userOrRole));
}

// Vai trò `userOrRole` có cấp >= cấp của `minRole` không.
function atLeast(userOrRole, minRole) {
  return levelOf(userOrRole) >= levelOf(minRole);
}

// Kiểm tra quyền truy cập theo danh sách vai trò cho phép:
// - Admin tổng đi qua mọi route nhân sự (Manager / Operator / Admin), nhưng KHÔNG vào route chỉ dành cho Student.
// - Manager và Operator tách biệt rõ ràng theo đúng danh sách allowedRoles.
function hasRoleAccess(userOrRole, allowedRoles = []) {
  const role = roleOf(userOrRole);
  if (!role) return false;
  if (allowedRoles.includes(role)) return true;
  if (role === "Admin" && allowedRoles.some((r) => STAFF_ROLE_SET.has(r))) return true;
  return false;
}

// Toàn bộ quyền của một vai trò (Manager và Operator độc lập nhau, không kế thừa chéo).
function permissionsOf(userOrRole) {
  const role = roleOf(userOrRole);
  if (!role) return [];
  return [...new Set(ROLE_PERMISSIONS[role] || [])];
}

function can(userOrRole, permission) {
  return permissionsOf(userOrRole).includes(permission);
}

// Chỉ Admin tổng mới được tạo/gán tài khoản các vai trò (Học sinh, Quản trị viên học tập, Vận hành viên, Admin tổng).
function canAssign(actor, role) {
  if (!ROLES[role]) return false;
  return roleOf(actor) === "Admin";
}

// Các vai trò actor được phép gán (dùng cho form tạo tài khoản).
function assignableRoles(actor) {
  return ROLE_NAMES.filter((r) => canAssign(actor, r));
}

function canManage(actor, target) {
  const targetRole = roleOf(target);
  if (!targetRole) return false;
  return canAssign(actor, targetRole);
}

module.exports = {
  ROLES,
  ROLE_NAMES,
  TOP_LEVEL,
  roleOf,
  levelOf,
  isStaff,
  atLeast,
  hasRoleAccess,
  permissionsOf,
  can,
  canAssign,
  assignableRoles,
  canManage,
};
