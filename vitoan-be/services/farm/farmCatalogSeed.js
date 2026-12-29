// ============================================================================
// DANH MỤC VẬT PHẨM MẶC ĐỊNH CỦA GAME "NÔNG TRẠI HỌC TẬP VITOAN"
// Giao dịch mua bằng Điểm thưởng học tập (user.points).
// Nông sản thu hoạch dùng giao đơn hàng nhận Xu vàng (10 xu = 1 điểm thưởng).
// ============================================================================
const FarmCatalogItem = require("../../models/FarmCatalogItem");

const DEFAULT_FARM_CATALOG = [
  // ---------- HẠT GIỐNG (8 loại, mở khóa dần theo Cấp Nông trại) ----------
  {
    code: "seed_radish",
    name: "Hạt Củ Cải Trắng",
    category: "seed",
    description: "Lớn siêu nhanh, rất dễ trồng cho người mới bắt đầu!",
    pricePoints: 2,
    unlockLevel: 1,
    rarity: "common",
    iconKey: "radish",
    cropCode: "crop_radish",
    effects: { growMinutes: 3, yieldQty: 2, expReward: 12, harvestGold: 3 },
    order: 1,
  },
  {
    code: "seed_tulip",
    name: "Hạt Hoa Uất Kim Hương",
    category: "seed",
    description: "Bông hoa vàng rực rỡ hay mỉm cười dưới nắng mai.",
    pricePoints: 3,
    unlockLevel: 1,
    rarity: "common",
    iconKey: "tulip",
    cropCode: "crop_tulip",
    effects: { growMinutes: 5, yieldQty: 2, expReward: 18, harvestGold: 4 },
    order: 2,
  },
  {
    code: "seed_carrot",
    name: "Hạt Cà Rốt Ngọt",
    category: "seed",
    description: "Cà rốt cam giòn rụm, các bạn thỏ và cún cực thích!",
    pricePoints: 4,
    unlockLevel: 2,
    rarity: "common",
    iconKey: "carrot",
    cropCode: "crop_carrot",
    effects: { growMinutes: 8, yieldQty: 3, expReward: 24, harvestGold: 5 },
    order: 3,
  },
  {
    code: "seed_sunflower",
    name: "Hạt Hoa Hướng Dương",
    category: "seed",
    description: "Luôn hướng về mặt trời tri thức, tỏa sáng cả khu vườn.",
    pricePoints: 6,
    unlockLevel: 3,
    rarity: "rare",
    iconKey: "sunflower",
    cropCode: "crop_sunflower",
    effects: { growMinutes: 12, yieldQty: 3, expReward: 34, harvestGold: 6 },
    order: 4,
  },
  {
    code: "seed_strawberry",
    name: "Hạt Dâu Tây Đỏ",
    category: "seed",
    description: "Trái dâu căng mọng thơm lừng, bán rất được giá ở đơn hàng!",
    pricePoints: 8,
    unlockLevel: 4,
    rarity: "rare",
    iconKey: "strawberry",
    cropCode: "crop_strawberry",
    effects: { growMinutes: 18, yieldQty: 4, expReward: 46, harvestGold: 8 },
    order: 5,
  },
  {
    code: "seed_lilac",
    name: "Hạt Hoa Đinh Hương",
    category: "seed",
    description: "Chùm hoa tím mộng mơ quý hiếm của khu vườn trên mây.",
    pricePoints: 10,
    unlockLevel: 5,
    rarity: "epic",
    iconKey: "lilac",
    cropCode: "crop_lilac",
    effects: { growMinutes: 25, yieldQty: 4, expReward: 60, harvestGold: 10 },
    order: 6,
  },
  {
    code: "seed_eggplant",
    name: "Hạt Cà Tím Pha Lê",
    category: "seed",
    description: "Loại quả tím lấp lánh mà các đầu bếp NPC luôn săn đón.",
    pricePoints: 14,
    unlockLevel: 7,
    rarity: "epic",
    iconKey: "eggplant",
    cropCode: "crop_eggplant",
    effects: { growMinutes: 35, yieldQty: 5, expReward: 82, harvestGold: 12 },
    order: 7,
  },
  {
    code: "seed_golden_apple",
    name: "Hạt Táo Vàng Tri Thức",
    category: "seed",
    description: "Giống cây huyền thoại chỉ những bạn chăm học nhất mới mở khóa!",
    pricePoints: 20,
    unlockLevel: 10,
    rarity: "legendary",
    iconKey: "golden_apple",
    cropCode: "crop_golden_apple",
    effects: { growMinutes: 45, yieldQty: 5, expReward: 120, harvestGold: 16 },
    order: 8,
  },

  // ---------- NÔNG SẢN THU HOẠCH (tương ứng 8 loại hạt, dùng giao đơn hàng) ----------
  { code: "crop_radish", name: "Củ Cải Trắng", category: "crop", description: "Thu hoạch từ Hạt Củ Cải Trắng.", pricePoints: 0, sellGold: 6, unlockLevel: 1, rarity: "common", iconKey: "radish", order: 1 },
  { code: "crop_tulip", name: "Hoa Uất Kim Hương", category: "crop", description: "Thu hoạch từ Hoa Uất Kim Hương.", pricePoints: 0, sellGold: 9, unlockLevel: 1, rarity: "common", iconKey: "tulip", order: 2 },
  { code: "crop_carrot", name: "Cà Rốt Ngọt", category: "crop", description: "Thu hoạch từ Cà Rốt Ngọt.", pricePoints: 0, sellGold: 11, unlockLevel: 2, rarity: "common", iconKey: "carrot", order: 3 },
  { code: "crop_sunflower", name: "Hoa Hướng Dương", category: "crop", description: "Thu hoạch từ Hoa Hướng Dương.", pricePoints: 0, sellGold: 16, unlockLevel: 3, rarity: "rare", iconKey: "sunflower", order: 4 },
  { code: "crop_strawberry", name: "Dâu Tây Đỏ", category: "crop", description: "Thu hoạch từ Dâu Tây Đỏ.", pricePoints: 0, sellGold: 18, unlockLevel: 4, rarity: "rare", iconKey: "strawberry", order: 5 },
  { code: "crop_lilac", name: "Hoa Đinh Hương", category: "crop", description: "Thu hoạch từ Hoa Đinh Hương.", pricePoints: 0, sellGold: 22, unlockLevel: 5, rarity: "epic", iconKey: "lilac", order: 6 },
  { code: "crop_eggplant", name: "Cà Tím Pha Lê", category: "crop", description: "Thu hoạch từ Cà Tím Pha Lê.", pricePoints: 0, sellGold: 26, unlockLevel: 7, rarity: "epic", iconKey: "eggplant", order: 7 },
  { code: "crop_golden_apple", name: "Táo Vàng Tri Thức", category: "crop", description: "Thu hoạch từ Táo Vàng Tri Thức.", pricePoints: 0, sellGold: 36, unlockLevel: 10, rarity: "legendary", iconKey: "golden_apple", order: 8 },

  // ---------- CHẬU HOA (5 bậc — trưng bày trên Kệ Chậu & nâng cấp hiệu suất) ----------
  {
    code: "pot_clay",
    name: "Chậu Đất Nung",
    category: "pot",
    description: "Chậu cơ bản mộc mạc, bền chắc cho mọi loại cây.",
    pricePoints: 5,
    unlockLevel: 1,
    rarity: "common",
    iconKey: "pot_clay",
    effects: { speedBonusPct: 0, yieldBonus: 0 },
    order: 1,
  },
  {
    code: "pot_wood",
    name: "Chậu Gỗ Mầm Xanh",
    category: "pot",
    description: "Giảm 10% thời gian lớn của cây trồng trong chậu.",
    pricePoints: 12,
    unlockLevel: 2,
    rarity: "common",
    iconKey: "pot_wood",
    effects: { speedBonusPct: 10, yieldBonus: 0 },
    order: 2,
  },
  {
    code: "pot_ocean",
    name: "Chậu Sóng Biển",
    category: "pot",
    description: "Giảm 20% thời gian lớn và thưởng thêm +1 nông sản mỗi vụ.",
    pricePoints: 25,
    unlockLevel: 4,
    rarity: "rare",
    iconKey: "pot_ocean",
    effects: { speedBonusPct: 20, yieldBonus: 1 },
    order: 3,
  },
  {
    code: "pot_star",
    name: "Chậu Sao Pha Lê",
    category: "pot",
    description: "Lấp lánh ánh sao! Giảm 30% thời gian lớn và +1 nông sản mỗi vụ.",
    pricePoints: 45,
    unlockLevel: 6,
    rarity: "epic",
    iconKey: "pot_star",
    effects: { speedBonusPct: 30, yieldBonus: 1 },
    order: 4,
  },
  {
    code: "pot_dragon",
    name: "Chậu Rồng Vàng",
    category: "pot",
    description: "Chậu huyền thoại! Giảm 40% thời gian lớn và +2 nông sản mỗi vụ.",
    pricePoints: 80,
    unlockLevel: 9,
    rarity: "legendary",
    iconKey: "pot_dragon",
    effects: { speedBonusPct: 40, yieldBonus: 2 },
    order: 5,
  },

  // ---------- VẬT PHẨM CHĂM SÓC (Phân dưỡng & Thuốc trừ sâu) ----------
  {
    code: "fert_basic",
    name: "Phân Dưỡng Xanh",
    category: "fertilizer",
    description: "Giúp cây lớn nhanh hơn 3 phút ngay lập tức (+5 EXP).",
    pricePoints: 2,
    unlockLevel: 1,
    rarity: "common",
    iconKey: "fert_basic",
    effects: { reduceMinutes: 3, expReward: 5 },
    order: 1,
  },
  {
    code: "fert_super",
    name: "Phân Dưỡng Siêu Tốc",
    category: "fertilizer",
    description: "Giúp cây lớn nhanh hơn 15 phút ngay lập tức (+12 EXP).",
    pricePoints: 5,
    unlockLevel: 3,
    rarity: "rare",
    iconKey: "fert_super",
    effects: { reduceMinutes: 15, expReward: 12 },
    order: 2,
  },
  {
    code: "pest_spray",
    name: "Thuốc Trừ Sâu Sinh Học",
    category: "pesticide",
    description: "Đuổi sạch sâu và ong phá cây an toàn, thưởng +10 EXP & +3 xu vàng.",
    pricePoints: 2,
    unlockLevel: 1,
    rarity: "common",
    iconKey: "pest_spray",
    effects: { expReward: 10 },
    order: 3,
  },

  // ---------- VẬT PHẨM KHU VỰC PET (sẵn sàng cho Cửa hàng, Kho & Giai đoạn 4) ----------
  {
    code: "egg_bee_pup",
    name: "Trứng Cún Ong Vàng",
    category: "pet_egg",
    description: "Ấp nở ra bé Cún Ong dễ thương giúp đuổi sâu bảo vệ vườn!",
    pricePoints: 30,
    unlockLevel: 2,
    rarity: "rare",
    iconKey: "egg_bee_pup",
    effects: { petSpecies: "bee_pup", hatchMinutes: 15 },
    order: 1,
  },
  {
    code: "egg_white_cat",
    name: "Trứng Mèo Trắng Bông",
    category: "pet_egg",
    description: "Bé Mèo may mắn giúp tăng thưởng xu vàng khi giao đơn hàng!",
    pricePoints: 45,
    unlockLevel: 4,
    rarity: "epic",
    iconKey: "egg_white_cat",
    effects: { petSpecies: "white_cat", hatchMinutes: 25 },
    order: 2,
  },
  {
    code: "egg_penguin",
    name: "Trứng Chim Cánh Cụt",
    category: "pet_egg",
    description: "Bé Cánh Cụt tinh nghịch thích câu cá và tìm quà bất ngờ mỗi ngày.",
    pricePoints: 60,
    unlockLevel: 6,
    rarity: "legendary",
    iconKey: "egg_penguin",
    effects: { petSpecies: "penguin", hatchMinutes: 35 },
    order: 3,
  },
  {
    code: "pet_food_fish",
    name: "Hộp Đồ Ăn Thú Cưng",
    category: "pet_food",
    description: "Bữa ăn thơm ngon hồi +35 độ no cho thú cưng.",
    pricePoints: 3,
    unlockLevel: 1,
    rarity: "common",
    iconKey: "pet_food",
    effects: { hungerRestore: 35 },
    order: 4,
  },
  {
    code: "pet_bed_cloud",
    name: "Giường Mây Êm Ái",
    category: "pet_bed",
    description: "Giường ngủ siêu êm giúp thú cưng hồi +40 năng lượng nhanh chóng.",
    pricePoints: 18,
    unlockLevel: 2,
    rarity: "rare",
    iconKey: "pet_bed",
    effects: { energyRestore: 40 },
    order: 5,
  },
  {
    code: "pet_toy_ball",
    name: "Bóng & Đĩa Bay Đồ Chơi",
    category: "pet_toy",
    description: "Chơi cùng thú cưng để tăng +35 độ vui vẻ.",
    pricePoints: 6,
    unlockLevel: 1,
    rarity: "common",
    iconKey: "pet_toy",
    effects: { happinessRestore: 35 },
    order: 6,
  },
];

let seededPromise = null;

async function ensureFarmCatalogSeeded() {
  if (!seededPromise) {
    seededPromise = (async () => {
      const existingCount = await FarmCatalogItem.countDocuments();
      if (existingCount >= DEFAULT_FARM_CATALOG.length) return;
      await Promise.all(
        DEFAULT_FARM_CATALOG.map((item) =>
          FarmCatalogItem.updateOne(
            { code: item.code },
            { $setOnInsert: item },
            { upsert: true }
          )
        )
      );
    })().catch((err) => {
      seededPromise = null;
      throw err;
    });
  }
  return seededPromise;
}

module.exports = { DEFAULT_FARM_CATALOG, ensureFarmCatalogSeeded };
