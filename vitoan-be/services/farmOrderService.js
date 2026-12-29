// ============================================================================
// ĐƠN HÀNG NÔNG TRẠI (NPC & BẠN BÈ) + QUY ĐỔI 10 XU VÀNG = 1 ĐIỂM THƯỞNG
// - Đơn NPC: luôn duy trì 4 khách hàng phù hợp cấp nông trại của học sinh.
// - Đơn Bạn bè: đặt mua nông sản từ bạn bè (ký quỹ xu vàng trước, hủy hoàn xu).
// - Quy đổi 10 xu = 1 điểm thưởng học tập có hạn mức ngày gắn với bài học hôm nay
//   để chống cày game bỏ học (5 điểm gốc + 5 điểm mỗi bài học, trần 25 điểm/ngày).
// ============================================================================
const mongoose = require("mongoose");
const User = require("../models/User");
const Attempt = require("../models/Attempt");
const TestAttempt = require("../models/TestAttempt");
const ReviewLog = require("../models/ReviewLog");
const Friendship = require("../models/Friendship");
const FarmProfile = require("../models/FarmProfile");
const FarmInventory = require("../models/FarmInventory");
const FarmOrder = require("../models/FarmOrder");
const FarmConfig = require("../models/FarmConfig");
const farmService = require("./farmService");
const { ensureFarmCatalogSeeded } = require("./farm/farmCatalogSeed");
const { getActivePetBuffs } = require("./farm/petBuffs");
const FarmCatalogItem = require("../models/FarmCatalogItem");
const { badRequest, forbidden, notFound } = require("../utils/httpError");
const { notify } = require("../utils/notify");
const { vnDayKey } = require("../utils/vnDate");

const GOLD_PER_POINT = 10;
const BASE_DAILY_CONVERT_LIMIT = 5; // mặc định đổi tối đa 5 điểm/ngày (50 xu)
const BONUS_LIMIT_PER_STUDY = 5; // mỗi bài luyện tập / kiểm tra / 5 câu ôn sai mở thêm +5 điểm
const MAX_DAILY_CONVERT_LIMIT = 25; // trần tối đa 25 điểm/ngày (250 xu)

const NPC_ORDER_SLOTS = 4;
const MAX_OPEN_FRIEND_ORDERS = 3;
const NPC_TTL_MS = 6 * 60 * 60 * 1000;
const FRIEND_TTL_MS = 24 * 60 * 60 * 1000;

const NPC_CUSTOMERS = [
  { key: "teacher_lan", name: "Cô giáo Lan", title: "Giáo viên chủ nhiệm", greeting: "Cô cần chút nông sản tươi cho góc thiên nhiên lớp mình!" },
  { key: "kid_bi", name: "Bé Bi", title: "Bạn nhỏ thích trái cây", greeting: "Cho tớ mua vài món ngon để làm tiệc sinh nhật nhé!" },
  { key: "mom_mai", name: "Cô Mai", title: "Chủ tiệm hoa mây", greeting: "Cửa hàng cô đang cần gấp hoa tươi, trả xu rất hậu hĩnh!" },
  { key: "chef_nam", name: "Chú Bếp Nam", title: "Đầu bếp trường học", greeting: "Bếp ăn bán trú cần nguyên liệu sạch từ vườn của em!" },
];

const NPC_BY_KEY = new Map(NPC_CUSTOMERS.map((n) => [n.key, n]));

function startOfVnToday(now = new Date()) {
  const vnStr = vnDayKey(now); // YYYY-MM-DD (UTC+7)
  return new Date(`${vnStr}T00:00:00+07:00`);
}

function bumpDailyOrderStat(profile, now = new Date()) {
  const todayKey = vnDayKey(now);
  if (profile.dailyActionDayKey !== todayKey) {
    profile.dailyActionDayKey = todayKey;
    profile.dailyStats = { planted: 0, watered: 0, fertilized: 0, harvested: 0, ordersCompleted: 0 };
  }
  if (!profile.dailyStats) {
    profile.dailyStats = { planted: 0, watered: 0, fertilized: 0, harvested: 0, ordersCompleted: 0 };
  }
  profile.dailyStats.ordersCompleted = (profile.dailyStats.ordersCompleted || 0) + 1;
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

async function loadCatalog() {
  await ensureFarmCatalogSeeded();
  const items = await FarmCatalogItem.find({ isActive: true }).lean();
  const byCode = new Map(items.map((it) => [it.code, it]));
  const crops = items.filter((it) => it.category === "crop");
  return { items, byCode, crops };
}

async function addInventory(studentId, itemCode, category, qty) {
  await FarmInventory.updateOne(
    { student: studentId, itemCode },
    { $inc: { quantity: qty }, $setOnInsert: { category } },
    { upsert: true }
  );
}

// Trừ nhiều loại nông sản một cách an toàn (nếu món sau thiếu sẽ tự hoàn lại món trước).
async function consumeCropsAtomically(studentId, orderItems) {
  const consumed = [];
  try {
    for (const row of orderItems) {
      const updated = await FarmInventory.findOneAndUpdate(
        { student: studentId, itemCode: row.cropCode, quantity: { $gte: row.quantity } },
        { $inc: { quantity: -row.quantity } },
        { returnDocument: "after" }
      );
      if (!updated) {
        throw badRequest("Trong kho chưa đủ nông sản để giao đơn hàng này!");
      }
      consumed.push(row);
    }
  } catch (err) {
    for (const done of consumed) {
      await FarmInventory.updateOne({ student: studentId, itemCode: done.cropCode }, { $inc: { quantity: done.quantity } });
    }
    throw err;
  }
}

function buildRandomNpcOrderDoc(studentId, level, npcKey, eligibleCrops, now) {
  const pool = eligibleCrops.length ? eligibleCrops : [{ code: "crop_radish", sellGold: 6, unlockLevel: 1 }];
  const itemCount = pool.length >= 2 && Math.random() < 0.55 ? 2 : 1;
  const shuffled = [...pool].sort(() => Math.random() - 0.5);
  const picked = shuffled.slice(0, itemCount);

  let baseGold = 0;
  const items = picked.map((crop) => {
    const maxQty = level <= 2 ? 3 : level <= 5 ? 5 : 6;
    const quantity = 1 + Math.floor(Math.random() * maxQty);
    baseGold += (Number(crop.sellGold) || 6) * quantity;
    return { cropCode: crop.code, quantity };
  });

  // Giá NPC có thưởng nhẹ +15% so với giá tham khảo + EXP hấp dẫn
  const rewardGold = Math.max(8, Math.round(baseGold * 1.15));
  const rewardExp = Math.max(15, Math.round(baseGold * 0.75) + items.length * 8);

  return {
    kind: "npc",
    owner: studentId,
    npcKey,
    items,
    rewardGold,
    rewardExp,
    status: "open",
    expiresAt: new Date(now.getTime() + NPC_TTL_MS),
  };
}

async function ensureNpcOrders(studentId, profile, crops, now = new Date()) {
  // Đánh dấu đơn NPC hết hạn
  await FarmOrder.updateMany(
    { kind: "npc", owner: studentId, status: "open", expiresAt: { $lte: now } },
    { $set: { status: "expired" } }
  );

  let openOrders = await FarmOrder.find({ kind: "npc", owner: studentId, status: "open" })
    .sort({ createdAt: 1 })
    .lean();

  if (openOrders.length < NPC_ORDER_SLOTS) {
    const eligible = crops.filter((c) => (c.unlockLevel || 1) <= (profile.level || 1));
    const usedKeys = new Set(openOrders.map((o) => o.npcKey));
    const freeNpcs = NPC_CUSTOMERS.map((n) => n.key).filter((k) => !usedKeys.has(k));
    const toCreate = [];

    while (openOrders.length + toCreate.length < NPC_ORDER_SLOTS) {
      const npcKey = freeNpcs.shift() || NPC_CUSTOMERS[(openOrders.length + toCreate.length) % NPC_CUSTOMERS.length].key;
      toCreate.push(buildRandomNpcOrderDoc(studentId, profile.level || 1, npcKey, eligible, now));
    }

    if (toCreate.length) {
      const created = await FarmOrder.insertMany(toCreate);
      openOrders = [...openOrders, ...created.map((d) => d.toObject())];
    }
  }

  return openOrders;
}

// Tính trạng thái hạn mức quy đổi 10 Xu vàng = 1 Điểm thưởng theo số bài học hôm nay (đồng bộ cấu hình Admin).
async function getExchangeStatus(studentId, now = new Date()) {
  const [state, cfg] = await Promise.all([
    farmService.getState(studentId),
    FarmConfig.findOne({ key: "default" }).lean(),
  ]);
  const rateGold = cfg?.goldPerPoint ?? GOLD_PER_POINT;
  const baseLim = cfg?.baseDailyConvertLimit ?? BASE_DAILY_CONVERT_LIMIT;
  const bonusPer = cfg?.bonusLimitPerStudy ?? BONUS_LIMIT_PER_STUDY;
  const maxLim = cfg?.maxDailyConvertLimit ?? MAX_DAILY_CONVERT_LIMIT;

  const profile = await FarmProfile.findOne({ student: studentId });
  const todayKey = vnDayKey(now);
  const dayStart = startOfVnToday(now);

  if (profile.dailyConvertDayKey !== todayKey) {
    profile.dailyConvertDayKey = todayKey;
    profile.dailyConvertedPoints = 0;
    await profile.save();
  }

  const [attemptsToday, testsToday, reviewCorrectToday] = await Promise.all([
    Attempt.countDocuments({ student: studentId, createdAt: { $gte: dayStart } }),
    TestAttempt.countDocuments({ student: studentId, createdAt: { $gte: dayStart } }),
    ReviewLog.countDocuments({ student: studentId, correct: true, createdAt: { $gte: dayStart } }),
  ]);

  const studySessionsToday = attemptsToday + testsToday + Math.floor(reviewCorrectToday / 5);
  const dailyLimit = Math.min(maxLim, baseLim + studySessionsToday * bonusPer);
  const convertedToday = profile.dailyConvertedPoints || 0;
  const remainingToday = Math.max(0, dailyLimit - convertedToday);
  const affordableByGold = Math.floor((profile.goldCoins || 0) / rateGold);
  const maxConvertibleNow = Math.min(remainingToday, affordableByGold);

  return {
    goldCoins: profile.goldCoins || 0,
    userPoints: state.userPoints,
    rateGoldPerPoint: rateGold,
    baseDailyLimit: baseLim,
    bonusPerStudy: bonusPer,
    maxDailyLimit: maxLim,
    studySessionsToday,
    dailyLimit,
    convertedToday,
    remainingToday,
    maxConvertibleNow,
  };
}

// Lấy toàn bộ dữ liệu Quầy Đơn hàng: Đơn NPC, Đơn Bạn bè (để giao giúp), Đơn của mình (để theo dõi/hủy) & Quầy đổi Xu.
async function listOrders(studentId) {
  await farmService.getState(studentId); // đảm bảo đã khởi tạo profile & catalog
  const profile = await FarmProfile.findOne({ student: studentId });
  const { byCode, crops } = await loadCatalog();
  const now = new Date();

  // Tự động hủy & hoàn xu cho các đơn bạn bè đã quá hạn 24h
  const expiredFriendOrders = await FarmOrder.find({
    kind: "friend",
    status: "open",
    expiresAt: { $lte: now },
  }).lean();
  for (const exp of expiredFriendOrders) {
    const updated = await FarmOrder.findOneAndUpdate(
      { _id: exp._id, status: "open" },
      { $set: { status: "expired" } }
    );
    if (updated) {
      await FarmProfile.updateOne({ student: exp.owner }, { $inc: { goldCoins: exp.rewardGold } });
    }
  }

  const [npcOrdersRaw, friendships, myFriendOrdersRaw, exchange] = await Promise.all([
    ensureNpcOrders(studentId, profile, crops, now),
    Friendship.find({
      status: "accepted",
      $or: [{ requester: studentId }, { recipient: studentId }],
    })
      .select("requester recipient")
      .lean(),
    FarmOrder.find({ kind: "friend", owner: studentId, status: "open" }).sort({ createdAt: -1 }).lean(),
    getExchangeStatus(studentId, now),
  ]);

  const friendIds = friendships.map((f) =>
    String(f.requester) === String(studentId) ? f.recipient : f.requester
  );

  const friendOrdersRaw = friendIds.length
    ? await FarmOrder.find({
        kind: "friend",
        owner: { $in: friendIds },
        status: "open",
        expiresAt: { $gt: now },
      })
        .sort({ createdAt: -1 })
        .limit(20)
        .populate({
          path: "owner",
          select: "fullName avatarUrl equippedFrame grade",
          populate: { path: "grade", select: "name" },
        })
        .lean()
    : [];

  const decorate = (order) => ({
    id: String(order._id),
    kind: order.kind,
    npc: order.kind === "npc" ? NPC_BY_KEY.get(order.npcKey) || NPC_CUSTOMERS[0] : null,
    buyer:
      order.kind === "friend" && order.owner && typeof order.owner === "object"
        ? {
            id: String(order.owner._id),
            fullName: order.owner.fullName,
            avatarUrl: order.owner.avatarUrl || "",
            equippedFrame: order.owner.equippedFrame || "",
            gradeName: order.owner.grade?.name || "",
          }
        : null,
    items: (order.items || []).map((it) => {
      const cat = byCode.get(it.cropCode);
      return {
        cropCode: it.cropCode,
        quantity: it.quantity,
        name: cat?.name || it.cropCode,
        iconKey: cat?.iconKey || "radish",
      };
    }),
    rewardGold: order.rewardGold,
    rewardExp: order.rewardExp,
    status: order.status,
    expiresAt: order.expiresAt,
    createdAt: order.createdAt,
  });

  return {
    npcOrders: npcOrdersRaw.map(decorate),
    friendOrders: friendOrdersRaw.map(decorate),
    myFriendOrders: myFriendOrdersRaw.map(decorate),
    exchange,
  };
}

// Giao hàng hoàn thành 1 đơn NPC hoặc đơn của Bạn bè.
async function fulfillOrder(studentId, orderId) {
  if (!mongoose.isValidObjectId(orderId)) throw badRequest("Mã đơn hàng không hợp lệ");
  await farmService.getState(studentId);
  const { byCode } = await loadCatalog();

  const order = await FarmOrder.findById(orderId);
  if (!order || order.status !== "open") throw notFound("Đơn hàng này đã được giao hoặc không còn mở");
  if (new Date(order.expiresAt).getTime() <= Date.now()) {
    throw badRequest("Đơn hàng này đã hết hạn rồi!");
  }

  if (order.kind === "npc") {
    if (String(order.owner) !== String(studentId)) throw forbidden("Đơn hàng này không thuộc về em");
    await consumeCropsAtomically(studentId, order.items);

    const locked = await FarmOrder.findOneAndUpdate(
      { _id: order._id, status: "open" },
      { $set: { status: "completed", fulfilledBy: studentId } },
      { returnDocument: "after" }
    );
    if (!locked) {
      for (const row of order.items) await addInventory(studentId, row.cropCode, "crop", row.quantity);
      throw badRequest("Đơn hàng này vừa được xử lý xong!");
    }

    const [profile, petBuffs] = await Promise.all([
      FarmProfile.findOne({ student: studentId }),
      getActivePetBuffs(studentId),
    ]);
    const petGoldBonus = petBuffs.orderGoldBonusPct > 0 ? Math.max(1, Math.round((order.rewardGold * petBuffs.orderGoldBonusPct) / 100)) : 0;
    const totalGold = order.rewardGold + petGoldBonus;
    const totalExp = Math.round(order.rewardExp * (1 + (petBuffs.expBonusPct || 0) / 100));

    profile.goldCoins = (profile.goldCoins || 0) + totalGold;
    profile.stats.totalOrdersCompleted = (profile.stats.totalOrdersCompleted || 0) + 1;
    bumpDailyOrderStat(profile);
    const { leveledUp } = addExp(profile, totalExp);
    await profile.save();

    const [state, orders] = await Promise.all([farmService.getState(studentId), listOrders(studentId)]);
    return {
      rewardGold: totalGold,
      petGoldBonus,
      rewardExp: totalExp,
      leveledUp,
      newLevel: profile.level,
      message: `Giao đơn thành công! +${totalGold} xu vàng${petGoldBonus ? ` (gồm +${petGoldBonus} xu buff Pet)` : ""}, +${totalExp} EXP${leveledUp ? ` · Lên Cấp ${profile.level}!` : ""}`,
      state,
      orders,
    };
  }

  // Đơn của Bạn bè
  if (String(order.owner) === String(studentId)) {
    throw badRequest("Em không thể tự giao đơn hàng do chính mình đăng!");
  }
  const pairKey = Friendship.makePairKey(studentId, order.owner);
  const rel = await Friendship.findOne({ pairKey, status: "accepted" }).select("_id").lean();
  if (!rel) throw forbidden("Chỉ bạn bè mới có thể giao đơn hàng này giúp nhau!");

  // Khóa đơn hàng trước khi trừ kho để tránh 2 bạn giao trùng 1 đơn
  const locked = await FarmOrder.findOneAndUpdate(
    { _id: order._id, status: "open" },
    { $set: { status: "completed", fulfilledBy: studentId } },
    { returnDocument: "after" }
  );
  if (!locked) throw badRequest("Một bạn khác vừa giao đơn hàng này trước rồi!");

  try {
    await consumeCropsAtomically(studentId, order.items);
  } catch (err) {
    await FarmOrder.updateOne({ _id: order._id }, { $set: { status: "open", fulfilledBy: null } });
    throw err;
  }

  // Giao nông sản vào kho người đặt mua + cộng xu & EXP cho người giao
  for (const row of order.items) {
    await addInventory(order.owner, row.cropCode, "crop", row.quantity);
  }

  const [sellerUser, sellerProfile, petBuffs] = await Promise.all([
    User.findById(studentId).select("fullName").lean(),
    FarmProfile.findOne({ student: studentId }),
    getActivePetBuffs(studentId),
  ]);
  const petGoldBonus = petBuffs.orderGoldBonusPct > 0 ? Math.max(1, Math.round((order.rewardGold * petBuffs.orderGoldBonusPct) / 100)) : 0;
  const totalGold = order.rewardGold + petGoldBonus;
  const totalExp = Math.round(order.rewardExp * (1 + (petBuffs.expBonusPct || 0) / 100));

  sellerProfile.goldCoins = (sellerProfile.goldCoins || 0) + totalGold;
  sellerProfile.stats.totalOrdersCompleted = (sellerProfile.stats.totalOrdersCompleted || 0) + 1;
  sellerProfile.stats.totalFriendHelps = (sellerProfile.stats.totalFriendHelps || 0) + 1;
  bumpDailyOrderStat(sellerProfile);
  const { leveledUp } = addExp(sellerProfile, totalExp);
  await sellerProfile.save();

  const summaryText = order.items
    .map((it) => `${it.quantity} ${byCode.get(it.cropCode)?.name || it.cropCode}`)
    .join(", ");
  notify(order.owner, {
    type: "farm_order_fulfilled",
    icon: "party",
    title: `${sellerUser?.fullName || "Bạn học"} đã giao đơn Nông trại!`,
    body: `Em vừa nhận ${summaryText} vào Kho Nông trại của mình.`,
    link: "/nong-trai",
    meta: { kind: "farm-order", orderId: String(order._id) },
  }).catch(() => {});

  const [state, orders] = await Promise.all([farmService.getState(studentId), listOrders(studentId)]);
  return {
    rewardGold: totalGold,
    petGoldBonus,
    rewardExp: totalExp,
    leveledUp,
    newLevel: sellerProfile.level,
    message: `Đã giao giúp bạn! +${totalGold} xu vàng${petGoldBonus ? ` (+${petGoldBonus} buff Pet)` : ""}, +${totalExp} EXP`,
    state,
    orders,
  };
}

// Đổi 1 đơn NPC sang khách hàng mới.
async function skipNpcOrder(studentId, orderId) {
  if (!mongoose.isValidObjectId(orderId)) throw badRequest("Mã đơn hàng không hợp lệ");
  const updated = await FarmOrder.findOneAndUpdate(
    { _id: orderId, kind: "npc", owner: studentId, status: "open" },
    { $set: { status: "cancelled" } }
  );
  if (!updated) throw notFound("Không tìm thấy đơn NPC đang mở này");
  const orders = await listOrders(studentId);
  return { message: "Đã mời vị khách mới ghé quầy!", orders };
}

// Học sinh đăng đơn đặt mua nông sản từ bạn bè (ký quỹ Xu vàng trước).
async function createFriendOrder(studentId, { cropCode, quantity = 1 } = {}) {
  const qty = Math.floor(Number(quantity) || 0);
  if (qty < 1 || qty > 20) throw badRequest("Số lượng đặt mua hợp lệ từ 1 đến 20");

  await farmService.getState(studentId);
  const { byCode } = await loadCatalog();
  const crop = byCode.get(String(cropCode || "").trim());
  if (!crop || crop.category !== "crop") throw notFound("Loại nông sản không hợp lệ");

  const openCount = await FarmOrder.countDocuments({ kind: "friend", owner: studentId, status: "open" });
  if (openCount >= MAX_OPEN_FRIEND_ORDERS) {
    throw badRequest(`Mỗi lần chỉ đăng tối đa ${MAX_OPEN_FRIEND_ORDERS} đơn đặt mua từ bạn bè`);
  }

  const rewardGold = Math.max(5, Math.round((Number(crop.sellGold) || 6) * qty * 1.1));
  const rewardExp = Math.max(12, qty * 6);

  // Ký quỹ trừ xu vàng trước (atomic)
  const updatedProfile = await FarmProfile.findOneAndUpdate(
    { student: studentId, goldCoins: { $gte: rewardGold } },
    { $inc: { goldCoins: -rewardGold } },
    { returnDocument: "after" }
  );
  if (!updatedProfile) {
    throw badRequest(`Cần ${rewardGold} xu vàng để đặt mua ${qty} ${crop.name}`);
  }

  await FarmOrder.create({
    kind: "friend",
    owner: studentId,
    items: [{ cropCode: crop.code, quantity: qty }],
    rewardGold,
    rewardExp,
    status: "open",
    expiresAt: new Date(Date.now() + FRIEND_TTL_MS),
  });

  const [state, orders] = await Promise.all([farmService.getState(studentId), listOrders(studentId)]);
  return {
    message: `Đã đăng đơn mua ${qty} ${crop.name} (ký quỹ ${rewardGold} xu vàng)`,
    state,
    orders,
  };
}

// Hủy đơn đặt mua bạn bè của chính mình → hoàn lại 100% Xu vàng đã ký quỹ.
async function cancelFriendOrder(studentId, orderId) {
  if (!mongoose.isValidObjectId(orderId)) throw badRequest("Mã đơn hàng không hợp lệ");
  const cancelled = await FarmOrder.findOneAndUpdate(
    { _id: orderId, kind: "friend", owner: studentId, status: "open" },
    { $set: { status: "cancelled" } },
    { returnDocument: "after" }
  );
  if (!cancelled) throw notFound("Đơn hàng này không còn mở để hủy");

  await FarmProfile.updateOne({ student: studentId }, { $inc: { goldCoins: cancelled.rewardGold } });

  const [state, orders] = await Promise.all([farmService.getState(studentId), listOrders(studentId)]);
  return {
    message: `Đã hủy đơn và hoàn lại ${cancelled.rewardGold} xu vàng!`,
    state,
    orders,
  };
}

// Quy đổi 10 Xu vàng = 1 Điểm thưởng học tập (kiểm tra chặt hạn mức ngày gắn việc học).
async function exchangeGoldToPoints(studentId, { points = 1 } = {}) {
  const pts = Math.floor(Number(points) || 0);
  if (pts < 1 || pts > MAX_DAILY_CONVERT_LIMIT) {
    throw badRequest("Số điểm quy đổi không hợp lệ");
  }

  const now = new Date();
  const status = await getExchangeStatus(studentId, now);
  if (pts < 1 || pts > status.maxDailyLimit) {
    throw badRequest("Số điểm quy đổi không hợp lệ");
  }
  if (pts > status.remainingToday) {
    throw badRequest(
      status.remainingToday === 0
        ? `Em đã đạt hạn mức đổi ${status.dailyLimit} điểm hôm nay! Hãy làm thêm bài luyện tập hoặc kiểm tra để mở thêm hạn mức nhé.`
        : `Hôm nay em chỉ còn đổi được tối đa ${status.remainingToday} điểm thưởng nữa.`
    );
  }

  const costGold = pts * (status.rateGoldPerPoint || GOLD_PER_POINT);
  const todayKey = vnDayKey(now);

  // Trừ xu & cộng bộ đếm ngày atomic (chống bấm liên tiếp vượt hạn mức)
  const updatedProfile = await FarmProfile.findOneAndUpdate(
    {
      student: studentId,
      goldCoins: { $gte: costGold },
      dailyConvertDayKey: todayKey,
      dailyConvertedPoints: { $lte: status.dailyLimit - pts },
    },
    { $inc: { goldCoins: -costGold, dailyConvertedPoints: pts } },
    { returnDocument: "after" }
  );
  if (!updatedProfile) {
    throw badRequest(`Cần ${costGold} xu vàng (hoặc đã chạm hạn mức đổi hôm nay)!`);
  }

  await User.updateOne({ _id: studentId }, { $inc: { points: pts } });

  const [state, exchange] = await Promise.all([farmService.getState(studentId), getExchangeStatus(studentId, now)]);
  return {
    convertedPoints: pts,
    spentGold: costGold,
    message: `Đã đổi ${costGold} xu vàng thành +${pts} điểm thưởng học tập!`,
    exchange,
    state,
  };
}

module.exports = {
  GOLD_PER_POINT,
  BASE_DAILY_CONVERT_LIMIT,
  BONUS_LIMIT_PER_STUDY,
  MAX_DAILY_CONVERT_LIMIT,
  NPC_CUSTOMERS,
  getExchangeStatus,
  listOrders,
  fulfillOrder,
  skipNpcOrder,
  createFriendOrder,
  cancelFriendOrder,
  exchangeGoldToPoints,
};
