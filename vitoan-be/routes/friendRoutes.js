const express = require("express");
const ctrl = require("../controllers/friendController");
const { protect, authorize } = require("../middleware/authMiddleware");
const { friendActionLimiter } = require("../middleware/rateLimiters");

const router = express.Router();
router.use(protect, authorize("Student"));

router.get("/summary", ctrl.summary);
router.get("/", ctrl.list);
router.get("/requests", ctrl.requests);
router.get("/blocked", ctrl.blocked);
router.get("/search", ctrl.search);
router.get("/suggestions", ctrl.suggestions);

router.post("/request", friendActionLimiter, ctrl.sendRequest);
router.post("/:id/accept", friendActionLimiter, ctrl.acceptRequest);
router.post("/:id/decline", friendActionLimiter, ctrl.declineRequest);
router.delete("/:id", friendActionLimiter, ctrl.remove);
router.post("/block/:userId", friendActionLimiter, ctrl.block);
router.delete("/block/:userId", friendActionLimiter, ctrl.unblock);

module.exports = router;
