const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");

const newPassword = process.argv[2] || "ViToanAdmin@2026";

(async () => {
  try {
    await mongoose.connect("mongodb://127.0.0.1:27017/vitoan");
    const User = require("./models/User");

    const hash = await bcrypt.hash(newPassword, 10);

    const result = await User.updateOne(
      { username: "admin" },
      { $set: { password: hash } }
    );

    if (result.matchedCount === 0) {
      console.log("❌ Không tìm thấy user 'admin' trong database!");
    } else {
      console.log(`✅ Đã cập nhật mật khẩu cho 'admin' thành công!`);
      console.log(`👉 Mật khẩu mới: ${newPassword}`);
    }
  } catch (error) {
    console.error("❌ Lỗi:", error.message);
  } finally {
    await mongoose.disconnect();
  }
})();
