const User = require("../models/User");

// Khởi tạo sẵn 3 tài khoản nhân sự mặc định (chỉ tạo nếu chưa tồn tại trong DB):
// 1. Admin tổng (xem toàn bộ + quản lý tài khoản)
// 2. Quản trị viên học tập (Manager: tài liệu, học tập, báo cáo)
// 3. Vận hành viên (Operator: vận hành cơ chế hệ thống)
async function seedAdmin() {
  const defaults = [
    {
      username: (process.env.SEED_ADMIN_USERNAME || "admin").toLowerCase(),
      password: process.env.SEED_ADMIN_PASSWORD || "admin123456",
      fullName: "Admin Tổng",
      role: "Admin",
      label: "Admin tổng",
    },
    {
      username: (process.env.SEED_LEARNING_ADMIN_USERNAME || "quantri").toLowerCase(),
      password: process.env.SEED_LEARNING_ADMIN_PASSWORD || "quantri123",
      fullName: "Quản trị viên Học tập",
      role: "Manager",
      label: "Quản trị viên học tập",
    },
    {
      username: (process.env.SEED_OPERATOR_USERNAME || "vanhanh").toLowerCase(),
      password: process.env.SEED_OPERATOR_PASSWORD || "vanhanh123",
      fullName: "Vận hành viên Hệ thống",
      role: "Operator",
      label: "Vận hành viên",
    },
  ];

  for (const acc of defaults) {
    const existing = await User.findOne({ username: acc.username });
    if (existing) continue;
    await User.create({
      fullName: acc.fullName,
      username: acc.username,
      password: acc.password,
      role: acc.role,
      isActive: true,
      status: "active",
    });
    console.log(`[vitoan-be] Đã tạo tài khoản ${acc.label} mặc định: ${acc.username}`);
  }
}

module.exports = seedAdmin;
