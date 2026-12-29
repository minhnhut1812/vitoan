const mongoose = require("mongoose");

const THEME_KEYS = ["default", "christmas", "tet", "spring", "summer", "mid_autumn", "autumn"];

const siteThemeConfigSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: "main" },
    mode: { type: String, enum: ["auto", "manual"], default: "auto" },
    theme: { type: String, enum: THEME_KEYS, default: "default" },
    intensity: { type: String, enum: ["light", "medium", "vivid"], default: "medium" },
    effectsEnabled: { type: Boolean, default: true },
    bannerText: { type: String, default: "", trim: true, maxlength: 140 },
    updatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
  },
  { timestamps: true }
);

module.exports = mongoose.model("SiteThemeConfig", siteThemeConfigSchema);
module.exports.THEME_KEYS = THEME_KEYS;
