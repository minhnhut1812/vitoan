const express = require("express");
const ctrl = require("../controllers/socialProfileController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect, authorize("Student"));

router.put("/me/social", ctrl.updateMySocialProfile);
router.get("/:id", ctrl.getProfile);

module.exports = router;
