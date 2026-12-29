const express = require("express");
const { myRoles, listLessonProgress, setLessonProgress, listStudents, list, getOne, create, update, updateStatus, leaderboard, publicLeaderboard, publicStats } = require("../controllers/userController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();

router.get("/stats/public", publicStats);
router.get("/leaderboard/public", publicLeaderboard);
router.get("/leaderboard", protect, authorize("Student"), leaderboard);
router.get("/roles/mine", protect, authorize("Manager", "Operator"), myRoles);

// Danh sách học sinh & tick bài đã học (Quản trị viên học tập + Admin tổng)
router.get("/students", protect, authorize("Manager"), listStudents);
router.get("/:id/lessons", protect, authorize("Manager"), listLessonProgress);
router.put("/:id/lessons", protect, authorize("Manager"), setLessonProgress);

// Quản lý & tạo tài khoản hệ thống (chỉ Admin tổng)
router.get("/", protect, authorize("Admin"), list);
router.get("/:id", protect, authorize("Admin"), getOne);
router.post("/", protect, authorize("Admin"), create);
router.put("/:id", protect, authorize("Admin"), update);
router.put("/:id/status", protect, authorize("Admin"), updateStatus);

module.exports = router;
