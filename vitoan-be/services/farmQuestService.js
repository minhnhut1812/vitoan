// ============================================================================
// NHIỆM VỤ NÔNG TRẠI HÀNG NGÀY & CHUỖI NHIỆM VỤ HỌC TẬP 30 NGÀY (GIAI ĐOẠN 3)
// - Tiến độ học tập tính trực tiếp từ Attempt / TestAttempt / ReviewLog thật.
// - Chuỗi 30 ngày tặng đầy đủ 8 loại vật phẩm: Hạt giống, Phân dưỡng, Thuốc trừ sâu,
//   Chậu hoa, Trứng Pet, Đồ ăn Pet, Giường Pet, Đồ chơi Pet.
// - Nhiệm vụ Ngày + Rương thưởng đặc biệt khi hoàn thành >= 3/4 nhiệm vụ ngày (anh10).
// ============================================================================
const Attempt = require("../models/Attempt");
const TestAttempt = require("../models/TestAttempt");
const ReviewLog = require("../models/ReviewLog");
const FarmCatalogItem = require("../models/FarmCatalogItem");
const FarmProfile = require("../models/FarmProfile");
const FarmPlot = require("../models/FarmPlot");
const FarmPet = require("../models/FarmPet");
const FarmInventory = require("../models/FarmInventory");
const FarmJourney30 = require("../models/FarmJourney30");
const FarmDailyQuestClaim = require("../models/FarmDailyQuestClaim");
const farmService = require("./farmService");
const { ensureFarmCatalogSeeded } = require("./farm/farmCatalogSeed");
const { badRequest, notFound } = require("../utils/httpError");
const { vnDayKey } = require("../utils/vnDate");

const DAILY_BONUS_REQUIRED = 3; // Hoàn thành 3/4 nhiệm vụ ngày để mở Rương thưởng đặc biệt

// Bảng 30 ngày học tập liên kết trực tiếp với Nông trại & Khu vực Pet
const JOURNEY_30_PLAN = [
  { day: 1, title: "Khởi động chăm chỉ", items: [{ code: "seed_radish", qty: 3 }, { code: "fert_basic", qty: 1 }], gold: 10, exp: 15 },
  { day: 2, title: "Mầm xanh vươn cao", items: [{ code: "seed_tulip", qty: 2 }, { code: "pest_spray", qty: 1 }], gold: 10, exp: 15 },
  { day: 3, title: "Người làm vườn nhỏ", milestone: true, items: [{ code: "seed_carrot", qty: 3 }, { code: "fert_basic", qty: 2 }], gold: 15, exp: 20 },
  { day: 4, title: "Bảo vệ khu vườn", items: [{ code: "pest_spray", qty: 2 }, { code: "seed_radish", qty: 3 }], gold: 12, exp: 15 },
  { day: 5, title: "Quà cho Thú cưng", items: [{ code: "pet_food_fish", qty: 2 }, { code: "fert_basic", qty: 2 }], gold: 15, exp: 20 },
  { day: 6, title: "Hoa hướng nắng mai", items: [{ code: "seed_sunflower", qty: 2 }, { code: "pest_spray", qty: 1 }], gold: 15, exp: 20 },
  { day: 7, title: "Mốc Tuần 1 · Chậu Gỗ!", milestone: true, items: [{ code: "pot_wood", qty: 1 }, { code: "seed_carrot", qty: 3 }], gold: 25, exp: 35 },
  { day: 8, title: "Tăng tốc tri thức", items: [{ code: "fert_super", qty: 1 }, { code: "seed_tulip", qty: 3 }], gold: 15, exp: 20 },
  { day: 9, title: "Mùa dâu ngọt ngào", items: [{ code: "seed_strawberry", qty: 2 }, { code: "pest_spray", qty: 2 }], gold: 15, exp: 20 },
  { day: 10, title: "Mốc 10 Ngày · Đồ chơi Pet!", milestone: true, items: [{ code: "pet_toy_ball", qty: 1 }, { code: "fert_basic", qty: 3 }], gold: 30, exp: 40 },
  { day: 11, title: "Bữa ngon cho bạn nhỏ", items: [{ code: "pet_food_fish", qty: 2 }, { code: "seed_sunflower", qty: 2 }], gold: 15, exp: 20 },
  { day: 12, title: "Vườn sạch bóng sâu", items: [{ code: "pest_spray", qty: 3 }, { code: "fert_basic", qty: 2 }], gold: 18, exp: 25 },
  { day: 13, title: "Hương hoa tím biếc", items: [{ code: "seed_lilac", qty: 2 }, { code: "fert_super", qty: 1 }], gold: 20, exp: 25 },
  { day: 14, title: "Mốc Tuần 2 · Chậu Sóng Biển!", milestone: true, items: [{ code: "pot_ocean", qty: 1 }, { code: "seed_strawberry", qty: 2 }], gold: 35, exp: 50 },
  { day: 15, title: "Nửa chặng đường · Trứng Cún Ong!", milestone: true, items: [{ code: "egg_bee_pup", qty: 1 }, { code: "pet_food_fish", qty: 2 }], gold: 40, exp: 60 },
  { day: 16, title: "Bón phân thần tốc", items: [{ code: "fert_super", qty: 2 }, { code: "seed_carrot", qty: 3 }], gold: 20, exp: 25 },
  { day: 17, title: "Chăm Pet khỏe mạnh", items: [{ code: "pet_food_fish", qty: 3 }, { code: "pest_spray", qty: 2 }], gold: 20, exp: 25 },
  { day: 18, title: "Cà tím pha lê quý", items: [{ code: "seed_eggplant", qty: 2 }, { code: "fert_basic", qty: 3 }], gold: 25, exp: 30 },
  { day: 19, title: "Giờ vui chơi của Pet", items: [{ code: "pet_toy_ball", qty: 1 }, { code: "seed_lilac", qty: 2 }], gold: 25, exp: 30 },
  { day: 20, title: "Mốc 20 Ngày · Giường Mây Pet!", milestone: true, items: [{ code: "pet_bed_cloud", qty: 1 }, { code: "pet_food_fish", qty: 2 }], gold: 45, exp: 60 },
  { day: 21, title: "Mốc Tuần 3 · Chậu Sao Pha Lê!", milestone: true, items: [{ code: "pot_star", qty: 1 }, { code: "fert_super", qty: 2 }], gold: 45, exp: 65 },
  { day: 22, title: "Vườn hoa rực rỡ", items: [{ code: "seed_strawberry", qty: 3 }, { code: "pest_spray", qty: 2 }], gold: 25, exp: 30 },
  { day: 23, title: "Tiệc cá thơm ngon", items: [{ code: "pet_food_fish", qty: 3 }, { code: "seed_sunflower", qty: 3 }], gold: 25, exp: 30 },
  { day: 24, title: "Siêu phân bón vườn", items: [{ code: "fert_super", qty: 2 }, { code: "seed_eggplant", qty: 2 }], gold: 30, exp: 35 },
  { day: 25, title: "Mốc 25 Ngày · Gói Chăm Pet!", milestone: true, items: [{ code: "pet_toy_ball", qty: 2 }, { code: "pet_food_fish", qty: 3 }], gold: 50, exp: 70 },
  { day: 26, title: "Hạt giống quý hiếm", items: [{ code: "seed_golden_apple", qty: 1 }, { code: "pest_spray", qty: 3 }], gold: 35, exp: 45 },
  { day: 27, title: "Quà đặc biệt · Trứng Mèo Trắng!", milestone: true, items: [{ code: "egg_white_cat", qty: 1 }, { code: "fert_super", qty: 2 }], gold: 50, exp: 75 },
  { day: 28, title: "Mốc Tuần 4 · Mùa vàng bội thu", milestone: true, items: [{ code: "seed_golden_apple", qty: 2 }, { code: "fert_super", qty: 2 }], gold: 50, exp: 70 },
  { day: 29, title: "Sẵn sàng về đích!", items: [{ code: "pet_food_fish", qty: 4 }, { code: "pest_spray", qty: 3 }], gold: 40, exp: 50 },
  { day: 30, title: "Vô địch 30 Ngày · Huyền Thoại!", milestone: true, items: [{ code: "pot_dragon", qty: 1 }, { code: "egg_penguin", qty: 1 }, { code: "seed_golden_apple", qty: 2 }], gold: 100, exp: 150 },
];

const JOURNEY_BY_DAY = new Map(JOURNEY_30_PLAN.map((d) => [d.day, d]));

const DAILY_QUESTS = [
  {
    code: "daily_study",
    title: "Hoàn thành 1 bài học hôm nay",
    subtitle: "Làm 1 bài Luyện tập, Kiểm tra hoặc 5 câu Ôn lại câu sai",
    target: 1,
    ctaLabel: "Đi làm bài →",
    ctaLink: "/on-tap",
    iconKey: "sunflower",
    rewards: {
      items: [{ code: "seed_radish", qty: 2 }, { code: "fert_basic", qty: 1 }],
      gold: 15,
      exp: 20,
    },
  },
  {
    code: "daily_care",
    title: "Chăm sóc khu vườn 3 lần",
    subtitle: "Gieo hạt, tưới nước hoặc bón phân cho cây trên đảo",
    target: 3,
    iconKey: "fert_basic",
    rewards: {
      items: [{ code: "fert_basic", qty: 2 }, { code: "pest_spray", qty: 1 }],
      gold: 12,
      exp: 15,
    },
  },
  {
    code: "daily_harvest",
    title: "Thu hoạch 2 chậu nông sản",
    subtitle: "Thu hoạch cây đã chín để gom nông sản vào Kho",
    target: 2,
    iconKey: "carrot",
    rewards: {
      items: [{ code: "seed_tulip", qty: 2 }, { code: "pet_food_fish", qty: 1 }],
      gold: 15,
      exp: 20,
    },
  },
  {
    code: "daily_order",
    title: "Giao 1 đơn hàng NPC hoặc Bạn bè",
    subtitle: "Mở Hộp thư Đơn hàng để bán nông sản kiếm Xu vàng",
    target: 1,
    iconKey: "strawberry",
    rewards: {
      items: [{ code: "fert_super", qty: 1 }, { code: "pet_toy_ball", qty: 1 }],
      gold: 20,
      exp: 25,
    },
  },
  {
    code: "daily_pet_care",
    title: "Chăm sóc Thú cưng 2 lần",
    subtitle: "Ủ ấm trứng, cho Pet ăn, chơi đồ chơi hoặc cho Pet ngủ trưa",
    target: 2,
    iconKey: "pet_food",
    rewards: {
      items: [{ code: "pet_food_fish", qty: 1 }, { code: "pet_toy_ball", qty: 1 }],
      gold: 15,
      exp: 20,
    },
  },
];

const DAILY_BONUS_QUEST = {
  code: "daily_bonus_all",
  title: "Rương thưởng Siêu Chăm Chỉ",
  subtitle: `Hoàn thành ít nhất ${DAILY_BONUS_REQUIRED}/${DAILY_QUESTS.length} nhiệm vụ ngày hôm nay`,
  target: DAILY_BONUS_REQUIRED,
  rewards: {
    items: [{ code: "seed_strawberry", qty: 1 }, { code: "pet_food_fish", qty: 1 }],
    gold: 30,
    exp: 40,
  },
};

function startOfVnToday(now = new Date()) {
  return new Date(`${vnDayKey(now)}T00:00:00+07:00`);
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

async function grantRewards(studentId, profile, rewards, catalogByCode) {
  const grantedItems = [];
  for (const r of rewards.items || []) {
    const cat = catalogByCode.get(r.code);
    if (!cat) continue;
    await FarmInventory.updateOne(
      { student: studentId, itemCode: cat.code },
      { $inc: { quantity: r.qty }, $setOnInsert: { category: cat.category } },
      { upsert: true }
    );
    grantedItems.push({ code: cat.code, name: cat.name, category: cat.category, iconKey: cat.iconKey, qty: r.qty });
  }
  const gold = Number(rewards.gold) || 0;
  const exp = Number(rewards.exp) || 0;
  if (gold > 0) profile.goldCoins = (profile.goldCoins || 0) + gold;
  const { leveledUp } = addExp(profile, exp);
  await profile.save();
  return { items: grantedItems, gold, exp, leveledUp, newLevel: profile.level };
}

// Ghi nhận thao tác chăm vườn trong ngày VN (gọi từ farmService / farmOrderService).
async function recordDailyFarmAction(studentId, field, delta = 1, now = new Date()) {
  const allowed = new Set(["planted", "watered", "fertilized", "harvested", "ordersCompleted"]);
  if (!allowed.has(field) || delta <= 0) return;

  const todayKey = vnDayKey(now);
  const profile = await FarmProfile.findOne({ student: studentId });
  if (!profile) return;

  if (profile.dailyActionDayKey !== todayKey) {
    profile.dailyActionDayKey = todayKey;
    profile.dailyStats = { planted: 0, watered: 0, fertilized: 0, harvested: 0, ordersCompleted: 0 };
  }
  profile.dailyStats = profile.dailyStats || { planted: 0, watered: 0, fertilized: 0, harvested: 0, ordersCompleted: 0 };
  profile.dailyStats[field] = (profile.dailyStats[field] || 0) + delta;
  await profile.save();
}

// Đồng bộ các ngày học thật của học sinh kể từ khi bắt đầu chu kỳ 30 ngày.
async function syncJourney30(studentId, now = new Date()) {
  const todayStart = startOfVnToday(now);
  let journey = await FarmJourney30.findOne({ student: studentId });
  if (!journey) {
    try {
      journey = await FarmJourney30.create({
        student: studentId,
        cycleNumber: 1,
        startedAt: todayStart,
        studyDayKeys: [],
        claimedDays: [],
      });
    } catch (err) {
      if (err.code === 11000) {
        journey = await FarmJourney30.findOne({ student: studentId });
      } else {
        throw err;
      }
    }
  }

  const since = journey.startedAt || todayStart;
  const [attempts, tests, reviewLogs] = await Promise.all([
    Attempt.find({ student: studentId, createdAt: { $gte: since } }).select("createdAt").lean(),
    TestAttempt.find({ student: studentId, createdAt: { $gte: since } }).select("createdAt").lean(),
    ReviewLog.find({ student: studentId, correct: true, createdAt: { $gte: since } }).select("createdAt").lean(),
  ]);

  const daySet = new Set(journey.studyDayKeys || []);
  for (const a of attempts) daySet.add(vnDayKey(a.createdAt));
  for (const t of tests) daySet.add(vnDayKey(t.createdAt));

  // Nhóm ReviewLog đúng theo ngày: >= 3 câu đúng trong ngày được tính là 1 ngày học thật
  const reviewCountByDay = new Map();
  for (const r of reviewLogs) {
    const k = vnDayKey(r.createdAt);
    reviewCountByDay.set(k, (reviewCountByDay.get(k) || 0) + 1);
  }
  for (const [k, cnt] of reviewCountByDay.entries()) {
    if (cnt >= 3) daySet.add(k);
  }

  const sortedDays = Array.from(daySet).sort();
  if (sortedDays.length !== (journey.studyDayKeys || []).length) {
    journey.studyDayKeys = sortedDays;
    await journey.save();
  }

  return journey;
}

async function computeTodayProgress(studentId, profile, now = new Date()) {
  const todayKey = vnDayKey(now);
  const todayStart = startOfVnToday(now);

  const [attemptsToday, testsToday, reviewCorrectToday] = await Promise.all([
    Attempt.countDocuments({ student: studentId, createdAt: { $gte: todayStart } }),
    TestAttempt.countDocuments({ student: studentId, createdAt: { $gte: todayStart } }),
    ReviewLog.countDocuments({ student: studentId, correct: true, createdAt: { $gte: todayStart } }),
  ]);

  const studyCount = attemptsToday + testsToday + Math.floor(reviewCorrectToday / 5);
  const stats = profile.dailyActionDayKey === todayKey ? (profile.dailyStats || {}) : {};
  const careCount = (stats.planted || 0) + (stats.watered || 0) + (stats.fertilized || 0);
  const harvestCount = stats.harvested || 0;
  const orderCount = stats.ordersCompleted || 0;
  const petCareCount = stats.petCare || 0;

  return {
    todayKey,
    studyCount,
    careCount,
    harvestCount,
    orderCount,
    petCareCount,
    progressByCode: {
      daily_study: studyCount,
      daily_care: careCount,
      daily_harvest: harvestCount,
      daily_order: orderCount,
      daily_pet_care: petCareCount,
    },
  };
}

function decorateRewards(rewards, catalogByCode) {
  return {
    gold: rewards.gold || 0,
    exp: rewards.exp || 0,
    items: (rewards.items || []).map((r) => {
      const cat = catalogByCode.get(r.code);
      return {
        code: r.code,
        qty: r.qty,
        name: cat?.name || r.code,
        category: cat?.category || "seed",
        iconKey: cat?.iconKey || "radish",
        rarity: cat?.rarity || "common",
      };
    }),
  };
}

// Lấy toàn bộ dữ liệu Nhiệm vụ Hàng ngày + Lộ trình Học tập 30 Ngày.
async function getQuests(studentId) {
  await farmService.getState(studentId);
  await ensureFarmCatalogSeeded();
  const now = new Date();
  const todayKey = vnDayKey(now);

  const [profile, catalog, journey, claims] = await Promise.all([
    FarmProfile.findOne({ student: studentId }),
    FarmCatalogItem.find({ isActive: true }).lean(),
    syncJourney30(studentId, now),
    FarmDailyQuestClaim.find({ student: studentId, dayKey: todayKey }).select("questCode").lean(),
  ]);

  const catalogByCode = new Map(catalog.map((c) => [c.code, c]));
  const claimedDailySet = new Set(claims.map((c) => c.questCode));
  const today = await computeTodayProgress(studentId, profile, now);

  const dailyQuests = DAILY_QUESTS.map((q) => {
    const raw = today.progressByCode[q.code] || 0;
    const progress = Math.min(q.target, raw);
    const completed = raw >= q.target;
    const claimed = claimedDailySet.has(q.code);
    return {
      code: q.code,
      title: q.title,
      subtitle: q.subtitle,
      target: q.target,
      progress,
      completed,
      claimed,
      canClaim: completed && !claimed,
      ctaLabel: q.ctaLabel || "",
      ctaLink: q.ctaLink || "",
      iconKey: q.iconKey,
      rewards: decorateRewards(q.rewards, catalogByCode),
    };
  });

  const completedDailyCount = dailyQuests.filter((q) => q.completed).length;
  const bonusClaimed = claimedDailySet.has(DAILY_BONUS_QUEST.code);
  const dailyBonus = {
    code: DAILY_BONUS_QUEST.code,
    title: DAILY_BONUS_QUEST.title,
    subtitle: DAILY_BONUS_QUEST.subtitle,
    target: DAILY_BONUS_QUEST.target,
    progress: Math.min(DAILY_BONUS_QUEST.target, completedDailyCount),
    completed: completedDailyCount >= DAILY_BONUS_QUEST.target,
    claimed: bonusClaimed,
    canClaim: completedDailyCount >= DAILY_BONUS_QUEST.target && !bonusClaimed,
    rewards: decorateRewards(DAILY_BONUS_QUEST.rewards, catalogByCode),
  };

  const completedStudyDays = Math.min(30, (journey.studyDayKeys || []).length);
  const claimedDaySet = new Set(journey.claimedDays || []);
  const todayStudied = (journey.studyDayKeys || []).includes(todayKey);

  const days = JOURNEY_30_PLAN.map((plan) => {
    const unlocked = plan.day <= completedStudyDays;
    const claimed = claimedDaySet.has(plan.day);
    return {
      day: plan.day,
      title: plan.title,
      milestone: Boolean(plan.milestone),
      unlocked,
      claimed,
      canClaim: unlocked && !claimed,
      rewards: decorateRewards({ items: plan.items, gold: plan.gold, exp: plan.exp }, catalogByCode),
    };
  });

  const claimableDaily = dailyQuests.filter((q) => q.canClaim).length + (dailyBonus.canClaim ? 1 : 0);
  const claimableJourney = days.filter((d) => d.canClaim).length;

  // Trợ lực Học tập (Nước tưới Tri thức): mỗi bài học hôm nay tặng 1 lượt rút ngắn thời gian cây lớn / chăm toàn bộ Pet
  const boostUsedToday = profile.dailyStudyBoostDayKey === todayKey ? (profile.dailyStudyBoostUsed || 0) : 0;
  const studyBoost = {
    earnedToday: today.studyCount,
    usedToday: boostUsedToday,
    available: Math.max(0, today.studyCount - boostUsedToday),
    gardenReducePct: 25,
    minReduceMinutes: 3,
    eggReduceMinutes: 5,
    petRestoreAmount: 25,
  };

  return {
    serverTime: now.toISOString(),
    dayKey: todayKey,
    todayStudied,
    studyBoost,
    dailyQuests,
    dailyBonus,
    journey30: {
      cycleNumber: journey.cycleNumber,
      completedDays: completedStudyDays,
      totalDays: 30,
      claimedCount: claimedDaySet.size,
      todayStudied,
      canStartNextCycle: claimedDaySet.size >= 30,
      days,
    },
    claimableDaily,
    claimableJourney,
    claimableCount: claimableDaily + claimableJourney,
  };
}

// Nhận thưởng 1 Nhiệm vụ Nông trại Hàng ngày (hoặc Rương thưởng đặc biệt ngày).
async function claimDailyQuest(studentId, questCode) {
  const code = String(questCode || "").trim();
  const isBonus = code === DAILY_BONUS_QUEST.code;
  const questDef = isBonus ? DAILY_BONUS_QUEST : DAILY_QUESTS.find((q) => q.code === code);
  if (!questDef) throw notFound("Không tìm thấy nhiệm vụ hàng ngày này");

  await farmService.getState(studentId);
  await ensureFarmCatalogSeeded();
  const now = new Date();
  const todayKey = vnDayKey(now);

  const [profile, catalog] = await Promise.all([
    FarmProfile.findOne({ student: studentId }),
    FarmCatalogItem.find({ isActive: true }).lean(),
  ]);
  const catalogByCode = new Map(catalog.map((c) => [c.code, c]));
  const today = await computeTodayProgress(studentId, profile, now);

  if (isBonus) {
    const doneCount = DAILY_QUESTS.filter((q) => (today.progressByCode[q.code] || 0) >= q.target).length;
    if (doneCount < DAILY_BONUS_REQUIRED) {
      throw badRequest(`Cần hoàn thành ít nhất ${DAILY_BONUS_REQUIRED}/${DAILY_QUESTS.length} nhiệm vụ ngày để mở rương thưởng!`);
    }
  } else {
    const progress = today.progressByCode[questDef.code] || 0;
    if (progress < questDef.target) {
      throw badRequest("Em chưa hoàn thành đủ mục tiêu của nhiệm vụ này hôm nay!");
    }
  }

  // Tạo bản ghi claim với unique index chống bấm đúp
  try {
    await FarmDailyQuestClaim.create({ student: studentId, dayKey: todayKey, questCode: code });
  } catch (err) {
    if (err.code === 11000) throw badRequest("Em đã nhận thưởng nhiệm vụ này hôm nay rồi!");
    throw err;
  }

  const granted = await grantRewards(studentId, profile, questDef.rewards, catalogByCode);
  const [state, quests] = await Promise.all([farmService.getState(studentId), getQuests(studentId)]);

  return {
    rewards: granted,
    leveledUp: granted.leveledUp,
    newLevel: granted.newLevel,
    message: `Nhận quà "${questDef.title}" thành công! (+${granted.gold} xu, +${granted.exp} EXP)`,
    state,
    quests,
  };
}

// Nhận thưởng 1 mốc ngày (1..30) của Chuỗi Nhiệm vụ Học tập 30 Ngày.
async function claimJourneyDay(studentId, dayParam) {
  const day = Math.floor(Number(dayParam) || 0);
  const plan = JOURNEY_BY_DAY.get(day);
  if (!plan) throw notFound("Mốc ngày không hợp lệ (chỉ từ Ngày 1 đến Ngày 30)");

  await farmService.getState(studentId);
  await ensureFarmCatalogSeeded();
  const now = new Date();

  const [profile, catalog, journey] = await Promise.all([
    FarmProfile.findOne({ student: studentId }),
    FarmCatalogItem.find({ isActive: true }).lean(),
    syncJourney30(studentId, now),
  ]);
  const catalogByCode = new Map(catalog.map((c) => [c.code, c]));

  const completedDays = (journey.studyDayKeys || []).length;
  if (day > completedDays) {
    throw badRequest(`Cần tích lũy đủ ${day} ngày học bài thật để mở khóa quà Ngày ${day} (hiện em có ${completedDays} ngày)!`);
  }

  // Đánh dấu đã nhận atomic (chống nhận trùng 2 lần)
  const locked = await FarmJourney30.findOneAndUpdate(
    { _id: journey._id, claimedDays: { $ne: day } },
    { $addToSet: { claimedDays: day } },
    { returnDocument: "after" }
  );
  if (!locked) {
    throw badRequest(`Em đã nhận quà Ngày ${day} rồi!`);
  }

  const granted = await grantRewards(
    studentId,
    profile,
    { items: plan.items, gold: plan.gold, exp: plan.exp },
    catalogByCode
  );
  const [state, quests] = await Promise.all([farmService.getState(studentId), getQuests(studentId)]);

  return {
    day,
    rewards: granted,
    leveledUp: granted.leveledUp,
    newLevel: granted.newLevel,
    message: `Đã nhận quà Ngày ${day} (${plan.title}) vào Kho Nông trại!`,
    state,
    quests,
  };
}

// Bắt đầu chu kỳ 30 ngày mới sau khi hoàn thành & nhận đủ 30/30 ngày.
async function startNextJourneyCycle(studentId) {
  const journey = await syncJourney30(studentId, new Date());
  if ((journey.claimedDays || []).length < 30) {
    throw badRequest("Hãy hoàn thành và nhận đủ 30/30 ngày học trước khi mở Chu kỳ 30 Ngày mới nhé!");
  }
  journey.cycleNumber = (journey.cycleNumber || 1) + 1;
  journey.startedAt = new Date();
  journey.studyDayKeys = [];
  journey.claimedDays = [];
  await journey.save();

  const quests = await getQuests(studentId);
  return {
    message: `Chúc mừng em bắt đầu Chu kỳ 30 Ngày học tập lần thứ ${journey.cycleNumber}!`,
    quests,
  };
}

// Dùng 1 lượt Trợ lực Học tập (kiếm được từ bài học thật hôm nay) để:
// - mode === "garden": rút ngắn 25% (tối thiểu 3 phút) thời gian lớn của TOÀN BỘ cây đang trồng + 5 phút cho trứng Pet đang ấp
// - mode === "pet": hồi +25 Độ no, +25 Vui vẻ, +25 Năng lượng cho TOÀN BỘ Thú cưng + rút ngắn 5 phút cho trứng Pet đang ấp
async function applyStudyBoost(studentId, { mode = "garden" } = {}) {
  const act = mode === "pet" ? "pet" : "garden";
  await farmService.getState(studentId);
  const now = new Date();
  const todayKey = vnDayKey(now);

  const profile = await FarmProfile.findOne({ student: studentId });
  if (profile.dailyStudyBoostDayKey !== todayKey) {
    profile.dailyStudyBoostDayKey = todayKey;
    profile.dailyStudyBoostUsed = 0;
    await profile.save();
  }

  const today = await computeTodayProgress(studentId, profile, now);
  if (today.studyCount <= (profile.dailyStudyBoostUsed || 0)) {
    throw badRequest("Em chưa có lượt Trợ lực Học tập! Hãy làm thêm 1 bài Luyện tập hoặc Kiểm tra hôm nay để nhận ngay nhé.");
  }

  // Trừ 1 lượt trợ lực atomic chống bấm đúp
  const locked = await FarmProfile.findOneAndUpdate(
    {
      student: studentId,
      dailyStudyBoostDayKey: todayKey,
      dailyStudyBoostUsed: { $lt: today.studyCount },
    },
    { $inc: { dailyStudyBoostUsed: 1 } },
    { returnDocument: "after" }
  );
  if (!locked) {
    throw badRequest("Em đã dùng hết lượt Trợ lực Học tập hôm nay rồi!");
  }

  let boostedPlots = 0;
  let boostedPets = 0;
  let boostedEggs = 0;

  if (act === "garden") {
    const plots = await FarmPlot.find({ student: studentId, status: "growing" });
    for (const p of plots) {
      const remainMs = Math.max(0, new Date(p.readyAt).getTime() - now.getTime());
      const cutMs = Math.max(3 * 60_000, Math.round(remainMs * 0.25));
      const nextReadyMs = Math.max(now.getTime(), new Date(p.readyAt).getTime() - cutMs);
      p.readyAt = new Date(nextReadyMs);
      if (nextReadyMs <= now.getTime()) p.status = "ready";
      await p.save();
      boostedPlots += 1;
    }
    const eggs = await FarmPet.find({ student: studentId, stage: "egg" });
    for (const egg of eggs) {
      const nextHatchMs = Math.max(now.getTime(), new Date(egg.hatchAt).getTime() - 5 * 60_000);
      egg.hatchAt = new Date(nextHatchMs);
      if (nextHatchMs <= now.getTime()) {
        egg.stage = "adult";
        egg.hunger = 85;
        egg.happiness = 85;
        egg.energy = 85;
        egg.lastCareAt = now;
      }
      await egg.save();
      boostedEggs += 1;
    }
  } else {
    const pets = await FarmPet.find({ student: studentId });
    for (const pet of pets) {
      if (pet.stage === "egg") {
        const nextHatchMs = Math.max(now.getTime(), new Date(pet.hatchAt).getTime() - 5 * 60_000);
        pet.hatchAt = new Date(nextHatchMs);
        if (nextHatchMs <= now.getTime()) {
          pet.stage = "adult";
          pet.hunger = 85;
          pet.happiness = 85;
          pet.energy = 85;
        }
        pet.lastCareAt = now;
        await pet.save();
        boostedEggs += 1;
      } else {
        pet.hunger = Math.min(100, (pet.hunger ?? 0) + 25);
        pet.happiness = Math.min(100, (pet.happiness ?? 0) + 25);
        pet.energy = Math.min(100, (pet.energy ?? 0) + 25);
        pet.lastCareAt = now;
        await pet.save();
        boostedPets += 1;
      }
    }
  }

  const farmPetService = require("./farmPetService");
  const [state, quests, petsState] = await Promise.all([
    farmService.getState(studentId),
    getQuests(studentId),
    farmPetService.getPetsState(studentId),
  ]);

  const msg =
    act === "garden"
      ? `⚡ Nước tưới Tri thức: đã tăng tốc ${boostedPlots} chậu cây (-25%/≥3p)${boostedEggs ? ` & ủ ấm ${boostedEggs} trứng Pet` : ""}!`
      : `🐾 Năng lượng Tri thức: đã chăm ${boostedPets} thú cưng (+25% cả 3 chỉ số)${boostedEggs ? ` & ủ ấm ${boostedEggs} trứng` : ""}!`;

  return {
    mode: act,
    boostedPlots,
    boostedPets,
    boostedEggs,
    message: msg,
    state,
    quests,
    petsState,
  };
}

module.exports = {
  JOURNEY_30_PLAN,
  DAILY_QUESTS,
  DAILY_BONUS_QUEST,
  DAILY_BONUS_REQUIRED,
  recordDailyFarmAction,
  getQuests,
  claimDailyQuest,
  claimJourneyDay,
  startNextJourneyCycle,
  applyStudyBoost,
};
