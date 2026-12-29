const mongoose = require("mongoose");
const FarmCatalogItem = require("./FarmCatalogItem");

const farmInventorySchema = new mongoose.Schema(
  {
    student: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    itemCode: { type: String, required: true, trim: true },
    category: { type: String, enum: FarmCatalogItem.CATEGORIES, required: true },
    quantity: { type: Number, default: 0, min: 0 },
  },
  { timestamps: true }
);

farmInventorySchema.index({ student: 1, itemCode: 1 }, { unique: true });

module.exports = mongoose.model("FarmInventory", farmInventorySchema);
