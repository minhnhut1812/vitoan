// ============================================================================
// BẠN BÈ LIÊN LỚP 1–5: danh sách, lời mời, tìm kiếm, gợi ý, kết bạn & chặn.
// ============================================================================
const mongoose = require("mongoose");
const User = require("../models/User");
const Friendship = require("../models/Friendship");
const ArenaChallenge = require("../models/ArenaChallenge");
const { badRequest, forbidden, notFound } = require("../utils/httpError");
const { escapeRegExp } = require("../utils/regex");
const { notify } = require("../utils/notify");
const { isOnline, emitToUser } = require("./socket");

const PUBLIC_USER_SELECT =
  "fullName username avatarUrl bio grade points equippedFrame equippedTitle nameColor vipUntil lastActiveAt socialSettings";

const key = (id) => String(id);

function formatStudentCard(u, extra = {}) {
  if (!u) return null;
  const id = key(u._id);
  return {
    id,
    fullName: u.fullName,
    username: u.username,
    avatarUrl: u.avatarUrl || "",
    bio: u.bio || "",
    grade: u.grade && typeof u.grade === "object" ? { _id: key(u.grade._id), name: u.grade.name, slug: u.grade.slug, order: u.grade.order } : null,
    points: u.points || 0,
    equippedFrame: u.equippedFrame || "",
    equippedTitle: u.equippedTitle || "",
    nameColor: u.nameColor || "",
    vipUntil: u.vipUntil || null,
    lastActiveAt: u.lastActiveAt || null,
    online: isOnline(id),
    ...extra,
  };
}

function relationFor(doc, meId) {
  if (!doc) return { status: "none", friendshipId: null };
  if (doc.status === "accepted") return { status: "friends", friendshipId: key(doc._id) };
  if (doc.status === "blocked") {
    return {
      status: key(doc.blockedBy) === key(meId) ? "blocked_by_me" : "blocked_by_other",
      friendshipId: key(doc._id),
    };
  }
  return {
    status: key(doc.requester) === key(meId) ? "outgoing" : "incoming",
    friendshipId: key(doc._id),
  };
}

async function getRelationMap(meId) {
  const docs = await Friendship.find({
    $or: [{ requester: meId }, { recipient: meId }],
  })
    .select("requester recipient status blockedBy")
    .lean();

  const map = new Map();
  const blockedIds = new Set();
  for (const d of docs) {
    const otherId = key(d.requester) === key(meId) ? key(d.recipient) : key(d.requester);
    map.set(otherId, d);
    if (d.status === "blocked") blockedIds.add(otherId);
  }
  return { map, blockedIds };
}

// Tóm tắt gọn cho thanh Social Rail & SocketContext.
async function getSummary(userId) {
  const me = key(userId);
  const [accepted, incomingCount] = await Promise.all([
    Friendship.find({
      status: "accepted",
      $or: [{ requester: me }, { recipient: me }],
    })
      .select("requester recipient")
      .lean(),
    Friendship.countDocuments({ recipient: me, status: "pending" }),
  ]);

  const friendIds = accepted.map((d) => (key(d.requester) === me ? key(d.recipient) : key(d.requester)));
  const onlineFriendIds = friendIds.filter((fid) => isOnline(fid));
  return {
    friendCount: friendIds.length,
    incomingCount,
    onlineFriendIds,
  };
}

// Danh sách bạn bè đã kết bạn (xếp bạn đang online lên trước).
async function listFriends(userId) {
  const me = key(userId);
  const docs = await Friendship.find({
    status: "accepted",
    $or: [{ requester: me }, { recipient: me }],
  })
    .populate({ path: "requester", select: PUBLIC_USER_SELECT, populate: { path: "grade", select: "name slug order" } })
    .populate({ path: "recipient", select: PUBLIC_USER_SELECT, populate: { path: "grade", select: "name slug order" } })
    .lean();

  const friends = [];
  for (const d of docs) {
    const other = key(d.requester?._id) === me ? d.recipient : d.requester;
    if (!other) continue;
    friends.push(
      formatStudentCard(other, {
        friendshipId: key(d._id),
        acceptedAt: d.acceptedAt || d.updatedAt,
      })
    );
  }

  friends.sort((a, b) => {
    if (a.online !== b.online) return a.online ? -1 : 1;
    return (a.fullName || "").localeCompare(b.fullName || "", "vi");
  });
  return friends;
}

// Danh sách lời mời kết bạn (nhận được & đã gửi).
async function listRequests(userId) {
  const me = key(userId);
  const [incomingDocs, outgoingDocs] = await Promise.all([
    Friendship.find({ recipient: me, status: "pending" })
      .sort({ createdAt: -1 })
      .populate({ path: "requester", select: PUBLIC_USER_SELECT, populate: { path: "grade", select: "name slug order" } })
      .lean(),
    Friendship.find({ requester: me, status: "pending" })
      .sort({ createdAt: -1 })
      .populate({ path: "recipient", select: PUBLIC_USER_SELECT, populate: { path: "grade", select: "name slug order" } })
      .lean(),
  ]);

  const incoming = incomingDocs
    .filter((d) => d.requester)
    .map((d) => ({
      friendshipId: key(d._id),
      createdAt: d.createdAt,
      user: formatStudentCard(d.requester),
    }));

  const outgoing = outgoingDocs
    .filter((d) => d.recipient)
    .map((d) => ({
      friendshipId: key(d._id),
      createdAt: d.createdAt,
      user: formatStudentCard(d.recipient),
    }));

  return { incoming, outgoing };
}

// Danh sách người em đã chặn.
async function listBlocked(userId) {
  const me = key(userId);
  const docs = await Friendship.find({ status: "blocked", blockedBy: me })
    .sort({ updatedAt: -1 })
    .populate({ path: "requester", select: PUBLIC_USER_SELECT, populate: { path: "grade", select: "name slug order" } })
    .populate({ path: "recipient", select: PUBLIC_USER_SELECT, populate: { path: "grade", select: "name slug order" } })
    .lean();

  return docs
    .map((d) => {
      const other = key(d.requester?._id) === me ? d.recipient : d.requester;
      if (!other) return null;
      return {
        friendshipId: key(d._id),
        blockedAt: d.updatedAt,
        user: formatStudentCard(other, { online: false }),
      };
    })
    .filter(Boolean);
}

// Tìm học sinh xuyên suốt lớp 1–5 (lọc theo từ khoá và/hoặc lớp).
async function searchStudents(viewer, { q = "", grade = "", limit = 24 } = {}) {
  const me = key(viewer._id);
  const { map, blockedIds } = await getRelationMap(me);

  const excludeIds = [new mongoose.Types.ObjectId(me), ...[...blockedIds].map((id) => new mongoose.Types.ObjectId(id))];
  const filter = {
    role: "Student",
    isActive: true,
    status: "active",
    _id: { $nin: excludeIds },
  };
  if (!viewer.isTest) filter.isTest = { $ne: true };

  if (grade && mongoose.isValidObjectId(grade)) {
    filter.grade = grade;
  }

  const trimmed = String(q || "").trim();
  if (trimmed) {
    const cleanQ = trimmed.replace(/^@+/, "");
    const re = new RegExp(escapeRegExp(cleanQ), "i");
    filter.$or = [{ fullName: re }, { username: re }];
  }

  const maxLimit = Math.min(40, Math.max(1, Number(limit) || 24));
  const users = await User.find(filter)
    .select(PUBLIC_USER_SELECT)
    .populate("grade", "name slug order")
    .sort({ lastActiveAt: -1, points: -1, fullName: 1 })
    .limit(maxLimit)
    .lean();

  return users.map((u) => {
    const rel = relationFor(map.get(key(u._id)), me);
    return formatStudentCard(u, { relation: rel });
  });
}

// Gợi ý kết bạn xuyên lớp 1–5: ưu tiên bạn từng đấu Đấu trường, bạn cùng lớp, rồi bạn đang hoạt động.
async function suggestStudents(viewer, { grade = "", limit = 12 } = {}) {
  const me = key(viewer._id);
  const { map } = await getRelationMap(me);
  const excludeIds = [new mongoose.Types.ObjectId(me)];
  for (const otherId of map.keys()) {
    excludeIds.push(new mongoose.Types.ObjectId(otherId));
  }

  const baseFilter = {
    role: "Student",
    isActive: true,
    status: "active",
    _id: { $nin: excludeIds },
    "socialSettings.allowFriendRequests": { $ne: false },
  };
  if (!viewer.isTest) baseFilter.isTest = { $ne: true };
  if (grade && mongoose.isValidObjectId(grade)) baseFilter.grade = grade;

  const maxLimit = Math.min(24, Math.max(1, Number(limit) || 12));

  // 1) Tìm bạn vừa đấu Đấu trường cùng gần đây.
  const recentDuels = await ArenaChallenge.find({
    status: "done",
    $or: [{ creator: me }, { opponent: me }],
  })
    .sort({ updatedAt: -1 })
    .limit(20)
    .select("creator opponent")
    .lean();

  const duelOpponentIds = [];
  const seenDuel = new Set();
  for (const c of recentDuels) {
    const opp = key(c.creator) === me ? key(c.opponent) : key(c.creator);
    if (!opp || opp === "undefined" || opp === me || map.has(opp) || seenDuel.has(opp)) continue;
    seenDuel.add(opp);
    duelOpponentIds.push(new mongoose.Types.ObjectId(opp));
  }

  const picked = [];
  const pickedIds = new Set();
  const pushUsers = (docs, reason) => {
    for (const u of docs) {
      const id = key(u._id);
      if (pickedIds.has(id) || picked.length >= maxLimit) continue;
      pickedIds.add(id);
      picked.push(formatStudentCard(u, { relation: { status: "none", friendshipId: null }, reason }));
    }
  };

  if (duelOpponentIds.length > 0) {
    const duelUsers = await User.find({ ...baseFilter, _id: { $in: duelOpponentIds } })
      .select(PUBLIC_USER_SELECT)
      .populate("grade", "name slug order")
      .limit(maxLimit)
      .lean();
    pushUsers(duelUsers, "Từng đấu Đấu trường cùng em");
  }

  // 2) Bạn cùng lớp (nếu không lọc sang lớp khác).
  const myGradeId = viewer.grade?._id || viewer.grade;
  if (picked.length < maxLimit && myGradeId && (!grade || key(grade) === key(myGradeId))) {
    const classmates = await User.find({ ...baseFilter, grade: myGradeId })
      .select(PUBLIC_USER_SELECT)
      .populate("grade", "name slug order")
      .sort({ lastActiveAt: -1, points: -1 })
      .limit(maxLimit)
      .lean();
    pushUsers(classmates, "Cùng lớp với em");
  }

  // 3) Các bạn học sinh lớp 1–5 khác.
  if (picked.length < maxLimit) {
    const others = await User.find(baseFilter)
      .select(PUBLIC_USER_SELECT)
      .populate("grade", "name slug order")
      .sort({ lastActiveAt: -1, points: -1 })
      .limit(maxLimit * 2)
      .lean();
    pushUsers(others, "Bạn học trên ViToan");
  }

  return picked;
}

// Gửi lời mời kết bạn (tự động chấp nhận nếu bạn kia đã gửi trước).
async function sendRequest(viewer, recipientId) {
  const me = key(viewer._id);
  if (!recipientId || !mongoose.isValidObjectId(recipientId)) {
    throw badRequest("Không tìm thấy bạn học này");
  }
  if (key(recipientId) === me) {
    throw badRequest("Em không thể tự kết bạn với chính mình");
  }

  const target = await User.findOne({
    _id: recipientId,
    role: "Student",
    isActive: true,
    status: "active",
  })
    .select(PUBLIC_USER_SELECT)
    .populate("grade", "name slug order");

  if (!target) throw notFound("Không tìm thấy bạn học này");

  const pairKey = Friendship.makePairKey(me, target._id);
  const existing = await Friendship.findOne({ pairKey });

  if (existing) {
    if (existing.status === "blocked") {
      throw forbidden("Không thể gửi lời mời kết bạn cho tài khoản này");
    }
    if (existing.status === "accepted") {
      throw badRequest("Hai em đã là bạn bè rồi");
    }
    if (key(existing.requester) === me) {
      throw badRequest("Em đã gửi lời mời kết bạn cho bạn này rồi");
    }
    // Bạn kia đã gửi lời mời cho em trước → chấp nhận luôn!
    existing.status = "accepted";
    existing.acceptedAt = new Date();
    await existing.save();

    await notify(target._id, {
      type: "friend_accepted",
      icon: "party",
      title: `${viewer.fullName} đã đồng ý kết bạn!`,
      body: "Hai em giờ đã là bạn bè trên ViToan. Ghé trang cá nhân của bạn nhé!",
      link: `/trang-ca-nhan/${me}`,
      meta: { kind: "friend-accepted", userId: me, fullName: viewer.fullName },
    });

    emitToUser(target._id, "friend:accepted", { friendshipId: key(existing._id), userId: me });
    emitToUser(me, "friend:accepted", { friendshipId: key(existing._id), userId: key(target._id) });
    return {
      status: "friends",
      friendshipId: key(existing._id),
      autoAccepted: true,
      user: formatStudentCard(target),
    };
  }

  if (target.socialSettings?.allowFriendRequests === false) {
    throw forbidden("Bạn này hiện đang tạm tắt nhận lời mời kết bạn");
  }

  const doc = await Friendship.create({
    pairKey,
    requester: viewer._id,
    recipient: target._id,
    status: "pending",
  });

  const gradeText = viewer.grade?.name ? ` (${viewer.grade.name})` : "";
  await notify(target._id, {
    type: "friend_request",
    icon: "users",
    title: `${viewer.fullName}${gradeText} muốn kết bạn với em`,
    body: "Vào mục Bạn bè để xem và đồng ý lời mời nhé!",
    link: "/ban-be?tab=requests",
    meta: { kind: "friend-request", friendshipId: key(doc._id), userId: me, fullName: viewer.fullName },
  });

  emitToUser(target._id, "friend:request", {
    friendshipId: key(doc._id),
    fromUserId: me,
    fromName: viewer.fullName,
  });

  return {
    status: "outgoing",
    friendshipId: key(doc._id),
    autoAccepted: false,
    user: formatStudentCard(target),
  };
}

// Chấp nhận lời mời kết bạn.
async function acceptRequest(viewer, friendshipId) {
  const me = key(viewer._id);
  if (!mongoose.isValidObjectId(friendshipId)) throw badRequest("Mã lời mời không hợp lệ");

  const doc = await Friendship.findOne({ _id: friendshipId, recipient: me, status: "pending" });
  if (!doc) throw notFound("Lời mời kết bạn không còn tồn tại");

  doc.status = "accepted";
  doc.acceptedAt = new Date();
  await doc.save();

  const otherId = key(doc.requester);
  await notify(otherId, {
    type: "friend_accepted",
    icon: "party",
    title: `${viewer.fullName} đã đồng ý kết bạn!`,
    body: "Hai em giờ đã là bạn bè trên ViToan. Ghé trang cá nhân của bạn nhé!",
    link: `/trang-ca-nhan/${me}`,
    meta: { kind: "friend-accepted", userId: me, fullName: viewer.fullName },
  });

  emitToUser(otherId, "friend:accepted", { friendshipId: key(doc._id), userId: me });
  emitToUser(me, "friend:accepted", { friendshipId: key(doc._id), userId: otherId });

  return { friendshipId: key(doc._id), status: "friends", userId: otherId };
}

// Từ chối lời mời kết bạn.
async function declineRequest(viewer, friendshipId) {
  const me = key(viewer._id);
  if (!mongoose.isValidObjectId(friendshipId)) throw badRequest("Mã lời mời không hợp lệ");

  const doc = await Friendship.findOneAndDelete({ _id: friendshipId, recipient: me, status: "pending" });
  if (!doc) throw notFound("Lời mời kết bạn không còn tồn tại");

  const otherId = key(doc.requester);
  emitToUser(otherId, "friend:updated", { action: "declined", userId: me });
  emitToUser(me, "friend:updated", { action: "declined", userId: otherId });
  return { declined: true };
}

// Huỷ lời mời đã gửi hoặc huỷ kết bạn.
async function removeFriendship(viewer, friendshipId) {
  const me = key(viewer._id);
  if (!mongoose.isValidObjectId(friendshipId)) throw badRequest("Mã kết bạn không hợp lệ");

  const doc = await Friendship.findOne({
    _id: friendshipId,
    status: { $in: ["pending", "accepted"] },
    $or: [{ requester: me }, { recipient: me }],
  });
  if (!doc) throw notFound("Không tìm thấy kết nối này");

  const otherId = key(doc.requester) === me ? key(doc.recipient) : key(doc.requester);
  await doc.deleteOne();

  emitToUser(otherId, "friend:updated", { action: "removed", userId: me });
  emitToUser(me, "friend:updated", { action: "removed", userId: otherId });
  return { removed: true };
}

// Chặn một học sinh.
async function blockUser(viewer, targetId) {
  const me = key(viewer._id);
  if (!targetId || !mongoose.isValidObjectId(targetId)) throw badRequest("Không tìm thấy tài khoản này");
  if (key(targetId) === me) throw badRequest("Không thể tự chặn chính mình");

  const target = await User.findOne({ _id: targetId, role: "Student" }).select("_id").lean();
  if (!target) throw notFound("Không tìm thấy tài khoản này");

  const pairKey = Friendship.makePairKey(me, targetId);
  const existing = await Friendship.findOne({ pairKey });
  if (existing && existing.status === "blocked" && key(existing.blockedBy) !== me) {
    throw forbidden("Không thể thực hiện thao tác này");
  }

  await Friendship.findOneAndUpdate(
    { pairKey },
    {
      $set: {
        pairKey,
        requester: viewer._id,
        recipient: target._id,
        status: "blocked",
        blockedBy: viewer._id,
        acceptedAt: null,
      },
    },
    { upsert: true, returnDocument: "after" }
  );

  emitToUser(targetId, "friend:updated", { action: "blocked", userId: me });
  emitToUser(me, "friend:updated", { action: "blocked", userId: key(targetId) });
  return { blocked: true };
}

// Bỏ chặn.
async function unblockUser(viewer, targetId) {
  const me = key(viewer._id);
  if (!targetId || !mongoose.isValidObjectId(targetId)) throw badRequest("Không tìm thấy tài khoản này");

  const pairKey = Friendship.makePairKey(me, targetId);
  const removed = await Friendship.findOneAndDelete({ pairKey, status: "blocked", blockedBy: me });
  if (!removed) throw notFound("Em chưa chặn bạn này");

  emitToUser(me, "friend:updated", { action: "unblocked", userId: key(targetId) });
  return { unblocked: true };
}

module.exports = {
  PUBLIC_USER_SELECT,
  formatStudentCard,
  relationFor,
  getSummary,
  listFriends,
  listRequests,
  listBlocked,
  searchStudents,
  suggestStudents,
  sendRequest,
  acceptRequest,
  declineRequest,
  removeFriendship,
  blockUser,
  unblockUser,
};
