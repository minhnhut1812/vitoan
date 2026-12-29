const mongoose = require("mongoose");

// Quan hệ bạn bè giữa 2 học sinh (dùng chung xuyên lớp 1-5).
// pairKey luôn chuẩn hoá "minId_maxId" để đảm bảo chỉ có tối đa 1 bản ghi cho mỗi cặp.
const friendshipSchema = new mongoose.Schema(
  {
    pairKey: { type: String, required: true, unique: true },
    requester: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    status: { type: String, enum: ["pending", "accepted", "blocked"], default: "pending" },
    blockedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    acceptedAt: { type: Date },
  },
  { timestamps: true }
);

friendshipSchema.index({ requester: 1, status: 1 });
friendshipSchema.index({ recipient: 1, status: 1 });
friendshipSchema.index({ status: 1, updatedAt: -1 });

friendshipSchema.statics.makePairKey = function makePairKey(a, b) {
  const s1 = String(a);
  const s2 = String(b);
  return s1 < s2 ? `${s1}_${s2}` : `${s2}_${s1}`;
};

module.exports = mongoose.model("Friendship", friendshipSchema);
