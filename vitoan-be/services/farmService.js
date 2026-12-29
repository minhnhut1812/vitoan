// ============================================================================
// DỊCH VỤ GAME "NÔNG TRẠI HỌC TẬP VITOAN" — GIAI ĐOẠN 1
// Giao dịch mua vật phẩm trừ trực tiếp User.points (Điểm thưởng học tập).
// Mọi đồng hồ chín cây, sâu phá, nâng cấp chậu, thu hoạch đều tính phía server.
// ============================================================================
const User = require("../models/User");
const FarmCatalogItem = require("../models/FarmCatalogItem");
const FarmProfile = require("../models/FarmProfile");
const FarmPlot = require("../models/FarmPlot");
const FarmInventory = require("../models/FarmInventory");
const { ensureFarmCatalogSeeded } = require("./farm/farmCatalogSeed");
const { getActivePetBuffs } = require("./farm/petBuffs");
const { badRequest, notFound } = require("../utils/httpError");
const { vnDayKey } = require("../utils/vnDate");

function bumpDailyStat(profile, field, now = new Date(), delta = 1) {
  const todayKey = vnDayKey(now);
  if (profile.dailyActionDayKey !== todayKey) {
    profile.dailyActionDayKey = todayKey;
    profile.dailyStats = { planted: 0, watered: 0, fertilized: 0, harvested: 0, ordersCompleted: 0, petCare: 0 };
  }
  if (!profile.dailyStats) {
    profile.dailyStats = { planted: 0, watered: 0, fertilized: 0, harvested: 0, ordersCompleted: 0, petCare: 0 };
  }
  profile.dailyStats[field] = (profile.dailyStats[field] || 0) + delta;
}

const START_SLOTS = 5;
const MAX_SLOTS = 15;
const WATER_SPEED_BONUS = 0.15; // Tưới nước miễn phí giúp giảm 15% thời gian còn lại
const PEST_APPEAR_CHANCE = 0.35; // 35% xuất hiện sâu giữa chu kỳ lớn (để dùng Thuốc trừ sâu)

function expForNextLevel(level) {
  const lv = Math.max(1, Number(level) || 1);
  return lv * 60 + (lv - 1) * 40;
}

function slotUnlockRequirement(nextSlotIndex) {
  // nextSlotIndex: 5 (ô số 6) .. 14 (ô số 15)
  const step = Math.max(0, nextSlotIndex - START_SLOTS);
  return {
    requiredLevel: step + 2, // ô 6 cần cấp 2, ô 7 cần cấp 3...
    costPoints: 10 + step * 5, // 10, 15, 20, ..., 55 điểm thưởng
  };
}

function addExpToProfile(profile, amount) {
  const gain = Math.max(0, Number(amount) || 0);
  if (!gain) return { leveledUp: false };
  profile.exp = (profile.exp || 0) + gain;
  let leveledUp = false;
  while (profile.exp >= expForNextLevel(profile.level)) {
    profile.exp -= expForNextLevel(profile.level);
    profile.level += 1;
    leveledUp = true;
  }
  return { leveledUp };
}

async function getCatalogMap() {
  await ensureFarmCatalogSeeded();
  const items = await FarmCatalogItem.find({ isActive: true }).sort({ category: 1, order: 1 }).lean();
  const map = new Map(items.map((it) => [it.code, it]));
  return { items, map };
}

async function addInventoryItem(studentId, itemCode, category, delta) {
  const qty = Number(delta) || 0;
  if (qty <= 0) return;
  await FarmInventory.updateOne(
    { student: studentId, itemCode },
    { $inc: { quantity: qty }, $setOnInsert: { category } },
    { upsert: true }
  );
}

async function consumeInventoryItem(studentId, itemCode, qty = 1) {
  const amount = Math.max(1, Number(qty) || 1);
  const updated = await FarmInventory.findOneAndUpdate(
    { student: studentId, itemCode, quantity: { $gte: amount } },
    { $inc: { quantity: -amount } },
    { returnDocument: "after" }
  );
  if (!updated) throw badRequest("Trong kho không đủ vật phẩm này");
  return updated;
}

// Khởi tạo nông trại cho học sinh lần đầu ghé thăm (5 ô chậu đất + gói hạt giống khởi đầu).
async function ensureFarmInitialized(studentId) {
  await ensureFarmCatalogSeeded();

  let profile = await FarmProfile.findOne({ student: studentId });
  let isNew = false;
  if (!profile) {
    try {
      profile = await FarmProfile.create({
        student: studentId,
        level: 1,
        exp: 0,
        goldCoins: 0,
        unlockedSlots: START_SLOTS,
      });
      isNew = true;
    } catch (err) {
      if (err.code === 11000) {
        profile = await FarmProfile.findOne({ student: studentId });
      } else {
        throw err;
      }
    }
  }

  // Đảm bảo có đủ ô chậu theo unlockedSlots
  const existingPlots = await FarmPlot.find({ student: studentId }).select("slotIndex").lean();
  const existingSet = new Set(existingPlots.map((p) => p.slotIndex));
  const missing = [];
  for (let i = 0; i < profile.unlockedSlots; i++) {
    if (!existingSet.has(i)) {
      missing.push({ student: studentId, slotIndex: i, potCode: "pot_clay", status: "empty" });
    }
  }
  if (missing.length) {
    await FarmPlot.insertMany(missing, { ordered: false }).catch(() => {});
  }

  // Gói quà chào mừng lần đầu để học sinh trải nghiệm trồng cây ngay
  if (isNew) {
    await Promise.all([
      addInventoryItem(studentId, "seed_radish", "seed", 3),
      addInventoryItem(studentId, "seed_tulip", "seed", 2),
      addInventoryItem(studentId, "fert_basic", "fertilizer", 2),
      addInventoryItem(studentId, "pest_spray", "pesticide", 2),
    ]);
  }

  return profile;
}

// Đồng bộ trạng thái cây theo thời gian thực trên server (chín cây & xuất hiện sâu phá, có tính buff Cún Ong).
async function syncPlots(plots, now = new Date(), pestReducePct = 0) {
  const bulkOps = [];
  const nowMs = now.getTime();
  const effectivePestChance = Math.max(0.05, PEST_APPEAR_CHANCE * (1 - Math.min(80, pestReducePct) / 100));

  for (const plot of plots) {
    if (plot.status !== "growing" || !plot.readyAt) continue;
    const readyMs = new Date(plot.readyAt).getTime();
    const plantedMs = plot.plantedAt ? new Date(plot.plantedAt).getTime() : readyMs;

    if (nowMs >= readyMs) {
      plot.status = "ready";
      bulkOps.push({
        updateOne: {
          filter: { _id: plot._id },
          update: { $set: { status: "ready" } },
        },
      });
      continue;
    }

    // Khi cây đi qua 35% thời gian sinh trưởng mà chưa từng kiểm tra sâu → 1 lần tung xúc xắc xuất hiện sâu
    const totalMs = Math.max(1000, readyMs - plantedMs);
    const progress = (nowMs - plantedMs) / totalMs;
    if (progress >= 0.35 && !plot.pestCheckedAt && !plot.hasPest) {
      const hasPest = Math.random() < effectivePestChance;
      plot.pestCheckedAt = now;
      plot.hasPest = hasPest;
      bulkOps.push({
        updateOne: {
          filter: { _id: plot._id },
          update: { $set: { pestCheckedAt: now, hasPest } },
        },
      });
    }
  }

  if (bulkOps.length) {
    await FarmPlot.bulkWrite(bulkOps);
  }
  return plots;
}

// Trạng thái toàn bộ nông trại để hiển thị Sảnh chính, Kho và Cửa hàng.
async function getState(studentId) {
  const profile = await ensureFarmInitialized(studentId);
  const [{ items: catalog }, user, plots, inventory] = await Promise.all([
    getCatalogMap(),
    User.findById(studentId).select("fullName avatarUrl equippedFrame points grade").populate("grade", "name").lean(),
    FarmPlot.find({ student: studentId }).sort({ slotIndex: 1 }).lean(),
    FarmInventory.find({ student: studentId, quantity: { $gt: 0 } }).sort({ category: 1, itemCode: 1 }).lean(),
  ]);

  const now = new Date();
  const petBuffs = await getActivePetBuffs(studentId);
  await syncPlots(plots, now, petBuffs.pestReducePct);

  const nextSlot = profile.unlockedSlots < MAX_SLOTS
    ? { slotIndex: profile.unlockedSlots, ...slotUnlockRequirement(profile.unlockedSlots) }
    : null;

  return {
    serverTime: now.toISOString(),
    userPoints: user?.points ?? 0,
    student: {
      fullName: user?.fullName || "",
      avatarUrl: user?.avatarUrl || "",
      equippedFrame: user?.equippedFrame || "",
      gradeName: user?.grade?.name || "",
    },
    profile: {
      level: profile.level,
      exp: profile.exp,
      nextLevelExp: expForNextLevel(profile.level),
      goldCoins: profile.goldCoins,
      unlockedSlots: profile.unlockedSlots,
      maxSlots: MAX_SLOTS,
      nextSlot,
      stats: profile.stats,
    },
    plots,
    inventory,
    catalog,
  };
}

// Mua vật phẩm bằng Điểm thưởng học tập (trừ điểm atomic).
async function buyItem(studentId, { itemCode, quantity = 1 } = {}) {
  const qty = Math.floor(Number(quantity) || 0);
  if (qty < 1 || qty > 50) throw badRequest("Số lượng mua hợp lệ từ 1 đến 50");

  const profile = await ensureFarmInitialized(studentId);
  const { map } = await getCatalogMap();
  const item = map.get(String(itemCode || "").trim());
  if (!item || item.category === "crop" || item.pricePoints <= 0) {
    throw notFound("Vật phẩm này không có trong Cửa hàng");
  }
  if (profile.level < item.unlockLevel) {
    throw badRequest(`Cần đạt Cấp nông trại ${item.unlockLevel} để mở khóa ${item.name}`);
  }

  const totalCost = item.pricePoints * qty;
  const updatedUser = await User.findOneAndUpdate(
    { _id: studentId, points: { $gte: totalCost } },
    { $inc: { points: -totalCost } },
    { returnDocument: "after" }
  ).select("points");

  if (!updatedUser) {
    throw badRequest(`Em cần ${totalCost} điểm thưởng học tập để mua. Hãy làm thêm bài tập hoặc nhiệm vụ nhé!`);
  }

  await addInventoryItem(studentId, item.code, item.category, qty);
  const state = await getState(studentId);
  return {
    message: `Đã mua ${qty} ${item.name} (-${totalCost} điểm thưởng)`,
    spentPoints: totalCost,
    state,
  };
}

// Mở khóa thêm ô chậu mới (tối đa 15 ô).
async function unlockSlot(studentId) {
  const profile = await ensureFarmInitialized(studentId);
  if (profile.unlockedSlots >= MAX_SLOTS) {
    throw badRequest("Em đã mở khóa toàn bộ 15 ô vườn rồi!");
  }

  const nextSlotIndex = profile.unlockedSlots;
  const { requiredLevel, costPoints } = slotUnlockRequirement(nextSlotIndex);
  if (profile.level < requiredLevel) {
    throw badRequest(`Cần đạt Cấp nông trại ${requiredLevel} để mở ô vườn số ${nextSlotIndex + 1}`);
  }

  const updatedUser = await User.findOneAndUpdate(
    { _id: studentId, points: { $gte: costPoints } },
    { $inc: { points: -costPoints } },
    { returnDocument: "after" }
  ).select("points");
  if (!updatedUser) {
    throw badRequest(`Cần ${costPoints} điểm thưởng học tập để mở ô vườn mới!`);
  }

  profile.unlockedSlots = nextSlotIndex + 1;
  await profile.save();
  await FarmPlot.updateOne(
    { student: studentId, slotIndex: nextSlotIndex },
    { $setOnInsert: { student: studentId, slotIndex: nextSlotIndex, potCode: "pot_clay", status: "empty" } },
    { upsert: true }
  );

  const state = await getState(studentId);
  return {
    message: `Đã mở khóa ô vườn số ${nextSlotIndex + 1} (-${costPoints} điểm thưởng)!`,
    state,
  };
}

// Trang bị / thay chậu hoa cho một ô vườn trống (chậu cũ trả lại Kho).
async function equipPot(studentId, { slotIndex, potCode } = {}) {
  const idx = Number(slotIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx >= MAX_SLOTS) throw badRequest("Ô vườn không hợp lệ");

  await ensureFarmInitialized(studentId);
  const { map } = await getCatalogMap();
  const pot = map.get(String(potCode || "").trim());
  if (!pot || pot.category !== "pot") throw notFound("Không tìm thấy loại chậu này");

  const plot = await FarmPlot.findOne({ student: studentId, slotIndex: idx });
  if (!plot) throw notFound("Ô vườn này chưa được mở khóa");
  if (plot.status !== "empty") throw badRequest("Hãy thu hoạch cây trên chậu trước khi đổi chậu mới nhé!");
  if (plot.potCode === pot.code) throw badRequest("Ô vườn này đang đặt sẵn loại chậu này rồi");

  const oldPotCode = plot.potCode;
  await consumeInventoryItem(studentId, pot.code, 1);
  if (oldPotCode) {
    await addInventoryItem(studentId, oldPotCode, "pot", 1);
  }
  plot.potCode = pot.code;
  await plot.save();

  const state = await getState(studentId);
  return { message: `Đã đặt ${pot.name} vào ô số ${idx + 1}!`, state };
}

// Gieo hạt giống vào một ô vườn trống.
async function plantSeed(studentId, { slotIndex, seedCode } = {}) {
  const idx = Number(slotIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx >= MAX_SLOTS) throw badRequest("Ô vườn không hợp lệ");

  const profile = await ensureFarmInitialized(studentId);
  const { map } = await getCatalogMap();
  const seed = map.get(String(seedCode || "").trim());
  if (!seed || seed.category !== "seed") throw notFound("Không tìm thấy hạt giống này");

  const plot = await FarmPlot.findOne({ student: studentId, slotIndex: idx });
  if (!plot) throw notFound("Ô vườn này chưa được mở khóa");
  if (plot.status !== "empty") throw badRequest("Ô chậu này đang có cây rồi!");

  await consumeInventoryItem(studentId, seed.code, 1);

  const pot = map.get(plot.potCode);
  const speedPct = Math.min(70, Number(pot?.effects?.speedBonusPct) || 0);
  const baseMs = Math.max(1, Number(seed.effects?.growMinutes) || 3) * 60_000;
  const effectiveMs = Math.max(30_000, Math.round(baseMs * (1 - speedPct / 100)));

  const now = new Date();
  plot.seedCode = seed.code;
  plot.plantedAt = now;
  plot.readyAt = new Date(now.getTime() + effectiveMs);
  plot.wateredAt = null;
  plot.fertilizedCount = 0;
  plot.hasPest = false;
  plot.pestCheckedAt = null;
  plot.status = "growing";
  await plot.save();

  profile.stats.totalPlanted = (profile.stats.totalPlanted || 0) + 1;
  bumpDailyStat(profile, "planted", now);
  addExpToProfile(profile, 3);
  await profile.save();

  const state = await getState(studentId);
  return { message: `Đã gieo ${seed.name} vào ô số ${idx + 1}!`, state };
}

// Tưới nước miễn phí (1 lần/vụ) → rút ngắn 15% thời gian còn lại + +3 EXP.
async function waterPlot(studentId, { slotIndex } = {}) {
  const idx = Number(slotIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx >= MAX_SLOTS) throw badRequest("Ô vườn không hợp lệ");

  const profile = await ensureFarmInitialized(studentId);
  const plot = await FarmPlot.findOne({ student: studentId, slotIndex: idx });
  if (!plot) throw notFound("Không tìm thấy ô vườn");

  const now = new Date();
  await syncPlots([plot], now);
  if (plot.status !== "growing") throw badRequest("Chỉ tưới nước được cho cây đang lớn");
  if (plot.wateredAt) throw badRequest("Cây này đã được tưới đủ nước rồi!");

  const remainingMs = Math.max(0, new Date(plot.readyAt).getTime() - now.getTime());
  const savedMs = Math.max(15_000, Math.round(remainingMs * WATER_SPEED_BONUS));
  const nextReadyMs = Math.max(now.getTime(), new Date(plot.readyAt).getTime() - savedMs);

  plot.wateredAt = now;
  plot.readyAt = new Date(nextReadyMs);
  if (nextReadyMs <= now.getTime()) plot.status = "ready";
  await plot.save();

  bumpDailyStat(profile, "watered", now);
  addExpToProfile(profile, 3);
  await profile.save();

  const state = await getState(studentId);
  return { message: "Đã tưới nước mát lành (+3 EXP, cây lớn nhanh hơn)!", state };
}

// Bón phân dưỡng (trừ 1 phân trong Kho) → giảm thời gian chín ngay lập tức.
async function fertilizePlot(studentId, { slotIndex, itemCode = "fert_basic" } = {}) {
  const idx = Number(slotIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx >= MAX_SLOTS) throw badRequest("Ô vườn không hợp lệ");

  const profile = await ensureFarmInitialized(studentId);
  const { map } = await getCatalogMap();
  const fert = map.get(String(itemCode || "").trim());
  if (!fert || fert.category !== "fertilizer") throw notFound("Không tìm thấy loại phân dưỡng này");

  const plot = await FarmPlot.findOne({ student: studentId, slotIndex: idx });
  if (!plot) throw notFound("Không tìm thấy ô vườn");

  const now = new Date();
  await syncPlots([plot], now);
  if (plot.status !== "growing") throw badRequest("Cây này đã sẵn sàng thu hoạch hoặc chưa trồng!");

  await consumeInventoryItem(studentId, fert.code, 1);

  const reduceMs = Math.max(1, Number(fert.effects?.reduceMinutes) || 3) * 60_000;
  const nextReadyMs = Math.max(now.getTime(), new Date(plot.readyAt).getTime() - reduceMs);
  plot.readyAt = new Date(nextReadyMs);
  plot.fertilizedCount = (plot.fertilizedCount || 0) + 1;
  if (nextReadyMs <= now.getTime()) plot.status = "ready";
  await plot.save();

  const expGain = Number(fert.effects?.expReward) || 5;
  bumpDailyStat(profile, "fertilized", now);
  addExpToProfile(profile, expGain);
  await profile.save();

  const state = await getState(studentId);
  return {
    message:
      plot.status === "ready"
        ? `Bón ${fert.name} thành công — cây đã chín rực rỡ, thu hoạch ngay thôi!`
        : `Đã bón ${fert.name} (rút ngắn ${fert.effects.reduceMinutes} phút, +${expGain} EXP)!`,
    state,
  };
}

// Xịt thuốc trừ sâu (trừ 1 thuốc trong Kho) → diệt sâu, thưởng +10 EXP & +3 xu vàng.
async function pesticidePlot(studentId, { slotIndex, itemCode = "pest_spray" } = {}) {
  const idx = Number(slotIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx >= MAX_SLOTS) throw badRequest("Ô vườn không hợp lệ");

  const profile = await ensureFarmInitialized(studentId);
  const { map } = await getCatalogMap();
  const spray = map.get(String(itemCode || "").trim());
  if (!spray || spray.category !== "pesticide") throw notFound("Không tìm thấy thuốc trừ sâu");

  const plot = await FarmPlot.findOne({ student: studentId, slotIndex: idx });
  if (!plot) throw notFound("Không tìm thấy ô vườn");

  await syncPlots([plot], new Date());
  if (!plot.hasPest) throw badRequest("Cây này hiện không có sâu phá đâu em!");

  await consumeInventoryItem(studentId, spray.code, 1);
  plot.hasPest = false;
  await plot.save();

  const expGain = Number(spray.effects?.expReward) || 10;
  const goldBonus = 3;
  profile.goldCoins = (profile.goldCoins || 0) + goldBonus;
  profile.stats.totalPestsCleared = (profile.stats.totalPestsCleared || 0) + 1;
  addExpToProfile(profile, expGain);
  await profile.save();

  const state = await getState(studentId);
  return { message: `Đã đuổi sạch sâu phá cây (+${expGain} EXP, +${goldBonus} xu vàng)!`, state };
}

// Thu hoạch cây đã chín → cộng nông sản vào Kho, cộng EXP (lên cấp) và Xu vàng rơi từ chậu.
async function harvestPlot(studentId, { slotIndex } = {}) {
  const idx = Number(slotIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx >= MAX_SLOTS) throw badRequest("Ô vườn không hợp lệ");

  const profile = await ensureFarmInitialized(studentId);
  const { map } = await getCatalogMap();
  const plot = await FarmPlot.findOne({ student: studentId, slotIndex: idx });
  if (!plot) throw notFound("Không tìm thấy ô vườn");

  const now = new Date();
  await syncPlots([plot], now);
  if (plot.status !== "ready") throw badRequest("Cây chưa chín để thu hoạch đâu em!");

  const seed = map.get(plot.seedCode);
  const pot = map.get(plot.potCode);
  const cropCode = seed?.cropCode || "crop_radish";
  const crop = map.get(cropCode);

  const baseYield = Number(seed?.effects?.yieldQty) || 2;
  const potBonus = Number(pot?.effects?.yieldBonus) || 0;
  const pestPenalty = plot.hasPest ? 1 : 0;
  const totalYield = Math.max(1, baseYield + potBonus - pestPenalty);
  const baseExp = Number(seed?.effects?.expReward) || 12;
  const petBuffs = await getActivePetBuffs(studentId);
  const expGain = Math.round(baseExp * (1 + (petBuffs.expBonusPct || 0) / 100));
  const goldGain = Number(seed?.effects?.harvestGold) || 3;

  await addInventoryItem(studentId, cropCode, "crop", totalYield);

  plot.seedCode = "";
  plot.plantedAt = null;
  plot.readyAt = null;
  plot.wateredAt = null;
  plot.fertilizedCount = 0;
  plot.hasPest = false;
  plot.pestCheckedAt = null;
  plot.status = "empty";
  await plot.save();

  profile.goldCoins = (profile.goldCoins || 0) + goldGain;
  profile.stats.totalHarvests = (profile.stats.totalHarvests || 0) + 1;
  bumpDailyStat(profile, "harvested", now);
  const { leveledUp } = addExpToProfile(profile, expGain);
  await profile.save();

  const state = await getState(studentId);
  return {
    harvested: {
      cropCode,
      cropName: crop?.name || "Nông sản",
      quantity: totalYield,
      expGain,
      goldGain,
      leveledUp,
      newLevel: profile.level,
    },
    message: `Thu hoạch được ${totalYield} ${crop?.name || "nông sản"} (+${goldGain} xu vàng, +${expGain} EXP)${leveledUp ? ` · Lên Cấp ${profile.level}!` : ""}`,
    state,
  };
}

// Xẻng: dọn bỏ cây đang trồng để trồng loại khác (giữ nguyên chậu).
async function clearPlot(studentId, { slotIndex } = {}) {
  const idx = Number(slotIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx >= MAX_SLOTS) throw badRequest("Ô vườn không hợp lệ");

  await ensureFarmInitialized(studentId);
  const plot = await FarmPlot.findOne({ student: studentId, slotIndex: idx });
  if (!plot) throw notFound("Không tìm thấy ô vườn");
  if (plot.status === "empty") throw badRequest("Ô chậu này đang trống sẵn rồi!");

  plot.seedCode = "";
  plot.plantedAt = null;
  plot.readyAt = null;
  plot.wateredAt = null;
  plot.fertilizedCount = 0;
  plot.hasPest = false;
  plot.pestCheckedAt = null;
  plot.status = "empty";
  await plot.save();

  const state = await getState(studentId);
  return { message: `Đã dọn sạch ô chậu số ${idx + 1}.`, state };
}

// Thao tác đồng loạt cho tất cả chậu trên đảo (Tưới tất cả, Gieo tất cả, Bón phân tất cả, Diệt sâu tất cả, Thu hoạch tất cả).
async function batchPlotsAction(studentId, { action, itemCode } = {}) {
  const act = String(action || "").trim();
  const allowed = new Set(["water_all", "plant_all", "fertilize_all", "pesticide_all", "harvest_all"]);
  if (!allowed.has(act)) throw badRequest("Thao tác đồng loạt không hợp lệ");

  const profile = await ensureFarmInitialized(studentId);
  const [{ map }, plots, petBuffs] = await Promise.all([
    getCatalogMap(),
    FarmPlot.find({ student: studentId }).sort({ slotIndex: 1 }),
    getActivePetBuffs(studentId),
  ]);
  const now = new Date();
  await syncPlots(plots, now, petBuffs.pestReducePct);

  let affected = 0;
  let totalGold = 0;
  let totalExp = 0;
  let totalYield = 0;
  let leveledUp = false;

  if (act === "water_all") {
    const targets = plots.filter((p) => p.status === "growing" && !p.wateredAt);
    if (!targets.length) throw badRequest("Tất cả cây đang trồng đều đã đủ nước rồi!");
    for (const plot of targets) {
      const remainingMs = Math.max(0, new Date(plot.readyAt).getTime() - now.getTime());
      const savedMs = Math.max(15_000, Math.round(remainingMs * WATER_SPEED_BONUS));
      const nextReadyMs = Math.max(now.getTime(), new Date(plot.readyAt).getTime() - savedMs);
      plot.wateredAt = now;
      plot.readyAt = new Date(nextReadyMs);
      if (nextReadyMs <= now.getTime()) plot.status = "ready";
      await plot.save();
      affected += 1;
      totalExp += 3;
    }
    bumpDailyStat(profile, "watered", now, affected);
    ({ leveledUp } = addExpToProfile(profile, totalExp));
    await profile.save();
  } else if (act === "plant_all") {
    const seed = map.get(String(itemCode || "").trim());
    if (!seed || seed.category !== "seed") throw notFound("Hãy chọn loại hạt giống hợp lệ để gieo đồng loạt!");
    const emptyPlots = plots.filter((p) => p.status === "empty");
    if (!emptyPlots.length) throw badRequest("Tất cả các chậu đều đang có cây rồi!");
    const inv = await FarmInventory.findOne({ student: studentId, itemCode: seed.code }).lean();
    const availableQty = inv?.quantity || 0;
    const count = Math.min(emptyPlots.length, availableQty);
    if (count < 1) throw badRequest(`Kho đã hết ${seed.name}!`);

    await consumeInventoryItem(studentId, seed.code, count);
    for (let i = 0; i < count; i++) {
      const plot = emptyPlots[i];
      const pot = map.get(plot.potCode);
      const speedPct = Math.min(70, Number(pot?.effects?.speedBonusPct) || 0);
      const baseMs = Math.max(1, Number(seed.effects?.growMinutes) || 3) * 60_000;
      const effectiveMs = Math.max(30_000, Math.round(baseMs * (1 - speedPct / 100)));
      plot.seedCode = seed.code;
      plot.plantedAt = now;
      plot.readyAt = new Date(now.getTime() + effectiveMs);
      plot.wateredAt = null;
      plot.fertilizedCount = 0;
      plot.hasPest = false;
      plot.pestCheckedAt = null;
      plot.status = "growing";
      await plot.save();
      affected += 1;
      totalExp += 3;
    }
    profile.stats.totalPlanted = (profile.stats.totalPlanted || 0) + affected;
    bumpDailyStat(profile, "planted", now, affected);
    ({ leveledUp } = addExpToProfile(profile, totalExp));
    await profile.save();
  } else if (act === "fertilize_all") {
    const fert = map.get(String(itemCode || "fert_basic").trim());
    if (!fert || fert.category !== "fertilizer") throw notFound("Không tìm thấy loại phân dưỡng này");
    const growingPlots = plots.filter((p) => p.status === "growing");
    if (!growingPlots.length) throw badRequest("Hiện không có cây đang lớn nào cần bón phân!");
    const inv = await FarmInventory.findOne({ student: studentId, itemCode: fert.code }).lean();
    const count = Math.min(growingPlots.length, inv?.quantity || 0);
    if (count < 1) throw badRequest(`Kho đã hết ${fert.name}!`);

    await consumeInventoryItem(studentId, fert.code, count);
    const reduceMs = Math.max(1, Number(fert.effects?.reduceMinutes) || 3) * 60_000;
    const expPer = Number(fert.effects?.expReward) || 5;
    for (let i = 0; i < count; i++) {
      const plot = growingPlots[i];
      const nextReadyMs = Math.max(now.getTime(), new Date(plot.readyAt).getTime() - reduceMs);
      plot.readyAt = new Date(nextReadyMs);
      plot.fertilizedCount = (plot.fertilizedCount || 0) + 1;
      if (nextReadyMs <= now.getTime()) plot.status = "ready";
      await plot.save();
      affected += 1;
      totalExp += expPer;
    }
    bumpDailyStat(profile, "fertilized", now, affected);
    ({ leveledUp } = addExpToProfile(profile, totalExp));
    await profile.save();
  } else if (act === "pesticide_all") {
    const spray = map.get(String(itemCode || "pest_spray").trim());
    if (!spray || spray.category !== "pesticide") throw notFound("Không tìm thấy thuốc trừ sâu");
    const pestPlots = plots.filter((p) => p.hasPest);
    if (!pestPlots.length) throw badRequest("Vườn hiện sạch bóng sâu rồi!");
    const inv = await FarmInventory.findOne({ student: studentId, itemCode: spray.code }).lean();
    const count = Math.min(pestPlots.length, inv?.quantity || 0);
    if (count < 1) throw badRequest("Trong kho đã hết thuốc trừ sâu!");

    await consumeInventoryItem(studentId, spray.code, count);
    const expPer = Number(spray.effects?.expReward) || 10;
    for (let i = 0; i < count; i++) {
      const plot = pestPlots[i];
      plot.hasPest = false;
      await plot.save();
      affected += 1;
      totalGold += 3;
      totalExp += expPer;
    }
    profile.goldCoins = (profile.goldCoins || 0) + totalGold;
    profile.stats.totalPestsCleared = (profile.stats.totalPestsCleared || 0) + affected;
    ({ leveledUp } = addExpToProfile(profile, totalExp));
    await profile.save();
  } else if (act === "harvest_all") {
    const readyPlots = plots.filter((p) => p.status === "ready");
    if (!readyPlots.length) throw badRequest("Chưa có chậu cây nào chín để thu hoạch!");
    for (const plot of readyPlots) {
      const seed = map.get(plot.seedCode);
      const pot = map.get(plot.potCode);
      const cropCode = seed?.cropCode || "crop_radish";
      const baseYield = Number(seed?.effects?.yieldQty) || 2;
      const potBonus = Number(pot?.effects?.yieldBonus) || 0;
      const pestPenalty = plot.hasPest ? 1 : 0;
      const qty = Math.max(1, baseYield + potBonus - pestPenalty);
      const expGain = Math.round((Number(seed?.effects?.expReward) || 12) * (1 + (petBuffs.expBonusPct || 0) / 100));
      const goldGain = Number(seed?.effects?.harvestGold) || 3;

      await addInventoryItem(studentId, cropCode, "crop", qty);
      plot.seedCode = "";
      plot.plantedAt = null;
      plot.readyAt = null;
      plot.wateredAt = null;
      plot.fertilizedCount = 0;
      plot.hasPest = false;
      plot.pestCheckedAt = null;
      plot.status = "empty";
      await plot.save();

      affected += 1;
      totalYield += qty;
      totalGold += goldGain;
      totalExp += expGain;
    }
    profile.goldCoins = (profile.goldCoins || 0) + totalGold;
    profile.stats.totalHarvests = (profile.stats.totalHarvests || 0) + affected;
    bumpDailyStat(profile, "harvested", now, affected);
    ({ leveledUp } = addExpToProfile(profile, totalExp));
    await profile.save();
  }

  const labelMap = {
    water_all: `💧 Đã tưới đồng loạt ${affected} chậu (+${totalExp} EXP)!`,
    plant_all: `🌱 Đã gieo đồng loạt ${affected} chậu (+${totalExp} EXP)!`,
    fertilize_all: `🧪 Đã bón phân đồng loạt ${affected} chậu (+${totalExp} EXP)!`,
    pesticide_all: `🧴 Đã diệt sâu đồng loạt ${affected} chậu (+${totalGold} xu, +${totalExp} EXP)!`,
    harvest_all: `🧺 Đã thu hoạch đồng loạt ${affected} chậu (+${totalYield} nông sản, +${totalGold} xu, +${totalExp} EXP)!`,
  };
  const state = await getState(studentId);
  return {
    action: act,
    affected,
    totalGold,
    totalExp,
    totalYield,
    leveledUp,
    newLevel: profile.level,
    message: labelMap[act] + (leveledUp ? ` · Lên Cấp ${profile.level}!` : ""),
    state,
  };
}

module.exports = {
  START_SLOTS,
  MAX_SLOTS,
  expForNextLevel,
  slotUnlockRequirement,
  getState,
  buyItem,
  unlockSlot,
  equipPot,
  plantSeed,
  waterPlot,
  fertilizePlot,
  pesticidePlot,
  harvestPlot,
  clearPlot,
  batchPlotsAction,
};
