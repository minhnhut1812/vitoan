const friendService = require("../services/friendService");
const handle = require("../utils/asyncHandler");

const summary = handle(async (req, res) => {
  res.json({ success: true, data: await friendService.getSummary(req.user._id) });
});

const list = handle(async (req, res) => {
  res.json({ success: true, data: await friendService.listFriends(req.user._id) });
});

const requests = handle(async (req, res) => {
  res.json({ success: true, data: await friendService.listRequests(req.user._id) });
});

const blocked = handle(async (req, res) => {
  res.json({ success: true, data: await friendService.listBlocked(req.user._id) });
});

const search = handle(async (req, res) => {
  res.json({ success: true, data: await friendService.searchStudents(req.user, req.query) });
});

const suggestions = handle(async (req, res) => {
  res.json({ success: true, data: await friendService.suggestStudents(req.user, req.query) });
});

const sendRequest = handle(async (req, res) => {
  const data = await friendService.sendRequest(req.user, req.body?.recipientId);
  res.status(201).json({ success: true, data });
});

const acceptRequest = handle(async (req, res) => {
  res.json({ success: true, data: await friendService.acceptRequest(req.user, req.params.id) });
});

const declineRequest = handle(async (req, res) => {
  res.json({ success: true, data: await friendService.declineRequest(req.user, req.params.id) });
});

const remove = handle(async (req, res) => {
  res.json({ success: true, data: await friendService.removeFriendship(req.user, req.params.id) });
});

const block = handle(async (req, res) => {
  res.json({ success: true, data: await friendService.blockUser(req.user, req.params.userId) });
});

const unblock = handle(async (req, res) => {
  res.json({ success: true, data: await friendService.unblockUser(req.user, req.params.userId) });
});

module.exports = {
  summary,
  list,
  requests,
  blocked,
  search,
  suggestions,
  sendRequest,
  acceptRequest,
  declineRequest,
  remove,
  block,
  unblock,
};
