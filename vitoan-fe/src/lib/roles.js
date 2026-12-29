export const ROLE_LABEL = {
  Student: "Học sinh",
  Manager: "Quản trị viên học tập",
  Operator: "Vận hành viên",
  Admin: "Admin tổng",
};

export const ROLE_BADGE = {
  Manager: "bg-sky-100 text-sky-700",
  Operator: "bg-emerald-100 text-emerald-700",
  Admin: "bg-violet-100 text-violet-700",
};

export const STAFF_ROLES = ["Manager", "Operator", "Admin"];
export const LEARNING_ROLES = ["Manager", "Admin"];
export const OPERATOR_ROLES = ["Operator", "Admin"];
export const SUPER_ADMIN_ROLES = ["Admin"];

export const isStaff = (user) => !!user && STAFF_ROLES.includes(user.role);
export const can = (user, permission) => !!user?.permissions?.includes(permission);

export const ROLE_INFO = {
  Student: {
    can: ["Học, làm bài luyện tập, bài kiểm tra, đấu trường, cộng đồng, nông trại, đổi quà"],
    cannot: ["Vào khu quản trị"],
  },
  Manager: {
    can: [
      "Quản lý toàn bộ nội dung học tập: Lớp/Môn, Bài học, Ngân hàng câu hỏi, Luyện tập, Kiểm tra, Tài liệu & Tin tức",
      "Xem báo cáo học tập lớp/học sinh và quản lý bình luận bài học",
    ],
    cannot: [
      "Vận hành các cơ chế hệ thống (Đấu trường, Nông trại, Đổi quà, Kiểm duyệt cộng đồng, Giao diện mùa)",
      "Tạo, sửa, khoá tài khoản nhân sự/học sinh và Sao lưu dữ liệu",
    ],
  },
  Operator: {
    can: [
      "Vận hành các hoạt động & cơ chế hệ thống: Đấu trường, Nông trại học tập, Nhiệm vụ, Huy hiệu, Đổi quà, Đơn đổi quà",
      "Kiểm duyệt cộng đồng (bài đăng/bình luận/báo cáo), đổi Giao diện mùa & lễ hội, gửi Thông báo chung",
    ],
    cannot: [
      "Sửa nội dung học tập (Bài học, Ngân hàng câu hỏi, Bài kiểm tra, Tài liệu) hoặc Báo cáo học tập",
      "Tạo, sửa, khoá tài khoản và Sao lưu dữ liệu",
    ],
  },
  Admin: {
    can: [
      "Xem và sử dụng toàn bộ UI Quản lý học tập + Vận hành hệ thống",
      "Tạo, sửa, phân quyền, đặt lại mật khẩu và khoá mọi tài khoản (Học sinh, Quản trị viên học tập, Vận hành viên, Admin tổng)",
      "Sao lưu và khôi phục dữ liệu hệ thống",
    ],
    cannot: [],
  },
};
