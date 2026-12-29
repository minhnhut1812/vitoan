// ============================================================================
// BẢNG TIN & TƯỜNG CÁ NHÂN (DÙNG CHUNG LỚP 1–5):
// Đăng bài khoe kết quả/quà/Đấu trường/huy hiệu, thả cảm xúc, bình luận.
// ============================================================================
const mongoose = require("mongoose");
const Post = require("../models/Post");
const PostReaction = require("../models/PostReaction");
const { REACTION_TYPES } = require("../models/PostReaction");
const PostComment = require("../models/PostComment");
const Friendship = require("../models/Friendship");
const Attempt = require("../models/Attempt");
const TestAttempt = require("../models/TestAttempt");
const ArenaRun = require("../models/ArenaRun");
const ArenaChallenge = require("../models/ArenaChallenge");
const RewardRedemption = require("../models/RewardRedemption");
const StudentBadge = require("../models/StudentBadge");
const FarmProfile = require("../models/FarmProfile");
const FarmPet = require("../models/FarmPet");
const { badRequest, forbidden, notFound } = require("../utils/httpError");
const { isStaff } = require("../utils/rbac");
const { notify } = require("../utils/notify");
const { assertNotMuted, evaluateChildSafetyAsync, evaluatePostSafetyAsync, safeUnlinkPostImage } = require("../utils/socialModeration");
const { PUBLIC_USER_SELECT, formatStudentCard } = require("./friendService");

const key = (id) => String(id);
const MAX_IMAGES = 4;
const VALID_IMAGE_PATH = /^\/uploads\/posts\/[a-zA-Z0-9._-]+$/;

const REACTION_LABEL = {
  like: "thích",
  love: "yêu thích",
  fire: "thả lửa",
  clap: "vỗ tay chúc mừng",
  wow: "trầm trồ",
};

const AUTHOR_POPULATE = {
  path: "author",
  select: PUBLIC_USER_SELECT,
  populate: { path: "grade", select: "name slug order" },
};

const COMMENT_USER_POPULATE = {
  path: "user",
  select: PUBLIC_USER_SELECT,
  populate: { path: "grade", select: "name slug order" },
};

async function getFriendAndBlockedSets(userId) {
  const me = key(userId);
  const docs = await Friendship.find({
    status: { $in: ["accepted", "blocked"] },
    $or: [{ requester: me }, { recipient: me }],
  })
    .select("requester recipient status")
    .lean();

  const friendIds = new Set();
  const blockedIds = new Set();
  for (const d of docs) {
    const other = key(d.requester) === me ? key(d.recipient) : key(d.requester);
    if (d.status === "accepted") friendIds.add(other);
    else if (d.status === "blocked") blockedIds.add(other);
  }
  return { friendIds, blockedIds };
}

// Xác thực & tạo snapshot thẻ khoe thành tích từ dữ liệu thật của chính học sinh.
async function buildVerifiedAttachment(userId, raw) {
  if (!raw || !raw.kind || !raw.refId) return null;
  const { kind, refId } = raw;
  if (!mongoose.isValidObjectId(refId)) throw badRequest("Mã thành tích không hợp lệ");
  const me = key(userId);

  if (kind === "attempt") {
    const doc = await Attempt.findOne({ _id: refId, student: me })
      .populate({
        path: "lesson",
        select: "title grade subject",
        populate: [
          { path: "grade", select: "name order" },
          { path: "subject", select: "name slug" },
        ],
      })
      .populate("practiceSet", "title")
      .lean();
    if (!doc) throw notFound("Không tìm thấy kết quả luyện tập này");
    const percent = doc.totalQuestions ? Math.round((doc.score / doc.totalQuestions) * 100) : 0;
    return {
      kind,
      refId: doc._id,
      snapshot: {
        title: doc.practiceSet?.title || doc.lesson?.title || "Luyện tập",
        subjectName: doc.lesson?.subject?.name || "",
        gradeName: doc.lesson?.grade?.name || "",
        score: doc.score,
        total: doc.totalQuestions,
        percent,
        durationSeconds: doc.durationSeconds || 0,
        achievedAt: doc.createdAt,
      },
    };
  }

  if (kind === "test_attempt") {
    const doc = await TestAttempt.findOne({ _id: refId, student: me })
      .populate({
        path: "test",
        select: "title grade subject",
        populate: [
          { path: "grade", select: "name order" },
          { path: "subject", select: "name slug" },
        ],
      })
      .lean();
    if (!doc) throw notFound("Không tìm thấy kết quả bài kiểm tra này");
    const percent = doc.totalQuestions ? Math.round((doc.score / doc.totalQuestions) * 100) : 0;
    return {
      kind,
      refId: doc._id,
      snapshot: {
        title: doc.test?.title || "Bài kiểm tra",
        subjectName: doc.test?.subject?.name || "",
        gradeName: doc.test?.grade?.name || "",
        score: doc.score,
        total: doc.totalQuestions,
        percent,
        durationSeconds: doc.durationSeconds || 0,
        achievedAt: doc.createdAt,
      },
    };
  }

  if (kind === "arena_run") {
    const run = await ArenaRun.findOne({ _id: refId, student: me, status: "done" })
      .populate("subject", "name")
      .populate("grade", "name")
      .lean();
    if (!run) throw notFound("Không tìm thấy lượt Đấu trường này");

    // Nếu là lượt thách đấu và trận đã xong → nâng cấp thành thẻ trận đấu đầy đủ tỉ số.
    if (run.challenge) {
      const ch = await ArenaChallenge.findById(run.challenge)
        .populate("creator", "fullName")
        .populate("opponent", "fullName")
        .populate("creatorRun", "score durationSeconds")
        .populate("opponentRun", "score durationSeconds")
        .populate("subject", "name")
        .populate("grade", "name")
        .lean();
      if (ch && ch.status === "done") {
        const iAmCreator = key(ch.creator?._id) === me;
        const myRun = iAmCreator ? ch.creatorRun : ch.opponentRun;
        const oppRun = iAmCreator ? ch.opponentRun : ch.creatorRun;
        const opp = iAmCreator ? ch.opponent : ch.creator;
        const result = ch.draw ? "draw" : key(ch.winner) === me ? "win" : "lose";
        return {
          kind: "arena_challenge",
          refId: ch._id,
          snapshot: {
            subjectName: ch.subject?.name || run.subject?.name || "Đấu trường",
            gradeName: ch.grade?.name || run.grade?.name || "",
            live: !!ch.live,
            result,
            myScore: myRun?.score ?? run.score,
            theirScore: oppRun?.score ?? 0,
            total: run.totalQuestions || 10,
            opponentName: opp?.fullName || "Bạn học",
            maxCombo: run.maxCombo || 0,
            durationSeconds: run.durationSeconds || 0,
            achievedAt: ch.updatedAt || run.finishedAt || run.createdAt,
          },
        };
      }
    }

    return {
      kind: "arena_run",
      refId: run._id,
      snapshot: {
        subjectName: run.subject?.name || "Đấu trường",
        gradeName: run.grade?.name || "",
        mode: run.mode || "solo",
        score: run.score,
        total: run.totalQuestions || 10,
        maxCombo: run.maxCombo || 0,
        durationSeconds: run.durationSeconds || 0,
        achievedAt: run.finishedAt || run.createdAt,
      },
    };
  }

  if (kind === "arena_challenge") {
    const ch = await ArenaChallenge.findOne({
      _id: refId,
      status: "done",
      $or: [{ creator: me }, { opponent: me }],
    })
      .populate("creator", "fullName")
      .populate("opponent", "fullName")
      .populate("creatorRun", "score durationSeconds maxCombo totalQuestions")
      .populate("opponentRun", "score durationSeconds maxCombo totalQuestions")
      .populate("subject", "name")
      .populate("grade", "name")
      .lean();
    if (!ch) throw notFound("Không tìm thấy trận Đấu trường này");

    const iAmCreator = key(ch.creator?._id) === me;
    const myRun = iAmCreator ? ch.creatorRun : ch.opponentRun;
    const oppRun = iAmCreator ? ch.opponentRun : ch.creatorRun;
    const opp = iAmCreator ? ch.opponent : ch.creator;
    const result = ch.draw ? "draw" : key(ch.winner) === me ? "win" : "lose";
    return {
      kind,
      refId: ch._id,
      snapshot: {
        subjectName: ch.subject?.name || "Đấu trường",
        gradeName: ch.grade?.name || "",
        live: !!ch.live,
        result,
        myScore: myRun?.score ?? 0,
        theirScore: oppRun?.score ?? 0,
        total: myRun?.totalQuestions || 10,
        opponentName: opp?.fullName || "Bạn học",
        maxCombo: myRun?.maxCombo || 0,
        durationSeconds: myRun?.durationSeconds || 0,
        achievedAt: ch.updatedAt || ch.createdAt,
      },
    };
  }

  if (kind === "reward") {
    // Cho phép truyền refId là RewardRedemption._id hoặc Reward._id đã đổi gần nhất của học sinh.
    let doc = await RewardRedemption.findOne({ _id: refId, student: me, status: { $ne: "cancelled" } })
      .populate("reward", "name description costPoints icon type value")
      .lean();
    if (!doc) {
      doc = await RewardRedemption.findOne({ reward: refId, student: me, status: { $ne: "cancelled" } })
        .sort({ createdAt: -1 })
        .populate("reward", "name description costPoints icon type value")
        .lean();
    }
    if (!doc || !doc.reward) throw notFound("Không tìm thấy món quà em đã đổi");
    return {
      kind,
      refId: doc._id,
      snapshot: {
        name: doc.reward.name,
        description: doc.reward.description || "",
        rewardType: doc.reward.type || "other",
        value: doc.reward.value || "",
        pointsSpent: doc.pointsSpent,
        achievedAt: doc.createdAt,
      },
    };
  }

  if (kind === "badge") {
    // Cho phép truyền StudentBadge._id hoặc Badge._id mà học sinh đã đạt.
    let doc = await StudentBadge.findOne({ _id: refId, student: me })
      .populate("badge", "name description conditionType iconUrl")
      .lean();
    if (!doc) {
      doc = await StudentBadge.findOne({ badge: refId, student: me })
        .populate("badge", "name description conditionType iconUrl")
        .lean();
    }
    if (!doc || !doc.badge) throw notFound("Em chưa mở khoá huy hiệu này");
    return {
      kind,
      refId: doc._id,
      snapshot: {
        name: doc.badge.name,
        description: doc.badge.description || "",
        conditionType: doc.badge.conditionType || "lessons_completed",
        iconUrl: doc.badge.iconUrl || "",
        achievedAt: doc.achievedAt,
      },
    };
  }

  if (kind === "farm_milestone") {
    const [profile, pets] = await Promise.all([
      FarmProfile.findOne({ student: me }).lean(),
      FarmPet.find({ student: me, stage: "adult" }).select("nickname speciesCode").lean(),
    ]);
    if (!profile) throw notFound("Em chưa khởi tạo Nông trại học tập");
    return {
      kind,
      refId: profile._id,
      snapshot: {
        level: profile.level || 1,
        unlockedSlots: profile.unlockedSlots || 5,
        goldCoins: profile.goldCoins || 0,
        totalHarvests: profile.stats?.totalHarvests || 0,
        totalOrdersCompleted: profile.stats?.totalOrdersCompleted || 0,
        petsCount: pets.length,
        petNames: pets.slice(0, 3).map((p) => p.nickname || p.speciesCode),
        achievedAt: new Date(),
      },
    };
  }

  throw badRequest("Loại thành tích không được hỗ trợ");
}

function formatPost(post, viewerId, myReaction = null, viewerIsStaff = false) {
  return {
    id: key(post._id),
    author: formatStudentCard(post.author),
    authorGrade: post.authorGrade
      ? typeof post.authorGrade === "object"
        ? { _id: key(post.authorGrade._id), name: post.authorGrade.name, order: post.authorGrade.order }
        : { _id: key(post.authorGrade) }
      : post.author?.grade
      ? { _id: key(post.author.grade._id), name: post.author.grade.name, order: post.author.grade.order }
      : null,
    content: post.content || "",
    images: post.images || [],
    visibility: post.visibility,
    attachment: post.attachment || null,
    reactionCounts: {
      like: post.reactionCounts?.like || 0,
      love: post.reactionCounts?.love || 0,
      fire: post.reactionCounts?.fire || 0,
      clap: post.reactionCounts?.clap || 0,
      wow: post.reactionCounts?.wow || 0,
    },
    reactionTotal: post.reactionTotal || 0,
    commentCount: post.commentCount || 0,
    moderationStatus: post.moderationStatus || "approved",
    moderationReasons: post.moderationReasons || [],
    moderationNote: post.moderationNote || "",
    myReaction,
    canDelete: key(post.author?._id || post.author) === key(viewerId) || viewerIsStaff,
    createdAt: post.createdAt,
  };
}

async function attachReactions(posts, viewer) {
  if (!posts.length) return [];
  const postIds = posts.map((p) => p._id);
  const myReacts = await PostReaction.find({ post: { $in: postIds }, user: viewer._id })
    .select("post type")
    .lean();
  const map = new Map(myReacts.map((r) => [key(r.post), r.type]));
  const staff = isStaff(viewer);
  return posts.map((p) => formatPost(p, viewer._id, map.get(key(p._id)) || null, staff));
}

// Kiểm tra quyền xem 1 bài viết (tôn trọng chặn, kiểm duyệt & quyền riêng tư).
async function assertCanViewPost(viewer, post) {
  if (!post) throw notFound("Không tìm thấy bài viết này");
  const me = key(viewer._id);
  const authorId = key(post.author?._id || post.author);
  if (me === authorId || isStaff(viewer)) return;
  if (post.isHidden || (post.moderationStatus && post.moderationStatus !== "approved")) {
    throw notFound("Không tìm thấy bài viết này");
  }

  const pairKey = Friendship.makePairKey(me, authorId);
  const rel = await Friendship.findOne({ pairKey }).select("status").lean();
  if (rel?.status === "blocked") throw notFound("Không tìm thấy bài viết này");
  if (post.visibility === "private") throw forbidden("Bài viết này ở chế độ riêng tư");
  if (post.visibility === "friends" && rel?.status !== "accepted") {
    throw forbidden("Chỉ bạn bè mới xem được bài viết này");
  }
}

// Danh sách thành tích gần đây của chính học sinh để chọn khoe trong PostComposer.
async function listShareableAchievements(userId) {
  const me = key(userId);
  const [attempts, testAttempts, arenaRuns, arenaChallenges, redemptions, badges] = await Promise.all([
    Attempt.find({ student: me })
      .sort({ createdAt: -1 })
      .limit(8)
      .populate({
        path: "lesson",
        select: "title grade subject",
        populate: [
          { path: "grade", select: "name" },
          { path: "subject", select: "name" },
        ],
      })
      .populate("practiceSet", "title")
      .lean(),
    TestAttempt.find({ student: me })
      .sort({ createdAt: -1 })
      .limit(8)
      .populate({
        path: "test",
        select: "title grade subject",
        populate: [
          { path: "grade", select: "name" },
          { path: "subject", select: "name" },
        ],
      })
      .lean(),
    ArenaRun.find({ student: me, status: "done", mode: "solo" })
      .sort({ createdAt: -1 })
      .limit(6)
      .populate("subject", "name")
      .populate("grade", "name")
      .lean(),
    ArenaChallenge.find({ status: "done", $or: [{ creator: me }, { opponent: me }] })
      .sort({ updatedAt: -1 })
      .limit(6)
      .populate("creator", "fullName")
      .populate("opponent", "fullName")
      .populate("creatorRun", "score totalQuestions maxCombo durationSeconds")
      .populate("opponentRun", "score totalQuestions maxCombo durationSeconds")
      .populate("subject", "name")
      .populate("grade", "name")
      .lean(),
    RewardRedemption.find({ student: me, status: { $ne: "cancelled" } })
      .sort({ createdAt: -1 })
      .limit(8)
      .populate("reward", "name description type value")
      .lean(),
    StudentBadge.find({ student: me })
      .sort({ achievedAt: -1 })
      .limit(12)
      .populate("badge", "name description conditionType iconUrl")
      .lean(),
  ]);

  const practice = attempts.map((a) => ({
    kind: "attempt",
    refId: key(a._id),
    snapshot: {
      title: a.practiceSet?.title || a.lesson?.title || "Luyện tập",
      subjectName: a.lesson?.subject?.name || "",
      gradeName: a.lesson?.grade?.name || "",
      score: a.score,
      total: a.totalQuestions,
      percent: a.totalQuestions ? Math.round((a.score / a.totalQuestions) * 100) : 0,
      durationSeconds: a.durationSeconds || 0,
      achievedAt: a.createdAt,
    },
  }));

  const tests = testAttempts.map((t) => ({
    kind: "test_attempt",
    refId: key(t._id),
    snapshot: {
      title: t.test?.title || "Bài kiểm tra",
      subjectName: t.test?.subject?.name || "",
      gradeName: t.test?.grade?.name || "",
      score: t.score,
      total: t.totalQuestions,
      percent: t.totalQuestions ? Math.round((t.score / t.totalQuestions) * 100) : 0,
      durationSeconds: t.durationSeconds || 0,
      achievedAt: t.createdAt,
    },
  }));

  const arena = [
    ...arenaChallenges.map((ch) => {
      const iAmCreator = key(ch.creator?._id) === me;
      const myRun = iAmCreator ? ch.creatorRun : ch.opponentRun;
      const oppRun = iAmCreator ? ch.opponentRun : ch.creatorRun;
      const opp = iAmCreator ? ch.opponent : ch.creator;
      return {
        kind: "arena_challenge",
        refId: key(ch._id),
        snapshot: {
          subjectName: ch.subject?.name || "Đấu trường",
          gradeName: ch.grade?.name || "",
          live: !!ch.live,
          result: ch.draw ? "draw" : key(ch.winner) === me ? "win" : "lose",
          myScore: myRun?.score ?? 0,
          theirScore: oppRun?.score ?? 0,
          total: myRun?.totalQuestions || 10,
          opponentName: opp?.fullName || "Bạn học",
          maxCombo: myRun?.maxCombo || 0,
          durationSeconds: myRun?.durationSeconds || 0,
          achievedAt: ch.updatedAt || ch.createdAt,
        },
      };
    }),
    ...arenaRuns.map((r) => ({
      kind: "arena_run",
      refId: key(r._id),
      snapshot: {
        subjectName: r.subject?.name || "Đấu trường",
        gradeName: r.grade?.name || "",
        mode: "solo",
        score: r.score,
        total: r.totalQuestions || 10,
        maxCombo: r.maxCombo || 0,
        durationSeconds: r.durationSeconds || 0,
        achievedAt: r.finishedAt || r.createdAt,
      },
    })),
  ].sort((a, b) => new Date(b.snapshot.achievedAt) - new Date(a.snapshot.achievedAt));

  const rewards = redemptions
    .filter((r) => r.reward)
    .map((r) => ({
      kind: "reward",
      refId: key(r._id),
      snapshot: {
        name: r.reward.name,
        description: r.reward.description || "",
        rewardType: r.reward.type || "other",
        value: r.reward.value || "",
        pointsSpent: r.pointsSpent,
        achievedAt: r.createdAt,
      },
    }));

  const badgeItems = badges
    .filter((b) => b.badge)
    .map((b) => ({
      kind: "badge",
      refId: key(b._id),
      snapshot: {
        name: b.badge.name,
        description: b.badge.description || "",
        conditionType: b.badge.conditionType || "lessons_completed",
        iconUrl: b.badge.iconUrl || "",
        achievedAt: b.achievedAt,
      },
    }));

  return { practice, tests, arena, rewards, badges: badgeItems };
}

// Tạo bài đăng mới (tự động kiểm duyệt theo tiêu chuẩn lớp 1–5).
async function createPost(viewer, body = {}) {
  assertNotMuted(viewer);
  const content = typeof body.content === "string" ? body.content.trim() : "";
  if (content.length > 1000) throw badRequest("Nội dung bài viết tối đa 1000 ký tự");

  const visibility = ["public", "friends", "private"].includes(body.visibility) ? body.visibility : "public";
  const rawImages = Array.isArray(body.images) ? body.images : [];
  if (rawImages.length > MAX_IMAGES) throw badRequest(`Mỗi bài chỉ đính kèm tối đa ${MAX_IMAGES} ảnh`);

  const images = [];
  for (const img of rawImages) {
    const s = String(img || "").trim();
    if (!VALID_IMAGE_PATH.test(s)) throw badRequest("Đường dẫn ảnh đính kèm không hợp lệ");
    images.push(s);
  }

  const attachment = body.attachment ? await buildVerifiedAttachment(viewer._id, body.attachment) : null;

  if (!content && images.length === 0 && !attachment) {
    throw badRequest("Em hãy viết nội dung, thêm ảnh hoặc chọn thành tích để khoe nhé!");
  }

  const safety = await evaluatePostSafetyAsync({ content, images });
  if (safety.blocked) {
    for (const r of safety.imageResults || []) {
      if (r.verdict === "block") safeUnlinkPostImage(r.url);
    }
    throw badRequest(`Không thể đăng bài do hình ảnh không phù hợp với học sinh tiểu học lớp 1–5: ${safety.reasons[0]}`);
  }
  const needsReview = !safety.clean;

  const post = await Post.create({
    author: viewer._id,
    authorGrade: viewer.grade?._id || viewer.grade || undefined,
    content,
    images,
    visibility,
    attachment,
    isHidden: needsReview,
    moderationStatus: needsReview ? "pending" : "approved",
    moderationReasons: needsReview ? safety.reasons : [],
  });

  await post.populate([AUTHOR_POPULATE, { path: "authorGrade", select: "name order" }]);

  if (needsReview) {
    await notify(viewer._id, {
      type: "moderation_pending",
      icon: "clock",
      title: "Bài đăng của em đang chờ thầy/cô duyệt",
      body: `Hệ thống tự động phát hiện yếu tố cần kiểm tra cho lứa tuổi lớp 1–5 (${safety.reasons[0]}). Bài sẽ hiển thị sau khi được duyệt.`,
      link: "/trang-ca-nhan/me",
      meta: { kind: "moderation-pending", postId: key(post._id) },
    });
  } else if (visibility !== "private") {
    // Báo cho bạn bè khi em đăng bài mới hợp lệ (không áp dụng cho bài riêng tư).
    const { friendIds } = await getFriendAndBlockedSets(viewer._id);
    if (friendIds.size > 0) {
      const snippet = content
        ? content.slice(0, 90)
        : attachment?.snapshot?.title || attachment?.snapshot?.name || "Vừa chia sẻ một thành tích mới trên Bảng tin!";
      const targets = [...friendIds].slice(0, 100);
      Promise.all(
        targets.map((fid) =>
          notify(fid, {
            type: "friend_post",
            icon: "sparkles",
            title: `${viewer.fullName} vừa đăng bài mới`,
            body: snippet,
            link: `/cong-dong?post=${key(post._id)}`,
            meta: { kind: "friend-post", postId: key(post._id), userId: key(viewer._id) },
          })
        )
      ).catch(() => {});
    }
  }

  return {
    ...formatPost(post, viewer._id, null, isStaff(viewer)),
    pendingApproval: needsReview,
  };
}

// Bảng tin chung lớp 1–5 (scope=all | friends, lọc lớp grade, phân trang cursor).
async function getFeed(viewer, { scope = "all", grade = "", cursor = "", limit = 10 } = {}) {
  const me = key(viewer._id);
  const { friendIds, blockedIds } = await getFriendAndBlockedSets(me);
  const friendObjIds = [...friendIds].map((id) => new mongoose.Types.ObjectId(id));
  const blockedObjIds = [...blockedIds].map((id) => new mongoose.Types.ObjectId(id));
  const meObjId = new mongoose.Types.ObjectId(me);

  const filter = { isHidden: { $ne: true } };
  if (cursor && mongoose.isValidObjectId(cursor)) {
    filter._id = { $lt: new mongoose.Types.ObjectId(cursor) };
  }
  if (grade && mongoose.isValidObjectId(grade)) {
    filter.authorGrade = new mongoose.Types.ObjectId(grade);
  }

  if (scope === "friends") {
    filter.$or = [
      { author: meObjId },
      { author: { $in: friendObjIds }, visibility: { $in: ["public", "friends"] } },
    ];
  } else {
    filter.$and = [
      ...(blockedObjIds.length ? [{ author: { $nin: blockedObjIds } }] : []),
      {
        $or: [
          { visibility: "public" },
          { author: meObjId },
          ...(friendObjIds.length ? [{ author: { $in: friendObjIds }, visibility: "friends" }] : []),
        ],
      },
    ];
  }

  const pageSize = Math.min(20, Math.max(1, Number(limit) || 10));
  const docs = await Post.find(filter)
    .sort({ _id: -1 })
    .limit(pageSize + 1)
    .populate(AUTHOR_POPULATE)
    .populate("authorGrade", "name order")
    .lean();

  const hasMore = docs.length > pageSize;
  const sliced = hasMore ? docs.slice(0, pageSize) : docs;
  const items = await attachReactions(sliced, viewer);

  return {
    items,
    nextCursor: hasMore && sliced.length ? key(sliced[sliced.length - 1]._id) : null,
  };
}

// Bài viết trên Tường cá nhân của một học sinh.
async function getUserPosts(viewer, targetId, { cursor = "", limit = 10 } = {}) {
  const me = key(viewer._id);
  const resolvedId = !targetId || targetId === "me" ? me : targetId;
  if (!mongoose.isValidObjectId(resolvedId)) throw badRequest("Mã học sinh không hợp lệ");

  const isMe = key(resolvedId) === me;
  let allowedVisibilities = ["public"];

  if (isMe || isStaff(viewer)) {
    allowedVisibilities = ["public", "friends", "private"];
  } else {
    const pairKey = Friendship.makePairKey(me, resolvedId);
    const rel = await Friendship.findOne({ pairKey }).select("status").lean();
    if (rel?.status === "blocked") throw notFound("Không tìm thấy trang cá nhân này");
    if (rel?.status === "accepted") allowedVisibilities = ["public", "friends"];
  }

  const filter = {
    author: new mongoose.Types.ObjectId(resolvedId),
    visibility: { $in: allowedVisibilities },
  };
  if (!isMe && !isStaff(viewer)) {
    filter.isHidden = { $ne: true };
  }
  if (cursor && mongoose.isValidObjectId(cursor)) {
    filter._id = { $lt: new mongoose.Types.ObjectId(cursor) };
  }

  const pageSize = Math.min(20, Math.max(1, Number(limit) || 10));
  const docs = await Post.find(filter)
    .sort({ _id: -1 })
    .limit(pageSize + 1)
    .populate(AUTHOR_POPULATE)
    .populate("authorGrade", "name order")
    .lean();

  const hasMore = docs.length > pageSize;
  const sliced = hasMore ? docs.slice(0, pageSize) : docs;
  const items = await attachReactions(sliced, viewer);

  return {
    items,
    nextCursor: hasMore && sliced.length ? key(sliced[sliced.length - 1]._id) : null,
  };
}

async function getOnePost(viewer, postId) {
  if (!mongoose.isValidObjectId(postId)) throw badRequest("Mã bài viết không hợp lệ");
  const doc = await Post.findById(postId)
    .populate(AUTHOR_POPULATE)
    .populate("authorGrade", "name order")
    .lean();
  await assertCanViewPost(viewer, doc);
  const [item] = await attachReactions([doc], viewer);
  return item;
}

async function deletePost(viewer, postId) {
  if (!mongoose.isValidObjectId(postId)) throw badRequest("Mã bài viết không hợp lệ");
  const post = await Post.findById(postId);
  if (!post) throw notFound("Không tìm thấy bài viết");
  if (key(post.author) !== key(viewer._id) && !isStaff(viewer)) {
    throw forbidden("Em không có quyền xoá bài viết này");
  }
  const postImages = Array.isArray(post.images) ? [...post.images] : [];
  await Promise.all([
    post.deleteOne(),
    PostReaction.deleteMany({ post: post._id }),
    PostComment.deleteMany({ post: post._id }),
  ]);
  for (const img of postImages) safeUnlinkPostImage(img);
  return { deleted: true };
}

// Thả / đổi / bỏ cảm xúc trên bài viết.
async function toggleReaction(viewer, postId, type) {
  if (!mongoose.isValidObjectId(postId)) throw badRequest("Mã bài viết không hợp lệ");
  if (!REACTION_TYPES.includes(type)) throw badRequest("Loại cảm xúc không hợp lệ");

  const post = await Post.findById(postId);
  await assertCanViewPost(viewer, post);

  const existing = await PostReaction.findOne({ post: post._id, user: viewer._id });
  let myReaction = type;
  let shouldNotify = false;

  if (existing && existing.type === type) {
    await existing.deleteOne();
    myReaction = null;
  } else if (existing) {
    existing.type = type;
    await existing.save();
  } else {
    await PostReaction.create({ post: post._id, user: viewer._id, type });
    shouldNotify = true;
  }

  // Tính lại tổng từng loại cảm xúc để đảm bảo chính xác tuyệt đối.
  const agg = await PostReaction.aggregate([
    { $match: { post: post._id } },
    { $group: { _id: "$type", count: { $sum: 1 } } },
  ]);
  const counts = { like: 0, love: 0, fire: 0, clap: 0, wow: 0 };
  let total = 0;
  for (const row of agg) {
    if (counts[row._id] !== undefined) {
      counts[row._id] = row.count;
      total += row.count;
    }
  }
  post.reactionCounts = counts;
  post.reactionTotal = total;
  await post.save();

  if (shouldNotify && key(post.author) !== key(viewer._id)) {
    const verb = REACTION_LABEL[type] || "thả cảm xúc";
    await notify(post.author, {
      type: "post_reaction",
      icon: type === "fire" ? "fire" : "party",
      title: `${viewer.fullName} đã ${verb} bài viết của em`,
      body: post.content ? post.content.slice(0, 90) : "Nhấn để xem bài viết trên Bảng tin nhé!",
      link: `/cong-dong?post=${key(post._id)}`,
      meta: { kind: "post-reaction", postId: key(post._id), reaction: type, userId: key(viewer._id) },
    });
  }

  return { myReaction, reactionCounts: counts, reactionTotal: total };
}

// Danh sách bình luận của bài viết.
async function listComments(viewer, postId, { limit = 50 } = {}) {
  if (!mongoose.isValidObjectId(postId)) throw badRequest("Mã bài viết không hợp lệ");
  const post = await Post.findById(postId).select("author visibility isHidden").lean();
  await assertCanViewPost(viewer, post);

  const me = key(viewer._id);
  const staff = isStaff(viewer);
  const maxLimit = Math.min(100, Math.max(1, Number(limit) || 50));

  const docs = await PostComment.find({ post: postId, isHidden: { $ne: true } })
    .sort({ createdAt: 1 })
    .limit(maxLimit)
    .populate(COMMENT_USER_POPULATE)
    .lean();

  return docs.map((c) => ({
    id: key(c._id),
    postId: key(c.post),
    parentComment: c.parentComment ? key(c.parentComment) : null,
    text: c.text,
    user: formatStudentCard(c.user),
    likeCount: (c.likes || []).length,
    liked: (c.likes || []).some((id) => key(id) === me),
    canDelete: key(c.user?._id || c.user) === me || key(post.author) === me || staff,
    createdAt: c.createdAt,
  }));
}

// Tạo bình luận (hỗ trợ trả lời 1 cấp + tự động kiểm duyệt lớp 1–5).
async function createComment(viewer, postId, { text, parentComment = null } = {}) {
  assertNotMuted(viewer);
  if (!mongoose.isValidObjectId(postId)) throw badRequest("Mã bài viết không hợp lệ");
  const clean = typeof text === "string" ? text.trim() : "";
  if (!clean) throw badRequest("Nội dung bình luận không được để trống");
  if (clean.length > 500) throw badRequest("Bình luận tối đa 500 ký tự");

  const post = await Post.findById(postId);
  await assertCanViewPost(viewer, post);

  let parentDoc = null;
  if (parentComment) {
    if (!mongoose.isValidObjectId(parentComment)) throw badRequest("Bình luận gốc không hợp lệ");
    parentDoc = await PostComment.findOne({ _id: parentComment, post: post._id, isHidden: { $ne: true } });
    if (!parentDoc) throw notFound("Không tìm thấy bình luận để trả lời");
    if (parentDoc.parentComment) {
      parentDoc = await PostComment.findById(parentDoc.parentComment);
    }
  }

  const safety = await evaluateChildSafetyAsync(clean);
  const needsReview = !safety.clean;

  const comment = await PostComment.create({
    post: post._id,
    user: viewer._id,
    parentComment: parentDoc ? parentDoc._id : null,
    text: clean,
    isHidden: needsReview,
    moderationStatus: needsReview ? "pending" : "approved",
    moderationReasons: needsReview ? safety.reasons : [],
  });

  if (!needsReview) {
    post.commentCount = await PostComment.countDocuments({ post: post._id, isHidden: { $ne: true } });
    await post.save();
  }
  await comment.populate(COMMENT_USER_POPULATE);

  const me = key(viewer._id);
  if (needsReview) {
    await notify(viewer._id, {
      type: "moderation_pending",
      icon: "clock",
      title: "Bình luận của em đang chờ thầy/cô duyệt",
      body: `Nội dung có yếu tố cần kiểm tra cho lớp 1–5 (${safety.reasons[0]}).`,
      link: `/cong-dong?post=${key(post._id)}`,
      meta: { kind: "moderation-pending", postId: key(post._id) },
    });
  } else {
    const notified = new Set([me]);
    if (!notified.has(key(post.author))) {
      notified.add(key(post.author));
      await notify(post.author, {
        type: "post_comment",
        icon: "chat",
        title: `${viewer.fullName} đã bình luận bài viết của em`,
        body: clean.slice(0, 100),
        link: `/cong-dong?post=${key(post._id)}`,
        meta: { kind: "post-comment", postId: key(post._id), commentId: key(comment._id), userId: me },
      });
    }
    if (parentDoc && !notified.has(key(parentDoc.user))) {
      notified.add(key(parentDoc.user));
      await notify(parentDoc.user, {
        type: "post_comment",
        icon: "chat",
        title: `${viewer.fullName} đã trả lời bình luận của em`,
        body: clean.slice(0, 100),
        link: `/cong-dong?post=${key(post._id)}`,
        meta: { kind: "post-comment", postId: key(post._id), commentId: key(comment._id), userId: me },
      });
    }
  }

  return {
    comment: {
      id: key(comment._id),
      postId: key(post._id),
      parentComment: comment.parentComment ? key(comment.parentComment) : null,
      text: comment.text,
      user: formatStudentCard(comment.user),
      likeCount: 0,
      liked: false,
      canDelete: true,
      moderationStatus: comment.moderationStatus,
      moderationReasons: comment.moderationReasons || [],
      createdAt: comment.createdAt,
    },
    commentCount: post.commentCount,
    pendingApproval: needsReview,
    moderationReasons: comment.moderationReasons || [],
  };
}

async function toggleCommentLike(viewer, commentId) {
  if (!mongoose.isValidObjectId(commentId)) throw badRequest("Mã bình luận không hợp lệ");
  const comment = await PostComment.findById(commentId);
  if (!comment || comment.isHidden) throw notFound("Không tìm thấy bình luận");

  const post = await Post.findById(comment.post).select("author visibility isHidden").lean();
  await assertCanViewPost(viewer, post);

  const me = key(viewer._id);
  const idx = comment.likes.findIndex((id) => key(id) === me);
  const liked = idx < 0;
  if (idx >= 0) comment.likes.splice(idx, 1);
  else comment.likes.push(viewer._id);
  await comment.save();

  if (liked && key(comment.user) !== me) {
    await notify(comment.user, {
      type: "comment_like",
      icon: "party",
      title: `${viewer.fullName} đã thích bình luận của em`,
      body: comment.text.slice(0, 90),
      link: `/cong-dong?post=${key(comment.post)}`,
      meta: { kind: "comment-like", postId: key(comment.post), commentId: key(comment._id), userId: me },
    });
  }

  return { likeCount: comment.likes.length, liked };
}

async function deleteComment(viewer, commentId) {
  if (!mongoose.isValidObjectId(commentId)) throw badRequest("Mã bình luận không hợp lệ");
  const comment = await PostComment.findById(commentId);
  if (!comment) throw notFound("Không tìm thấy bình luận");

  const post = await Post.findById(comment.post);
  const me = key(viewer._id);
  const isOwner = key(comment.user) === me;
  const isPostAuthor = post && key(post.author) === me;
  if (!isOwner && !isPostAuthor && !isStaff(viewer)) {
    throw forbidden("Em không có quyền xoá bình luận này");
  }

  await PostComment.deleteMany({ $or: [{ _id: comment._id }, { parentComment: comment._id }] });
  let commentCount = 0;
  if (post) {
    commentCount = await PostComment.countDocuments({ post: post._id, isHidden: { $ne: true } });
    post.commentCount = commentCount;
    await post.save();
  }
  return { deleted: true, commentCount };
}

module.exports = {
  listShareableAchievements,
  createPost,
  getFeed,
  getUserPosts,
  getOnePost,
  deletePost,
  toggleReaction,
  listComments,
  createComment,
  toggleCommentLike,
  deleteComment,
};
