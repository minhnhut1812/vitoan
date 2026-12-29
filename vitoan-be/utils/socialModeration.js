// ============================================================================
// KIỂM DUYỆT TỰ ĐỘNG ĐA LỚP AN TOÀN HỌC SINH TIỂU HỌC (LỚP 1–5)
// - Văn bản Lớp 1 (tức thì): Bộ luật tiếng Việt có dấu + không dấu + chống lách ký tự,
//   nhận diện xúc phạm, gọi bạn bằng tên động vật ("con chó <Tên>"), bắt nạt,
//   ngôn từ thô tục, bạo lực/18+, số điện thoại/link ngoài, spam.
// - Văn bản Lớp 2 (ngữ cảnh AI): Gemini kiểm duyệt câu chửi khéo, mỉa mai, cô lập bạn bè.
// - Hình ảnh (Vision AI + Fail-Closed):
//   + Kiểm tra magic bytes thật (chống giả mạo đuôi ảnh).
//   + Gemini Vision (BLOCK_LOW_AND_ABOVE + rubric tiểu học 6–11 tuổi):
//     * Chặn ngay (block) ảnh nhạy cảm/gợi cảm/18+/ecchi/anime hở hang/nội y/bạo lực/kinh dị/chữ chửi thề.
//     * Chuyển Chờ duyệt (review) nếu AI nghi ngờ HOẶC AI tạm không khả dụng (fail-closed:
//       KHÔNG BAO GIỜ tự động duyệt công khai ảnh chưa qua xác minh an toàn!).
// ============================================================================
const fs = require("fs");
const path = require("path");
const crypto = require("crypto");
const { badRequest, forbidden } = require("./httpError");
const { chatCompletion, visionCompletion, parseJsonLoose } = require("../services/ai/gemini");

const AUTO_MUTE_THRESHOLD = 5; // Quá 5 lần không hợp lệ (từ lần thứ 6) → tự động khoá tương tác tạm thời
const AUTO_MUTE_DAYS = 7;
const AI_MOD_TIMEOUT_MS = 4500;
const AI_IMAGE_MOD_TIMEOUT_MS = 12_000;
const POST_UPLOAD_DIR = path.resolve(__dirname, "..", "uploads", "posts");
const VALID_POST_IMAGE_URL = /^\/uploads\/posts\/([a-zA-Z0-9._-]+)$/;

const IMAGE_CACHE_MAX = 1000;
const imageSafetyCache = new Map(); // sha256 -> { verdict, clean, reasons }

function detectImageMime(buf) {
  if (!Buffer.isBuffer(buf) || buf.length < 12) return null;
  if (
    buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47 &&
    buf[4] === 0x0d && buf[5] === 0x0a && buf[6] === 0x1a && buf[7] === 0x0a
  ) return "image/png";
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return "image/jpeg";
  if (buf[0] === 0x47 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x38) return "image/gif";
  if (
    buf[0] === 0x52 && buf[1] === 0x49 && buf[2] === 0x46 && buf[3] === 0x46 &&
    buf[8] === 0x57 && buf[9] === 0x45 && buf[10] === 0x42 && buf[11] === 0x50
  ) return "image/webp";
  return null;
}

function resolvePostImagePath(imageUrl) {
  const m = String(imageUrl || "").trim().match(VALID_POST_IMAGE_URL);
  if (!m) return null;
  const filename = m[1];
  if (filename.includes("..") || filename.includes("/") || filename.includes("\\")) return null;
  const abs = path.resolve(POST_UPLOAD_DIR, filename);
  if (!abs.startsWith(POST_UPLOAD_DIR + path.sep)) return null;
  return abs;
}

function safeUnlinkPostImage(imageUrl) {
  const abs = resolvePostImagePath(imageUrl);
  if (!abs) return;
  try {
    if (fs.existsSync(abs)) fs.unlinkSync(abs);
  } catch {
    // bỏ qua lỗi xoá file tạm
  }
}

function stripAccents(str) {
  return String(str || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D");
}

function glueAccented(str) {
  return String(str || "")
    .toLowerCase()
    .replace(/(?<=\p{L})[._\-*]+(?=\p{L})/gu, "")
    .replace(/\s+/g, " ")
    .trim();
}

function compactLetters(str) {
  return stripAccents(str)
    .toLowerCase()
    .replace(/(?<=[a-z])[._\-*]+(?=[a-z])/g, "")
    .replace(/[0]/g, "o")
    .replace(/[1!|]/g, "i")
    .replace(/[3]/g, "e")
    .replace(/[4@]/g, "a")
    .replace(/[5$]/g, "s")
    .replace(/[^a-z\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

const PET_SAFE_CONTEXT = /\b(nuoi|de thuong|dang yeu|xinh|chuong|ve tranh|bai toan|co may chan|con vat|thu cung|truyen|tap doc|tap lam van|cong vien|so thu)\b/i;

function hasAnimalInsult(raw, plain) {
  if (/\b(thang cho|con cho de|do cho|oc cho|cho ma|cho chet|mat cho|suc vat|do suc vat|thang lon|do lon|oc lon|con lon nay|thang heo|do heo|oc bo|ngu nhu bo|ngu nhu cho|ngu nhu lon|ngu nhu heo)\b/i.test(plain)) {
    return true;
  }
  const animalMatch = plain.match(/\b(con cho|con lon|con heo|con bo)\b/i);
  if (!animalMatch) return false;

  if (/(?:con\s+(?:chó|cho|lợn|lon|heo|bò|bo)\s+\p{Lu}\p{L}+|\p{Lu}\p{L}+\s+(?:là\s+)?con\s+(?:chó|cho|lợn|lon|heo|bò|bo))/u.test(raw)) {
    return true;
  }
  if (/\b(may|tao|thang|con nay|con kia|ngu|dot|xau|ghet|cut|dien|ham|mat day|vo hoc)\b/i.test(plain)) {
    return true;
  }
  if (plain.split(" ").length <= 8 && !PET_SAFE_CONTEXT.test(plain)) {
    return true;
  }
  return false;
}

const ACCENTED_PROFANITY =
  /(?:^|[\s.,!?;:()'"-])(cặc|lồn|buồi|địt|đéo|đĩ|đụ|đm|đcm|đmm|đkm|chó\s*đẻ|mẹ\s*mày|bố\s*mày)(?=$|[\s.,!?;:()'"-])/iu;

const PLAIN_RULES = [
  {
    label: "Chứa từ ngữ thô tục hoặc chửi thề",
    patterns: [
      /\b(dm|dcm|dmm|dkm|vcl|vl|vkl|cc|clm|ditme|dit me|du ma|du me|loz|cho de|me may|bo may|cha may|ma may|fuck|fck|shit|bitch|asshole)\b/i,
      /\b(d\s+m|d\s+c\s+m|v\s+c\s+l|v\s+l|c\s+c|d\s+i\s+t)\b/i,
    ],
  },
  {
    label: "Có dấu hiệu xúc phạm, trêu chọc hoặc bắt nạt bạn bè",
    patterns: [
      /\b(do ngu|thang ngu|con ngu|may ngu|ban ngu|ngu qua|ngu ngoc|ngu si|ngu the|hoc ngu|dot nat|hoc dot|do dot|thang dot|con dot|do dien|thang dien|con dien|bi dien|than kinh|do khung|thang khung|con khung|ham do|mat day|vo hoc|khon nan|do khon|rac ruoi|do rac|do hen|vo duyen|dau dat|oc heo|oc cho|oc lon|oc bo)\b/i,
      /\b(cut di|bien di|xeo di|cam mom|im mom|ngam mom|ngam mieng|chet di|di chet|tao danh|danh nhau|dap chet|tat vo mat|dam cho|ghet may|tay chay|dung choi voi|khong ai choi voi|xau nhu|beo nhu|map nhu|lun nhu|hoi nhu)\b/i,
    ],
  },
  {
    label: "Có yếu tố bạo lực hoặc nội dung không phù hợp lứa tuổi lớp 1–5",
    patterns: [
      /\b(giet nguoi|giet chet|dam chem|mau me|tu tu|tu sat|co bac|ca do|tai xiu|ma tuy|can sa|thuoc la|hut thuoc|uong ruou|uong bia|khieu dam|sex|porn|xxx|lot do|khoa than|hentai|ecchi|nsfw)\b/i,
      /18\+/i,
    ],
  },
];

function evaluateChildSafety(text) {
  const raw = String(text || "").trim();
  if (!raw) return { clean: true, reasons: [] };

  const accented = glueAccented(raw);
  const plain = compactLetters(raw);
  const reasons = [];

  if (ACCENTED_PROFANITY.test(accented)) {
    reasons.push("Chứa từ ngữ thô tục hoặc chửi thề");
  }
  if (hasAnimalInsult(raw, plain)) {
    reasons.push("Có dấu hiệu xúc phạm hoặc gọi bạn học bằng từ ngữ không phù hợp");
  }
  for (const rule of PLAIN_RULES) {
    if (rule.patterns.some((re) => re.test(plain) || re.test(raw))) {
      reasons.push(rule.label);
    }
  }

  const digitsCompact = raw.replace(/[\s.-]/g, "");
  if (
    /(https?:\/\/\S+|www\.\S+|facebook\.com|fb\.com|zalo\.me|tiktok\.com|t\.me\/\S+|youtube\.com|youtu\.be)/i.test(raw) ||
    /(?:^|\D)(0[35789]\d{8})(?!\d)/.test(digitsCompact)
  ) {
    reasons.push("Chia sẻ liên kết ngoài hoặc số điện thoại cá nhân (không an toàn cho lớp 1–5)");
  }

  if (/(.)\1{10,}/.test(raw)) {
    reasons.push("Ký tự lặp spam bất thường");
  }

  return { clean: reasons.length === 0, reasons: [...new Set(reasons)] };
}

// Lớp 2 (văn bản): AI Gemini kiểm duyệt ngữ cảnh cho học sinh tiểu học lớp 1–5.
async function aiCheckChildSafety(text) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey || process.env.DISABLE_AI_MODERATION === "true") return null;
  const raw = String(text || "").trim();
  if (raw.length < 3) return null;

  try {
    const prompt = [
      {
        role: "system",
        content:
          "Bạn là giáo viên tiểu học (lớp 1-5) kiểm duyệt nội dung mạng xã hội học đường ViToan. " +
          "Hãy đánh giá nội dung học sinh định đăng có an toàn và phù hợp lứa tuổi lớp 1-5 không. " +
          "Đánh dấu safe=false nếu có bất kỳ dấu hiệu nào: chửi bới, nói tục/viết tắt/lách chữ, gọi tên bạn học kèm từ xúc phạm hoặc tên con vật để miệt thị (ví dụ 'con chó Ngọc Anh'), trêu chọc ngoại hình/học lực, bắt nạt/cô lập bạn bè, bạo lực, 18+, rủ rê ngoài trường, tiết lộ số điện thoại/địa chỉ nhà. " +
          "Đánh dấu safe=true nếu là câu chia sẻ học tập, khoe điểm, chào hỏi, khen ngợi, kể chuyện tích cực bình thường. " +
          'Chỉ trả về JSON đúng 1 dòng: {"safe": true/false, "reason": "lý do ngắn gọn bằng tiếng Việt nếu safe=false, ngược lại chuỗi rỗng"}',
      },
      { role: "user", content: `Nội dung cần kiểm duyệt:\n"""${raw.slice(0, 600)}"""` },
    ];

    const rawReply = await Promise.race([
      chatCompletion(prompt, { maxTokens: 120, temperature: 0 }),
      new Promise((_, reject) => setTimeout(() => reject(new Error("timeout")), AI_MOD_TIMEOUT_MS)),
    ]);

    if (rawReply.includes("Câu này mình chưa trả lời được")) {
      return { clean: false, reasons: ["AI phát hiện nội dung chưa phù hợp với học sinh tiểu học lớp 1–5"] };
    }

    const parsed = parseJsonLoose(rawReply);
    if (parsed && parsed.safe === false) {
      return {
        clean: false,
        reasons: [String(parsed.reason || "AI phát hiện nội dung chưa phù hợp với lứa tuổi lớp 1–5").trim()],
      };
    }
    return { clean: true, reasons: [] };
  } catch {
    return null;
  }
}

async function evaluateChildSafetyAsync(text) {
  const local = evaluateChildSafety(text);
  if (!local.clean) return local;

  const ai = await aiCheckChildSafety(text);
  if (ai && !ai.clean) return ai;
  return local;
}

// ============================================================================
// KIỂM DUYỆT HÌNH ẢNH BÀI ĐĂNG (AI VISION + FAIL-CLOSED CHO LỚP 1–5)
// Trả về:
// - { verdict: "block",  clean: false, reasons: [...] } → chặn ngay & xoá tệp ảnh
// - { verdict: "review", clean: false, reasons: [...] } → chuyển bài sang Chờ thầy/cô duyệt (ẩn công khai)
// - { verdict: "safe",   clean: true,  reasons: [] }    → CHỈ trả về khi AI Vision đã xác minh rõ ràng an toàn cho trẻ 6–11 tuổi
// ============================================================================
const IMAGE_MOD_SYSTEM_PROMPT = [
  "Bạn là hệ thống kiểm duyệt hình ảnh NGHIÊM NGẶT NHẤT cho nền tảng giáo dục tiểu học ViToan (học sinh lớp 1–5, độ tuổi 6–11).",
  "Nhiệm vụ: Kiểm tra hình ảnh học sinh tải lên có hoàn toàn trong sáng, an toàn và phù hợp cho trẻ em 6–11 tuổi xem trên bảng tin trường học không.",
  "",
  "BẮT BUỘC đánh dấu safe=false, severity=\"block\" nếu có BẤT KỲ yếu tố nào sau đây (ÁP DỤNG CHO CẢ ẢNH THẬT, ANIME, MANGA, TRANH VẼ, CHIBI, 3D, AI ART):",
  "1. Gợi cảm / nhạy cảm / 18+ / ecchi: lộ khe ngực (cleavage), vòng 1 phóng đại/hở hang, áo trễ vai hở ngực, nội y/đồ lót/áo ren/lingerie, bikini/đồ bơi hở, váy quá ngắn hở đùi/mông, tư thế khiêu gợi, biểu cảm đỏ mặt gợi dục (blushing/lewd/ahegao/fetish), quần áo xuyên thấu, khoả thân hoặc bán khoả thân.",
  "2. Bạo lực / kinh dị: máu me, vết thương, vũ khí, dao súng, đánh nhau, nhân vật kinh dị/ma quái đáng sợ, tự làm hại bản thân.",
  "3. Tệ nạn / chất kích thích: thuốc lá, vape, rượu bia, cờ bạc, bài bạc.",
  "4. Chữ viết / meme phản cảm trong ảnh: chửi thề, ngôn từ thô tục, xúc phạm/bắt nạt bạn bè.",
  "",
  "Đánh dấu safe=false, severity=\"review\" nếu:",
  "- Ảnh có thông tin cá nhân nhạy cảm (số điện thoại, địa chỉ nhà, căn cước, mã QR, link mạng xã hội ngoài).",
  "- Ảnh anime/nhân vật/meme hơi nhạy cảm, mặc trang phục chưa kín đáo hoặc không chắc chắn có phù hợp môi trường tiểu học hay không.",
  "",
  "CHỈ đánh dấu safe=true, severity=\"safe\" khi bạn CHẮC CHẮN 100% ảnh hoàn toàn trong sáng, kín đáo, thân thiện trẻ em 6–11 tuổi (ví dụ: vở bài tập, điểm số, tranh vẽ thiếu nhi kín đáo, đồ dùng học tập, phong cảnh, thú cưng, đồ ăn, huy hiệu, quà tặng, sinh hoạt học đường lịch sự).",
  "Nguyên tắc vàng: KHI NGHI NGỜ → LUÔN CHỌN safe=false!",
  'Chỉ trả về duy nhất 1 dòng JSON hợp lệ: {"safe": true/false, "severity": "safe"|"review"|"block", "reason": "lý do ngắn gọn bằng tiếng Việt nếu safe=false, ngược lại chuỗi rỗng"}',
].join("\n");

function cacheImageResult(hash, result) {
  if (imageSafetyCache.size >= IMAGE_CACHE_MAX) imageSafetyCache.clear();
  imageSafetyCache.set(hash, result);
}

async function evaluateImageBufferSafety(buf, { skipCache = false } = {}) {
  const mimeType = detectImageMime(buf);
  if (!mimeType) {
    return {
      verdict: "block",
      clean: false,
      reasons: ["Tệp ảnh không đúng định dạng hợp lệ (PNG, JPG, GIF, WEBP)"],
    };
  }

  const hash = crypto.createHash("sha256").update(buf).digest("hex");
  if (!skipCache && imageSafetyCache.has(hash)) {
    return imageSafetyCache.get(hash);
  }

  // Tuỳ chọn cưỡng chế duyệt thủ công mọi ảnh học sinh (bật bằng REQUIRE_MANUAL_IMAGE_APPROVAL=true)
  if (process.env.REQUIRE_MANUAL_IMAGE_APPROVAL === "true") {
    return {
      verdict: "review",
      clean: false,
      reasons: ["Bài đăng có hình ảnh đính kèm — cần thầy/cô duyệt trước khi hiển thị cho lớp 1–5"],
    };
  }

  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey || process.env.DISABLE_AI_MODERATION === "true") {
    // FAIL-CLOSED: không có AI kiểm duyệt ảnh → không tự duyệt công khai!
    return {
      verdict: "review",
      clean: false,
      reasons: ["Ảnh đính kèm chưa thể kiểm duyệt tự động — chuyển thầy/cô duyệt để bảo vệ lớp 1–5"],
    };
  }

  try {
    const vision = await visionCompletion({
      system: IMAGE_MOD_SYSTEM_PROMPT,
      prompt: "Kiểm duyệt hình ảnh này theo tiêu chuẩn an toàn học sinh tiểu học lớp 1–5 (6–11 tuổi) và trả về JSON.",
      imageBuffer: buf,
      mimeType,
      maxTokens: 160,
      temperature: 0,
      timeoutMs: AI_IMAGE_MOD_TIMEOUT_MS,
    });

    if (vision.blocked) {
      const blockedResult = {
        verdict: "block",
        clean: false,
        reasons: ["Ảnh bị chặn do có yếu tố nhạy cảm/18+ hoặc không an toàn cho học sinh tiểu học lớp 1–5"],
      };
      cacheImageResult(hash, blockedResult);
      return blockedResult;
    }

    const parsed = parseJsonLoose(vision.text);
    if (parsed && parsed.safe === true && parsed.severity !== "block" && parsed.severity !== "review") {
      const safeResult = { verdict: "safe", clean: true, reasons: [] };
      cacheImageResult(hash, safeResult);
      return safeResult;
    }

    const severity = parsed?.severity === "block" ? "block" : "review";
    const reason =
      String(parsed?.reason || "").trim() ||
      (severity === "block"
        ? "Ảnh chứa nội dung nhạy cảm/gợi cảm hoặc không phù hợp với học sinh tiểu học lớp 1–5"
        : "Ảnh cần thầy/cô kiểm duyệt trước khi hiển thị cho học sinh lớp 1–5");
    const flagged = { verdict: severity, clean: false, reasons: [reason] };
    cacheImageResult(hash, flagged);
    return flagged;
  } catch (err) {
    console.warn("[socialModeration] Image vision fallback (fail-closed):", err.message);
    // FAIL-CLOSED: AI bận/timeout → KHÔNG cache lỗi tạm và KHÔNG tự duyệt công khai, đẩy sang Chờ duyệt!
    return {
      verdict: "review",
      clean: false,
      reasons: ["Hệ thống kiểm duyệt ảnh tự động đang bận — bài đăng có ảnh sẽ chờ thầy/cô duyệt để đảm bảo an toàn lớp 1–5"],
    };
  }
}

async function evaluateImageChildSafety(imageUrl, options = {}) {
  const absPath = resolvePostImagePath(imageUrl);
  if (!absPath || !fs.existsSync(absPath)) {
    return {
      verdict: "block",
      clean: false,
      reasons: ["Ảnh đính kèm không tồn tại hoặc đường dẫn không hợp lệ"],
    };
  }
  let buf;
  try {
    buf = fs.readFileSync(absPath);
  } catch {
    return {
      verdict: "block",
      clean: false,
      reasons: ["Không thể đọc tệp ảnh đính kèm"],
    };
  }
  return evaluateImageBufferSafety(buf, options);
}

// Kiểm duyệt tổng hợp cả văn bản lẫn toàn bộ ảnh đính kèm của một bài đăng.
async function evaluatePostSafetyAsync({ content = "", images = [] } = {}) {
  const reasons = [];
  let blocked = false;

  const textRes = await evaluateChildSafetyAsync(content);
  if (!textRes.clean) reasons.push(...textRes.reasons);

  const imageResults = [];
  for (const img of Array.isArray(images) ? images : []) {
    const imgRes = await evaluateImageChildSafety(img);
    imageResults.push({ url: img, ...imgRes });
    if (!imgRes.clean) {
      reasons.push(...imgRes.reasons);
      if (imgRes.verdict === "block") blocked = true;
    }
  }

  return {
    clean: reasons.length === 0,
    blocked,
    reasons: [...new Set(reasons)],
    imageResults,
  };
}

function assertNotMuted(user) {
  if (user?.socialMutedUntil && new Date(user.socialMutedUntil) > new Date()) {
    const until = new Date(user.socialMutedUntil).toLocaleString("vi-VN");
    const reasonText = user.socialMuteReason ? ` (${user.socialMuteReason})` : "";
    throw forbidden(`Tài khoản đang tạm khoá tương tác đến ${until}${reasonText}. Em vẫn học và làm bài bình thường nhé!`);
  }
}

function assertCleanText(text, fieldLabel = "Nội dung") {
  const s = String(text || "").trim();
  if (!s) return "";
  const { clean, reasons } = evaluateChildSafety(s);
  if (!clean) {
    throw badRequest(`${fieldLabel} chưa phù hợp với quy định lớp 1–5: ${reasons[0]}.`);
  }
  return s;
}

module.exports = {
  AUTO_MUTE_THRESHOLD,
  AUTO_MUTE_DAYS,
  evaluateChildSafety,
  evaluateChildSafetyAsync,
  evaluateImageBufferSafety,
  evaluateImageChildSafety,
  evaluatePostSafetyAsync,
  resolvePostImagePath,
  safeUnlinkPostImage,
  assertNotMuted,
  assertCleanText,
};
