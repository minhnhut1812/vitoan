const express = require("express");
const ctrl = require("../controllers/directChatController");
const { protect, authorize } = require("../middleware/authMiddleware");
const { chatMessageLimiter } = require("../middleware/rateLimiters");
const { voiceUpload } = require("../middleware/uploadVoice");

const router = express.Router();
router.use(protect, authorize("Student"));

router.get("/summary", ctrl.summary);
router.get("/conversations", ctrl.listConversations);
router.post("/conversations", ctrl.createConversation);
router.get("/conversations/:id/messages", ctrl.listMessages);
router.post("/conversations/:id/read", ctrl.markRead);
router.post("/conversations/:id/messages", chatMessageLimiter, ctrl.sendMessage);
router.post("/conversations/:id/challenge", chatMessageLimiter, ctrl.sendChallenge);

router.post("/upload-voice", chatMessageLimiter, voiceUpload, ctrl.uploadVoice);

router.post("/challenges/:challengeId/accept", ctrl.acceptLiveChallenge);
router.post("/challenges/:challengeId/decline", ctrl.declineChallenge);
router.post("/challenges/:challengeId/cancel", ctrl.cancelChallenge);

router.post("/:messageId/react", ctrl.reactMessage);
router.delete("/:messageId", ctrl.deleteMessage);

module.exports = router;
