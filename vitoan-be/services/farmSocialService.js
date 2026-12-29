// ============================================================================
// TƯƠNG TÁC CỘNG ĐỒNG NÔNG TRẠI (GIAI ĐOẠN 5):
// - Thăm vườn bạn bè (lớp 1-5), xem cây & Pet của bạn
// - Tưới nước / Bắt sâu hộ miễn phí cho bạn (+5 xu vàng + 8 EXP, tối đa 5 bạn/ngày) + gửi thông báo
// - Khoe Nông trại / Pet lên Bảng tin Cộng đồng 1 chạm
// ============================================================================
const mongoose = require("mongoose");
const Friendship = require("../models/Friendship");
const User = require("../models/User");
const FarmProfile = require("../models/FarmProfile");
const FarmPlot = require("../models/FarmPlot");
const FarmPet = require("../models/FarmPet");
const FarmConfig = require("../models/FarmConfig");
const farmService = require("./farmService");
const farmPetService = require("./farmPetService");
const postService = require("./postService");
const { badRequest, forbidden, notFound } = require("../utils/httpError");
const { notify } = require("../utils/notify");
const { vnDayKey } = require("../utils/vnDate");

async function getConfig() {
  let cfg = await FarmConfig.findOne({ key: "default" }).lean();
  if (!cfg) {
    cfg = {
      friendHelpDailyLimit: 5,
      friendHelpGoldReward: 5,
    };
  }
  return cfg;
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

// Danh sách bạn bè kèm tóm tắt nông trại (số chậu đang cần tưới/diệt sâu hộ).
async function listFriendsGardens(studentId) {
  await farmService.getState(studentId);
  const now = new Date();
  const todayKey = vnDayKey(now);
  const [myProfile, cfg, friendships] = await Promise.all([
    FarmProfile.findOne({ student: studentId }).lean(),
    getConfig(),
    Friendship.find({
      status: "accepted",
      $or: [{ requester: studentId }, { recipient: studentId }],
    })
      .select("requester recipient")
      .lean(),
  ]);

  const helpedSet = new Set(
    myProfile?.dailyFriendHelpDayKey === todayKey ? myProfile.dailyHelpedFriends || [] : []
  );
  const dailyLimit = cfg.friendHelpDailyLimit || 5;
  const remainingHelpsToday = Math.max(0, dailyLimit - helpedSet.size);

  const friendIds = friendships.map((f) =>
    String(f.requester) === String(studentId) ? f.recipient : f.requester
  );
  if (!friendIds.length) {
    return { friends: [], helpedTodayCount: helpedSet.size, dailyLimit, remainingHelpsToday };
  }

  const [users, profiles, plots, pets] = await Promise.all([
    User.find({ _id: { $in: friendIds }, isActive: true })
      .select("fullName avatarUrl equippedFrame grade")
      .populate("grade", "name")
      .lean(),
    FarmProfile.find({ student: { $in: friendIds } }).lean(),
    FarmPlot.find({ student: { $in: friendIds } }).lean(),
    FarmPet.find({ student: { $in: friendIds }, stage: "adult" }).select("student speciesCode").lean(),
  ]);

  const profMap = new Map(profiles.map((p) => [String(p.student), p]));
  const plotsByFriend = new Map();
  for (const pl of plots) {
    const k = String(pl.student);
    if (!plotsByFriend.has(k)) plotsByFriend.set(k, []);
    plotsByFriend.get(k).push(pl);
  }
  const petsByFriend = new Map();
  for (const pt of pets) {
    const k = String(pt.student);
    petsByFriend.set(k, (petsByFriend.get(k) || 0) + 1);
  }

  const friends = users.map((u) => {
    const id = String(u._id);
    const prof = profMap.get(id);
    const fPlots = plotsByFriend.get(id) || [];
    const needWaterCount = fPlots.filter(
      (p) => p.status === "growing" && !p.wateredAt && p.readyAt && new Date(p.readyAt).getTime() > now.getTime()
    ).length;
    const pestCount = fPlots.filter((p) => p.hasPest).length;
    return {
      id,
      fullName: u.fullName,
      avatarUrl: u.avatarUrl || "",
      equippedFrame: u.equippedFrame || "",
      gradeName: u.grade?.name || "",
      level: prof?.level || 1,
      unlockedSlots: prof?.unlockedSlots || 5,
      petsCount: petsByFriend.get(id) || 0,
      needWaterCount,
      pestCount,
      helpableCount: needWaterCount + pestCount,
      helpedToday: helpedSet.has(id),
    };
  });

  // Ưu tiên bạn đang có cây cần giúp đỡ lên đầu
  friends.sort((a, b) => b.helpableCount - a.helpableCount || b.level - a.level);

  return {
    friends,
    helpedTodayCount: helpedSet.size,
    dailyLimit,
    remainingHelpsToday,
  };
}

// Vào thăm chi tiết khu vườn & thú cưng của một người bạn.
async function visitFriendGarden(studentId, friendId) {
  if (!mongoose.isValidObjectId(friendId)) throw badRequest("Mã bạn bè không hợp lệ");
  if (String(studentId) === String(friendId)) throw badRequest("Đây là khu vườn của chính em!");

  const pairKey = Friendship.makePairKey(studentId, friendId);
  const rel = await Friendship.findOne({ pairKey, status: "accepted" }).select("_id").lean();
  if (!rel) throw forbidden("Hãy kết bạn với bạn học này trước khi ghé thăm vườn nhé!");

  const now = new Date();
  const todayKey = vnDayKey(now);
  const [myProfile, cfg, friendState, friendPets] = await Promise.all([
    FarmProfile.findOne({ student: studentId }).lean(),
    getConfig(),
    farmService.getState(friendId),
    farmPetService.getPetsState(friendId),
  ]);

  const helpedList = myProfile?.dailyFriendHelpDayKey === todayKey ? myProfile.dailyHelpedFriends || [] : [];
  const dailyLimit = cfg.friendHelpDailyLimit || 5;

  return {
    serverTime: now.toISOString(),
    friendId: String(friendId),
    friend: friendState.student,
    profile: friendState.profile,
    plots: friendState.plots,
    catalog: friendState.catalog,
    pets: friendPets.pets,
    activeBuffs: friendPets.activeBuffs,
    helpedToday: helpedList.includes(String(friendId)),
    remainingHelpsToday: Math.max(0, dailyLimit - helpedList.length),
    dailyLimit,
    rewardGold: cfg.friendHelpGoldReward || 5,
  };
}

// Tưới nước hoặc Bắt sâu hộ trên 1 chậu cây của bạn bè (miễn phí, thưởng +5 xu & +8 EXP, tối đa 5 bạn/ngày).
async function helpFriendPlot(studentId, friendId, { slotIndex, action } = {}) {
  if (!mongoose.isValidObjectId(friendId)) throw badRequest("Mã bạn bè không hợp lệ");
  const idx = Number(slotIndex);
  if (!Number.isInteger(idx) || idx < 0 || idx >= 15) throw badRequest("Ô vườn không hợp lệ");

  const pairKey = Friendship.makePairKey(studentId, friendId);
  const rel = await Friendship.findOne({ pairKey, status: "accepted" }).select("_id").lean();
  if (!rel) throw forbidden("Chỉ bạn bè mới có thể chăm vườn giúp nhau!");

  await farmService.getState(studentId);
  await farmService.getState(friendId);

  const now = new Date();
  const todayKey = vnDayKey(now);
  const cfg = await getConfig();
  const dailyLimit = cfg.friendHelpDailyLimit || 5;
  const goldReward = cfg.friendHelpGoldReward || 5;

  const myProfile = await FarmProfile.findOne({ student: studentId });
  if (myProfile.dailyFriendHelpDayKey !== todayKey) {
    myProfile.dailyFriendHelpDayKey = todayKey;
    myProfile.dailyHelpedFriends = [];
    await myProfile.save();
  }

  const friendKey = String(friendId);
  if ((myProfile.dailyHelpedFriends || []).includes(friendKey)) {
    throw badRequest("Hôm nay em đã giúp chăm vườn cho người bạn này rồi!");
  }
  if ((myProfile.dailyHelpedFriends || []).length >= dailyLimit) {
    throw badRequest(`Hôm nay em đã đạt tối đa ${dailyLimit} lượt giúp vườn bạn bè! Hẹn ngày mai ghé tiếp nhé.`);
  }

  const plot = await FarmPlot.findOne({ student: friendId, slotIndex: idx });
  if (!plot) throw notFound("Không tìm thấy chậu cây này");

  const act = action === "pesticide" ? "pesticide" : action === "water" ? "water" : plot.hasPest ? "pesticide" : "water";
  let actionLabel = "";

  if (act === "pesticide") {
    if (!plot.hasPest) throw badRequest("Chậu cây này hiện không có sâu phá!");
    plot.hasPest = false;
    await plot.save();
    actionLabel = "bắt sâu hộ";
  } else {
    if (plot.status !== "growing" || !plot.readyAt || new Date(plot.readyAt).getTime() <= now.getTime()) {
      throw badRequest("Chậu cây này không ở giai đoạn đang lớn để tưới nước!");
    }
    if (plot.wateredAt) throw badRequest("Chậu cây này đã được tưới nước rồi!");
    const remainingMs = Math.max(0, new Date(plot.readyAt).getTime() - now.getTime());
    const savedMs = Math.max(15_000, Math.round(remainingMs * 0.15));
    const nextReadyMs = Math.max(now.getTime(), new Date(plot.readyAt).getTime() - savedMs);
    plot.wateredAt = now;
    plot.readyAt = new Date(nextReadyMs);
    if (nextReadyMs <= now.getTime()) plot.status = "ready";
    await plot.save();
    actionLabel = "tưới nước hộ";
  }

  // Ghi nhận thưởng cho người đi thăm (atomic thêm bạn vào danh sách đã giúp hôm nay)
  myProfile.dailyHelpedFriends = [...(myProfile.dailyHelpedFriends || []), friendKey];
  myProfile.goldCoins = (myProfile.goldCoins || 0) + goldReward;
  myProfile.stats.totalFriendHelps = (myProfile.stats.totalFriendHelps || 0) + 1;
  const { leveledUp } = addExp(myProfile, 8);
  await myProfile.save();

  const helperUser = await User.findById(studentId).select("fullName").lean();
  notify(friendId, {
    type: "farm_friend_help",
    icon: "party",
    title: `${helperUser?.fullName || "Bạn học"} vừa ghé thăm vườn của em!`,
    body: `Bạn ấy đã ${actionLabel} ở ô chậu số ${idx + 1} giúp cây của em lớn nhanh hơn!`,
    link: "/nong-trai",
    meta: { kind: "farm-help", friendId: String(studentId) },
  }).catch(() => {});

  const [state, visit] = await Promise.all([
    farmService.getState(studentId),
    visitFriendGarden(studentId, friendId),
  ]);

  return {
    rewardGold: goldReward,
    rewardExp: 8,
    leveledUp,
    newLevel: myProfile.level,
    message: `Đã ${actionLabel} cho bạn! Em nhận thưởng +${goldReward} xu vàng & +8 EXP!`,
    state,
    visit,
  };
}

// Đăng bài khoe Nông trại & Thú cưng lên Bảng tin Cộng đồng 1 chạm.
async function shareFarmToFeed(studentId, { content, visibility = "public" } = {}) {
  await farmService.getState(studentId);
  const profile = await FarmProfile.findOne({ student: studentId }).lean();
  if (!profile) throw notFound("Chưa tìm thấy hồ sơ nông trại");

  const defaultText = `Mình vừa nâng Nông trại ViToan lên Cấp ${profile.level} với ${profile.unlockedSlots} chậu cây! Ghé thăm và kết bạn cùng mình nhé! 🌱🐾`;
  const text = String(content || "").trim() || defaultText;

  const post = await postService.createPost(studentId, {
    content: text,
    visibility: ["public", "friends", "private"].includes(visibility) ? visibility : "public",
    attachment: { kind: "farm_milestone", refId: profile._id },
  });

  return {
    message: post.pendingApproval
      ? "Bài khoe Nông trại đã gửi chờ duyệt!"
      : "🎉 Đã đăng bài khoe Nông trại lên Bảng tin Cộng đồng!",
    post,
  };
}

module.exports = {
  listFriendsGardens,
  visitFriendGarden,
  helpFriendPlot,
  shareFarmToFeed,
};
