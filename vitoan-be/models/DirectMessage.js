const mongoose = require("mongoose");

const msgReactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    emoji: { type: String, required: true },
  },
  { _id: false }
);

const directMessageSchema = new mongoose.Schema(
  {
    conversation: { type: mongoose.Schema.Types.ObjectId, ref: "DirectConversation", required: true },
    sender: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: {
      type: String,
      enum: ["text", "sticker", "voice", "challenge_invite"],
      default: "text",
    },
    text: { type: String, default: "", trim: true, maxlength: 1000 },
    stickerId: { type: String, default: "" },
    mediaUrl: { type: String, default: "" },
    durationSec: { type: Number, default: 0, min: 0, max: 120 },
    challenge: { type: mongoose.Schema.Types.ObjectId, ref: "ArenaChallenge", default: null },
    challengeMeta: { type: mongoose.Schema.Types.Mixed, default: null },
    reactions: { type: [msgReactionSchema], default: [] },
    deletedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

directMessageSchema.index({ conversation: 1, createdAt: 1 });
directMessageSchema.index({ conversation: 1, sender: 1, createdAt: -1 });

module.exports = mongoose.model("DirectMessage", directMessageSchema);
