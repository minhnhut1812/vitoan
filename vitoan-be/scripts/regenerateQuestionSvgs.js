const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.join(__dirname, "../.env"), override: true });
const mongoose = require("mongoose");
require("../models/Subject");
require("../models/Grade");
require("../models/Lesson");
const Question = require("../models/Question");

const UPLOADS_ROOT = path.join(__dirname, "../uploads");

// Complete 146-word Vietnamese vocabulary -> crisp emoji dictionary
const WORD_EMOJI = {
  "áo": "👕",
  "bà": "👵",
  "bạch tuộc": "🐙",
  "bánh kem": "🎂",
  "bánh mì": "🥖",
  "bò": "🐄",
  "bóng": "⚽",
  "búa": "🔨",
  "bút": "✏️",
  "bướm": "🦋",
  "cá": "🐟",
  "cá heo": "🐬",
  "cà rốt": "🥕",
  "cá sấu": "🐊",
  "cam": "🍊",
  "cáo": "🦊",
  "cặp": "🎒",
  "cầu vồng": "🌈",
  "cây": "🌳",
  "chanh": "🍋",
  "chìa khóa": "🔑",
  "chim": "🐦",
  "chó": "🐕",
  "chổi": "🧹",
  "chuối": "🍌",
  "chuông": "🔔",
  "chuột": "🐭",
  "cọp": "🐯",
  "cốc": "🥤",
  "cờ": "🚩",
  "cơm": "🍚",
  "cú": "🦉",
  "cua": "🦀",
  "cừu": "🐑",
  "dâu": "🍓",
  "dép": "🩴",
  "dê": "🐐",
  "diều": "🪁",
  "dừa": "🥥",
  "dứa": "🍍",
  "dưa chuột": "🥒",
  "dưa hấu": "🍉",
  "đàn": "🎸",
  "đèn": "💡",
  "đồng hồ": "⏰",
  "ếch": "🐸",
  "gà": "🐔",
  "găng tay": "🧤",
  "gấu": "🐻",
  "ghế": "🪑",
  "ghim": "📎",
  "giày": "👟",
  "giường": "🛏️",
  "gương": "🪞",
  "hạt dẻ": "🌰",
  "hoa cúc": "🌼",
  "hoa hồng": "🌹",
  "hổ": "🐯",
  "hộp": "📦",
  "huân chương": "🎖️",
  "huy chương": "🏅",
  "hươu": "🦌",
  "hươu cao cổ": "🦒",
  "kem": "🍦",
  "kéo": "✂️",
  "kẹo": "🍬",
  "khăn": "🧣",
  "khỉ": "🐒",
  "khoai lang": "🍠",
  "kiếm": "⚔️",
  "kiến": "🐜",
  "kính": "👓",
  "lá": "🍃",
  "lê": "🍐",
  "lịch": "📅",
  "lợn": "🐖",
  "lớp học": "🏫",
  "lúa": "🌾",
  "lửa": "🔥",
  "máy bay": "✈️",
  "mắt": "👁️",
  "mặt trời": "☀️",
  "mầm cây": "🌱",
  "mây": "☁️",
  "mèo": "🐈",
  "mì": "🍜",
  "mũ": "🧢",
  "mũi": "👃",
  "mực": "🦑",
  "nấm": "🍄",
  "nến": "🕯️",
  "ngô": "🌽",
  "ngựa": "🐴",
  "nhà": "🏠",
  "nhạc": "🎵",
  "nhím": "🦔",
  "nho": "🍇",
  "núi": "⛰️",
  "ong": "🐝",
  "ô": "☂️",
  "ô tô": "🚗",
  "ốc": "🐌",
  "ông": "👴",
  "ớt": "🌶️",
  "pin": "🔋",
  "quà": "🎁",
  "rau": "🥬",
  "rắn": "🐍",
  "răng": "🦷",
  "rổ": "🧺",
  "rùa": "🐢",
  "sách": "📖",
  "sao": "⭐",
  "sâu": "🐛",
  "sói": "🐺",
  "sư tử": "🦁",
  "tai": "👂",
  "táo": "🍎",
  "tàu hỏa": "🚂",
  "tàu thủy": "🚢",
  "tay": "✋",
  "tắc kè": "🦎",
  "tất": "🧦",
  "tên lửa": "🚀",
  "thiên nga": "🦢",
  "thỏ": "🐇",
  "thuyền": "⛵",
  "thư": "✉️",
  "thước": "📏",
  "tiên": "🧚",
  "tôm": "🦐",
  "trăng": "🌙",
  "trâu": "🐃",
  "trống": "🥁",
  "trứng": "🥚",
  "tuyết": "❄️",
  "váy": "👗",
  "vẹt": "🦜",
  "vịt": "🦆",
  "voi": "🐘",
  "vợt": "🏸",
  "vua": "👑",
  "xe buýt": "🚌",
  "xe đạp": "🚲",
  "xúc xắc": "🎲",
  "xương rồng": "🌵",
  // Additional Math counting nouns
  "quả táo": "🍎",
  "quả táo đỏ": "🍎",
  "quả táo xanh": "🍏",
  "quả dâu": "🍓",
  "quả cam": "🍊",
  "quả chuối": "🍌",
  "quả lê": "🍐",
  "quả bóng bay": "🎈",
  "con cá": "🐟",
  "chú gà con": "🐥",
  "con gà con": "🐥",
  "con rùa": "🐢",
  "con bướm": "🦋",
  "con thỏ": "🐇",
  "con mèo": "🐈",
  "con gấu": "🐻",
  "con lợn": "🐖",
  "con khỉ": "🐒",
  "con chó": "🐕",
  "cái bút chì": "✏️",
  "bút chì": "✏️",
  "ngôi sao": "⭐",
  "quyển vở": "📓",
};

const FONT = "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

function esc(str) {
  return String(str || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function wrapSvg(w, h, inner) {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}">
  <rect width="${w}" height="${h}" rx="18" fill="#f8fafc" stroke="#e2e8f0" stroke-width="2"/>
  ${inner}
</svg>`;
}

function getAns(q) {
  if (q.type === "fill_blank" || q.type === "listen_fill") return String(q.correctText || "").trim();
  if (q.type === "multi_choice") return (q.correctIndexes || []).map((i) => q.choices?.[i]).join(", ");
  return String(q.choices?.[q.correctIndex] ?? "").trim();
}

function emojiFor(word) {
  const w = String(word || "").trim().toLowerCase();
  if (WORD_EMOJI[w]) return WORD_EMOJI[w];
  // Try stripping prefixes like "quả ", "con ", "chú ", "cái "
  for (const pfx of ["quả ", "con ", "chú ", "cái ", "chiếc ", "bông "]) {
    if (w.startsWith(pfx) && WORD_EMOJI[w.slice(pfx.length)]) {
      return WORD_EMOJI[w.slice(pfx.length)];
    }
  }
  // Substring match longest key
  const keys = Object.keys(WORD_EMOJI).sort((a, b) => b.length - a.length);
  for (const k of keys) {
    if (w.includes(k)) return WORD_EMOJI[k];
  }
  return "✨";
}

// ==========================================
// 1. TIẾNG VIỆT ILLUSTRATIONS
// ==========================================
function svgThreeCards(wordA, wordB, wordC) {
  const items = [
    { label: "Hình A", emoji: emojiFor(wordA), bg: "#eff6ff", border: "#93c5fd", tag: "#2563eb" },
    { label: "Hình B", emoji: emojiFor(wordB), bg: "#fefce8", border: "#fde047", tag: "#ca8a04" },
    { label: "Hình C", emoji: emojiFor(wordC), bg: "#f0fdf4", border: "#86efac", tag: "#16a34a" },
  ];
  const parts = items.map((it, idx) => {
    const x = 18 + idx * 180;
    return `
      <rect x="${x}" y="18" width="164" height="174" rx="16" fill="${it.bg}" stroke="${it.border}" stroke-width="2.5"/>
      <text x="${x + 82}" y="124" font-size="82" text-anchor="middle">${it.emoji}</text>
      <rect x="${x + 36}" y="150" width="92" height="28" rx="14" fill="${it.tag}"/>
      <text x="${x + 82}" y="169" font-family="${FONT}" font-size="15" font-weight="700" fill="#ffffff" text-anchor="middle">${it.label}</text>`;
  });
  return wrapSvg(560, 210, parts.join(""));
}

function svgSinglePicture(word) {
  const em = emojiFor(word);
  return wrapSvg(
    240,
    210,
    `<rect x="20" y="18" width="200" height="174" rx="20" fill="#fffbeb" stroke="#fcd34d" stroke-width="2.5"/>
     <text x="120" y="132" font-size="96" text-anchor="middle">${em}</text>`
  );
}

// ==========================================
// 2. COUNTING STICKS (BÓ 10 QUE + QUE RỜI)
// ==========================================
function drawBundle(x, y) {
  let sticks = "";
  const colors = ["#ef4444", "#f97316", "#f59e0b", "#22c55e", "#3b82f6"];
  for (let i = 0; i < 10; i++) {
    const sx = x + i * 3.4;
    const c = colors[i % colors.length];
    sticks += `<rect x="${sx.toFixed(1)}" y="${y}" width="2.6" height="62" rx="1.3" fill="${c}"/>`;
  }
  // Elastic band tying the bundle of 10
  sticks += `<rect x="${x - 2}" y="${y + 25}" width="38" height="10" rx="3" fill="#dc2626" stroke="#991b1b" stroke-width="1"/>`;
  sticks += `<text x="${x + 17}" y="${y + 33}" font-family="${FONT}" font-size="8.5" font-weight="700" fill="#fff" text-anchor="middle">10</text>`;
  return sticks;
}

function svgCountingSticks(total) {
  const tens = Math.floor(total / 10);
  const ones = total % 10;
  let inner = "";

  // Left box: bundles of 10
  const bundlesPerRow = Math.min(5, Math.max(1, tens));
  const bundleRows = Math.ceil(tens / 5);
  const leftW = Math.max(140, bundlesPerRow * 52 + 30);
  const rightW = ones > 0 ? Math.max(110, ones * 16 + 34) : 0;
  const w = Math.max(360, leftW + (rightW ? rightW + 24 : 0) + 32);
  const h = bundleRows > 1 ? 200 : 140;

  if (tens > 0) {
    inner += `<rect x="16" y="16" width="${leftW}" height="${h - 32}" rx="14" fill="#eff6ff" stroke="#93c5fd" stroke-width="2"/>`;
    for (let i = 0; i < tens; i++) {
      const r = Math.floor(i / 5);
      const c = i % 5;
      const bx = 30 + c * 52;
      const by = 28 + r * 76;
      inner += drawBundle(bx, by);
    }
  }

  if (ones > 0) {
    const rx = tens > 0 ? 16 + leftW + 20 : 16;
    const rw = w - rx - 16;
    inner += `<rect x="${rx}" y="16" width="${rw}" height="${h - 32}" rx="14" fill="#f0fdf4" stroke="#86efac" stroke-width="2"/>`;
    const stickStartX = rx + Math.max(16, (rw - ones * 14) / 2);
    const stickY = Math.round((h - 62) / 2);
    for (let i = 0; i < ones; i++) {
      inner += `<rect x="${stickStartX + i * 14}" y="${stickY}" width="6" height="62" rx="3" fill="#16a34a" stroke="#15803d" stroke-width="1"/>`;
    }
  }

  return wrapSvg(w, h, inner);
}

// ==========================================
// 3. HUNDRED CHART 1-100 WITH '?'
// ==========================================
function svgHundredChart(targetNum) {
  // Position of targetNum in 1..100 grid (rows 0..9, cols 0..9)
  const r0 = Math.floor((targetNum - 1) / 10);
  const c0 = (targetNum - 1) % 10;
  const startR = Math.max(0, Math.min(7, r0 - 1));
  const startC = Math.max(0, Math.min(7, c0 - 1));

  const cell = 64;
  const pad = 24;
  const w = pad * 2 + cell * 3;
  const h = pad * 2 + cell * 3 + 22;
  let inner = `<text x="${w / 2}" y="20" font-family="${FONT}" font-size="13" font-weight="600" fill="#64748b" text-anchor="middle">Bảng số từ 1 đến 100</text>`;

  for (let dr = 0; dr < 3; dr++) {
    for (let dc = 0; dc < 3; dc++) {
      const num = (startR + dr) * 10 + (startC + dc) + 1;
      const x = pad + dc * cell;
      const y = pad + 14 + dr * cell;
      const isTarget = num === targetNum;
      inner += `<rect x="${x + 2}" y="${y + 2}" width="${cell - 4}" height="${cell - 4}" rx="10" fill="${isTarget ? "#fef3c7" : "#ffffff"}" stroke="${isTarget ? "#f59e0b" : "#cbd5e1"}" stroke-width="${isTarget ? 3 : 2}"/>`;
      inner += `<text x="${x + cell / 2}" y="${y + cell / 2 + 9}" font-family="${FONT}" font-size="${isTarget ? 28 : 22}" font-weight="800" fill="${isTarget ? "#d97706" : "#1e293b"}" text-anchor="middle">${isTarget ? "?" : num}</text>`;
    }
  }
  return wrapSvg(w, h, inner);
}

// ==========================================
// 4. OBJECT COUNTING / ADDING / CROSSING OUT / SPLIT APPLES
// ==========================================
function renderEmojiGrid(emojis, startX, startY, cols, cellW, cellH, fontSize, crossOutFrom = Infinity) {
  let out = "";
  for (let i = 0; i < emojis.length; i++) {
    const r = Math.floor(i / cols);
    const c = i % cols;
    const cx = startX + c * cellW + cellW / 2;
    const cy = startY + r * cellH + cellH / 2;
    out += `<text x="${cx}" y="${cy + fontSize * 0.35}" font-size="${fontSize}" text-anchor="middle">${emojis[i]}</text>`;
    if (i >= crossOutFrom) {
      const d = fontSize * 0.42;
      out += `<line x1="${cx - d}" y1="${cy - d}" x2="${cx + d}" y2="${cy + d}" stroke="#dc2626" stroke-width="5" stroke-linecap="round"/>`;
      out += `<line x1="${cx + d}" y1="${cy - d}" x2="${cx - d}" y2="${cy + d}" stroke="#dc2626" stroke-width="5" stroke-linecap="round"/>`;
    }
  }
  return out;
}

function svgCountObjects(emoji, count, crossOutCount = 0) {
  const cols = count <= 5 ? count : Math.ceil(count / 2);
  const rows = Math.ceil(count / cols);
  const cellW = 64;
  const cellH = 64;
  const w = Math.max(260, cols * cellW + 48);
  const h = Math.max(120, rows * cellH + 44);
  const startX = (w - cols * cellW) / 2;
  const startY = (h - rows * cellH) / 2;
  const emojis = Array(count).fill(emoji);
  const inner = renderEmojiGrid(emojis, startX, startY, cols, cellW, cellH, 44, count - crossOutCount);
  return wrapSvg(w, h, inner);
}

function svgSplitApples(redCount, greenCount) {
  const total = redCount + greenCount;
  const cols = total <= 5 ? total : Math.ceil(total / 2);
  const rows = Math.ceil(total / cols);
  const cellW = 64;
  const cellH = 64;
  const w = Math.max(280, cols * cellW + 48);
  const h = Math.max(120, rows * cellH + 44);
  const startX = (w - cols * cellW) / 2;
  const startY = (h - rows * cellH) / 2;
  const emojis = [...Array(redCount).fill("🍎"), ...Array(greenCount).fill("🍏")];
  return wrapSvg(w, h, renderEmojiGrid(emojis, startX, startY, cols, cellW, cellH, 44));
}

function svgAddGroups(emoji, a, b) {
  const colsA = Math.min(3, Math.max(1, a));
  const colsB = Math.min(3, Math.max(1, b));
  const rows = Math.max(Math.ceil(a / colsA), Math.ceil(b / colsB), 1);
  const cell = 52;
  const boxAW = Math.max(110, colsA * cell + 28);
  const boxBW = Math.max(110, colsB * cell + 28);
  const boxH = Math.max(96, rows * cell + 28);
  const w = boxAW + boxBW + 92;
  const h = boxH + 36;

  let inner = "";
  inner += `<rect x="18" y="18" width="${boxAW}" height="${boxH}" rx="16" fill="#eff6ff" stroke="#93c5fd" stroke-width="2.5"/>`;
  inner += renderEmojiGrid(Array(a).fill(emoji), 18 + (boxAW - colsA * cell) / 2, 18 + (boxH - Math.ceil(a / colsA) * cell) / 2, colsA, cell, cell, 36);

  inner += `<text x="${18 + boxAW + 28}" y="${h / 2 + 11}" font-family="${FONT}" font-size="34" font-weight="800" fill="#2563eb" text-anchor="middle">+</text>`;

  const bx = 18 + boxAW + 56;
  inner += `<rect x="${bx}" y="18" width="${boxBW}" height="${boxH}" rx="16" fill="#fefce8" stroke="#fde047" stroke-width="2.5"/>`;
  inner += renderEmojiGrid(Array(b).fill(emoji), bx + (boxBW - colsB * cell) / 2, 18 + (boxH - Math.ceil(b / colsB) * cell) / 2, colsB, cell, cell, 36);

  return wrapSvg(w, h, inner);
}

function svgCompareTwoGroups(emoji1, name1, n1, emoji2, name2, n2) {
  const cols1 = n1 <= 5 ? Math.max(1, n1) : Math.ceil(n1 / 2);
  const cols2 = n2 <= 5 ? Math.max(1, n2) : Math.ceil(n2 / 2);
  const rows = Math.max(Math.ceil(n1 / cols1), Math.ceil(n2 / cols2), 1);
  const cell = 46;
  const boxW = Math.max(190, Math.max(cols1, cols2) * cell + 30);
  const boxH = Math.max(115, rows * cell + 50);
  const w = boxW * 2 + 64;
  const h = boxH + 36;

  let inner = "";
  // Left group
  inner += `<rect x="18" y="18" width="${boxW}" height="${boxH}" rx="16" fill="#eff6ff" stroke="#93c5fd" stroke-width="2"/>`;
  inner += `<text x="${18 + boxW / 2}" y="42" font-family="${FONT}" font-size="14" font-weight="700" fill="#1d4ed8" text-anchor="middle">${esc(name1)}</text>`;
  inner += renderEmojiGrid(Array(n1).fill(emoji1), 18 + (boxW - cols1 * cell) / 2, 50 + (boxH - 44 - Math.ceil(n1 / cols1) * cell) / 2, cols1, cell, cell, 34);

  // Right group
  const rx = 18 + boxW + 28;
  inner += `<rect x="${rx}" y="18" width="${boxW}" height="${boxH}" rx="16" fill="#fff7ed" stroke="#fdba74" stroke-width="2"/>`;
  inner += `<text x="${rx + boxW / 2}" y="42" font-family="${FONT}" font-size="14" font-weight="700" fill="#c2410c" text-anchor="middle">${esc(name2)}</text>`;
  inner += renderEmojiGrid(Array(n2).fill(emoji2), rx + (boxW - cols2 * cell) / 2, 50 + (boxH - 44 - Math.ceil(n2 / cols2) * cell) / 2, cols2, cell, cell, 34);

  return wrapSvg(w, h, inner);
}

function svgThreePanelsCount(emoji, countsABC) {
  const styles = [
    { label: "Hình A", bg: "#eff6ff", border: "#93c5fd", tag: "#2563eb" },
    { label: "Hình B", bg: "#fefce8", border: "#fde047", tag: "#ca8a04" },
    { label: "Hình C", bg: "#f0fdf4", border: "#86efac", tag: "#16a34a" },
  ];
  const parts = countsABC.map((cnt, idx) => {
    const x = 16 + idx * 184;
    const cols = cnt <= 4 ? 2 : 3;
    const rows = Math.ceil(cnt / cols);
    const cell = 42;
    const gx = x + (170 - cols * cell) / 2;
    const gy = 26 + (120 - rows * cell) / 2;
    return `
      <rect x="${x}" y="16" width="170" height="178" rx="16" fill="${styles[idx].bg}" stroke="${styles[idx].border}" stroke-width="2.5"/>
      ${renderEmojiGrid(Array(cnt).fill(emoji), gx, gy, cols, cell, cell, 30)}
      <rect x="${x + 39}" y="154" width="92" height="28" rx="14" fill="${styles[idx].tag}"/>
      <text x="${x + 85}" y="173" font-family="${FONT}" font-size="15" font-weight="700" fill="#ffffff" text-anchor="middle">${styles[idx].label}</text>`;
  });
  return wrapSvg(570, 210, parts.join(""));
}

// ==========================================
// 5. ANALOG CLOCK
// ==========================================
function svgClock(hour) {
  const cx = 120;
  const cy = 115;
  const r = 88;
  let inner = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#ffffff" stroke="#3b82f6" stroke-width="6"/>`;
  inner += `<circle cx="${cx}" cy="${cy}" r="${r - 6}" fill="none" stroke="#dbeafe" stroke-width="2"/>`;

  // Numbers 1..12 and ticks
  for (let i = 1; i <= 12; i++) {
    const ang = ((i * 30 - 90) * Math.PI) / 180;
    const tx = cx + Math.cos(ang) * (r - 22);
    const ty = cy + Math.sin(ang) * (r - 22) + 6;
    const x1 = cx + Math.cos(ang) * (r - 9);
    const y1 = cy + Math.sin(ang) * (r - 9);
    const x2 = cx + Math.cos(ang) * (r - 2);
    const y2 = cy + Math.sin(ang) * (r - 2);
    inner += `<line x1="${x1.toFixed(1)}" y1="${y1.toFixed(1)}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#64748b" stroke-width="2.5"/>`;
    inner += `<text x="${tx.toFixed(1)}" y="${ty.toFixed(1)}" font-family="${FONT}" font-size="16" font-weight="700" fill="#1e293b" text-anchor="middle">${i}</text>`;
  }

  // Minute hand pointing to 12 (up)
  inner += `<line x1="${cx}" y1="${cy}" x2="${cx}" y2="${cy - 62}" stroke="#2563eb" stroke-width="4.5" stroke-linecap="round"/>`;
  // Hour hand pointing to hour
  const hAng = (((hour % 12) * 30 - 90) * Math.PI) / 180;
  const hx = cx + Math.cos(hAng) * 44;
  const hy = cy + Math.sin(hAng) * 44;
  inner += `<line x1="${cx}" y1="${cy}" x2="${hx.toFixed(1)}" y2="${hy.toFixed(1)}" stroke="#dc2626" stroke-width="6.5" stroke-linecap="round"/>`;
  inner += `<circle cx="${cx}" cy="${cy}" r="6" fill="#1e293b"/>`;

  return wrapSvg(240, 230, inner);
}

// ==========================================
// 6. RULER MEASUREMENT
// ==========================================
function svgRuler(objectType, cm) {
  const maxCm = Math.max(12, cm + 2);
  const pxPerCm = 32;
  const padX = 28;
  const w = padX * 2 + maxCm * pxPerCm;
  const h = 165;
  const rulerY = 96;
  const endX = padX + cm * pxPerCm;

  let inner = "";
  // Dashed guide lines at 0 and cm
  inner += `<line x1="${padX}" y1="30" x2="${padX}" y2="${rulerY}" stroke="#94a3b8" stroke-width="1.5" stroke-dasharray="4 3"/>`;
  inner += `<line x1="${endX}" y1="30" x2="${endX}" y2="${rulerY}" stroke="#ef4444" stroke-width="2" stroke-dasharray="4 3"/>`;

  // Draw the measured object from padX to endX
  const objW = cm * pxPerCm;
  if (objectType === "eraser") {
    // Pink/blue eraser
    const pinkW = Math.round(objW * 0.65);
    inner += `<rect x="${padX}" y="44" width="${pinkW}" height="34" rx="6" fill="#f472b6" stroke="#db2777" stroke-width="2"/>`;
    inner += `<rect x="${padX + pinkW - 4}" y="44" width="${objW - pinkW + 4}" height="34" rx="6" fill="#60a5fa" stroke="#2563eb" stroke-width="2"/>`;
  } else if (objectType === "clip") {
    // Paperclip
    inner += `<rect x="${padX + 2}" y="48" width="${objW - 4}" height="28" rx="14" fill="none" stroke="#64748b" stroke-width="5"/>`;
    inner += `<rect x="${padX + 16}" y="55" width="${Math.max(20, objW - 32)}" height="14" rx="7" fill="none" stroke="#475569" stroke-width="4"/>`;
  } else if (objectType === "stick") {
    // Counting stick
    inner += `<rect x="${padX}" y="53" width="${objW}" height="18" rx="9" fill="#22c55e" stroke="#15803d" stroke-width="2"/>`;
  } else {
    // Pencil from padX to endX
    const tipW = 24;
    const bodyW = Math.max(20, objW - tipW - 14);
    inner += `<rect x="${padX}" y="48" width="16" height="24" rx="4" fill="#f472b6" stroke="#be185d" stroke-width="1.5"/>`;
    inner += `<rect x="${padX + 14}" y="48" width="${bodyW}" height="24" fill="#facc15" stroke="#ca8a04" stroke-width="1.5"/>`;
    inner += `<polygon points="${padX + 14 + bodyW},48 ${endX},60 ${padX + 14 + bodyW},72" fill="#fed7aa" stroke="#ca8a04" stroke-width="1.5"/>`;
    inner += `<polygon points="${endX - 8},56 ${endX},60 ${endX - 8},64" fill="#1e293b"/>`;
  }

  // Ruler body
  inner += `<rect x="${padX - 10}" y="${rulerY}" width="${maxCm * pxPerCm + 20}" height="48" rx="6" fill="#fef08a" stroke="#ca8a04" stroke-width="2"/>`;
  for (let i = 0; i <= maxCm; i++) {
    const x = padX + i * pxPerCm;
    inner += `<line x1="${x}" y1="${rulerY}" x2="${x}" y2="${rulerY + 18}" stroke="#1e293b" stroke-width="2"/>`;
    inner += `<text x="${x}" y="${rulerY + 36}" font-family="${FONT}" font-size="13" font-weight="700" fill="#1e293b" text-anchor="middle">${i}</text>`;
    if (i < maxCm) {
      inner += `<line x1="${x + pxPerCm / 2}" y1="${rulerY}" x2="${x + pxPerCm / 2}" y2="${rulerY + 10}" stroke="#64748b" stroke-width="1.5"/>`;
    }
  }
  inner += `<text x="${w - 18}" y="${rulerY + 36}" font-family="${FONT}" font-size="11" font-weight="700" fill="#78350f" text-anchor="end">cm</text>`;

  return wrapSvg(w, h, inner);
}

// ==========================================
// 7. WEEKLY CALENDAR
// ==========================================
function svgWeeklyCalendar(todayName) {
  const days = [
    { key: "thứ hai", short: "Thứ 2", full: "Thứ Hai" },
    { key: "thứ ba", short: "Thứ 3", full: "Thứ Ba" },
    { key: "thứ tư", short: "Thứ 4", full: "Thứ Tư" },
    { key: "thứ năm", short: "Thứ 5", full: "Thứ Năm" },
    { key: "thứ sáu", short: "Thứ 6", full: "Thứ Sáu" },
    { key: "thứ bảy", short: "Thứ 7", full: "Thứ Bảy" },
    { key: "chủ nhật", short: "CN", full: "Chủ nhật" },
  ];
  const norm = String(todayName || "").trim().toLowerCase();
  const activeIdx = Math.max(0, days.findIndex((d) => norm.includes(d.key)));

  const cellW = 74;
  const w = 32 + cellW * 7;
  const h = 148;
  let inner = `<text x="${w / 2}" y="28" font-family="${FONT}" font-size="15" font-weight="800" fill="#1e293b" text-anchor="middle">📅 LỊCH TRONG TUẦN</text>`;

  days.forEach((d, idx) => {
    const x = 16 + idx * cellW;
    const isToday = idx === activeIdx;
    inner += `<rect x="${x + 3}" y="44" width="${cellW - 6}" height="82" rx="12" fill="${isToday ? "#fef3c7" : "#ffffff"}" stroke="${isToday ? "#f59e0b" : "#cbd5e1"}" stroke-width="${isToday ? 3 : 1.5}"/>`;
    inner += `<text x="${x + cellW / 2}" y="76" font-family="${FONT}" font-size="14" font-weight="800" fill="${isToday ? "#b45309" : "#334155"}" text-anchor="middle">${d.short}</text>`;
    if (isToday) {
      inner += `<rect x="${x + 8}" y="90" width="${cellW - 16}" height="24" rx="12" fill="#f59e0b"/>`;
      inner += `<text x="${x + cellW / 2}" y="106" font-family="${FONT}" font-size="11" font-weight="800" fill="#ffffff" text-anchor="middle">Hôm nay</text>`;
    }
  });
  return wrapSvg(w, h, inner);
}

// ==========================================
// 8. ANIMAL LINEUP (POSITION)
// ==========================================
function svgAnimalLineup(animals) {
  const cellW = 104;
  const w = Math.max(360, animals.length * cellW + 40);
  const h = 165;
  let inner = `
    <text x="26" y="28" font-family="${FONT}" font-size="13" font-weight="700" fill="#2563eb">← Bên trái</text>
    <text x="${w - 26}" y="28" font-family="${FONT}" font-size="13" font-weight="700" fill="#ea580c" text-anchor="end">Bên phải →</text>`;
  const startX = (w - animals.length * cellW) / 2;
  animals.forEach((a, idx) => {
    const x = startX + idx * cellW;
    inner += `<rect x="${x + 6}" y="42" width="${cellW - 12}" height="104" rx="14" fill="#ffffff" stroke="#cbd5e1" stroke-width="2"/>`;
    inner += `<text x="${x + cellW / 2}" y="114" font-size="60" text-anchor="middle">${emojiFor(a)}</text>`;
  });
  return wrapSvg(w, h, inner);
}

// ==========================================
// 9. PENCIL LENGTH COMPARISON (A, B, C)
// ==========================================
function svgComparePencils(lengthsABC) {
  const labels = ["A", "B", "C"];
  const colors = ["#ef4444", "#3b82f6", "#22c55e"];
  const w = 440;
  const h = 168;
  let inner = "";
  labels.forEach((lbl, idx) => {
    const y = 26 + idx * 46;
    const len = lengthsABC[idx]; // e.g. 120, 220, 320
    const startX = 64;
    inner += `<circle cx="34" cy="${y + 13}" r="15" fill="${colors[idx]}"/>`;
    inner += `<text x="34" y="${y + 19}" font-family="${FONT}" font-size="16" font-weight="800" fill="#ffffff" text-anchor="middle">${lbl}</text>`;
    // Eraser + body + tip
    inner += `<rect x="${startX}" y="${y + 2}" width="16" height="22" rx="4" fill="#f472b6"/>`;
    inner += `<rect x="${startX + 14}" y="${y + 2}" width="${len - 34}" height="22" fill="${colors[idx]}"/>`;
    inner += `<polygon points="${startX + len - 20},${y + 2} ${startX + len},${y + 13} ${startX + len - 20},${y + 24}" fill="#fed7aa"/>`;
    inner += `<polygon points="${startX + len - 7},${y + 9} ${startX + len},${y + 13} ${startX + len - 7},${y + 17}" fill="#1e293b"/>`;
  });
  return wrapSvg(w, h, inner);
}

// ==========================================
// 10. GEOMETRY (2D / 3D / HOUSE / COUNT SHAPES)
// ==========================================
function drawShapeIcon(kind, cx, cy, scale = 1) {
  const s = scale;
  if (kind === "hình vuông") {
    const side = 88 * s;
    return `<rect x="${cx - side / 2}" y="${cy - side / 2}" width="${side}" height="${side}" rx="4" fill="#3b82f6" stroke="#1d4ed8" stroke-width="3"/>`;
  }
  if (kind === "hình chữ nhật") {
    const rw = 122 * s;
    const rh = 66 * s;
    return `<rect x="${cx - rw / 2}" y="${cy - rh / 2}" width="${rw}" height="${rh}" rx="4" fill="#f97316" stroke="#c2410c" stroke-width="3"/>`;
  }
  if (kind === "hình tam giác") {
    const r = 54 * s;
    return `<polygon points="${cx},${cy - r} ${cx + r * 1.05},${cy + r * 0.85} ${cx - r * 1.05},${cy + r * 0.85}" fill="#ef4444" stroke="#b91c1c" stroke-width="3" stroke-linejoin="round"/>`;
  }
  if (kind === "hình tròn") {
    return `<circle cx="${cx}" cy="${cy}" r="${48 * s}" fill="#22c55e" stroke="#15803d" stroke-width="3"/>`;
  }
  if (kind === "khối lập phương") {
    const a = 34 * s;
    const d = 18 * s;
    return `
      <polygon points="${cx - a},${cy - a + d} ${cx + a - d},${cy - a + d} ${cx + a},${cy - a} ${cx - a + d},${cy - a}" fill="#c4b5fd" stroke="#5b21b6" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="${cx - a}" y="${cy - a + d}" width="${2 * a - d}" height="${2 * a - d}" fill="#8b5cf6" stroke="#5b21b6" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="${cx + a - d},${cy - a + d} ${cx + a},${cy - a} ${cx + a},${cy + a - d} ${cx + a - d},${cy + a}" fill="#6d28d9" stroke="#5b21b6" stroke-width="2.5" stroke-linejoin="round"/>`;
  }
  if (kind === "khối hộp chữ nhật") {
    const hw = 48 * s;
    const hh = 26 * s;
    const d = 18 * s;
    return `
      <polygon points="${cx - hw},${cy - hh + d} ${cx + hw - d},${cy - hh + d} ${cx + hw},${cy - hh} ${cx - hw + d},${cy - hh}" fill="#fde68a" stroke="#b45309" stroke-width="2.5" stroke-linejoin="round"/>
      <rect x="${cx - hw}" y="${cy - hh + d}" width="${2 * hw - d}" height="${2 * hh}" fill="#f59e0b" stroke="#b45309" stroke-width="2.5" stroke-linejoin="round"/>
      <polygon points="${cx + hw - d},${cy - hh + d} ${cx + hw},${cy - hh} ${cx + hw},${cy + hh} ${cx + hw - d},${cy + hh + d}" fill="#d97706" stroke="#b45309" stroke-width="2.5" stroke-linejoin="round"/>`;
  }
  // Default sphere/cylinder distractor for 3D
  return `<circle cx="${cx}" cy="${cy}" r="${42 * s}" fill="#38bdf8" stroke="#0369a1" stroke-width="3"/><ellipse cx="${cx - 12 * s}" cy="${cy - 14 * s}" rx="${12 * s}" ry="${8 * s}" fill="#bae6fd" opacity="0.8"/>`;
}

function svgSingleShape(kind) {
  return wrapSvg(240, 200, drawShapeIcon(kind, 120, 100, 1.15));
}

function svgThreeShapes(shapesABC) {
  const styles = [
    { label: "Hình A", bg: "#eff6ff", border: "#93c5fd", tag: "#2563eb" },
    { label: "Hình B", bg: "#fefce8", border: "#fde047", tag: "#ca8a04" },
    { label: "Hình C", bg: "#f0fdf4", border: "#86efac", tag: "#16a34a" },
  ];
  const parts = shapesABC.map((sh, idx) => {
    const x = 18 + idx * 180;
    return `
      <rect x="${x}" y="18" width="164" height="174" rx="16" fill="${styles[idx].bg}" stroke="${styles[idx].border}" stroke-width="2.5"/>
      ${drawShapeIcon(sh, x + 82, 86, 0.85)}
      <rect x="${x + 36}" y="150" width="92" height="28" rx="14" fill="${styles[idx].tag}"/>
      <text x="${x + 82}" y="169" font-family="${FONT}" font-size="15" font-weight="700" fill="#ffffff" text-anchor="middle">${styles[idx].label}</text>`;
  });
  return wrapSvg(560, 210, parts.join(""));
}

function svgHouse3Shapes() {
  // 1 red triangle roof + 1 blue square body + 1 yellow rectangular door = 3 shapes
  return wrapSvg(
    260,
    220,
    `<polygon points="130,22 215,96 45,96" fill="#ef4444" stroke="#b91c1c" stroke-width="3" stroke-linejoin="round"/>
     <rect x="65" y="96" width="130" height="104" fill="#60a5fa" stroke="#1d4ed8" stroke-width="3"/>
     <rect x="108" y="132" width="44" height="68" fill="#facc15" stroke="#ca8a04" stroke-width="3"/>
     <circle cx="142" cy="166" r="3.5" fill="#92400e"/>`
  );
}

function svgCountShapes(shapeType, count) {
  const colors = ["#3b82f6", "#ef4444", "#22c55e", "#f59e0b", "#8b5cf6", "#ec4899"];
  const w = Math.max(300, count * 92 + 36);
  const h = 140;
  const startX = (w - count * 92) / 2;
  let inner = "";
  for (let i = 0; i < count; i++) {
    const cx = startX + i * 92 + 46;
    const cy = 70;
    const c = colors[i % colors.length];
    if (shapeType === "tam giác") {
      inner += `<polygon points="${cx},${cy - 34} ${cx + 36},${cy + 30} ${cx - 36},${cy + 30}" fill="${c}" stroke="#1e293b" stroke-width="2.5" stroke-linejoin="round"/>`;
    } else if (shapeType === "tròn") {
      inner += `<circle cx="${cx}" cy="${cy}" r="32" fill="${c}" stroke="#1e293b" stroke-width="2.5"/>`;
    } else {
      inner += `<rect x="${cx - 30}" y="${cy - 30}" width="60" height="60" rx="4" fill="${c}" stroke="#1e293b" stroke-width="2.5"/>`;
    }
  }
  return wrapSvg(w, h, inner);
}

// ==========================================
// 11. GRADE 2-5 GEOMETRY WITH LABELED DIMENSIONS
// ==========================================
function svgLabeledRect(len, wid, unit) {
  return wrapSvg(
    320,
    190,
    `<rect x="60" y="52" width="200" height="96" rx="4" fill="#dbeafe" stroke="#2563eb" stroke-width="3"/>
     <text x="160" y="40" font-family="${FONT}" font-size="16" font-weight="800" fill="#1d4ed8" text-anchor="middle">${esc(len)} ${esc(unit)}</text>
     <text x="272" y="105" font-family="${FONT}" font-size="16" font-weight="800" fill="#1d4ed8">${esc(wid)} ${esc(unit)}</text>
     <path d="M60 66 H74 V52 M246 52 V66 H260 M60 134 H74 V148 M246 148 V134 H260" fill="none" stroke="#2563eb" stroke-width="2"/>`
  );
}

function svgLabeledSquare(side, unit) {
  return wrapSvg(
    260,
    190,
    `<rect x="75" y="48" width="110" height="110" rx="4" fill="#dcfce7" stroke="#16a34a" stroke-width="3"/>
     <text x="130" y="36" font-family="${FONT}" font-size="16" font-weight="800" fill="#15803d" text-anchor="middle">${esc(side)} ${esc(unit)}</text>
     <path d="M75 62 H89 V48 M171 48 V62 H185 M75 144 H89 V158 M171 158 V144 H185" fill="none" stroke="#16a34a" stroke-width="2"/>`
  );
}

function svgParallelogram(base, height, unit) {
  return wrapSvg(
    340,
    195,
    `<polygon points="88,46 280,46 236,144 44,144" fill="#fef3c7" stroke="#d97706" stroke-width="3" stroke-linejoin="round"/>
     <line x1="88" y1="46" x2="88" y2="144" stroke="#dc2626" stroke-width="2.5" stroke-dasharray="5 4"/>
     <path d="M88 132 H100 V144" fill="none" stroke="#dc2626" stroke-width="2"/>
     <text x="100" y="102" font-family="${FONT}" font-size="15" font-weight="800" fill="#dc2626">h = ${esc(height)} ${esc(unit)}</text>
     <text x="140" y="170" font-family="${FONT}" font-size="16" font-weight="800" fill="#b45309" text-anchor="middle">đáy = ${esc(base)} ${esc(unit)}</text>`
  );
}

function svgRhombus(d1, d2, unit) {
  return wrapSvg(
    320,
    195,
    `<polygon points="160,26 270,98 160,170 50,98" fill="#f3e8ff" stroke="#7c3aed" stroke-width="3" stroke-linejoin="round"/>
     <line x1="50" y1="98" x2="270" y2="98" stroke="#dc2626" stroke-width="2" stroke-dasharray="5 4"/>
     <line x1="160" y1="26" x2="160" y2="170" stroke="#2563eb" stroke-width="2" stroke-dasharray="5 4"/>
     <text x="220" y="90" font-family="${FONT}" font-size="14" font-weight="800" fill="#dc2626">${esc(d1)} ${esc(unit)}</text>
     <text x="170" y="54" font-family="${FONT}" font-size="14" font-weight="800" fill="#2563eb">${esc(d2)} ${esc(unit)}</text>`
  );
}

function svgAngle(kind) {
  // acute = 45 deg, right = 90 deg, obtuse = 125 deg
  const deg = kind === "tù" ? 125 : kind === "vuông" ? 90 : 45;
  const rad = (deg * Math.PI) / 180;
  const ox = kind === "tù" ? 150 : 80;
  const oy = 148;
  const len = 110;
  const x2 = ox + Math.cos(-rad) * len;
  const y2 = oy + Math.sin(-rad) * len;
  const ar = 36;
  const ax = ox + Math.cos(-rad) * ar;
  const ay = oy + Math.sin(-rad) * ar;
  const arc =
    deg === 90
      ? `<path d="M${ox + 22} ${oy} V${oy - 22} H${ox}" fill="none" stroke="#ef4444" stroke-width="2.5"/>`
      : `<path d="M${ox + ar} ${oy} A ${ar} ${ar} 0 0 0 ${ax.toFixed(1)} ${ay.toFixed(1)}" fill="none" stroke="#ef4444" stroke-width="3"/>`;
  return wrapSvg(
    280,
    185,
    `<line x1="${ox}" y1="${oy}" x2="${ox + len}" y2="${oy}" stroke="#2563eb" stroke-width="4" stroke-linecap="round"/>
     <line x1="${ox}" y1="${oy}" x2="${x2.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#2563eb" stroke-width="4" stroke-linecap="round"/>
     ${arc}
     <circle cx="${ox}" cy="${oy}" r="5" fill="#1e293b"/>
     <text x="140" y="30" font-family="${FONT}" font-size="15" font-weight="800" fill="#334155" text-anchor="middle">Góc ${esc(kind)}</text>`
  );
}

// ==========================================
// 12. FRACTIONS & ARITHMETIC VISUALS (q2)
// ==========================================
function drawFractionBar(x, y, width, height, num, den, fillColor, label) {
  const segW = width / den;
  let out = "";
  for (let i = 0; i < den; i++) {
    out += `<rect x="${(x + i * segW).toFixed(1)}" y="${y}" width="${segW.toFixed(1)}" height="${height}" fill="${i < num ? fillColor : "#ffffff"}" stroke="#475569" stroke-width="1.8"/>`;
  }
  if (label) {
    out += `<text x="${x - 12}" y="${y + height / 2 + 6}" font-family="${FONT}" font-size="16" font-weight="800" fill="#1e293b" text-anchor="end">${esc(label)}</text>`;
  }
  return out;
}

function svgFractionsVisual(fracs, op = null) {
  const barW = 260;
  const barH = 34;
  const h = 44 + fracs.length * 52;
  const w = 365;
  const colors = ["#3b82f6", "#f97316", "#22c55e"];
  let inner = "";
  fracs.forEach(([n, d], idx) => {
    const y = 26 + idx * 52;
    inner += drawFractionBar(80, y, barW, barH, n, d, colors[idx % colors.length], `${n}/${d}`);
  });
  if (op && fracs.length === 2) {
    inner += `<text x="35" y="${26 + 44}" font-family="${FONT}" font-size="22" font-weight="800" fill="#dc2626" text-anchor="middle">${esc(op)}</text>`;
  }
  return wrapSvg(w, h, inner);
}

function svgMultiplication(a, b) {
  // Draw b groups of a dots (up to reasonable visual grid)
  const groups = Math.min(b, 10);
  const perGroup = Math.min(a, 10);
  const cols = Math.min(5, groups);
  const rows = Math.ceil(groups / cols);
  const boxW = 74;
  const boxH = 56;
  const w = Math.max(320, cols * (boxW + 12) + 32);
  const h = 54 + rows * (boxH + 12) + 20;
  let inner = `<text x="${w / 2}" y="34" font-family="${FONT}" font-size="22" font-weight="800" fill="#1d4ed8" text-anchor="middle">${a} × ${b} = ?</text>`;
  const startX = (w - (cols * boxW + (cols - 1) * 12)) / 2;
  for (let g = 0; g < groups; g++) {
    const r = Math.floor(g / cols);
    const c = g % cols;
    const bx = startX + c * (boxW + 12);
    const by = 52 + r * (boxH + 12);
    inner += `<rect x="${bx}" y="${by}" width="${boxW}" height="${boxH}" rx="10" fill="#eff6ff" stroke="#93c5fd" stroke-width="2"/>`;
    const dCols = perGroup <= 3 ? perGroup : Math.ceil(perGroup / 2);
    const dRows = Math.ceil(perGroup / dCols);
    for (let d = 0; d < perGroup; d++) {
      const dr = Math.floor(d / dCols);
      const dc = d % dCols;
      const dx = bx + ((dc + 0.5) * boxW) / dCols;
      const dy = by + ((dr + 0.5) * boxH) / dRows;
      inner += `<circle cx="${dx.toFixed(1)}" cy="${dy.toFixed(1)}" r="5.5" fill="#f97316"/>`;
    }
  }
  return wrapSvg(w, h, inner);
}

function svgDivision(a, b) {
  const groups = Math.min(b, 8);
  const boxW = Math.max(46, Math.floor(320 / groups) - 10);
  const w = Math.max(320, groups * (boxW + 10) + 40);
  const h = 152;
  let inner = `<text x="${w / 2}" y="34" font-family="${FONT}" font-size="22" font-weight="800" fill="#15803d" text-anchor="middle">${a} : ${b} = ?</text>`;
  // Total bar on top
  inner += `<rect x="28" y="48" width="${w - 56}" height="28" rx="8" fill="#dcfce7" stroke="#22c55e" stroke-width="2"/>`;
  inner += `<text x="${w / 2}" y="68" font-family="${FONT}" font-size="14" font-weight="700" fill="#166534" text-anchor="middle">Tổng: ${a} (chia đều thành ${b} phần)</text>`;
  const startX = (w - (groups * boxW + (groups - 1) * 10)) / 2;
  for (let i = 0; i < groups; i++) {
    const bx = startX + i * (boxW + 10);
    inner += `<rect x="${bx}" y="90" width="${boxW}" height="44" rx="10" fill="#ffffff" stroke="#86efac" stroke-width="2" stroke-dasharray="4 3"/>`;
    inner += `<text x="${bx + boxW / 2}" y="118" font-family="${FONT}" font-size="18" font-weight="800" fill="#16a34a" text-anchor="middle">?</text>`;
  }
  return wrapSvg(w, h, inner);
}

function svgMathCard(exprText, subtitle = "") {
  return wrapSvg(
    340,
    140,
    `<rect x="18" y="18" width="304" height="104" rx="16" fill="#eff6ff" stroke="#93c5fd" stroke-width="2.5"/>
     <text x="170" y="${subtitle ? 68 : 80}" font-family="${FONT}" font-size="28" font-weight="800" fill="#1e3a8a" text-anchor="middle">${esc(exprText)}</text>
     ${subtitle ? `<text x="170" y="100" font-family="${FONT}" font-size="14" font-weight="600" fill="#64748b" text-anchor="middle">${esc(subtitle)}</text>` : ""}`
  );
}

function svgPercentBar(pct, base) {
  const barW = 280;
  const fillW = Math.round((barW * Math.min(100, Math.max(0, pct))) / 100);
  return wrapSvg(
    350,
    145,
    `<text x="175" y="34" font-family="${FONT}" font-size="20" font-weight="800" fill="#7c3aed" text-anchor="middle">${pct}% của ${base} = ?</text>
     <rect x="35" y="54" width="${barW}" height="38" rx="10" fill="#ffffff" stroke="#a78bfa" stroke-width="2.5"/>
     <rect x="35" y="54" width="${fillW}" height="38" rx="10" fill="#8b5cf6"/>
     <text x="${35 + fillW / 2}" y="79" font-family="${FONT}" font-size="15" font-weight="800" fill="#ffffff" text-anchor="middle">${pct}%</text>
     <text x="35" y="116" font-family="${FONT}" font-size="13" font-weight="700" fill="#64748b">0</text>
     <text x="315" y="116" font-family="${FONT}" font-size="13" font-weight="700" fill="#64748b" text-anchor="end">${base} (100%)</text>`
  );
}

// ==========================================
// MASTER DISPATCHER (HANDLES MULTI-QUESTION SHARED URLs!)
// ==========================================
function generateSvgForUrlGroup(url, qs) {
  // 1. Tiếng Việt 3-panel A/B/C (search any question in the group)
  for (const q of qs) {
    const exp = q.explanation || "";
    const mABC = exp.match(/Hình A:\s*([^,]+),\s*Hình B:\s*([^,]+),\s*Hình C:\s*([^.]+)/i);
    if (mABC) {
      return { tag: "tv_abc", svg: svgThreeCards(mABC[1].trim(), mABC[2].trim(), mABC[3].trim()) };
    }
  }

  // 2. Tiếng Việt single picture
  for (const q of qs) {
    const exp = q.explanation || "";
    const mSingle = exp.match(/Tranh vẽ\s*"([^"]+)"/i);
    if (mSingle) {
      return { tag: "tv_single", svg: svgSinglePicture(mSingle[1].trim()) };
    }
  }

  // 3. House of 3 shapes
  if (qs.some((q) => /ngôi nhà/i.test(q.text))) {
    return { tag: "house_3", svg: svgHouse3Shapes() };
  }

  // 4. 3-panel shapes (2D or 3D) — satisfy ALL questions sharing this URL!
  if (qs.some((q) => /^Hình nào là (hình|khối) /i.test(q.text))) {
    const is3D = qs.some((q) => /khối /i.test(q.text));
    const slots = [null, null, null];
    for (const q of qs) {
      const m = q.text.match(/Hình nào là ((?:hình|khối) [^?]+)/i);
      const ans = getAns(q);
      if (m && /Hình ([ABC])/i.test(ans)) {
        const idx = ans.match(/Hình ([ABC])/i)[1].toUpperCase().charCodeAt(0) - 65;
        slots[idx] = m[1].trim().toLowerCase();
      }
    }
    const pool = is3D
      ? ["khối lập phương", "khối hộp chữ nhật", "khối cầu"]
      : ["hình vuông", "hình chữ nhật", "hình tam giác", "hình tròn"];
    const used = new Set(slots.filter(Boolean));
    for (let i = 0; i < 3; i++) {
      if (!slots[i]) {
        const cand = pool.find((x) => !used.has(x)) || pool[0];
        slots[i] = cand;
        used.add(cand);
      }
    }
    return { tag: "shapes_abc", svg: svgThreeShapes(slots) };
  }

  // 5. Single 2D/3D shape ("Hình dưới đây là hình gì / khối gì?")
  for (const q of qs) {
    if (/Hình dưới đây là (hình|khối) gì/i.test(q.text)) {
      return { tag: "single_shape", svg: svgSingleShape(getAns(q).toLowerCase()) };
    }
  }

  // 6. Counting sticks (base number of sticks works for all shared questions!)
  for (const q of qs) {
    if (/que tính/i.test(q.text) && !/dài/i.test(q.text)) {
      let baseNum = null;
      const mBase = q.text.match(/Hình có (\d+) que tính/i);
      if (mBase) baseNum = parseInt(mBase[1], 10);
      if (baseNum === null) {
        const mBo = (q.explanation || "").match(/(\d+)\s*bó[^\d]+(\d+)\s*que rời/i);
        if (mBo) baseNum = parseInt(mBo[1], 10) * 10 + parseInt(mBo[2], 10);
      }
      if (baseNum === null) {
        const mChuc = getAns(q).match(/(\d+)\s*chục.*?(\d+)/i);
        if (mChuc) baseNum = parseInt(mChuc[1], 10) * 10 + parseInt(mChuc[2], 10);
      }
      if (baseNum === null) {
        const n = parseInt(getAns(q), 10);
        if (!Number.isNaN(n)) baseNum = n;
      }
      if (baseNum !== null) {
        return { tag: "counting_sticks", svg: svgCountingSticks(baseNum) };
      }
    }
  }

  // 7. Hundred chart 1..100
  for (const q of qs) {
    if (/bảng số từ 1 đến 100/i.test(q.text)) {
      const n = parseInt(getAns(q), 10);
      if (!Number.isNaN(n)) return { tag: "hundred_chart", svg: svgHundredChart(n) };
    }
  }

  // 8. Clock
  for (const q of qs) {
    if (/Đồng hồ chỉ/i.test(q.text)) {
      const m = getAns(q).match(/(\d+)/);
      if (m) return { tag: "clock", svg: svgClock(parseInt(m[1], 10)) };
    }
  }

  // 9. Weekly calendar
  for (const q of qs) {
    if (/tờ lịch tuần/i.test(q.text)) {
      const m = (q.explanation || "").match(/Hôm nay\s+([^,.]+)/i);
      if (m) return { tag: "calendar", svg: svgWeeklyCalendar(m[1].trim()) };
    }
  }

  // 10. Ruler measurement
  for (const q of qs) {
    if (/(bút chì|cục tẩy|cái kẹp|que tính) dài/i.test(q.text)) {
      const m = getAns(q).match(/(\d+)/) || (q.explanation || "").match(/(\d+)\s*cm/i);
      if (m) {
        const cm = parseInt(m[1], 10);
        const obj = /tẩy/i.test(q.text) ? "eraser" : /kẹp/i.test(q.text) ? "clip" : /que tính/i.test(q.text) ? "stick" : "pencil";
        return { tag: "ruler", svg: svgRuler(obj, cm) };
      }
    }
  }

  // 11. Pencil length comparison (A, B, C) — satisfy longest & shortest across shared questions!
  if (qs.some((q) => /Cây bút chì nào (dài|ngắn) nhất/i.test(q.text))) {
    let longest = null;
    let shortest = null;
    for (const q of qs) {
      const a = getAns(q).trim().toUpperCase().replace(/^BÚT CHÌ\s*/i, "");
      const idx = a === "A" ? 0 : a === "B" ? 1 : a === "C" ? 2 : -1;
      if (idx < 0) continue;
      if (/dài nhất/i.test(q.text)) longest = idx;
      if (/ngắn nhất/i.test(q.text)) shortest = idx;
    }
    const lengths = [0, 0, 0];
    if (longest !== null) lengths[longest] = 330;
    if (shortest !== null) lengths[shortest] = 120;
    const remVals = [];
    if (longest === null) remVals.push(330);
    remVals.push(225);
    if (shortest === null) remVals.push(120);
    let rIdx = 0;
    for (let i = 0; i < 3; i++) {
      if (!lengths[i]) lengths[i] = remVals[rIdx++];
    }
    return { tag: "compare_pencils", svg: svgComparePencils(lengths) };
  }

  // 12. Animal position lineup
  if (qs.some((q) => /Con vật nào đứng/i.test(q.text))) {
    const allAnimalsSet = new Set();
    for (const q of qs) {
      (q.choices || []).forEach((c) => allAnimalsSet.add(c.trim()));
      const mRef = q.text.match(/bên (?:trái|phải)\s+(con [^\s?]+(?:\s+[^\s?]+)?)\?/i);
      if (mRef) allAnimalsSet.add(mRef[1].trim());
    }
    const animals = [...allAnimalsSet];
    const q0 = qs[0];
    const ans = getAns(q0).trim();
    if (/đầu tiên bên trái/i.test(q0.text)) {
      const rest = animals.filter((x) => x !== ans);
      return { tag: "animal_pos", svg: svgAnimalLineup([ans, ...rest]) };
    }
    if (/cuối cùng bên phải/i.test(q0.text)) {
      const rest = animals.filter((x) => x !== ans);
      return { tag: "animal_pos", svg: svgAnimalLineup([...rest, ans]) };
    }
    const mLeft = q0.text.match(/ngay bên trái\s+(con [^?]+)\?/i);
    if (mLeft) {
      const target = mLeft[1].trim();
      const rest = animals.filter((x) => x !== ans && x !== target);
      return { tag: "animal_pos", svg: svgAnimalLineup([rest[0], ans, target, ...rest.slice(1)].filter(Boolean)) };
    }
    const mRight = q0.text.match(/ngay bên phải\s+(con [^?]+)\?/i);
    if (mRight) {
      const target = mRight[1].trim();
      const rest = animals.filter((x) => x !== ans && x !== target);
      return { tag: "animal_pos", svg: svgAnimalLineup([rest[0], target, ans, ...rest.slice(1)].filter(Boolean)) };
    }
    return { tag: "animal_pos", svg: svgAnimalLineup(animals) };
  }

  const q = qs[0];
  const t = q.text || "";
  const exp = q.explanation || "";
  const ans = getAns(q);

  // 13. Split red/green apples
  const mApples = t.match(/Trong hình có (\d+) quả táo, trong đó có (\d+) quả táo đỏ/i);
  if (mApples) {
    const total = parseInt(mApples[1], 10);
    const red = parseInt(mApples[2], 10);
    return { tag: "split_apples", svg: svgSplitApples(red, Math.max(0, total - red)) };
  }

  // 14. Eaten / crossed out fruit subtraction
  const mCross = t.match(/Có (\d+)\s+([^,]+),\s*bạn Nam ăn mất (\d+)/i);
  if (mCross) {
    const total = parseInt(mCross[1], 10);
    const eaten = parseInt(mCross[3], 10);
    return { tag: "cross_out", svg: svgCountObjects(emojiFor(mCross[2]), total, eaten) };
  }

  // 15. "Hình nào có đúng N <object>?"
  const mWhich = t.match(/Hình nào có đúng (\d+)\s+([^?]+)\?/i);
  if (mWhich) {
    const targetN = parseInt(mWhich[1], 10);
    const obj = mWhich[2].trim();
    const winIdx = /Hình A/i.test(ans) ? 0 : /Hình B/i.test(ans) ? 1 : 2;
    const distractors = [Math.max(1, targetN - 2), targetN + 2];
    const counts = [0, 0, 0];
    let dIdx = 0;
    for (let i = 0; i < 3; i++) {
      counts[i] = i === winIdx ? targetN : distractors[dIdx++];
    }
    return { tag: "which_count_abc", svg: svgThreePanelsCount(emojiFor(obj), counts) };
  }

  // 16. Compare two fruit groups ("Nhìn hình: số quả X ... số quả Y" or "Đếm rồi điền dấu: số quả X ... số quả Y")
  const mCompText = t.match(/số (quả [^.]+?)\s*\.\.\.\s*số (quả [^.]+)/i);
  if (mCompText) {
    const f1 = mCompText[1].trim();
    const f2 = mCompText[2].trim();
    const mExp1 = exp.match(/Có (\d+)\s+[^v]+và (\d+)/i);
    const mExp2 = exp.match(/(\d+)\s*[<>=]\s*(\d+)/);
    const n1 = mExp1 ? parseInt(mExp1[1], 10) : mExp2 ? parseInt(mExp2[1], 10) : 5;
    const n2 = mExp1 ? parseInt(mExp1[2], 10) : mExp2 ? parseInt(mExp2[2], 10) : 5;
    return { tag: "compare_fruits", svg: svgCompareTwoGroups(emojiFor(f1), f1, n1, emojiFor(f2), f2, n2) };
  }

  // 17. Visual addition ("Nhìn hình rồi tính: A + B = ?" or "Có tất cả bao nhiêu quả X?" with exp "A + B = C")
  const mAddText = t.match(/Nhìn hình rồi tính:\s*(\d+)\s*\+\s*(\d+)/i);
  if (mAddText) {
    const a = parseInt(mAddText[1], 10);
    const b = parseInt(mAddText[2], 10);
    const mFruit = exp.match(/Gộp \d+\s+([^v]+)\s+và/i);
    const em = mFruit ? emojiFor(mFruit[1]) : "🍎";
    return { tag: "add_groups", svg: svgAddGroups(em, a, b) };
  }
  const mTotalObj = t.match(/Có tất cả bao nhiêu ([^?]+)\?/i);
  if (mTotalObj) {
    const mAddExp = exp.match(/(\d+)\s*\+\s*(\d+)\s*=/);
    const em = emojiFor(mTotalObj[1]);
    if (mAddExp) {
      return { tag: "add_groups", svg: svgAddGroups(em, parseInt(mAddExp[1], 10), parseInt(mAddExp[2], 10)) };
    }
    const n = parseInt(ans, 10) || 5;
    return { tag: "count_obj", svg: svgCountObjects(em, n) };
  }

  // 18. Count shapes ("Trong hình có bao nhiêu hình vuông/tam giác?")
  const mCountShape = t.match(/Trong hình có bao nhiêu hình (vuông|tam giác|tròn)/i);
  if (mCountShape) {
    return { tag: "count_shapes", svg: svgCountShapes(mCountShape[1].toLowerCase(), parseInt(ans, 10) || 3) };
  }

  // 19. Count objects ("Trong hình có bao nhiêu <obj>?")
  const mCountObj = t.match(/Trong hình có bao nhiêu ([^?]+)\?/i);
  if (mCountObj) {
    const n = parseInt(ans, 10) || 5;
    return { tag: "count_obj", svg: svgCountObjects(emojiFor(mCountObj[1]), n) };
  }

  // 20. Grade 3-5 Geometry with dimensions
  const mRectDim = t.match(/(?:Hình chữ nhật|mảnh vườn hình chữ nhật)[^0-9]*(\d+)\s*(cm|m)[^0-9]*(\d+)\s*(cm|m)/i);
  if (mRectDim) {
    return { tag: "geom_rect", svg: svgLabeledRect(mRectDim[1], mRectDim[3], mRectDim[2]) };
  }
  if (/Hình chữ nhật có mấy góc vuông/i.test(t)) {
    return { tag: "geom_rect_angles", svg: svgLabeledRect("a", "b", "") };
  }
  const mSqDim = t.match(/Hình vuông có cạnh (\d+)\s*(cm|m)/i);
  if (mSqDim) {
    return { tag: "geom_square", svg: svgLabeledSquare(mSqDim[1], mSqDim[2]) };
  }
  const mPara = t.match(/Hình bình hành có đáy (\d+)\s*(cm|m)[^0-9]*(\d+)\s*(cm|m)/i);
  if (mPara) {
    return { tag: "geom_para", svg: svgParallelogram(mPara[1], mPara[3], mPara[2]) };
  }
  const mRhomb = t.match(/Hình thoi có hai đường chéo dài (\d+)\s*(cm|m)\s*và\s*(\d+)\s*(cm|m)/i);
  if (mRhomb) {
    return { tag: "geom_rhomb", svg: svgRhombus(mRhomb[1], mRhomb[3], mRhomb[2]) };
  }
  if (/Góc (nhọn|tù|vuông)/i.test(t)) {
    const kind = t.match(/Góc (nhọn|tù|vuông)/i)[1].toLowerCase();
    return { tag: "geom_angle", svg: svgAngle(kind) };
  }

  // 21. Fractions (compare, add, subtract, single)
  const allFracs = [...t.matchAll(/(\d+)\/(\d+)/g)].map((m) => [parseInt(m[1], 10), parseInt(m[2], 10)]);
  if (allFracs.length > 0) {
    const op = t.includes("+") ? "+" : /[−\-]/.test(t) ? "−" : null;
    return { tag: "fractions", svg: svgFractionsVisual(allFracs, op) };
  }

  // 22. Percentage ("N% của M")
  const mPct = t.match(/(\d+)%\s*của\s*(\d+)/i);
  if (mPct) {
    return { tag: "percent", svg: svgPercentBar(parseInt(mPct[1], 10), parseInt(mPct[2], 10)) };
  }

  // 23. Multiplication ("a × b = ?")
  const mMul = t.match(/(\d+)\s*[×x*]\s*(\d+)/i);
  if (mMul) {
    return { tag: "multiply", svg: svgMultiplication(parseInt(mMul[1], 10), parseInt(mMul[2], 10)) };
  }

  // 24. Division ("a : b = ?" or "Có N ... chia đều cho M bạn")
  const mDiv = t.match(/(\d+)\s*[:÷]\s*(\d+)/);
  if (mDiv) {
    return { tag: "divide", svg: svgDivision(parseInt(mDiv[1], 10), parseInt(mDiv[2], 10)) };
  }
  const mShare = t.match(/Có (\d+)\s+[^0-9]+chia đều cho (\d+)/i);
  if (mShare) {
    return { tag: "divide", svg: svgDivision(parseInt(mShare[1], 10), parseInt(mShare[2], 10)) };
  }

  // 25. Decimal or integer arithmetic / comparison
  const mDecComp = t.match(/So sánh\s+(\d+,\d+)\s+và\s+(\d+,\d+)/i);
  if (mDecComp) {
    return { tag: "decimal_comp", svg: svgMathCard(`${mDecComp[1]}   ?   ${mDecComp[2]}`, "So sánh hai số thập phân") };
  }
  const mExpr = t.match(/(\d+(?:,\d+)?\s*[+\-−]\s*\d+(?:,\d+)?)/);
  if (mExpr) {
    return { tag: "arithmetic_card", svg: svgMathCard(`${mExpr[1]} = ?`, "Đặt tính rồi tính") };
  }

  // Fallback
  return { tag: "fallback", svg: svgMathCard(t.slice(0, 28), "Minh họa câu hỏi") };
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const qs = await Question.find({ imageUrl: /^\/uploads\// })
    .populate({ path: "lesson", select: "title subject grade", populate: [{ path: "subject", select: "name" }, { path: "grade", select: "name" }] })
    .lean();

  const byUrl = new Map();
  for (const q of qs) {
    if (!byUrl.has(q.imageUrl)) byUrl.set(q.imageUrl, []);
    byUrl.get(q.imageUrl).push(q);
  }

  const tagCounts = {};
  const fallbacks = [];
  let written = 0;

  for (const [url, group] of byUrl.entries()) {
    const relPath = url.replace(/^\/uploads\//, "");
    const absPath = path.join(UPLOADS_ROOT, relPath);
    fs.mkdirSync(path.dirname(absPath), { recursive: true });

    const { tag, svg } = generateSvgForUrlGroup(url, group);
    tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    if (tag === "fallback") {
      fallbacks.push({ url, text: group[0].text, exp: group[0].explanation });
    }
    fs.writeFileSync(absPath, svg, "utf8");
    written++;
  }

  console.log(`[regen-svg] Wrote ${written} SVG files into ${UPLOADS_ROOT}`);
  console.log("[regen-svg] By category:", tagCounts);
  if (fallbacks.length) {
    console.log("[regen-svg] Fallbacks:", fallbacks);
  } else {
    console.log("[regen-svg] ZERO fallbacks — 100% matched!");
  }

  await mongoose.disconnect();
}

main().catch((err) => {
  console.error("[regen-svg] Error:", err);
  process.exit(1);
});
