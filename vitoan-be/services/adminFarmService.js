// ============================================================================
// QUẢN TRỊ GAME NÔNG TRẠI HỌC TẬP VITOAN (ADMIN — GIAI ĐOẠN 5)
// - Thống kê tương tác nông trại & tỉ lệ học sinh quay lại học
// - Quản lý danh mục vật phẩm (giá Điểm thưởng, cấp mở khóa, thời gian lớn, sản lượng)
// - Cấu hình cân bằng kinh tế (tỷ giá Xu vàng -> Điểm thưởng, hạn mức ngày, thưởng giúp bạn)
// ============================================================================
const Attempt = require("../models/Attempt");
const FarmCatalogItem = require("../models/FarmCatalogItem");
const FarmProfile = require("../models/FarmProfile");
const FarmPet = require("../models/FarmPet");
const FarmOrder = require("../models/FarmOrder");
const FarmJourney30 = require("../models/FarmJourney30");
const FarmConfig = require("../models/FarmConfig");
const { ensureFarmCatalogSeeded } = require("./farm/farmCatalogSeed");
const { badRequest, notFound } = require("../utils/httpError");

async function getConfig() {
  let cfg = await FarmConfig.findOne({ key: "default" }).lean();
  if (!cfg) {
    cfg = (await FarmConfig.create({ key: "default" })).toObject();
  }
  return cfg;
}

async function updateConfig(payload = {}) {
  const patch = {};
  const clamp = (val, min, max) => Math.max(min, Math.min(max, Math.floor(Number(val))));
  if (payload.goldPerPoint !== undefined) patch.goldPerPoint = clamp(payload.goldPerPoint, 1, 100);
  if (payload.baseDailyConvertLimit !== undefined) patch.baseDailyConvertLimit = clamp(payload.baseDailyConvertLimit, 0, 50);
  if (payload.bonusLimitPerStudy !== undefined) patch.bonusLimitPerStudy = clamp(payload.bonusLimitPerStudy, 0, 50);
  if (payload.maxDailyConvertLimit !== undefined) patch.maxDailyConvertLimit = clamp(payload.maxDailyConvertLimit, 1, 200);
  if (payload.studyBoostGardenPct !== undefined) patch.studyBoostGardenPct = clamp(payload.studyBoostGardenPct, 5, 80);
  if (payload.friendHelpDailyLimit !== undefined) patch.friendHelpDailyLimit = clamp(payload.friendHelpDailyLimit, 1, 30);
  if (payload.friendHelpGoldReward !== undefined) patch.friendHelpGoldReward = clamp(payload.friendHelpGoldReward, 1, 50);

  const updated = await FarmConfig.findOneAndUpdate(
    { key: "default" },
    { $set: patch },
    { upsert: true, returnDocument: "after" }
  ).lean();
  return updated;
}

async function getOverview() {
  await ensureFarmCatalogSeeded();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [totalFarmers, totalPets, completedOrders, aggStats, journeys, topFarmers, config] = await Promise.all([
    FarmProfile.countDocuments(),
    FarmPet.countDocuments(),
    FarmOrder.countDocuments({ status: "completed" }),
    FarmProfile.aggregate([
      {
        $group: {
          _id: null,
          totalHarvests: { $sum: "$stats.totalHarvests" },
          totalPlanted: { $sum: "$stats.totalPlanted" },
          totalFriendHelps: { $sum: "$stats.totalFriendHelps" },
          avgLevel: { $avg: "$level" },
        },
      },
    ]),
    FarmJourney30.find().select("student studyDayKeys").lean(),
    FarmProfile.find()
      .sort({ level: -1, "stats.totalHarvests": -1 })
      .limit(10)
      .populate({
        path: "student",
        select: "fullName username grade points",
        populate: { path: "grade", select: "name" },
      })
      .lean(),
    getConfig(),
  ]);

  const farmerIds = await FarmProfile.distinct("student");
  const activeLearners7d = farmerIds.length
    ? (await Attempt.distinct("student", { student: { $in: farmerIds }, createdAt: { $gte: sevenDaysAgo } })).length
    : 0;

  const avgJourneyDays = journeys.length
    ? Math.round((journeys.reduce((s, j) => s + (j.studyDayKeys?.length || 0), 0) / journeys.length) * 10) / 10
    : 0;

  const stats = aggStats[0] || { totalHarvests: 0, totalPlanted: 0, totalFriendHelps: 0, avgLevel: 1 };

  return {
    summary: {
      totalFarmers,
      totalPets,
      completedOrders,
      totalHarvests: stats.totalHarvests || 0,
      totalPlanted: stats.totalPlanted || 0,
      totalFriendHelps: stats.totalFriendHelps || 0,
      avgLevel: Math.round((stats.avgLevel || 1) * 10) / 10,
      activeLearners7d,
      retentionPct7d: totalFarmers ? Math.round((activeLearners7d / totalFarmers) * 100) : 0,
      avgJourneyDays,
    },
    topFarmers: topFarmers.map((f) => ({
      id: String(f._id),
      studentName: f.student?.fullName || "Học sinh",
      username: f.student?.username || "",
      gradeName: f.student?.grade?.name || "",
      points: f.student?.points ?? 0,
      level: f.level,
      goldCoins: f.goldCoins,
      unlockedSlots: f.unlockedSlots,
      totalHarvests: f.stats?.totalHarvests || 0,
      totalOrdersCompleted: f.stats?.totalOrdersCompleted || 0,
    })),
    config,
  };
}

async function listCatalog() {
  await ensureFarmCatalogSeeded();
  return FarmCatalogItem.find().sort({ category: 1, order: 1 }).lean();
}

async function updateCatalogItem(code, payload = {}) {
  await ensureFarmCatalogSeeded();
  const item = await FarmCatalogItem.findOne({ code: String(code || "").trim() });
  if (!item) throw notFound("Không tìm thấy vật phẩm nông trại này");

  if (payload.name !== undefined) {
    const clean = String(payload.name).trim();
    if (!clean) throw badRequest("Tên vật phẩm không được để trống");
    item.name = clean;
  }
  if (payload.pricePoints !== undefined) item.pricePoints = Math.max(0, Math.floor(Number(payload.pricePoints) || 0));
  if (payload.sellGold !== undefined) item.sellGold = Math.max(0, Math.floor(Number(payload.sellGold) || 0));
  if (payload.unlockLevel !== undefined) item.unlockLevel = Math.max(1, Math.floor(Number(payload.unlockLevel) || 1));
  if (payload.isActive !== undefined) item.isActive = Boolean(payload.isActive);

  if (payload.effects && typeof payload.effects === "object") {
    item.effects = { ...(item.effects || {}) };
    for (const key of ["growMinutes", "yieldQty", "expReward", "harvestGold", "reduceMinutes", "speedBonusPct", "yieldBonus", "hatchMinutes"]) {
      if (payload.effects[key] !== undefined) {
        item.effects[key] = Math.max(0, Number(payload.effects[key]) || 0);
      }
    }
    item.markModified("effects");
  }

  await item.save();
  return item.toObject();
}

module.exports = {
  getConfig,
  updateConfig,
  getOverview,
  listCatalog,
  updateCatalogItem,
};
