// ============================================================================
// TRANG CÁ NHÂN CÔNG KHAI (XUYÊN LỚP 1–5): hồ sơ, huy hiệu, đấu trường, bạn bè.
// ============================================================================
const mongoose = require("mongoose");
const User = require("../models/User");
const Friendship = require("../models/Friendship");
const StudentBadge = require("../models/StudentBadge");
const ArenaRun = require("../models/ArenaRun");
const ArenaChallenge = require("../models/ArenaChallenge");
const Attempt = require("../models/Attempt");
const { badRequest, notFound } = require("../utils/httpError");
const { toPublicUser } = require("./authService");
const { ratingOf, tierInfo } = require("./arena/scoringService");
const { PUBLIC_USER_SELECT, formatStudentCard, relationFor } = require("./friendService");

const key = (id) => String(id);
const MAX_BIO_LENGTH = 200;

async function findTargetStudent(identifier, viewerId) {
  if (!identifier || identifier === "me") {
    return User.findById(viewerId)
      .select(PUBLIC_USER_SELECT + " role isActive status createdAt")
      .populate("grade", "name slug order")
      .lean();
  }

  const filter = mongoose.isValidObjectId(identifier)
    ? { _id: identifier }
    : { username: String(identifier).trim().toLowerCase().replace(/^@+/, "") };

  return User.findOne({ ...filter, role: "Student", isActive: true, status: "active" })
    .select(PUBLIC_USER_SELECT + " role isActive status createdAt")
    .populate("grade", "name slug order")
    .lean();
}

async function getFriendIdSet(userId) {
  const uid = key(userId);
  const docs = await Friendship.find({
    status: "accepted",
    $or: [{ requester: uid }, { recipient: uid }],
  })
    .select("requester recipient")
    .lean();
  return new Set(docs.map((d) => (key(d.requester) === uid ? key(d.recipient) : key(d.requester))));
}

async function getPublicProfile(viewer, identifier) {
  const me = key(viewer._id);
  const target = await findTargetStudent(identifier, me);
  if (!target) throw notFound("Không tìm thấy trang cá nhân của bạn học này");

  const targetId = key(target._id);
  const isMe = targetId === me;

  let relation = { status: isMe ? "self" : "none", friendshipId: null };
  if (!isMe) {
    const pairKey = Friendship.makePairKey(me, targetId);
    const fDoc = await Friendship.findOne({ pairKey }).select("requester recipient status blockedBy").lean();
    if (fDoc?.status === "blocked") {
      throw notFound("Không tìm thấy trang cá nhân của bạn học này");
    }
    relation = relationFor(fDoc, me);
  }

  const [badgesDocs, arenaRating, arenaRuns, duelDocs, practiceCount, targetFriendSet, viewerFriendSet] = await Promise.all([
    StudentBadge.find({ student: targetId })
      .populate("badge", "name description conditionType iconUrl")
      .sort({ achievedAt: -1 })
      .limit(12)
      .lean(),
    ratingOf(targetId),
    ArenaRun.countDocuments({ student: targetId, status: "done" }),
    ArenaChallenge.find({ status: "done", $or: [{ creator: targetId }, { opponent: targetId }] })
      .select("winner draw")
      .lean(),
    Attempt.countDocuments({ student: targetId }),
    getFriendIdSet(targetId),
    isMe ? Promise.resolve(new Set()) : getFriendIdSet(me),
  ]);

  const arenaWins = duelDocs.filter((c) => key(c.winner) === targetId).length;
  const arenaDraws = duelDocs.filter((c) => c.draw).length;

  const mutualIds = [];
  if (!isMe) {
    for (const fid of targetFriendSet) {
      if (viewerFriendSet.has(fid)) mutualIds.push(fid);
    }
  }

  const previewFriendIds = [...targetFriendSet].slice(0, 6);
  const [friendsPreviewDocs, mutualPreviewDocs] = await Promise.all([
    previewFriendIds.length
      ? User.find({ _id: { $in: previewFriendIds }, isActive: true, status: "active" })
          .select(PUBLIC_USER_SELECT)
          .populate("grade", "name slug order")
          .lean()
      : [],
    mutualIds.length
      ? User.find({ _id: { $in: mutualIds.slice(0, 6) }, isActive: true, status: "active" })
          .select(PUBLIC_USER_SELECT)
          .populate("grade", "name slug order")
          .lean()
      : [],
  ]);

  const badges = badgesDocs
    .filter((b) => b.badge)
    .map((b) => ({
      id: key(b.badge._id),
      name: b.badge.name,
      description: b.badge.description || "",
      conditionType: b.badge.conditionType || "lessons_completed",
      iconUrl: b.badge.iconUrl || "",
      achievedAt: b.achievedAt,
    }));

  return {
    isMe,
    relation,
    user: formatStudentCard(target, {
      joinedAt: target.createdAt,
      socialSettings: isMe
        ? {
            allowFriendRequests: target.socialSettings?.allowFriendRequests !== false,
            allowMessagesFrom: target.socialSettings?.allowMessagesFrom || "friends",
          }
        : undefined,
    }),
    stats: {
      points: target.points || 0,
      practiceCount,
      badgesCount: badges.length,
      friendCount: targetFriendSet.size,
      mutualFriendCount: mutualIds.length,
      arenaRating,
      arenaTier: tierInfo(arenaRating),
      arenaRuns,
      arenaWins,
      arenaDraws,
    },
    badges,
    friendsPreview: friendsPreviewDocs.map((u) => formatStudentCard(u)),
    mutualFriends: mutualPreviewDocs.map((u) => formatStudentCard(u)),
  };
}

async function updateMySocialProfile(user, body = {}) {
  if (body.bio !== undefined) {
    const bio = typeof body.bio === "string" ? body.bio.trim() : "";
    if (bio.length > MAX_BIO_LENGTH) {
      throw badRequest(`Giới thiệu tối đa ${MAX_BIO_LENGTH} ký tự`);
    }
    user.bio = bio;
  }

  if (body.socialSettings && typeof body.socialSettings === "object") {
    const cur = user.socialSettings || {};
    if (body.socialSettings.allowFriendRequests !== undefined) {
      cur.allowFriendRequests = !!body.socialSettings.allowFriendRequests;
    }
    if (body.socialSettings.allowMessagesFrom !== undefined) {
      const val = String(body.socialSettings.allowMessagesFrom);
      if (!["friends", "everyone", "none"].includes(val)) {
        throw badRequest("Tuỳ chọn quyền nhắn tin không hợp lệ");
      }
      cur.allowMessagesFrom = val;
    }
    user.socialSettings = cur;
  }

  await user.save();
  await user.populate("grade");
  return { user: toPublicUser(user) };
}

module.exports = { getPublicProfile, updateMySocialProfile };
