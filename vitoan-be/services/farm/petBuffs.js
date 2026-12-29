// Helper tính Buff Pet đang hoạt động (tách riêng để tránh circular require giữa farmService, farmOrderService & farmPetService).
const FarmPet = require("../../models/FarmPet");

const HEALTHY_THRESHOLD = 60;

const PET_SPECIES_META = {
  bee_pup: {
    speciesCode: "bee_pup",
    defaultName: "Cún Ong Vàng",
    title: "Vệ sĩ Đuổi Sâu",
    buffLabel: "Giảm 50% sâu phá cây trên vườn",
    eggCode: "egg_bee_pup",
    rarity: "rare",
    pestReducePct: 50,
    orderGoldBonusPct: 0,
    expBonusPct: 0,
  },
  white_cat: {
    speciesCode: "white_cat",
    defaultName: "Mèo Trắng Bông",
    title: "Thần Tài Đơn Hàng",
    buffLabel: "+20% Xu vàng khi giao đơn hàng",
    eggCode: "egg_white_cat",
    rarity: "epic",
    pestReducePct: 0,
    orderGoldBonusPct: 20,
    expBonusPct: 0,
  },
  penguin: {
    speciesCode: "penguin",
    defaultName: "Chim Cánh Cụt",
    title: "Thợ Săn Kho Báu",
    buffLabel: "+15% EXP nông trại & Quà mỗi ngày",
    eggCode: "egg_penguin",
    rarity: "legendary",
    pestReducePct: 0,
    orderGoldBonusPct: 0,
    expBonusPct: 15,
    hasDailyGift: true,
  },
};

function isPetHealthy(pet) {
  return (
    pet.stage === "adult" &&
    (pet.hunger ?? 0) >= HEALTHY_THRESHOLD &&
    (pet.happiness ?? 0) >= HEALTHY_THRESHOLD &&
    (pet.energy ?? 0) >= HEALTHY_THRESHOLD
  );
}

function computeActiveBuffs(pets) {
  let pestReducePct = 0;
  let orderGoldBonusPct = 0;
  let expBonusPct = 0;
  let activePetCount = 0;

  for (const pet of pets) {
    if (!isPetHealthy(pet)) continue;
    activePetCount += 1;
    const meta = PET_SPECIES_META[pet.speciesCode];
    if (!meta) continue;
    pestReducePct = Math.max(pestReducePct, meta.pestReducePct || 0);
    orderGoldBonusPct = Math.max(orderGoldBonusPct, meta.orderGoldBonusPct || 0);
    expBonusPct = Math.max(expBonusPct, meta.expBonusPct || 0);
  }

  return { pestReducePct, orderGoldBonusPct, expBonusPct, activePetCount };
}

async function getActivePetBuffs(studentId) {
  const pets = await FarmPet.find({ student: studentId, stage: "adult" })
    .select("speciesCode stage hunger happiness energy")
    .lean();
  if (!pets.length) {
    return { pestReducePct: 0, orderGoldBonusPct: 0, expBonusPct: 0, activePetCount: 0 };
  }
  return computeActiveBuffs(pets);
}

module.exports = {
  HEALTHY_THRESHOLD,
  PET_SPECIES_META,
  isPetHealthy,
  computeActiveBuffs,
  getActivePetBuffs,
};
