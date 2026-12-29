const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const multer = require("multer");
const { assertNotMuted } = require("../utils/socialModeration");

// Ảnh đính kèm bài đăng trên Bảng tin / Trang cá nhân do học sinh tải lên.
const uploadDir = path.join(__dirname, "..", "uploads", "posts");
fs.mkdirSync(uploadDir, { recursive: true });

const ALLOWED_EXT = [".png", ".jpg", ".jpeg", ".gif", ".webp"];

// Kiểm tra chữ ký byte thật (magic bytes) để chặn tệp giả mạo phần mở rộng (HTML/SVG/JS đổi tên .jpg).
function detectImageMimeFromBuffer(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return "image/png";
  }
  // JPEG: FF D8 FF
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return "image/jpeg";
  }
  // GIF: GIF87a / GIF89a
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) {
    return "image/gif";
  }
  // WEBP: RIFF....WEBP
  if (
    buf[0] === 0x52 &&
    buf[1] === 0x49 &&
    buf[2] === 0x46 &&
    buf[3] === 0x46 &&
    buf[8] === 0x57 &&
    buf[9] === 0x45 &&
    buf[10] === 0x42 &&
    buf[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

const storage = multer.diskStorage({
  destination(_req, _file, cb) {
    cb(null, uploadDir);
  },
  filename(_req, file, cb) {
    const ext = path.extname(file.originalname).toLowerCase() || ".jpg";
    cb(null, `${Date.now()}-${crypto.randomBytes(8).toString("hex")}${ext}`);
  },
});

function fileFilter(_req, file, cb) {
  const ext = path.extname(file.originalname).toLowerCase();
  if (!file.mimetype.startsWith("image/") || !ALLOWED_EXT.includes(ext)) {
    return cb(new Error("Chỉ chấp nhận file ảnh (png, jpg, gif, webp)"));
  }
  cb(null, true);
}

const upload = multer({ storage, fileFilter, limits: { fileSize: 3 * 1024 * 1024 } });

function postImageUpload(req, res, next) {
  try {
    assertNotMuted(req.user);
  } catch (err) {
    return res.status(err.statusCode || 403).json({ success: false, message: err.message });
  }

  upload.single("image")(req, res, (err) => {
    if (err) {
      return res.status(400).json({
        success: false,
        message: err.code === "LIMIT_FILE_SIZE" ? "Ảnh bài đăng không được vượt quá 3MB" : err.message || "Tải ảnh thất bại",
      });
    }
    if (req.file?.path) {
      try {
        const fd = fs.openSync(req.file.path, "r");
        const header = Buffer.alloc(16);
        const bytesRead = fs.readSync(fd, header, 0, 16, 0);
        fs.closeSync(fd);
        const detected = detectImageMimeFromBuffer(header.subarray(0, bytesRead));
        if (!detected) {
          fs.unlink(req.file.path, () => {});
          return res.status(400).json({
            success: false,
            message: "Tệp tải lên không phải hình ảnh hợp lệ (chỉ chấp nhận PNG, JPG, GIF, WEBP)",
          });
        }
        req.file.detectedMime = detected;
      } catch {
        fs.unlink(req.file.path, () => {});
        return res.status(400).json({ success: false, message: "Không đọc được tệp ảnh tải lên" });
      }
    }
    next();
  });
}

module.exports = { postImageUpload, detectImageMimeFromBuffer, POST_UPLOAD_DIR: uploadDir };
