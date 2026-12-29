const mongoose = require("mongoose");

const FARM_ITEM_CATEGORIES = [
  "seed",
  "crop",
  "pot",
  "fertilizer",
  "pesticide",
  "pet_egg",
  "pet_food",
  "pet_bed",
  "pet_toy",
];

const farmCatalogItemSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: FARM_ITEM_CATEGORIES, required: true, index: true },
    description: { type: String, default: "", trim: true },
    // Giá mua bằng Điểm thưởng học tập (user.points). 0 = không bán trực tiếp (ví dụ nông sản).
    pricePoints: { type: Number, default: 0, min: 0 },
    // Giá tham khảo bằng Xu vàng khi giao đơn hàng (chủ yếu cho crop).
    sellGold: { type: Number, default: 0, min: 0 },
    unlockLevel: { type: Number, default: 1, min: 1 },
    rarity: { type: String, enum: ["common", "rare", "epic", "legendary"], default: "common" },
    iconKey: { type: String, required: true, trim: true },
    // Với seed: mã nông sản thu hoạch được (vd: seed_radish -> crop_radish)
    cropCode: { type: String, default: "", trim: true },
    effects: {
      growMinutes: { type: Number, default: 0, min: 0 },
      yieldQty: { type: Number, default: 0, min: 0 },
      expReward: { type: Number, default: 0, min: 0 },
      harvestGold: { type: Number, default: 0, min: 0 },
      // Chậu hoa
      speedBonusPct: { type: Number, default: 0, min: 0, max: 70 },
      yieldBonus: { type: Number, default: 0, min: 0 },
      // Phân dưỡng / Thuốc trừ sâu
      reduceMinutes: { type: Number, default: 0, min: 0 },
      // Vật phẩm Pet
      petSpecies: { type: String, default: "" },
      hatchMinutes: { type: Number, default: 0, min: 0 },
      hungerRestore: { type: Number, default: 0, min: 0 },
      happinessRestore: { type: Number, default: 0, min: 0 },
      energyRestore: { type: Number, default: 0, min: 0 },
    },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

const FarmCatalogItem = mongoose.model("FarmCatalogItem", farmCatalogItemSchema);
FarmCatalogItem.CATEGORIES = FARM_ITEM_CATEGORIES;
module.exports = FarmCatalogItem;
