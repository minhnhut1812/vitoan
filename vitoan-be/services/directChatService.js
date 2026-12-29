// ============================================================================
// CHAT 1–1 HỌC SINH (LỚP 1–5): Text, Sticker Cú ViToan, Voice Message & Thách đấu.
// ============================================================================
const mongoose = require("mongoose");
const User = require("../models/User");
const Grade = require("../models/Grade");
const Subject = require("../models/Subject");
const Friendship = require("../models/Friendship");
const DirectConversation = require("../models/DirectConversation");
const DirectMessage = require("../models/DirectMessage");
const ArenaChallenge = require("../models/ArenaChallenge");
const ArenaRun = require("../models/ArenaRun");
const { badRequest, forbidden, notFound } = require("../utils/httpError");
const { notify } = require("../utils/notify");
const { assertNotMuted, assertCleanText } = require("../utils/socialModeration");
const { emitToUser } = require("./socket");
const { PUBLIC_USER_SELECT, formatStudentCard } = require("./friendService");
const { pickQuestionIds, startPayload } = require("./arena/questionService");
const { createRun } = require("./arena/runService");
const { CREATOR_PLAY_MINUTES, LIVE_PLAY_MINUTES } = require("./arena/constants");

const key = (id) => String(id);
const VALID_VOICE_PATH = /^\/uploads\/voices\/[a-zA-Z0-9._-]+$/;
const ALLOWED_EMOJIS = ["❤️", "👍", "😂", "🔥", "👏", "😮"];
const ALLOWED_STICKERS = new Set([
  "owl_hi",
  "owl_cheer",
  "owl_smart",
  "owl_star",
  "owl_duel",
  "owl_thanks",
  "owl_happy",
  "owl_fire",
]);
const CHAT_LIVE_INVITE_MINUTES = 5;

async function assertCanChat(viewerId, targetId) {
  const me = key(viewerId);
  const other = key(targetId);
  if (me === other) throw badRequest("Không thể tự nhắn tin với chính mình");

  const target = await User.findOne({ _id: other, role: "Student", isActive: true, status: "active" })
    .select(PUBLIC_USER_SELECT)
    .populate("grade", "name slug order")
    .lean();
  if (!target) throw notFound("Không tìm thấy bạn học này");

  const pairKey = Friendship.makePairKey(me, other);
  const rel = await Friendship.findOne({ pairKey }).select("status").lean();
  if (rel?.status === "blocked") {
    throw forbidden("Không thể nhắn tin với tài khoản này");
  }

  const allowFrom = target.socialSettings?.allowMessagesFrom || "friends";
  if (allowFrom === "none") {
    throw forbidden("Bạn này hiện đang tạm tắt nhận tin nhắn");
  }
  if (allowFrom === "friends" && rel?.status !== "accepted") {
    throw forbidden("Hai em cần kết bạn trước khi nhắn tin cho nhau nhé!");
  }

  return target;
}

async function getConversationForMember(viewerId, conversationId) {
  if (!mongoose.isValidObjectId(conversationId)) throw badRequest("Mã cuộc trò chuyện không hợp lệ");
  const conv = await DirectConversation.findOne({
    _id: conversationId,
    participants: viewerId,
  });
  if (!conv) throw notFound("Không tìm thấy cuộc trò chuyện này");
  const otherId = conv.participants.map(key).find((id) => id !== key(viewerId));
  return { conv, otherId };
}

function previewTextFor(msg) {
  if (msg.type === "voice") return `🎤 Tin nhắn thoại (${Math.max(1, Math.round(msg.durationSec || 1))}s)`;
  if (msg.type === "sticker") return "🦉 Đã gửi một sticker";
  if (msg.type === "challenge_invite") return "⚔️ Lời mời thách đấu Đấu trường";
  return (msg.text || "").slice(0, 80);
}

function formatChallengeState(ch, meta, viewerId) {
  if (!ch && !meta) return null;
  const me = key(viewerId);
  if (!ch) return meta;
  const expired = (ch.status === "waiting" || ch.status === "open") && ch.expiresAt && new Date(ch.expiresAt) < new Date();
  const status = expired ? "expired" : ch.status;
  const iAmCreator = key(ch.creator?._id || ch.creator) === me;
  const myRun = iAmCreator ? ch.creatorRun : ch.opponentRun;
  const theirRun = iAmCreator ? ch.opponentRun : ch.creatorRun;

  return {
    challengeId: key(ch._id),
    creatorId: key(ch.creator?._id || ch.creator),
    opponentId: ch.opponent ? key(ch.opponent._id || ch.opponent) : null,
    iAmCreator,
    live: !!ch.live,
    crossGrade: !!ch.crossGrade,
    friendly: !!ch.friendly,
    status,
    subjectId: key(ch.subject?._id || ch.subject || meta?.subjectId || ""),
    subjectName: ch.subject?.name || meta?.subjectName || "Đấu trường",
    gradeId: key(ch.grade?._id || ch.grade || meta?.gradeId || ""),
    gradeName: ch.grade?.name || meta?.gradeName || "",
    creatorScore: ch.creatorRun?.score ?? null,
    opponentScore: ch.opponentRun?.score ?? null,
    myScore: myRun?.score ?? null,
    theirScore: theirRun?.score ?? null,
    result: status !== "done" ? null : ch.draw ? "draw" : key(ch.winner) === me ? "win" : "lose",
    expiresAt: ch.expiresAt,
  };
}

function formatMessage(msg, viewerId) {
  const deleted = !!msg.deletedAt;
  const chDoc = msg.challenge && typeof msg.challenge === "object" && msg.challenge._id ? msg.challenge : null;
  return {
    id: key(msg._id),
    conversationId: key(msg.conversation),
    senderId: key(msg.sender?._id || msg.sender),
    type: msg.type,
    text: deleted ? "" : msg.text || "",
    stickerId: deleted ? "" : msg.stickerId || "",
    mediaUrl: deleted ? "" : msg.mediaUrl || "",
    durationSec: deleted ? 0 : msg.durationSec || 0,
    challenge: deleted ? null : formatChallengeState(chDoc, msg.challengeMeta, viewerId),
    reactions: deleted
      ? []
      : (msg.reactions || []).map((r) => ({ userId: key(r.user), emoji: r.emoji })),
    deleted,
    createdAt: msg.createdAt,
  };
}

// Đếm tổng số tin nhắn chưa đọc cho badge trên SocialRail.
async function getSummary(userId) {
  const me = key(userId);
  const convs = await DirectConversation.find({ participants: me })
    .select("_id readState lastMessageAt")
    .lean();

  let unreadCount = 0;
  let unreadConversations = 0;
  await Promise.all(
    convs.map(async (c) => {
      const rs = (c.readState || []).find((r) => key(r.user) === me);
      const since = rs?.lastReadAt || new Date(0);
      if (c.lastMessageAt && new Date(c.lastMessageAt) <= new Date(since)) return;
      const cnt = await DirectMessage.countDocuments({
        conversation: c._id,
        sender: { $ne: me },
        deletedAt: null,
        createdAt: { $gt: since },
      });
      if (cnt > 0) {
        unreadCount += cnt;
        unreadConversations += 1;
      }
    })
  );
  return { unreadCount, unreadConversations };
}

// Danh sách hội thoại 1–1 của học sinh.
async function listConversations(userId) {
  const me = key(userId);
  const convs = await DirectConversation.find({ participants: me })
    .sort({ lastMessageAt: -1 })
    .limit(50)
    .populate({ path: "participants", select: PUBLIC_USER_SELECT, populate: { path: "grade", select: "name slug order" } })
    .lean();

  const items = await Promise.all(
    convs.map(async (c) => {
      const other = (c.participants || []).find((p) => key(p._id) !== me);
      if (!other) return null;
      const rs = (c.readState || []).find((r) => key(r.user) === me);
      const since = rs?.lastReadAt || new Date(0);
      const unreadCount = await DirectMessage.countDocuments({
        conversation: c._id,
        sender: { $ne: me },
        deletedAt: null,
        createdAt: { $gt: since },
      });
      const otherRead = (c.readState || []).find((r) => key(r.user) === key(other._id));
      return {
        id: key(c._id),
        otherUser: formatStudentCard(other),
        lastMessage: c.lastMessage || null,
        lastMessageAt: c.lastMessageAt,
        unreadCount,
        otherLastReadAt: otherRead?.lastReadAt || null,
      };
    })
  );

  return items.filter(Boolean);
}

// Mở hoặc tạo cuộc trò chuyện 1–1 với 1 bạn học.
async function getOrCreateConversation(viewer, targetUserId) {
  if (!targetUserId || !mongoose.isValidObjectId(targetUserId)) {
    throw badRequest("Không tìm thấy bạn học này");
  }
  const target = await assertCanChat(viewer._id, targetUserId);
  const pairKey = DirectConversation.makePairKey(viewer._id, target._id);

  let conv = await DirectConversation.findOne({ pairKey });
  if (!conv) {
    conv = await DirectConversation.create({
      pairKey,
      participants: [viewer._id, target._id],
      readState: [
        { user: viewer._id, lastReadAt: new Date() },
        { user: target._id, lastReadAt: null },
      ],
      lastMessageAt: new Date(),
    });
  }

  return {
    id: key(conv._id),
    otherUser: formatStudentCard(target),
    lastMessage: conv.lastMessage || null,
    lastMessageAt: conv.lastMessageAt,
    unreadCount: 0,
  };
}

// Tải tin nhắn trong 1 cuộc trò chuyện (kèm trạng thái mới nhất của thẻ thách đấu).
async function listMessages(viewer, conversationId, { before = "", limit = 40 } = {}) {
  const { conv, otherId } = await getConversationForMember(viewer._id, conversationId);
  const filter = { conversation: conv._id };
  if (before && mongoose.isValidObjectId(before)) {
    filter._id = { $lt: new mongoose.Types.ObjectId(before) };
  }

  const pageSize = Math.min(60, Math.max(1, Number(limit) || 40));
  const docs = await DirectMessage.find(filter)
    .sort({ _id: -1 })
    .limit(pageSize + 1)
    .populate({
      path: "challenge",
      populate: [
        { path: "subject", select: "name" },
        { path: "grade", select: "name order" },
        { path: "creatorRun", select: "score status" },
        { path: "opponentRun", select: "score status" },
      ],
    })
    .lean();

  const hasMore = docs.length > pageSize;
  const sliced = (hasMore ? docs.slice(0, pageSize) : docs).reverse();

  // Đánh dấu đã đọc khi mở khung chat.
  await markRead(viewer, conversationId);

  const otherRead = (conv.readState || []).find((r) => key(r.user) === otherId);

  return {
    items: sliced.map((m) => formatMessage(m, viewer._id)),
    nextBefore: hasMore && sliced.length ? key(sliced[0]._id) : null,
    otherLastReadAt: otherRead?.lastReadAt || null,
  };
}

async function markRead(viewer, conversationId) {
  const me = key(viewer._id);
  const { conv, otherId } = await getConversationForMember(me, conversationId);
  const now = new Date();
  const existing = (conv.readState || []).find((r) => key(r.user) === me);
  if (existing) existing.lastReadAt = now;
  else conv.readState.push({ user: viewer._id, lastReadAt: now });
  await conv.save();

  emitToUser(otherId, "chat:read", { conversationId: key(conv._id), userId: me, readAt: now.toISOString() });
  return { readAt: now };
}

// Gửi tin nhắn Text / Sticker / Voice Message.
async function sendMessage(viewer, conversationId, body = {}) {
  assertNotMuted(viewer);
  const me = key(viewer._id);
  const { conv, otherId } = await getConversationForMember(me, conversationId);
  await assertCanChat(me, otherId);

  const type = ["text", "sticker", "voice"].includes(body.type) ? body.type : "text";
  let text = "";
  let stickerId = "";
  let mediaUrl = "";
  let durationSec = 0;

  if (type === "text") {
    text = assertCleanText(body.text, "Tin nhắn");
    if (!text) throw badRequest("Tin nhắn không được để trống");
    if (text.length > 1000) throw badRequest("Tin nhắn tối đa 1000 ký tự");
  } else if (type === "sticker") {
    stickerId = String(body.stickerId || "").trim();
    if (!ALLOWED_STICKERS.has(stickerId)) throw badRequest("Sticker không hợp lệ");
  } else if (type === "voice") {
    mediaUrl = String(body.mediaUrl || "").trim();
    if (!VALID_VOICE_PATH.test(mediaUrl)) throw badRequest("Đường dẫn tin nhắn thoại không hợp lệ");
    durationSec = Math.min(120, Math.max(1, Math.round(Number(body.durationSec) || 1)));
  }

  const msg = await DirectMessage.create({
    conversation: conv._id,
    sender: viewer._id,
    type,
    text,
    stickerId,
    mediaUrl,
    durationSec,
  });

  const now = msg.createdAt || new Date();
  conv.lastMessage = { text: previewTextFor(msg), type: msg.type, sender: viewer._id, createdAt: now };
  conv.lastMessageAt = now;
  const myRead = (conv.readState || []).find((r) => key(r.user) === me);
  if (myRead) myRead.lastReadAt = now;
  else conv.readState.push({ user: viewer._id, lastReadAt: now });
  await conv.save();

  const payloadMe = formatMessage(msg, me);
  const payloadOther = formatMessage(msg, otherId);

  emitToUser(me, "chat:message", { conversationId: key(conv._id), message: payloadMe });
  emitToUser(otherId, "chat:message", {
    conversationId: key(conv._id),
    message: payloadOther,
    senderName: viewer.fullName,
  });

  return payloadMe;
}

// Mời thách đấu ngay trong khung chat (hỗ trợ xuyên lớp 1–5!).
async function sendChallengeInvite(viewer, conversationId, { subjectId, gradeId, mode = "live" } = {}) {
  assertNotMuted(viewer);
  const me = key(viewer._id);
  const { conv, otherId } = await getConversationForMember(me, conversationId);
  const opponent = await assertCanChat(me, otherId);

  if (!subjectId || !mongoose.isValidObjectId(subjectId)) throw badRequest("Chọn môn để thách đấu");
  const subjectDoc = await Subject.findById(subjectId).select("name").lean();
  if (!subjectDoc) throw notFound("Không tìm thấy môn học này");

  const myGradeDoc = viewer.grade?._id ? viewer.grade : viewer.grade ? await Grade.findById(viewer.grade).lean() : null;
  const oppGradeDoc = opponent.grade?._id ? opponent.grade : null;

  // Chọn khối lớp đề thi: nếu người mời chọn rõ thì dùng; không thì lấy lớp thấp hơn để công bằng giữa lớp 1–5.
  let chosenGradeDoc = null;
  if (gradeId && mongoose.isValidObjectId(gradeId)) {
    chosenGradeDoc = await Grade.findById(gradeId).select("name order").lean();
  }
  if (!chosenGradeDoc) {
    if (myGradeDoc && oppGradeDoc) {
      chosenGradeDoc = (myGradeDoc.order || 1) <= (oppGradeDoc.order || 1) ? myGradeDoc : oppGradeDoc;
    } else {
      chosenGradeDoc = myGradeDoc || oppGradeDoc || (await Grade.findOne({}).sort({ order: 1 }).lean());
    }
  }
  if (!chosenGradeDoc) throw badRequest("Chưa xác định được khối lớp để bốc câu hỏi");

  const crossGrade =
    !!myGradeDoc && !!oppGradeDoc && key(myGradeDoc._id) !== key(oppGradeDoc._id);
  // Trận khác lớp hoặc đề khác lớp của người mời → đánh dấu giao hữu để không lệch BXH khối.
  const friendly =
    crossGrade || (!!myGradeDoc && key(chosenGradeDoc._id) !== key(myGradeDoc._id));

  const isLive = mode === "live";
  const questionIds = await pickQuestionIds(chosenGradeDoc._id, subjectDoc._id);

  const challenge = await ArenaChallenge.create({
    creator: viewer._id,
    opponent: opponent._id,
    grade: chosenGradeDoc._id,
    subject: subjectDoc._id,
    questions: questionIds,
    live: isLive,
    realtime: isLive,
    crossGrade,
    friendly,
    status: "waiting",
    expiresAt: new Date(Date.now() + (isLive ? CHAT_LIVE_INVITE_MINUTES : CREATOR_PLAY_MINUTES) * 60000),
  });

  const creatorRun = await createRun({
    student: viewer._id,
    grade: chosenGradeDoc._id,
    subject: subjectDoc._id,
    mode: "duel",
    friendly,
    challenge: challenge._id,
    questionIds,
  });

  challenge.creatorRun = creatorRun._id;
  await challenge.save();

  const meta = {
    challengeId: key(challenge._id),
    subjectId: key(subjectDoc._id),
    subjectName: subjectDoc.name,
    gradeId: key(chosenGradeDoc._id),
    gradeName: chosenGradeDoc.name,
    live: isLive,
    crossGrade,
    friendly,
  };

  const msg = await DirectMessage.create({
    conversation: conv._id,
    sender: viewer._id,
    type: "challenge_invite",
    text: `Thách đấu ${subjectDoc.name} (${chosenGradeDoc.name})`,
    challenge: challenge._id,
    challengeMeta: meta,
  });

  const now = msg.createdAt || new Date();
  conv.lastMessage = { text: previewTextFor(msg), type: msg.type, sender: viewer._id, createdAt: now };
  conv.lastMessageAt = now;
  await conv.save();

  const populatedMsg = await DirectMessage.findById(msg._id)
    .populate({
      path: "challenge",
      populate: [
        { path: "subject", select: "name" },
        { path: "grade", select: "name order" },
        { path: "creatorRun", select: "score status" },
        { path: "opponentRun", select: "score status" },
      ],
    })
    .lean();

  const payloadMe = formatMessage(populatedMsg, me);
  const payloadOther = formatMessage(populatedMsg, otherId);

  emitToUser(me, "chat:message", { conversationId: key(conv._id), message: payloadMe });
  emitToUser(otherId, "chat:message", {
    conversationId: key(conv._id),
    message: payloadOther,
    senderName: viewer.fullName,
  });

  await notify(otherId, {
    type: "chat_challenge",
    icon: "swords",
    title: `${viewer.fullName} mời em đấu ${subjectDoc.name} (${chosenGradeDoc.name})!`,
    body: isLive ? "Đấu trực tuyến 1–1 ngay trong khung chat (hiệu lực 5 phút)" : "Mở khung chat để nhận lời thách đấu nhé!",
    link: `/tin-nhan/${key(conv._id)}`,
    meta: {
      kind: "chat-challenge",
      conversationId: key(conv._id),
      challengeId: key(challenge._id),
      userId: me,
    },
  });

  return {
    message: payloadMe,
    challengeId: key(challenge._id),
    live: isLive,
    run: isLive ? null : await startPayload(creatorRun),
  };
}

// Chấp nhận lời mời Đấu trực tuyến 1-1 gửi qua khung chat.
async function acceptChatLiveChallenge(viewer, challengeId) {
  const me = key(viewer._id);
  if (!mongoose.isValidObjectId(challengeId)) throw badRequest("Mã thách đấu không hợp lệ");

  const taken = await ArenaChallenge.findOneAndUpdate(
    {
      _id: challengeId,
      live: true,
      opponent: viewer._id,
      status: "waiting",
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        status: "accepted",
        acceptedAt: new Date(),
        expiresAt: new Date(Date.now() + LIVE_PLAY_MINUTES * 60000),
      },
    },
    { returnDocument: "after" }
  )
    .populate("creator", "fullName")
    .populate("subject", "name");

  if (!taken) throw badRequest("Lời mời đấu trực tuyến này đã hết hạn hoặc không còn nữa");

  const oppRun = await createRun({
    student: viewer._id,
    grade: taken.grade,
    subject: taken.subject._id,
    mode: "duel",
    friendly: !!taken.friendly,
    challenge: taken._id,
    questionIds: taken.questions,
  });

  taken.opponentRun = oppRun._id;
  await taken.save();

  const creatorId = key(taken.creator._id);
  emitToUser(creatorId, "chat:challenge_update", {
    challengeId: key(taken._id),
    status: "accepted",
    live: true,
    opponentName: viewer.fullName,
    subjectName: taken.subject?.name || "Đấu trường",
  });
  emitToUser(me, "chat:challenge_update", {
    challengeId: key(taken._id),
    status: "accepted",
    live: true,
  });

  await notify(creatorId, {
    type: "chat_challenge",
    icon: "swords",
    title: `${viewer.fullName} đã nhận lời đấu trực tuyến!`,
    body: `Vào phòng đấu môn ${taken.subject?.name || "Đấu trường"} ngay nhé!`,
    link: `/dau-truong?liveChallenge=${key(taken._id)}&opp=${encodeURIComponent(viewer.fullName)}&sub=${encodeURIComponent(taken.subject?.name || "")}`,
    meta: { kind: "chat-challenge-ready", challengeId: key(taken._id) },
  });

  return {
    challengeId: key(taken._id),
    opponentName: taken.creator?.fullName || "Bạn",
    subjectName: taken.subject?.name || "Đấu trường",
  };
}

// Từ chối lời mời thách đấu qua chat.
async function declineChatChallenge(viewer, challengeId) {
  const me = key(viewer._id);
  if (!mongoose.isValidObjectId(challengeId)) throw badRequest("Mã thách đấu không hợp lệ");
  const ch = await ArenaChallenge.findOneAndUpdate(
    { _id: challengeId, opponent: viewer._id, status: { $in: ["waiting", "open"] } },
    { $set: { status: "declined", respondedAt: new Date() } },
    { returnDocument: "after" }
  );
  if (!ch) throw badRequest("Lời mời này không còn từ chối được nữa");

  await ArenaRun.deleteMany({ challenge: ch._id, status: "playing" });
  emitToUser(ch.creator, "chat:challenge_update", { challengeId: key(ch._id), status: "declined" });
  emitToUser(me, "chat:challenge_update", { challengeId: key(ch._id), status: "declined" });
  return { declined: true };
}

// Huỷ lời mời thách đấu do chính mình tạo trong chat.
async function cancelChatChallenge(viewer, challengeId) {
  const me = key(viewer._id);
  if (!mongoose.isValidObjectId(challengeId)) throw badRequest("Mã thách đấu không hợp lệ");
  const ch = await ArenaChallenge.findOneAndUpdate(
    { _id: challengeId, creator: viewer._id, status: { $in: ["waiting", "open"] } },
    { $set: { status: "cancelled", respondedAt: new Date() } },
    { returnDocument: "after" }
  );
  if (!ch) throw badRequest("Không thể huỷ lời mời này nữa");

  await ArenaRun.deleteMany({ challenge: ch._id, status: "playing" });
  emitToUser(me, "chat:challenge_update", { challengeId: key(ch._id), status: "cancelled" });
  if (ch.opponent) emitToUser(ch.opponent, "chat:challenge_update", { challengeId: key(ch._id), status: "cancelled" });
  return { cancelled: true };
}

// Thả icon cảm xúc vào tin nhắn.
async function toggleMessageReaction(viewer, messageId, emoji) {
  if (!mongoose.isValidObjectId(messageId)) throw badRequest("Mã tin nhắn không hợp lệ");
  if (!ALLOWED_EMOJIS.includes(emoji)) throw badRequest("Biểu tượng cảm xúc không hợp lệ");

  const msg = await DirectMessage.findById(messageId);
  if (!msg || msg.deletedAt) throw notFound("Không tìm thấy tin nhắn");
  const { conv, otherId } = await getConversationForMember(viewer._id, msg.conversation);

  const me = key(viewer._id);
  const idx = msg.reactions.findIndex((r) => key(r.user) === me);
  if (idx >= 0 && msg.reactions[idx].emoji === emoji) {
    msg.reactions.splice(idx, 1);
  } else if (idx >= 0) {
    msg.reactions[idx].emoji = emoji;
  } else {
    msg.reactions.push({ user: viewer._id, emoji });
  }
  await msg.save();

  const reactions = msg.reactions.map((r) => ({ userId: key(r.user), emoji: r.emoji }));
  const payload = { conversationId: key(conv._id), messageId: key(msg._id), reactions };
  emitToUser(me, "chat:reaction", payload);
  emitToUser(otherId, "chat:reaction", payload);
  return { reactions };
}

// Thu hồi tin nhắn của chính mình.
async function deleteMessage(viewer, messageId) {
  if (!mongoose.isValidObjectId(messageId)) throw badRequest("Mã tin nhắn không hợp lệ");
  const msg = await DirectMessage.findById(messageId);
  if (!msg) throw notFound("Không tìm thấy tin nhắn");
  if (key(msg.sender) !== key(viewer._id)) throw forbidden("Chỉ thu hồi được tin nhắn của chính em");

  const { conv, otherId } = await getConversationForMember(viewer._id, msg.conversation);
  msg.deletedAt = new Date();
  await msg.save();

  const payload = { conversationId: key(conv._id), messageId: key(msg._id) };
  emitToUser(viewer._id, "chat:deleted", payload);
  emitToUser(otherId, "chat:deleted", payload);
  return { deleted: true };
}

module.exports = {
  getSummary,
  listConversations,
  getOrCreateConversation,
  listMessages,
  markRead,
  sendMessage,
  sendChallengeInvite,
  acceptChatLiveChallenge,
  declineChatChallenge,
  cancelChatChallenge,
  toggleMessageReaction,
  deleteMessage,
};
