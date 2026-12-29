const mongoose = require("mongoose");

const attachmentSchema = new mongoose.Schema(
  {
    kind: {
      type: String,
      enum: ["attempt", "test_attempt", "arena_run", "arena_challenge", "reward", "badge", "farm_milestone"],
      required: true,
    },
    refId: { type: mongoose.Schema.Types.ObjectId, required: true },
    snapshot: { type: mongoose.Schema.Types.Mixed, required: true },
  },
  { _id: false }
);

const postSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    authorGrade: { type: mongoose.Schema.Types.ObjectId, ref: "Grade" },
    content: { type: String, default: "", trim: true, maxlength: 1000 },
    images: { type: [String], default: [] },
    visibility: { type: String, enum: ["public", "friends", "private"], default: "public" },
    attachment: { type: attachmentSchema, default: null },
    reactionCounts: {
      like: { type: Number, default: 0 },
      love: { type: Number, default: 0 },
      fire: { type: Number, default: 0 },
      clap: { type: Number, default: 0 },
      wow: { type: Number, default: 0 },
    },
    reactionTotal: { type: Number, default: 0 },
    commentCount: { type: Number, default: 0 },
    isHidden: { type: Boolean, default: false },
    moderationStatus: { type: String, enum: ["approved", "pending", "rejected"], default: "approved" },
    moderationReasons: { type: [String], default: [] },
    moderationNote: { type: String, default: "", trim: true, maxlength: 300 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

postSchema.index({ isHidden: 1, createdAt: -1 });
postSchema.index({ moderationStatus: 1, createdAt: -1 });
postSchema.index({ author: 1, isHidden: 1, createdAt: -1 });
postSchema.index({ authorGrade: 1, isHidden: 1, createdAt: -1 });

module.exports = mongoose.model("Post", postSchema);
