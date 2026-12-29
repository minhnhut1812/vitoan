const postService = require("../services/postService");
const handle = require("../utils/asyncHandler");
const { badRequest } = require("../utils/httpError");
const { evaluateImageChildSafety, safeUnlinkPostImage } = require("../utils/socialModeration");

const shareable = handle(async (req, res) => {
  res.json({ success: true, data: await postService.listShareableAchievements(req.user._id) });
});

const feed = handle(async (req, res) => {
  res.json({ success: true, data: await postService.getFeed(req.user, req.query) });
});

const userPosts = handle(async (req, res) => {
  res.json({ success: true, data: await postService.getUserPosts(req.user, req.params.userId, req.query) });
});

const getOne = handle(async (req, res) => {
  res.json({ success: true, data: await postService.getOnePost(req.user, req.params.id) });
});

const create = handle(async (req, res) => {
  res.status(201).json({ success: true, data: await postService.createPost(req.user, req.body) });
});

const remove = handle(async (req, res) => {
  res.json({ success: true, data: await postService.deletePost(req.user, req.params.id) });
});

const react = handle(async (req, res) => {
  res.json({ success: true, data: await postService.toggleReaction(req.user, req.params.id, req.body?.type) });
});

const listComments = handle(async (req, res) => {
  res.json({ success: true, data: await postService.listComments(req.user, req.params.id, req.query) });
});

const createComment = handle(async (req, res) => {
  res.status(201).json({ success: true, data: await postService.createComment(req.user, req.params.id, req.body) });
});

const toggleCommentLike = handle(async (req, res) => {
  res.json({ success: true, data: await postService.toggleCommentLike(req.user, req.params.commentId) });
});

const deleteComment = handle(async (req, res) => {
  res.json({ success: true, data: await postService.deleteComment(req.user, req.params.commentId) });
});

const uploadImage = handle(async (req, res) => {
  if (!req.file) throw badRequest("Vui lòng chọn ảnh để tải lên");
  const url = `/uploads/posts/${req.file.filename}`;
  const check = await evaluateImageChildSafety(url);
  if (check.verdict === "block") {
    safeUnlinkPostImage(url);
    throw badRequest(`Ảnh không được phép tải lên vì không phù hợp với học sinh lớp 1–5: ${check.reasons[0]}`);
  }
  res.status(201).json({
    success: true,
    data: {
      url,
      requiresApproval: check.verdict !== "safe",
      moderationNote: check.verdict !== "safe" ? check.reasons[0] || "" : "",
    },
  });
});

module.exports = {
  shareable,
  feed,
  userPosts,
  getOne,
  create,
  remove,
  react,
  listComments,
  createComment,
  toggleCommentLike,
  deleteComment,
  uploadImage,
};
