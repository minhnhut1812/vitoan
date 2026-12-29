const express = require("express");
const { overview } = require("../controllers/adminStatsController");
const { exportBackup, importBackup } = require("../controllers/adminBackupController");
const { classReport, studentReport } = require("../controllers/adminReportController");
const { lookup } = require("../controllers/adminLookupController");
const m = require("../controllers/adminManageController");
const themeCtrl = require("../controllers/siteThemeController");
const modCtrl = require("../controllers/moderationController");
const { protect, authorize, requirePermission } = require("../middleware/authMiddleware");

const router = express.Router();

// Dùng chung cho mọi nhân sự khu quản trị (Admin tổng, Quản trị viên học tập, Vận hành viên)
router.get("/stats", protect, authorize("Manager", "Operator"), overview);
router.get("/catalog", protect, authorize("Manager", "Operator"), m.catalog);
router.get("/lookup/:id", protect, authorize("Manager", "Operator"), lookup);

// Khu Quản trị viên học tập (Manager + Admin tổng): Báo cáo học tập & Bình luận bài học
router.get("/report", protect, authorize("Manager"), classReport);
router.get("/report/student/:id", protect, authorize("Manager"), studentReport);
router.get("/comments", protect, authorize("Manager"), m.listComments);
router.post("/comments/bulk-delete", protect, authorize("Manager"), m.bulkDeleteComments);

// Khu Vận hành viên (Operator + Admin tổng): Đơn đổi quà, Thông báo chung, Đấu trường, Giao diện mùa, Kiểm duyệt cộng đồng
router.get("/redemptions", protect, authorize("Operator"), m.listRedemptions);
router.patch("/redemptions/:id", protect, authorize("Operator"), m.updateRedemption);
router.get("/broadcasts", protect, authorize("Operator"), m.listBroadcasts);
router.post("/broadcasts", protect, authorize("Operator"), m.sendBroadcast);
router.get("/arena", protect, authorize("Operator"), m.arenaOverview);
router.put("/arena/config", protect, authorize("Operator"), m.updateArenaConfig);
router.get("/arena/pool", protect, authorize("Operator"), m.arenaPoolOverview);
router.get("/arena/pool/questions", protect, authorize("Operator"), m.arenaPoolQuestions);
router.get("/arena/pool/sample", protect, authorize("Operator"), m.arenaSample);
router.put("/arena/pool/lessons", protect, authorize("Operator"), m.setArenaLessons);
router.put("/arena/pool/questions/:id", protect, authorize("Operator"), m.setArenaQuestion);

// Giao diện mùa / lễ hội (Vận hành viên + Admin tổng)
router.get("/site-theme", protect, authorize("Operator"), themeCtrl.getPublicTheme);
router.put("/site-theme", protect, authorize("Operator"), themeCtrl.updateTheme);

// Kiểm duyệt cộng đồng lớp 1–5 & xử lý báo cáo vi phạm (Vận hành viên + Admin tổng)
router.get("/moderation/summary", protect, authorize("Operator"), modCtrl.summary);
router.post("/moderation/scan-existing", protect, authorize("Operator"), modCtrl.scanExisting);
router.get("/moderation/posts", protect, authorize("Operator"), modCtrl.listPosts);
router.post("/moderation/posts/:id/approve", protect, authorize("Operator"), modCtrl.approvePost);
router.post("/moderation/posts/:id/reject", protect, authorize("Operator"), modCtrl.rejectPost);
router.delete("/moderation/posts/:id", protect, authorize("Operator"), modCtrl.deletePost);
router.get("/moderation/comments", protect, authorize("Operator"), modCtrl.listComments);
router.post("/moderation/comments/:id/approve", protect, authorize("Operator"), modCtrl.approveComment);
router.post("/moderation/comments/:id/reject", protect, authorize("Operator"), modCtrl.rejectComment);
router.get("/moderation/reports", protect, authorize("Operator"), modCtrl.listReports);
router.post("/moderation/reports/:id/resolve", protect, authorize("Operator"), modCtrl.resolveReport);
router.get("/moderation/users", protect, authorize("Operator"), modCtrl.listUsers);
router.post("/moderation/users/:id/mute", protect, authorize("Operator"), modCtrl.muteUser);
router.post("/moderation/users/:id/unmute", protect, authorize("Operator"), modCtrl.unmuteUser);

// Riêng Admin tổng: Sao lưu & Khôi phục dữ liệu
router.get("/backup", protect, requirePermission("system.backup"), exportBackup);
router.post("/restore", protect, requirePermission("system.backup"), importBackup);

module.exports = router;
