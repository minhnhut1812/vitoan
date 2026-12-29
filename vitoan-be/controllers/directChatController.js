const directChatService = require("../services/directChatService");
const handle = require("../utils/asyncHandler");
const { badRequest } = require("../utils/httpError");

const summary = handle(async (req, res) => {
  res.json({ success: true, data: await directChatService.getSummary(req.user._id) });
});

const listConversations = handle(async (req, res) => {
  res.json({ success: true, data: await directChatService.listConversations(req.user._id) });
});

const createConversation = handle(async (req, res) => {
  res.json({ success: true, data: await directChatService.getOrCreateConversation(req.user, req.body?.userId) });
});

const listMessages = handle(async (req, res) => {
  res.json({ success: true, data: await directChatService.listMessages(req.user, req.params.id, req.query) });
});

const markRead = handle(async (req, res) => {
  res.json({ success: true, data: await directChatService.markRead(req.user, req.params.id) });
});

const sendMessage = handle(async (req, res) => {
  res.status(201).json({ success: true, data: await directChatService.sendMessage(req.user, req.params.id, req.body) });
});

const uploadVoice = handle(async (req, res) => {
  if (!req.file) throw badRequest("Vui lòng ghi âm tin nhắn thoại trước khi gửi");
  res.status(201).json({ success: true, data: { url: `/uploads/voices/${req.file.filename}` } });
});

const sendChallenge = handle(async (req, res) => {
  res.status(201).json({
    success: true,
    data: await directChatService.sendChallengeInvite(req.user, req.params.id, req.body),
  });
});

const acceptLiveChallenge = handle(async (req, res) => {
  res.json({
    success: true,
    data: await directChatService.acceptChatLiveChallenge(req.user, req.params.challengeId),
  });
});

const declineChallenge = handle(async (req, res) => {
  res.json({
    success: true,
    data: await directChatService.declineChatChallenge(req.user, req.params.challengeId),
  });
});

const cancelChallenge = handle(async (req, res) => {
  res.json({
    success: true,
    data: await directChatService.cancelChatChallenge(req.user, req.params.challengeId),
  });
});

const reactMessage = handle(async (req, res) => {
  res.json({
    success: true,
    data: await directChatService.toggleMessageReaction(req.user, req.params.messageId, req.body?.emoji),
  });
});

const deleteMessage = handle(async (req, res) => {
  res.json({
    success: true,
    data: await directChatService.deleteMessage(req.user, req.params.messageId),
  });
});

module.exports = {
  summary,
  listConversations,
  createConversation,
  listMessages,
  markRead,
  sendMessage,
  uploadVoice,
  sendChallenge,
  acceptLiveChallenge,
  declineChallenge,
  cancelChallenge,
  reactMessage,
  deleteMessage,
};
