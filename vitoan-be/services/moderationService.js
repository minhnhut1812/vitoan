// ============================================================================
// QUẢN TRỊ KIỂM DUYỆT CỘNG ĐỒNG & BÁO CÁO VI PHẠM (LỚP 1–5)
// - Duyệt / Từ chối bài đăng & bình luận chờ duyệt.
// - Khi không duyệt hoặc xác nhận vi phạm: gửi thông báo tới học sinh,
//   tăng bộ đếm socialViolationCount; nếu quá 5 lần (> 5) → tự động khoá
//   tương tác tạm thời 7 ngày.
// ============================================================================
const mongoose = require("mongoose");
const User = require("../models/User");
const Post = require("../models/Post");
const PostComment = require("../models/PostComment");
const DirectMessage = require("../models/DirectMessage");
const ContentReport = require("../models/ContentReport");
const { REPORT_REASONS } = require("../models/ContentReport");
const Friendship = require("../models/Friendship");
const { badRequest, notFound, conflict } = require("../utils/httpError");
const { escapeRegExp } = require("../utils/regex");
const { notify } = require("../utils/notify");
const { AUTO_MUTE_THRESHOLD, AUTO_MUTE_DAYS, evaluateChildSafety, evaluatePostSafetyAsync } = require("../utils/socialModeration");

const key = (id) => String(id);
const PAGE_SIZE = 15;

const REASON_LABELS = {
  inappropriate_language: "Ngôn từ chưa lịch sự",
  bullying: "Trêu chọc / bắt nạt bạn bè",
  unsafe_content: "Nội dung chưa phù hợp lứa tuổi lớp 1–5",
  personal_info: "Chia sẻ thông tin cá nhân / link ngoài",
  spam: "Đăng lặp / làm phiền",
  other: "Lý do khác",
};

// Ghi nhận 1 lần vi phạm cho học sinh; nếu vượt quá 5 lần (>5) → tự khoá tương tác tạm thời.
async function recordViolation(studentId, { contentLabel = "Nội dung", reason = "Không phù hợp quy định lớp 1–5", link = "/trang-ca-nhan/me" } = {}) {
  const user = await User.findByIdAndUpdate(
    studentId,
    { $inc: { socialViolationCount: 1 } },
    { returnDocument: "after" }
  ).select("fullName socialViolationCount socialMutedUntil");
  if (!user) return { violationCount: 0, autoMuted: false };

  const count = user.socialViolationCount || 1;
  let autoMuted = false;
  let mutedUntil = user.socialMutedUntil || null;

  if (count > AUTO_MUTE_THRESHOLD) {
    autoMuted = true;
    mutedUntil = new Date(Date.now() + AUTO_MUTE_DAYS * 24 * 3600 * 1000);
    await User.updateOne(
      { _id: studentId },
      {
        $set: {
          socialMutedUntil: mutedUntil,
          socialMuteReason: `Đăng tải nội dung không hợp lệ quá ${AUTO_MUTE_THRESHOLD} lần (${count} lần)`,
        },
      }
    );

    await notify(studentId, {
      type: "moderation_muted",
      icon: "warning",
      title: `Tạm khoá tương tác ${AUTO_MUTE_DAYS} ngày (vi phạm lần ${count})`,
      body: `${contentLabel} không được duyệt (${reason}). Do đã vượt quá ${AUTO_MUTE_THRESHOLD} lần vi phạm, em tạm không thể đăng bài, bình luận hay nhắn tin đến ${mutedUntil.toLocaleDateString("vi-VN")}. Em vẫn học và luyện tập bình thường nhé!`,
      link,
      meta: { kind: "moderation-muted", violationCount: count, mutedUntil },
    });
  } else {
    await notify(studentId, {
      type: "moderation_rejected",
      icon: "warning",
      title: `${contentLabel} của em không được duyệt`,
      body: `Lý do: ${reason}. Cảnh báo lần ${count}/${AUTO_MUTE_THRESHOLD} (quá ${AUTO_MUTE_THRESHOLD} lần sẽ bị tạm khoá tương tác).`,
      link,
      meta: { kind: "moderation-rejected", violationCount: count },
    });
  }

  return { violationCount: count, autoMuted, mutedUntil };
}

// ---------- HỌC SINH GỬI BÁO CÁO VI PHẠM ----------
async function createReport(reporter, { targetType, targetId, reason, detail = "" } = {}) {
  if (!["post", "comment", "user", "message"].includes(targetType)) {
    throw badRequest("Loại đối tượng báo cáo không hợp lệ");
  }
  if (!targetId || !mongoose.isValidObjectId(targetId)) {
    throw badRequest("Mã đối tượng báo cáo không hợp lệ");
  }
  if (!REPORT_REASONS.includes(reason)) {
    throw badRequest("Vui lòng chọn lý do báo cáo");
  }

  const me = key(reporter._id);
  const dup = await ContentReport.findOne({
    reporter: me,
    targetType,
    targetId,
    status: "pending",
  }).lean();
  if (dup) throw conflict("Em đã gửi báo cáo nội dung này rồi, thầy/cô đang xem xét nhé!");

  let targetUser = null;
  let targetSnapshot = null;

  if (targetType === "post") {
    const post = await Post.findById(targetId).populate("author", "fullName username").lean();
    if (!post) throw notFound("Không tìm thấy bài viết này");
    if (key(post.author?._id) === me) throw badRequest("Em không thể tự báo cáo bài viết của mình");
    targetUser = post.author._id;
    targetSnapshot = {
      text: post.content || "(Bài viết đính kèm ảnh/thành tích)",
      images: post.images || [],
      authorName: post.author.fullName,
    };
  } else if (targetType === "comment") {
    const cmt = await PostComment.findById(targetId).populate("user", "fullName username").lean();
    if (!cmt) throw notFound("Không tìm thấy bình luận này");
    if (key(cmt.user?._id) === me) throw badRequest("Em không thể tự báo cáo bình luận của mình");
    targetUser = cmt.user._id;
    targetSnapshot = {
      text: cmt.text,
      postId: key(cmt.post),
      authorName: cmt.user.fullName,
    };
  } else if (targetType === "message") {
    const msg = await DirectMessage.findById(targetId).populate("sender", "fullName username").lean();
    if (!msg) throw notFound("Không tìm thấy tin nhắn này");
    if (key(msg.sender?._id) === me) throw badRequest("Em không thể tự báo cáo tin nhắn của mình");
    targetUser = msg.sender._id;
    targetSnapshot = {
      text: msg.text || (msg.type === "voice" ? "[Tin nhắn thoại]" : `[${msg.type}]`),
      mediaUrl: msg.mediaUrl || "",
      authorName: msg.sender.fullName,
    };
  } else if (targetType === "user") {
    const u = await User.findById(targetId).select("fullName username bio role").lean();
    if (!u || u.role !== "Student") throw notFound("Không tìm thấy tài khoản này");
    if (key(u._id) === me) throw badRequest("Em không thể tự báo cáo chính mình");
    targetUser = u._id;
    targetSnapshot = { text: u.bio || "(Báo cáo tài khoản)", authorName: u.fullName, username: u.username };
  }

  const report = await ContentReport.create({
    reporter: reporter._id,
    targetType,
    targetId,
    targetUser,
    reason,
    detail: String(detail || "").trim().slice(0, 400),
    targetSnapshot,
  });

  // Nếu 1 bài viết / bình luận nhận >= 2 báo cáo từ học sinh khác nhau → tự ẩn chuyển sang Chờ duyệt!
  if (targetType === "post" || targetType === "comment") {
    const count = await ContentReport.countDocuments({ targetType, targetId, status: "pending" });
    if (count >= 2) {
      if (targetType === "post") {
        await Post.updateOne(
          { _id: targetId, moderationStatus: "approved" },
          {
            $set: { moderationStatus: "pending", isHidden: true },
            $addToSet: { moderationReasons: "Có nhiều báo cáo từ bạn học — cần kiểm tra" },
          }
        );
      } else {
        const cmt = await PostComment.findOneAndUpdate(
          { _id: targetId, moderationStatus: "approved" },
          {
            $set: { moderationStatus: "pending", isHidden: true },
            $addToSet: { moderationReasons: "Có nhiều báo cáo từ bạn học — cần kiểm tra" },
          },
          { returnDocument: "after" }
        );
        if (cmt) {
          const validCount = await PostComment.countDocuments({ post: cmt.post, isHidden: { $ne: true }, moderationStatus: "approved" });
          await Post.updateOne({ _id: cmt.post }, { $set: { commentCount: validCount } });
        }
      }
    }
  }

  return { id: key(report._id), status: report.status };
}

// ---------- QUẢN TRỊ KIỂM DUYỆT ----------
async function getSummary() {
  const now = new Date();
  const [pendingPosts, pendingComments, pendingReports, mutedUsers, violators] = await Promise.all([
    Post.countDocuments({ moderationStatus: "pending" }),
    PostComment.countDocuments({ moderationStatus: "pending" }),
    ContentReport.countDocuments({ status: "pending" }),
    User.countDocuments({ role: "Student", socialMutedUntil: { $gt: now } }),
    User.countDocuments({ role: "Student", socialViolationCount: { $gt: 0 } }),
  ]);
  return {
    pendingPosts,
    pendingComments,
    pendingReports,
    mutedUsers,
    violators,
    totalPending: pendingPosts + pendingComments + pendingReports,
  };
}

async function listPosts({ status = "pending", q = "", page: pageInput = 1 } = {}) {
  const page = Math.max(1, Number(pageInput) || 1);
  const filter = {};
  if (["pending", "approved", "rejected"].includes(status)) {
    filter.moderationStatus = status;
  }
  if (q && q.trim()) {
    const re = new RegExp(escapeRegExp(q.trim()), "i");
    const users = await User.find({ $or: [{ fullName: re }, { username: re }] }).select("_id").limit(100).lean();
    filter.$or = [{ content: re }, { author: { $in: users.map((u) => u._id) } }];
  }

  const [items, total] = await Promise.all([
    Post.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate({
        path: "author",
        select: "fullName username avatarUrl grade socialViolationCount socialMutedUntil",
        populate: { path: "grade", select: "name" },
      })
      .populate("reviewedBy", "fullName")
      .lean(),
    Post.countDocuments(filter),
  ]);

  return { items, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

async function approvePost(adminUser, postId) {
  if (!mongoose.isValidObjectId(postId)) throw badRequest("Mã bài viết không hợp lệ");
  const post = await Post.findById(postId).populate("author", "fullName");
  if (!post) throw notFound("Không tìm thấy bài viết");

  const wasPending = post.moderationStatus !== "approved";
  post.moderationStatus = "approved";
  post.isHidden = false;
  post.moderationNote = "";
  post.reviewedBy = adminUser._id;
  post.reviewedAt = new Date();
  await post.save();

  if (wasPending) {
    await notify(post.author._id, {
      type: "moderation_approved",
      icon: "party",
      title: "Bài viết của em đã được duyệt!",
      body: "Thầy/cô đã kiểm tra và cho phép bài viết hiển thị trên Bảng tin lớp 1–5.",
      link: `/cong-dong?post=${key(post._id)}`,
      meta: { kind: "friend-post", postId: key(post._id) },
    });

    // Báo cho bạn bè khi bài vừa được duyệt hiển thị công khai.
    if (post.visibility !== "private") {
      const fDocs = await Friendship.find({
        status: "accepted",
        $or: [{ requester: post.author._id }, { recipient: post.author._id }],
      })
        .select("requester recipient")
        .lean();
      const friendIds = fDocs
        .map((d) => (key(d.requester) === key(post.author._id) ? key(d.recipient) : key(d.requester)))
        .slice(0, 100);
      Promise.all(
        friendIds.map((fid) =>
          notify(fid, {
            type: "friend_post",
            icon: "sparkles",
            title: `${post.author.fullName} vừa đăng bài mới`,
            body: (post.content || "Vừa chia sẻ một bài viết mới trên Bảng tin!").slice(0, 90),
            link: `/cong-dong?post=${key(post._id)}`,
            meta: { kind: "friend-post", postId: key(post._id), userId: key(post.author._id) },
          })
        )
      ).catch(() => {});
    }
  }

  return { id: key(post._id), moderationStatus: post.moderationStatus };
}

async function rejectPost(adminUser, postId, { note = "" } = {}) {
  if (!mongoose.isValidObjectId(postId)) throw badRequest("Mã bài viết không hợp lệ");
  const post = await Post.findById(postId);
  if (!post) throw notFound("Không tìm thấy bài viết");

  const alreadyRejected = post.moderationStatus === "rejected";
  const reason = String(note || "").trim() || post.moderationReasons?.[0] || "Nội dung chưa phù hợp quy định lớp 1–5";
  post.moderationStatus = "rejected";
  post.isHidden = true;
  post.moderationNote = reason;
  post.reviewedBy = adminUser._id;
  post.reviewedAt = new Date();
  await post.save();

  let penalty = null;
  if (!alreadyRejected) {
    penalty = await recordViolation(post.author, {
      contentLabel: "Bài đăng",
      reason,
      link: "/trang-ca-nhan/me",
    });
  }

  return { id: key(post._id), moderationStatus: post.moderationStatus, penalty };
}

async function listComments({ status = "pending", q = "", page: pageInput = 1 } = {}) {
  const page = Math.max(1, Number(pageInput) || 1);
  const filter = {};
  if (["pending", "approved", "rejected"].includes(status)) {
    filter.moderationStatus = status;
  }
  if (q && q.trim()) {
    const re = new RegExp(escapeRegExp(q.trim()), "i");
    const users = await User.find({ $or: [{ fullName: re }, { username: re }] }).select("_id").limit(100).lean();
    filter.$or = [{ text: re }, { user: { $in: users.map((u) => u._id) } }];
  }

  const [items, total] = await Promise.all([
    PostComment.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate({
        path: "user",
        select: "fullName username avatarUrl grade socialViolationCount socialMutedUntil",
        populate: { path: "grade", select: "name" },
      })
      .populate("post", "content")
      .populate("reviewedBy", "fullName")
      .lean(),
    PostComment.countDocuments(filter),
  ]);

  return { items, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

async function approveComment(adminUser, commentId) {
  if (!mongoose.isValidObjectId(commentId)) throw badRequest("Mã bình luận không hợp lệ");
  const comment = await PostComment.findById(commentId).populate("user", "fullName");
  if (!comment) throw notFound("Không tìm thấy bình luận");

  const wasPending = comment.moderationStatus !== "approved";
  comment.moderationStatus = "approved";
  comment.isHidden = false;
  comment.moderationNote = "";
  comment.reviewedBy = adminUser._id;
  comment.reviewedAt = new Date();
  await comment.save();

  const validCount = await PostComment.countDocuments({
    post: comment.post,
    isHidden: { $ne: true },
    moderationStatus: "approved",
  });
  const post = await Post.findByIdAndUpdate(comment.post, { $set: { commentCount: validCount } }, { returnDocument: "after" });

  if (wasPending) {
    await notify(comment.user._id, {
      type: "moderation_approved",
      icon: "party",
      title: "Bình luận của em đã được duyệt!",
      body: comment.text.slice(0, 90),
      link: `/cong-dong?post=${key(comment.post)}`,
      meta: { kind: "post-comment", postId: key(comment.post) },
    });
    if (post && key(post.author) !== key(comment.user._id)) {
      await notify(post.author, {
        type: "post_comment",
        icon: "chat",
        title: `${comment.user.fullName} đã bình luận bài viết của em`,
        body: comment.text.slice(0, 90),
        link: `/cong-dong?post=${key(post._id)}`,
        meta: { kind: "post-comment", postId: key(post._id), commentId: key(comment._id) },
      });
    }
  }

  return { id: key(comment._id), moderationStatus: comment.moderationStatus };
}

async function rejectComment(adminUser, commentId, { note = "" } = {}) {
  if (!mongoose.isValidObjectId(commentId)) throw badRequest("Mã bình luận không hợp lệ");
  const comment = await PostComment.findById(commentId);
  if (!comment) throw notFound("Không tìm thấy bình luận");

  const alreadyRejected = comment.moderationStatus === "rejected";
  const reason = String(note || "").trim() || comment.moderationReasons?.[0] || "Bình luận chưa phù hợp quy định lớp 1–5";
  comment.moderationStatus = "rejected";
  comment.isHidden = true;
  comment.moderationNote = reason;
  comment.reviewedBy = adminUser._id;
  comment.reviewedAt = new Date();
  await comment.save();

  const validCount = await PostComment.countDocuments({
    post: comment.post,
    isHidden: { $ne: true },
    moderationStatus: "approved",
  });
  await Post.updateOne({ _id: comment.post }, { $set: { commentCount: validCount } });

  let penalty = null;
  if (!alreadyRejected) {
    penalty = await recordViolation(comment.user, {
      contentLabel: "Bình luận",
      reason,
      link: `/cong-dong?post=${key(comment.post)}`,
    });
  }

  return { id: key(comment._id), moderationStatus: comment.moderationStatus, penalty };
}

async function listReports({ status = "pending", page: pageInput = 1 } = {}) {
  const page = Math.max(1, Number(pageInput) || 1);
  const filter = {};
  if (["pending", "resolved_violation", "dismissed"].includes(status)) {
    filter.status = status;
  }

  const [items, total] = await Promise.all([
    ContentReport.find(filter)
      .sort({ createdAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .populate("reporter", "fullName username")
      .populate({
        path: "targetUser",
        select: "fullName username grade socialViolationCount socialMutedUntil",
        populate: { path: "grade", select: "name" },
      })
      .populate("reviewedBy", "fullName")
      .lean(),
    ContentReport.countDocuments(filter),
  ]);

  return {
    items: items.map((r) => ({ ...r, reasonLabel: REASON_LABELS[r.reason] || r.reason })),
    total,
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  };
}

async function resolveReport(adminUser, reportId, { action = "dismiss", note = "" } = {}) {
  if (!mongoose.isValidObjectId(reportId)) throw badRequest("Mã báo cáo không hợp lệ");
  if (!["violation", "dismiss"].includes(action)) throw badRequest("Hành động xử lý không hợp lệ");

  const report = await ContentReport.findById(reportId);
  if (!report) throw notFound("Không tìm thấy báo cáo");
  if (report.status !== "pending") throw badRequest("Báo cáo này đã được xử lý trước đó");

  const finalNote = String(note || "").trim() || REASON_LABELS[report.reason] || "Vi phạm quy định cộng đồng lớp 1–5";
  let penalty = null;

  if (action === "violation") {
    report.status = "resolved_violation";
    report.resolutionNote = finalNote;
    report.reviewedBy = adminUser._id;
    report.reviewedAt = new Date();
    await report.save();

    // Ẩn nội dung bị báo cáo và đóng các báo cáo trùng cho cùng đối tượng.
    await ContentReport.updateMany(
      { _id: { $ne: report._id }, targetType: report.targetType, targetId: report.targetId, status: "pending" },
      { $set: { status: "resolved_violation", resolutionNote: finalNote, reviewedBy: adminUser._id, reviewedAt: new Date() } }
    );

    if (report.targetType === "post") {
      await Post.updateOne(
        { _id: report.targetId },
        { $set: { moderationStatus: "rejected", isHidden: true, moderationNote: finalNote, reviewedBy: adminUser._id, reviewedAt: new Date() } }
      );
      penalty = await recordViolation(report.targetUser, { contentLabel: "Bài đăng", reason: finalNote });
    } else if (report.targetType === "comment") {
      const cmt = await PostComment.findByIdAndUpdate(
        report.targetId,
        { $set: { moderationStatus: "rejected", isHidden: true, moderationNote: finalNote, reviewedBy: adminUser._id, reviewedAt: new Date() } },
        { returnDocument: "after" }
      );
      if (cmt) {
        const validCount = await PostComment.countDocuments({ post: cmt.post, isHidden: { $ne: true }, moderationStatus: "approved" });
        await Post.updateOne({ _id: cmt.post }, { $set: { commentCount: validCount } });
      }
      penalty = await recordViolation(report.targetUser, { contentLabel: "Bình luận", reason: finalNote });
    } else if (report.targetType === "message") {
      await DirectMessage.updateOne({ _id: report.targetId }, { $set: { deletedAt: new Date() } });
      penalty = await recordViolation(report.targetUser, { contentLabel: "Tin nhắn", reason: finalNote });
    } else {
      penalty = await recordViolation(report.targetUser, { contentLabel: "Hoạt động cộng đồng", reason: finalNote });
    }
  } else {
    report.status = "dismissed";
    report.resolutionNote = String(note || "").trim();
    report.reviewedBy = adminUser._id;
    report.reviewedAt = new Date();
    await report.save();

    // Nếu nội dung bị tạm ẩn tự động do nhiều báo cáo nhưng admin bỏ qua báo cáo → mở lại nếu không còn báo cáo chờ.
    if (report.targetType === "post") {
      const left = await ContentReport.countDocuments({ targetType: "post", targetId: report.targetId, status: "pending" });
      if (left === 0) {
        await Post.updateOne(
          { _id: report.targetId, moderationStatus: "pending" },
          { $set: { moderationStatus: "approved", isHidden: false } }
        );
      }
    }
  }

  return { id: key(report._id), status: report.status, penalty };
}

async function listViolatingUsers({ filter: mode = "violators", q = "", page: pageInput = 1 } = {}) {
  const page = Math.max(1, Number(pageInput) || 1);
  const now = new Date();
  const filter = { role: "Student" };

  if (mode === "muted") {
    filter.socialMutedUntil = { $gt: now };
  } else if (mode === "violators") {
    filter.$or = [{ socialViolationCount: { $gt: 0 } }, { socialMutedUntil: { $gt: now } }];
  }

  if (q && q.trim()) {
    const re = new RegExp(escapeRegExp(q.trim()), "i");
    filter.$and = [{ $or: [{ fullName: re }, { username: re }] }];
  }

  const [items, total] = await Promise.all([
    User.find(filter)
      .sort({ socialMutedUntil: -1, socialViolationCount: -1, updatedAt: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .select("fullName username avatarUrl grade socialViolationCount socialMutedUntil socialMuteReason")
      .populate("grade", "name")
      .lean(),
    User.countDocuments(filter),
  ]);

  return { items, total, pages: Math.max(1, Math.ceil(total / PAGE_SIZE)) };
}

async function muteUser(userId, { days = 7, reason = "" } = {}) {
  if (!mongoose.isValidObjectId(userId)) throw badRequest("Mã học sinh không hợp lệ");
  const d = Math.min(90, Math.max(1, Number(days) || 7));
  const until = new Date(Date.now() + d * 24 * 3600 * 1000);
  const finalReason = String(reason || "").trim() || "Vi phạm quy định giao lưu lớp 1–5";

  const user = await User.findOneAndUpdate(
    { _id: userId, role: "Student" },
    { $set: { socialMutedUntil: until, socialMuteReason: finalReason } },
    { returnDocument: "after" }
  ).select("fullName socialMutedUntil socialViolationCount");
  if (!user) throw notFound("Không tìm thấy học sinh");

  await notify(user._id, {
    type: "moderation_muted",
    icon: "warning",
    title: `Tài khoản tạm khoá tương tác ${d} ngày`,
    body: `Lý do: ${finalReason}. Thời hạn đến ${until.toLocaleDateString("vi-VN")}. Em vẫn học và luyện tập bình thường nhé!`,
    link: "/trang-ca-nhan/me",
    meta: { kind: "moderation-muted", mutedUntil: until },
  });

  return { id: key(user._id), socialMutedUntil: until };
}

async function unmuteUser(userId, { resetViolations = false } = {}) {
  if (!mongoose.isValidObjectId(userId)) throw badRequest("Mã học sinh không hợp lệ");
  const update = { socialMutedUntil: null, socialMuteReason: "" };
  if (resetViolations) update.socialViolationCount = 0;

  const user = await User.findOneAndUpdate(
    { _id: userId, role: "Student" },
    { $set: update },
    { returnDocument: "after" }
  ).select("fullName socialMutedUntil socialViolationCount");
  if (!user) throw notFound("Không tìm thấy học sinh");

  await notify(user._id, {
    type: "moderation_approved",
    icon: "party",
    title: "Đã mở khoá tương tác cộng đồng!",
    body: "Em có thể tiếp tục đăng bài, bình luận và nhắn tin cùng bạn bè lớp 1–5. Hãy luôn giữ thái độ lịch sự nhé!",
    link: "/cong-dong",
  });

  return { id: key(user._id), socialViolationCount: user.socialViolationCount };
}

// Quét lại tất cả bài đăng (gồm cả văn bản & hình ảnh) và bình luận đang hiển thị;
// nội dung hoặc ảnh không hợp lệ / chưa xác minh an toàn sẽ chuyển về Chờ duyệt.
async function scanExistingContent() {
  const [posts, comments] = await Promise.all([
    Post.find({ moderationStatus: "approved", isHidden: { $ne: true } }).select("_id author content images").lean(),
    PostComment.find({ moderationStatus: "approved", isHidden: { $ne: true } }).select("_id post user text").lean(),
  ]);

  let flaggedPosts = 0;
  for (const p of posts) {
    const res = await evaluatePostSafetyAsync({ content: p.content, images: p.images || [] });
    if (!res.clean) {
      await Post.updateOne(
        { _id: p._id },
        { $set: { moderationStatus: "pending", isHidden: true, moderationReasons: res.reasons } }
      );
      flaggedPosts += 1;
    }
  }

  let flaggedComments = 0;
  const affectedPosts = new Set();
  for (const c of comments) {
    const res = evaluateChildSafety(c.text);
    if (!res.clean) {
      await PostComment.updateOne(
        { _id: c._id },
        { $set: { moderationStatus: "pending", isHidden: true, moderationReasons: res.reasons } }
      );
      flaggedComments += 1;
      affectedPosts.add(key(c.post));
    }
  }

  for (const pid of affectedPosts) {
    const validCount = await PostComment.countDocuments({ post: pid, isHidden: { $ne: true }, moderationStatus: "approved" });
    await Post.updateOne({ _id: pid }, { $set: { commentCount: validCount } });
  }

  return { flaggedPosts, flaggedComments };
}

module.exports = {
  REASON_LABELS,
  recordViolation,
  createReport,
  getSummary,
  listPosts,
  approvePost,
  rejectPost,
  listComments,
  approveComment,
  rejectComment,
  listReports,
  resolveReport,
  listViolatingUsers,
  muteUser,
  unmuteUser,
  scanExistingContent,
};
