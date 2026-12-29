const moderationService = require("../services/moderationService");
const postService = require("../services/postService");
const handle = require("../utils/asyncHandler");

// Học sinh gửi báo cáo vi phạm
const createReport = handle(async (req, res) => {
  res.status(201).json({
    success: true,
    data: await moderationService.createReport(req.user, req.body),
    message: "Đã gửi báo cáo tới thầy/cô quản trị. Cảm ơn em đã giữ môi trường ViToan an toàn!",
  });
});

// Quản trị kiểm duyệt
const summary = handle(async (_req, res) => {
  res.json({ success: true, data: await moderationService.getSummary() });
});

const listPosts = handle(async (req, res) => {
  res.json({ success: true, data: await moderationService.listPosts(req.query) });
});

const approvePost = handle(async (req, res) => {
  res.json({ success: true, data: await moderationService.approvePost(req.user, req.params.id), message: "Đã duyệt bài viết" });
});

const rejectPost = handle(async (req, res) => {
  res.json({ success: true, data: await moderationService.rejectPost(req.user, req.params.id, req.body), message: "Đã từ chối bài viết và thông báo tới học sinh" });
});

const deletePost = handle(async (req, res) => {
  res.json({ success: true, data: await postService.deletePost(req.user, req.params.id), message: "Đã xoá bài viết" });
});

const listComments = handle(async (req, res) => {
  res.json({ success: true, data: await moderationService.listComments(req.query) });
});

const approveComment = handle(async (req, res) => {
  res.json({ success: true, data: await moderationService.approveComment(req.user, req.params.id), message: "Đã duyệt bình luận" });
});

const rejectComment = handle(async (req, res) => {
  res.json({ success: true, data: await moderationService.rejectComment(req.user, req.params.id, req.body), message: "Đã từ chối bình luận và thông báo tới học sinh" });
});

const listReports = handle(async (req, res) => {
  res.json({ success: true, data: await moderationService.listReports(req.query) });
});

const resolveReport = handle(async (req, res) => {
  res.json({ success: true, data: await moderationService.resolveReport(req.user, req.params.id, req.body), message: "Đã xử lý báo cáo" });
});

const listUsers = handle(async (req, res) => {
  res.json({ success: true, data: await moderationService.listViolatingUsers(req.query) });
});

const muteUser = handle(async (req, res) => {
  res.json({ success: true, data: await moderationService.muteUser(req.params.id, req.body), message: "Đã khoá tương tác tạm thời" });
});

const unmuteUser = handle(async (req, res) => {
  res.json({ success: true, data: await moderationService.unmuteUser(req.params.id, req.body), message: "Đã mở khoá tương tác" });
});

const scanExisting = handle(async (_req, res) => {
  const data = await moderationService.scanExistingContent();
  res.json({
    success: true,
    data,
    message: `Đã quét xong: chuyển ${data.flaggedPosts} bài đăng và ${data.flaggedComments} bình luận sang Chờ duyệt`,
  });
});

module.exports = {
  createReport,
  summary,
  listPosts,
  approvePost,
  rejectPost,
  deletePost,
  listComments,
  approveComment,
  rejectComment,
  listReports,
  resolveReport,
  listUsers,
  muteUser,
  unmuteUser,
  scanExisting,
};
