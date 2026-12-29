const mongoose = require("mongoose");

const REPORT_REASONS = [
  "inappropriate_language",
  "bullying",
  "unsafe_content",
  "personal_info",
  "spam",
  "other",
];

const contentReportSchema = new mongoose.Schema(
  {
    reporter: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    targetType: { type: String, enum: ["post", "comment", "user", "message"], required: true },
    targetId: { type: mongoose.Schema.Types.ObjectId, required: true },
    targetUser: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reason: { type: String, enum: REPORT_REASONS, required: true },
    detail: { type: String, default: "", trim: true, maxlength: 400 },
    targetSnapshot: { type: mongoose.Schema.Types.Mixed, default: null },
    status: { type: String, enum: ["pending", "resolved_violation", "dismissed"], default: "pending" },
    resolutionNote: { type: String, default: "", trim: true, maxlength: 300 },
    reviewedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    reviewedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

contentReportSchema.index({ status: 1, createdAt: -1 });
contentReportSchema.index({ targetType: 1, targetId: 1, reporter: 1 });

module.exports = mongoose.model("ContentReport", contentReportSchema);
module.exports.REPORT_REASONS = REPORT_REASONS;
