const express = require("express");
const ctrl = require("../controllers/postController");
const { protect, authorize } = require("../middleware/authMiddleware");
const { socialPostLimiter } = require("../middleware/rateLimiters");
const { postImageUpload } = require("../middleware/uploadPostImage");

const router = express.Router();
router.use(protect, authorize("Student"));

router.get("/feed", ctrl.feed);
router.get("/shareable", ctrl.shareable);
router.get("/user/:userId", ctrl.userPosts);

router.post("/upload-image", socialPostLimiter, postImageUpload, ctrl.uploadImage);
router.post("/", socialPostLimiter, ctrl.create);

router.post("/comments/:commentId/like", ctrl.toggleCommentLike);
router.delete("/comments/:commentId", ctrl.deleteComment);

router.get("/:id", ctrl.getOne);
router.delete("/:id", ctrl.remove);
router.post("/:id/react", ctrl.react);
router.get("/:id/comments", ctrl.listComments);
router.post("/:id/comments", socialPostLimiter, ctrl.createComment);

module.exports = router;
