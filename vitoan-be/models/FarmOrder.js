const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    cropCode: { type: String, required: true, trim: true },
    quantity: { type: Number, required: true, min: 1 },
  },
  { _id: false }
);

const farmOrderSchema = new mongoose.Schema(
  {
    kind: { type: String, enum: ["npc", "friend"], required: true, index: true },
    // Với đơn NPC: học sinh sở hữu đơn này. Với đơn bạn bè: học sinh ĐẶT MUA (người trả xu vàng).
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    // Với đơn bạn bè: người bạn đã giao hàng.
    fulfilledBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    npcKey: { type: String, default: "", trim: true },
    items: { type: [orderItemSchema], required: true },
    rewardGold: { type: Number, required: true, min: 1 },
    rewardExp: { type: Number, default: 10, min: 0 },
    status: { type: String, enum: ["open", "completed", "cancelled", "expired"], default: "open", index: true },
    expiresAt: { type: Date, required: true },
  },
  { timestamps: true }
);

farmOrderSchema.index({ kind: 1, owner: 1, status: 1 });
farmOrderSchema.index({ kind: 1, status: 1, expiresAt: 1 });

module.exports = mongoose.model("FarmOrder", farmOrderSchema);
