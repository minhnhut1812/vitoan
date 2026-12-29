const mongoose = require("mongoose");

const postCommentSchema = new mongoose.Schema(
  {
    post: { type: mongoose.Schema.Types.ObjectId, ref: "Post", required: true },
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    parentComment: { type: mongoose.Schema.Types.ObjectId, ref: "PostComment", default: null },
    text: { type: String, required: true, trim: true, maxlength: 500 },
    likes: [{ type: mongoose.Schema.Types.ObjectId, ref: "User" }],
    isHidden: { type: Boolean, default: false },
    moderationStatus: { type: String, enum: ["approved", "pending", "rejected"], default: "approved" },
    moderationReasons: { type: [String], default: [] },
    moderationNote: { type: String, default: "", trim: true, maxlength: 300 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

postCommentSchema.index({ post: 1, isHidden: 1, createdAt: 1 });
postCommentSchema.index({ moderationStatus: 1, createdAt: -1 });

module.exports = mongoose.model("PostComment", postCommentSchema);
