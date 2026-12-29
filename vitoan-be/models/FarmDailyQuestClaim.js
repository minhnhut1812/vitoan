const mongoose = require("mongoose");

// Ghi nhận đã nhận thưởng từng Nhiệm vụ Nông trại Hàng ngày theo ngày VN (chống nhận trùng).
const farmDailyQuestClaimSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    dayKey: { type: String, required: true }, // YYYY-MM-DD (UTC+7)
    questCode: { type: String, required: true },
    claimedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

farmDailyQuestClaimSchema.index({ student: 1, dayKey: 1, questCode: 1 }, { unique: true });

module.exports = mongoose.model("FarmDailyQuestClaim", farmDailyQuestClaimSchema);
