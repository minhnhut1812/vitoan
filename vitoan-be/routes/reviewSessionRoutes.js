const express = require("express");
const { summary, lessonMistakes, session, hint, answer } = require("../controllers/reviewSessionController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect, authorize("Student"));

router.get("/summary", summary);
router.get("/lesson/:lessonId/mistakes", lessonMistakes);
router.post("/session", session);
router.post("/hint", hint);
router.post("/answer", answer);

module.exports = router;
