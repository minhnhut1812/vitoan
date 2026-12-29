const mongoose = require("mongoose");

// Thú cưng trong Khu vực Pet của Nông trại ViToan (Giai đoạn 4)
const farmPetSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    speciesCode: {
      type: String,
      enum: ["bee_pup", "white_cat", "penguin"],
      required: true,
    },
    eggCode: { type: String, required: true },
    nickname: { type: String, default: "", trim: true, maxlength: 24 },
    stage: {
      type: String,
      enum: ["egg", "adult"],
      default: "egg",
    },
    hatchAt: { type: Date, required: true },
    // 3 chỉ số thể trạng (0-100); khi cả 3 >= 60 sẽ kích hoạt Buff trợ lực khu vườn!
    hunger: { type: Number, default: 85, min: 0, max: 100 },
    happiness: { type: Number, default: 85, min: 0, max: 100 },
    energy: { type: Number, default: 85, min: 0, max: 100 },
    equippedBedCode: { type: String, default: "" },
    lastCareAt: { type: Date, default: Date.now },
    lastWarmAt: { type: Date, default: null },
    lastRestAt: { type: Date, default: null },
    lastGiftDayKey: { type: String, default: "" },
  },
  { timestamps: true }
);

farmPetSchema.index({ student: 1, createdAt: 1 });

module.exports = mongoose.model("FarmPet", farmPetSchema);
