const mongoose = require("mongoose");

// Cấu hình cân bằng kinh tế Game Nông Trại Học Tập ViToan (quản trị bởi Admin tại /admin/nong-trai)
const farmConfigSchema = new mongoose.Schema(
  {
    key: { type: String, default: "default", unique: true },
    goldPerPoint: { type: Number, default: 10, min: 1, max: 100 },
    baseDailyConvertLimit: { type: Number, default: 5, min: 0, max: 50 },
    bonusLimitPerStudy: { type: Number, default: 5, min: 0, max: 50 },
    maxDailyConvertLimit: { type: Number, default: 25, min: 1, max: 200 },
    studyBoostGardenPct: { type: Number, default: 25, min: 5, max: 80 },
    friendHelpDailyLimit: { type: Number, default: 5, min: 1, max: 30 },
    friendHelpGoldReward: { type: Number, default: 5, min: 1, max: 50 },
  },
  { timestamps: true }
);

module.exports = mongoose.model("FarmConfig", farmConfigSchema);
