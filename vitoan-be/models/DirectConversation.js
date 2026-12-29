const mongoose = require("mongoose");

// Cuộc trò chuyện 1–1 giữa 2 học sinh (tách biệt với Conversation của Trợ lý AI).
const readStateSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    lastReadAt: { type: Date, default: null },
  },
  { _id: false }
);

const lastMessageSchema = new mongoose.Schema(
  {
    text: { type: String, default: "" },
    type: { type: String, default: "text" },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    createdAt: { type: Date },
  },
  { _id: false }
);

const directConversationSchema = new mongoose.Schema(
  {
    pairKey: { type: String, required: true, unique: true },
    participants: [{ type: mongoose.Schema.Types.ObjectId, ref: "User", required: true }],
    lastMessage: { type: lastMessageSchema, default: null },
    lastMessageAt: { type: Date, default: Date.now },
    readState: { type: [readStateSchema], default: [] },
  },
  { timestamps: true }
);

directConversationSchema.index({ participants: 1, lastMessageAt: -1 });

directConversationSchema.statics.makePairKey = function makePairKey(a, b) {
  const s1 = String(a);
  const s2 = String(b);
  return s1 < s2 ? `${s1}_${s2}` : `${s2}_${s1}`;
};

module.exports = mongoose.model("DirectConversation", directConversationSchema);
