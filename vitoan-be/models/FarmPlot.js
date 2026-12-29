const mongoose = require("mongoose");

const farmPlotSchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    slotIndex: { type: Number, required: true, min: 0, max: 14 },
    potCode: { type: String, default: "pot_clay", trim: true },
    seedCode: { type: String, default: "", trim: true },
    plantedAt: { type: Date, default: null },
    readyAt: { type: Date, default: null },
    wateredAt: { type: Date, default: null },
    fertilizedCount: { type: Number, default: 0, min: 0 },
    hasPest: { type: Boolean, default: false },
    pestCheckedAt: { type: Date, default: null },
    status: { type: String, enum: ["empty", "growing", "ready"], default: "empty" },
  },
  { timestamps: true }
);

farmPlotSchema.index({ student: 1, slotIndex: 1 }, { unique: true });

module.exports = mongoose.model("FarmPlot", farmPlotSchema);
