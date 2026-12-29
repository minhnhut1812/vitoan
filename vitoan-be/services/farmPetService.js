// ============================================================================
// DỊCH VỤ KHU VỰC PET (THÚ CƯNG ĐÁNG YÊU) & BUFF TRỢ LỰC VƯỜN — GIAI ĐOẠN 4
// - Ấp trứng Pet (Cún Ong Vàng, Mèo Trắng Bông, Chim Cánh Cụt) + ủ ấm rút ngắn thời gian
// - Cho ăn (Đồ ăn Pet), Chơi đùa (Đồ chơi Pet), Đặt Giường Pet & Nghỉ ngơi hồi năng lượng
// - Buff thực tế khi Pet trưởng thành & khỏe mạnh (3 chỉ số >= 60%):
//   + Cún Ong Vàng: giảm 50% tỉ lệ sâu phá cây
//   + Mèo Trắng Bông: +20% Xu vàng khi giao Đơn hàng NPC & Bạn bè
//   + Chim Cánh Cụt: +15% EXP nông trại + tìm Quà bất ngờ miễn phí 1 lần/ngày
// ============================================================================
const mongoose = require("mongoose");
const FarmPet = require("../models/FarmPet");
const FarmProfile = require("../models/FarmProfile");
const FarmInventory = require("../models/FarmInventory");
const FarmCatalogItem = require("../models/FarmCatalogItem");
const farmService = require("./farmService");
const { ensureFarmCatalogSeeded } = require("./farm/farmCatalogSeed");
const {
  HEALTHY_THRESHOLD,
  PET_SPECIES_META,
  isPetHealthy,
  computeActiveBuffs,
} = require("./farm/petBuffs");
const { badRequest, notFound } = require("../utils/httpError");
const { vnDayKey } = require("../utils/vnDate");

const MAX_PETS = 6;
const WARM_COOLDOWN_MS = 3 * 60 * 1000;
const WARM_REDUCE_MS = 5 * 60 * 1000;
const REST_COOLDOWN_MS = 10 * 60 * 1000;

function bumpDailyPetCare(profile, now = new Date()) {
  if (!profile) return;
  const todayKey = vnDayKey(now);
  if (profile.dailyActionDayKey !== todayKey) {
    profile.dailyActionDayKey = todayKey;
    profile.dailyStats = { planted: 0, watered: 0, fertilized: 0, harvested: 0, ordersCompleted: 0, petCare: 0 };
  }
  if (!profile.dailyStats) {
    profile.dailyStats = { planted: 0, watered: 0, fertilized: 0, harvested: 0, ordersCompleted: 0, petCare: 0 };
  }
  profile.dailyStats.petCare = (profile.dailyStats.petCare || 0) + 1;
}

function addExp(profile, amount) {
  const gain = Math.max(0, Number(amount) || 0);
  if (!gain) return { leveledUp: false };
  profile.exp = (profile.exp || 0) + gain;
  let leveledUp = false;
  while (profile.exp >= farmService.expForNextLevel(profile.level)) {
    profile.exp -= farmService.expForNextLevel(profile.level);
    profile.level += 1;
    leveledUp = true;
  }
  return { leveledUp };
}

async function consumeItem(studentId, itemCode, qty = 1) {
  const updated = await FarmInventory.findOneAndUpdate(
    { student: studentId, itemCode, quantity: { $gte: qty } },
    { $inc: { quantity: -qty } },
    { returnDocument: "after" }
  );
  if (!updated) throw badRequest("Trong kho chưa có vật phẩm này, hãy ghé Cửa hàng hoặc làm Nhiệm vụ nhé!");
  return updated;
}

async function addItem(studentId, itemCode, category, qty = 1) {
  await FarmInventory.updateOne(
    { student: studentId, itemCode },
    { $inc: { quantity: qty }, $setOnInsert: { category } },
    { upsert: true }
  );
}

// Đồng bộ trạng thái nở trứng & hao hụt tự nhiên theo thời gian thực phía server (dừng ở mức tối thiểu 15).
async function syncPets(pets, now = new Date()) {
  const nowMs = now.getTime();
  const bulkOps = [];

  for (const pet of pets) {
    let dirty = false;
    const setFields = {};

    if (pet.stage === "egg" && pet.hatchAt && new Date(pet.hatchAt).getTime() <= nowMs) {
      pet.stage = "adult";
      pet.hunger = 85;
      pet.happiness = 85;
      pet.energy = 85;
      pet.lastCareAt = now;
      setFields.stage = "adult";
      setFields.hunger = 85;
      setFields.happiness = 85;
      setFields.energy = 85;
      setFields.lastCareAt = now;
      dirty = true;
    } else if (pet.stage === "adult") {
      const lastMs = pet.lastCareAt ? new Date(pet.lastCareAt).getTime() : nowMs;
      const elapsedHours = Math.max(0, (nowMs - lastMs) / 3_600_000);
      if (elapsedHours >= 0.25) {
        const hungerDrop = Math.floor(elapsedHours * 4);
        const happyDrop = Math.floor(elapsedHours * 4);
        const energyRate = pet.equippedBedCode ? 1.5 : 3;
        const energyDrop = Math.floor(elapsedHours * energyRate);

        if (hungerDrop > 0 || happyDrop > 0 || energyDrop > 0) {
          pet.hunger = Math.max(15, (pet.hunger ?? 80) - hungerDrop);
          pet.happiness = Math.max(15, (pet.happiness ?? 80) - happyDrop);
          pet.energy = Math.max(15, (pet.energy ?? 80) - energyDrop);
          pet.lastCareAt = now;
          setFields.hunger = pet.hunger;
          setFields.happiness = pet.happiness;
          setFields.energy = pet.energy;
          setFields.lastCareAt = now;
          dirty = true;
        }
      }
    }

    if (dirty) {
      bulkOps.push({
        updateOne: { filter: { _id: pet._id }, update: { $set: setFields } },
      });
    }
  }

  if (bulkOps.length) {
    await FarmPet.bulkWrite(bulkOps);
  }
  return pets;
}

// Hàm gọn dùng cho các module khác cần đồng bộ trước khi lấy buff.
async function getActivePetBuffs(studentId, now = new Date()) {
  const pets = await FarmPet.find({ student: studentId }).lean();
  if (!pets.length) {
    return { pestReducePct: 0, orderGoldBonusPct: 0, expBonusPct: 0, activePetCount: 0 };
  }
  await syncPets(pets, now);
  return computeActiveBuffs(pets);
}

function decoratePet(pet, now = new Date()) {
  const meta = PET_SPECIES_META[pet.speciesCode] || PET_SPECIES_META.bee_pup;
  const healthy = isPetHealthy(pet);
  const todayKey = vnDayKey(now);
  const nowMs = now.getTime();
  const warmReadyAt = pet.lastWarmAt ? new Date(pet.lastWarmAt).getTime() + WARM_COOLDOWN_MS : 0;
  const restReadyAt = pet.lastRestAt ? new Date(pet.lastRestAt).getTime() + REST_COOLDOWN_MS : 0;

  // Xác định nhu cầu ưu tiên để hiện bong bóng trên đầu Pet (giống anh7)
  let primaryNeed = null;
  if (pet.stage === "adult") {
    const needs = [
      { key: "food", value: pet.hunger ?? 0, label: "Đói bụng" },
      { key: "play", value: pet.happiness ?? 0, label: "Muốn chơi" },
      { key: "sleep", value: pet.energy ?? 0, label: "Buồn ngủ" },
    ].sort((a, b) => a.value - b.value);
    if (needs[0].value < 70) primaryNeed = needs[0].key;
  }

  return {
    id: String(pet._id),
    speciesCode: pet.speciesCode,
    eggCode: pet.eggCode,
    nickname: pet.nickname || meta.defaultName,
    defaultName: meta.defaultName,
    title: meta.title,
    buffLabel: meta.buffLabel,
    rarity: meta.rarity,
    stage: pet.stage,
    hatchAt: pet.hatchAt,
    hunger: pet.hunger,
    happiness: pet.happiness,
    energy: pet.energy,
    equippedBedCode: pet.equippedBedCode || "",
    healthy,
    primaryNeed,
    canWarm: pet.stage === "egg" && nowMs >= warmReadyAt,
    warmReadyAt: warmReadyAt > 0 ? new Date(warmReadyAt).toISOString() : null,
    warmCooldownMs: Math.max(0, warmReadyAt - nowMs),
    canRest: pet.stage === "adult" && Boolean(pet.equippedBedCode) && nowMs >= restReadyAt && (pet.energy ?? 0) < 100,
    restReadyAt: restReadyAt > 0 ? new Date(restReadyAt).toISOString() : null,
    restCooldownMs: Math.max(0, restReadyAt - nowMs),
    canClaimDailyGift: Boolean(meta.hasDailyGift) && healthy && pet.lastGiftDayKey !== todayKey,
    dailyGiftClaimed: Boolean(meta.hasDailyGift) && pet.lastGiftDayKey === todayKey,
  };
}

// Lấy toàn bộ trạng thái Khu vực Pet.
async function getPetsState(studentId) {
  await farmService.getState(studentId);
  await ensureFarmCatalogSeeded();
  const now = new Date();

  const [petsRaw, inventory] = await Promise.all([
    FarmPet.find({ student: studentId }).sort({ createdAt: 1 }).lean(),
    FarmInventory.find({
      student: studentId,
      category: { $in: ["pet_egg", "pet_food", "pet_bed", "pet_toy"] },
      quantity: { $gt: 0 },
    }).lean(),
  ]);

  await syncPets(petsRaw, now);
  const activeBuffs = computeActiveBuffs(petsRaw);
  const pets = petsRaw.map((p) => decoratePet(p, now));
  const needsAttentionCount = pets.filter((p) => p.primaryNeed || p.canClaimDailyGift).length;

  return {
    serverTime: now.toISOString(),
    maxPets: MAX_PETS,
    healthyThreshold: HEALTHY_THRESHOLD,
    pets,
    activeBuffs,
    needsAttentionCount,
    petInventory: inventory,
  };
}

// Đặt ấp 1 quả Trứng Pet từ Kho.
async function hatchEgg(studentId, { eggCode, nickname } = {}) {
  await farmService.getState(studentId);
  await ensureFarmCatalogSeeded();

  const count = await FarmPet.countDocuments({ student: studentId });
  if (count >= MAX_PETS) {
    throw badRequest(`Khu vực Pet hiện nuôi tối đa ${MAX_PETS} thú cưng!`);
  }

  const code = String(eggCode || "").trim();
  const item = await FarmCatalogItem.findOne({ code, category: "pet_egg", isActive: true }).lean();
  if (!item) throw notFound("Không tìm thấy loại Trứng Pet này");

  const speciesCode = item.effects?.petSpecies || "bee_pup";
  const meta = PET_SPECIES_META[speciesCode] || PET_SPECIES_META.bee_pup;
  const hatchMinutes = Math.max(1, Number(item.effects?.hatchMinutes) || 15);

  await consumeItem(studentId, item.code, 1);

  const now = new Date();
  const cleanName = String(nickname || "").trim().slice(0, 24) || meta.defaultName;
  const pet = await FarmPet.create({
    student: studentId,
    speciesCode,
    eggCode: item.code,
    nickname: cleanName,
    stage: "egg",
    hatchAt: new Date(now.getTime() + hatchMinutes * 60_000),
    hunger: 85,
    happiness: 85,
    energy: 85,
    lastCareAt: now,
  });

  const [state, petsState] = await Promise.all([farmService.getState(studentId), getPetsState(studentId)]);
  return {
    pet: decoratePet(pet.toObject(), now),
    message: `Đã đặt ấp ${item.name}! Bé sẽ nở sau ${hatchMinutes} phút (có thể ủ ấm để nở nhanh hơn).`,
    state,
    petsState,
  };
}

// Ủ ấm trứng đang ấp → rút ngắn 5 phút thời gian nở + +5 EXP (cooldown 3 phút).
async function warmEgg(studentId, petId) {
  if (!mongoose.isValidObjectId(petId)) throw badRequest("Mã thú cưng không hợp lệ");
  const pet = await FarmPet.findOne({ _id: petId, student: studentId });
  if (!pet) throw notFound("Không tìm thấy thú cưng này");

  const now = new Date();
  await syncPets([pet], now);
  if (pet.stage !== "egg") throw badRequest("Trứng này đã nở thành thú cưng rồi!");

  if (pet.lastWarmAt && now.getTime() - new Date(pet.lastWarmAt).getTime() < WARM_COOLDOWN_MS) {
    throw badRequest("Trứng đang rất ấm rồi, hãy đợi chút xíu rồi ủ ấm tiếp nhé!");
  }

  const nextHatchMs = Math.max(now.getTime(), new Date(pet.hatchAt).getTime() - WARM_REDUCE_MS);
  pet.hatchAt = new Date(nextHatchMs);
  pet.lastWarmAt = now;
  let hatchedNow = false;
  if (nextHatchMs <= now.getTime()) {
    pet.stage = "adult";
    pet.hunger = 85;
    pet.happiness = 85;
    pet.energy = 85;
    pet.lastCareAt = now;
    hatchedNow = true;
  }
  await pet.save();

  const profile = await FarmProfile.findOne({ student: studentId });
  bumpDailyPetCare(profile, now);
  const { leveledUp } = addExp(profile, hatchedNow ? 15 : 5);
  await profile.save();

  const [state, petsState] = await Promise.all([farmService.getState(studentId), getPetsState(studentId)]);
  return {
    hatchedNow,
    leveledUp,
    newLevel: profile.level,
    message: hatchedNow
      ? `🎉 Chúc mừng! Bé ${pet.nickname} vừa nở ra khỏi trứng rồi (+15 EXP)!`
      : `Đã ủ ấm cho trứng ${pet.nickname} (giảm 5 phút nở, +5 EXP)!`,
    state,
    petsState,
  };
}

// Cho Pet ăn (tiêu thụ 1 Đồ ăn Pet trong Kho → +35 độ no, +10 EXP).
async function feedPet(studentId, petId, { itemCode = "pet_food_fish" } = {}) {
  if (!mongoose.isValidObjectId(petId)) throw badRequest("Mã thú cưng không hợp lệ");
  await ensureFarmCatalogSeeded();
  const pet = await FarmPet.findOne({ _id: petId, student: studentId });
  if (!pet) throw notFound("Không tìm thấy thú cưng này");

  const now = new Date();
  await syncPets([pet], now);
  if (pet.stage !== "adult") throw badRequest("Hãy đợi trứng nở trước khi cho ăn nhé!");

  const food = await FarmCatalogItem.findOne({ code: String(itemCode).trim(), category: "pet_food", isActive: true }).lean();
  if (!food) throw notFound("Không tìm thấy món đồ ăn này");

  await consumeItem(studentId, food.code, 1);
  const gain = Number(food.effects?.hungerRestore) || 35;
  pet.hunger = Math.min(100, (pet.hunger ?? 0) + gain);
  pet.lastCareAt = now;
  await pet.save();

  const profile = await FarmProfile.findOne({ student: studentId });
  bumpDailyPetCare(profile, now);
  const { leveledUp } = addExp(profile, 10);
  await profile.save();

  const [state, petsState] = await Promise.all([farmService.getState(studentId), getPetsState(studentId)]);
  return {
    leveledUp,
    newLevel: profile.level,
    message: `Bé ${pet.nickname} ăn ngon lành (+${gain} độ no, +10 EXP)!`,
    state,
    petsState,
  };
}

// Chơi đùa cùng Pet (tiêu thụ 1 Đồ chơi Pet trong Kho → +35 vui vẻ, +12 EXP).
async function playWithPet(studentId, petId, { itemCode = "pet_toy_ball" } = {}) {
  if (!mongoose.isValidObjectId(petId)) throw badRequest("Mã thú cưng không hợp lệ");
  await ensureFarmCatalogSeeded();
  const pet = await FarmPet.findOne({ _id: petId, student: studentId });
  if (!pet) throw notFound("Không tìm thấy thú cưng này");

  const now = new Date();
  await syncPets([pet], now);
  if (pet.stage !== "adult") throw badRequest("Hãy đợi trứng nở trước khi chơi cùng bé nhé!");

  const toy = await FarmCatalogItem.findOne({ code: String(itemCode).trim(), category: "pet_toy", isActive: true }).lean();
  if (!toy) throw notFound("Không tìm thấy món đồ chơi này");

  await consumeItem(studentId, toy.code, 1);
  const gain = Number(toy.effects?.happinessRestore) || 35;
  pet.happiness = Math.min(100, (pet.happiness ?? 0) + gain);
  pet.lastCareAt = now;
  await pet.save();

  const profile = await FarmProfile.findOne({ student: studentId });
  bumpDailyPetCare(profile, now);
  const { leveledUp } = addExp(profile, 12);
  await profile.save();

  const [state, petsState] = await Promise.all([farmService.getState(studentId), getPetsState(studentId)]);
  return {
    leveledUp,
    newLevel: profile.level,
    message: `Bé ${pet.nickname} cười tít mắt (+${gain} vui vẻ, +12 EXP)!`,
    state,
    petsState,
  };
}

// Trang bị Giường Pet cho bé (tiêu thụ 1 Giường Pet trong Kho, trả giường cũ về Kho) + hồi ngay +40 năng lượng!
async function equipPetBed(studentId, petId, { itemCode = "pet_bed_cloud" } = {}) {
  if (!mongoose.isValidObjectId(petId)) throw badRequest("Mã thú cưng không hợp lệ");
  await ensureFarmCatalogSeeded();
  const pet = await FarmPet.findOne({ _id: petId, student: studentId });
  if (!pet) throw notFound("Không tìm thấy thú cưng này");

  const now = new Date();
  await syncPets([pet], now);
  if (pet.stage !== "adult") throw badRequest("Hãy đợi trứng nở trước khi đặt giường cho bé nhé!");

  const bed = await FarmCatalogItem.findOne({ code: String(itemCode).trim(), category: "pet_bed", isActive: true }).lean();
  if (!bed) throw notFound("Không tìm thấy loại giường Pet này");
  if (pet.equippedBedCode === bed.code) throw badRequest("Bé đã đang nằm trên chiếc giường này rồi!");

  await consumeItem(studentId, bed.code, 1);
  if (pet.equippedBedCode) {
    await addItem(studentId, pet.equippedBedCode, "pet_bed", 1);
  }

  const gain = Number(bed.effects?.energyRestore) || 40;
  pet.equippedBedCode = bed.code;
  pet.energy = Math.min(100, (pet.energy ?? 0) + gain);
  pet.lastCareAt = now;
  await pet.save();

  const [state, petsState] = await Promise.all([farmService.getState(studentId), getPetsState(studentId)]);
  return {
    message: `Đã đặt ${bed.name} cho ${pet.nickname}! Bé ngủ cực êm (+${gain} năng lượng).`,
    state,
    petsState,
  };
}

// Cho Pet nghỉ ngơi trên Giường đã trang bị → hồi +40 năng lượng miễn phí (cooldown 10 phút).
async function restPet(studentId, petId) {
  if (!mongoose.isValidObjectId(petId)) throw badRequest("Mã thú cưng không hợp lệ");
  const pet = await FarmPet.findOne({ _id: petId, student: studentId });
  if (!pet) throw notFound("Không tìm thấy thú cưng này");

  const now = new Date();
  await syncPets([pet], now);
  if (pet.stage !== "adult") throw badRequest("Trứng chưa nở chưa thể ngủ trưa!");
  if (!pet.equippedBedCode) throw badRequest("Hãy trang bị Giường Mây Pet cho bé để nghỉ ngơi hồi năng lượng nhé!");
  if ((pet.energy ?? 0) >= 100) throw badRequest("Bé đang tràn đầy năng lượng rồi!");

  if (pet.lastRestAt && now.getTime() - new Date(pet.lastRestAt).getTime() < REST_COOLDOWN_MS) {
    throw badRequest("Bé vừa ngủ dậy xong, hãy chơi một chút rồi nghỉ tiếp nhé!");
  }

  pet.energy = Math.min(100, (pet.energy ?? 0) + 40);
  pet.lastRestAt = now;
  pet.lastCareAt = now;
  await pet.save();

  const profile = await FarmProfile.findOne({ student: studentId });
  bumpDailyPetCare(profile, now);
  addExp(profile, 5);
  await profile.save();

  const [state, petsState] = await Promise.all([farmService.getState(studentId), getPetsState(studentId)]);
  return {
    message: `Bé ${pet.nickname} ngủ một giấc thật ngon (+40 năng lượng, +5 EXP)!`,
    state,
    petsState,
  };
}

// Chim Cánh Cụt khỏe mạnh tìm Quà bất ngờ miễn phí 1 lần/ngày!
async function claimPetDailyGift(studentId, petId) {
  if (!mongoose.isValidObjectId(petId)) throw badRequest("Mã thú cưng không hợp lệ");
  const pet = await FarmPet.findOne({ _id: petId, student: studentId });
  if (!pet) throw notFound("Không tìm thấy thú cưng này");

  const now = new Date();
  await syncPets([pet], now);
  const meta = PET_SPECIES_META[pet.speciesCode];
  if (!meta?.hasDailyGift) throw badRequest("Chỉ bé Chim Cánh Cụt mới có kỹ năng câu quà mỗi ngày!");
  if (!isPetHealthy(pet)) throw badRequest("Hãy chăm cho bé đạt tối thiểu 60% các chỉ số để bé đi câu quà nhé!");

  const todayKey = vnDayKey(now);
  const locked = await FarmPet.findOneAndUpdate(
    { _id: pet._id, lastGiftDayKey: { $ne: todayKey } },
    { $set: { lastGiftDayKey: todayKey } },
    { returnDocument: "after" }
  );
  if (!locked) throw badRequest("Hôm nay bé Chim Cánh Cụt đã câu quà tặng em rồi!");

  await Promise.all([
    addItem(studentId, "fert_basic", "fertilizer", 1),
    addItem(studentId, "seed_carrot", "seed", 1),
  ]);
  const profile = await FarmProfile.findOne({ student: studentId });
  profile.goldCoins = (profile.goldCoins || 0) + 15;
  const { leveledUp } = addExp(profile, 15);
  await profile.save();

  const [state, petsState] = await Promise.all([farmService.getState(studentId), getPetsState(studentId)]);
  return {
    leveledUp,
    newLevel: profile.level,
    message: `🐧 ${pet.nickname} câu được +15 xu vàng, 1 Hạt Cà Rốt & 1 Phân Dưỡng Xanh!`,
    state,
    petsState,
  };
}

// Đổi tên gọi thân mật cho thú cưng.
async function renamePet(studentId, petId, { nickname } = {}) {
  if (!mongoose.isValidObjectId(petId)) throw badRequest("Mã thú cưng không hợp lệ");
  const clean = String(nickname || "").trim().slice(0, 24);
  if (!clean) throw badRequest("Hãy nhập tên dễ thương cho bé nhé!");

  const pet = await FarmPet.findOneAndUpdate(
    { _id: petId, student: studentId },
    { $set: { nickname: clean } },
    { returnDocument: "after" }
  );
  if (!pet) throw notFound("Không tìm thấy thú cưng này");

  const petsState = await getPetsState(studentId);
  return { message: `Đã đổi tên thú cưng thành "${clean}"!`, petsState };
}

module.exports = {
  MAX_PETS,
  HEALTHY_THRESHOLD,
  PET_SPECIES_META,
  getActivePetBuffs,
  getPetsState,
  hatchEgg,
  warmEgg,
  feedPet,
  playWithPet,
  equipPetBed,
  restPet,
  claimPetDailyGift,
  renamePet,
};
