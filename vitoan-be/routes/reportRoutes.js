const express = require("express");
const { createReport } = require("../controllers/moderationController");
const { protect, authorize } = require("../middleware/authMiddleware");
const { socialPostLimiter } = require("../middleware/rateLimiters");

const router = express.Router();
router.use(protect, authorize("Student"));

router.post("/", socialPostLimiter, createReport);

module.exports = router;
