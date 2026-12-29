const mongoose = require("mongoose");

const farmProfileSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    level: { type: Number, default: 1, min: 1 },
    exp: { type: Number, default: 0, min: 0 },
    // Xu vàng kiếm từ thu hoạch & đơn hàng (10 xu vàng = 1 điểm thưởng học tập)
    goldCoins: { type: Number, default: 0, min: 0 },
    // Số ô chậu đã mở khóa (bắt đầu 5 ô, tối đa 15 ô)
    unlockedSlots: { type: Number, default: 5, min: 5, max: 15 },
    // Theo dõi hạn mức quy đổi Xu vàng -> Điểm thưởng theo ngày giờ VN
    dailyConvertedPoints: { type: Number, default: 0, min: 0 },
    dailyConvertDayKey: { type: String, default: "" },
    // Trợ lực Học tập (Nước tưới Tri thức): mỗi bài học hôm nay tặng 1 lượt tăng tốc toàn bộ vườn / chăm toàn bộ Pet
    dailyStudyBoostDayKey: { type: String, default: "" },
    dailyStudyBoostUsed: { type: Number, default: 0, min: 0 },
    // Giới hạn thăm & giúp đỡ bạn bè mỗi ngày (tối đa 5 bạn/ngày)
    dailyFriendHelpDayKey: { type: String, default: "" },
    dailyHelpedFriends: { type: [String], default: [] },
    // Bộ đếm thao tác chăm vườn trong ngày VN (phục vụ Nhiệm vụ Nông trại Hàng ngày)
    dailyActionDayKey: { type: String, default: "" },
    dailyStats: {
      planted: { type: Number, default: 0, min: 0 },
      watered: { type: Number, default: 0, min: 0 },
      fertilized: { type: Number, default: 0, min: 0 },
      harvested: { type: Number, default: 0, min: 0 },
      ordersCompleted: { type: Number, default: 0, min: 0 },
      petCare: { type: Number, default: 0, min: 0 },
    },
    stats: {
      totalPlanted: { type: Number, default: 0, min: 0 },
      totalHarvests: { type: Number, default: 0, min: 0 },
      totalPestsCleared: { type: Number, default: 0, min: 0 },
      totalOrdersCompleted: { type: Number, default: 0, min: 0 },
      totalFriendHelps: { type: Number, default: 0, min: 0 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("FarmProfile", farmProfileSchema);
