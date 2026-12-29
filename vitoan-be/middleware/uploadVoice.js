const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");

// Tin nhắn thoại (Voice Message) do học sinh ghi âm gửi qua khung chat.
const uploadDir = path.join(__dirname, "..", "uploads", "voices");
fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED_EXT = [".webm", ".ogg", ".mp4", ".m4a", ".mp3", ".wav"];

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, uploadDir);
  },
  filename(_req, file, cb) {
    const rawExt = path.extname(file.originalname || "").toLowerCase();
    const ext = ALLOWED_EXT.includes(rawExt) ? rawExt : file.mimetype?.includes("mp4") ? ".m4a" : ".webm";
    cb(null, `${Date.now()}-${crypto.randomBytes(6).toString("hex")}${ext}`);
  },
});

function fileFilter(_req, file, cb) {
  const mime = (file.mimetype || "").toLowerCase();
  const ext = path.extname(file.originalname || "").toLowerCase();
  const okMime = mime.startsWith("audio/") || mime === "video/webm" || mime === "application/octet-stream";
  const okExt = !ext || ALLOWED_EXT.includes(ext);
  if (!okMime || !okExt) {
    return cb(new Error("Chỉ chấp nhận tệp âm thanh (webm, ogg, mp4/m4a, mp3, wav)"));
  }
  cb(null, true);
}

const upload = multer({ storage, fileFilter, limits: { fileSize: 2.5 * 1024 * 1024 } });

function voiceUpload(req, res, next) {
  upload.single("voice")(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.code === "LIMIT_FILE_SIZE" ? "Tin nhắn thoại không vượt quá 2,5MB (tối đa 60 giây)" : err.message || "Tải tin nhắn thoại thất bại",
      });
    }
    next();
  });
}

module.exports = { voiceUpload };
