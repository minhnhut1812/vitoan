// ============================================================================
// SINH CÂU HỎI TƯƠNG TỰ TẠM THỜI CHO "ÔN LẠI CÂU SAI"
// Không lưu vào MongoDB (Question). Chỉ trả về để chấm trong phiên hiện tại.
// Hỗ trợ sinh 3 / 5 / 10 câu tương tự đa dạng dạng câu hỏi từ 1 câu sai cũ.
// ============================================================================
const { chatCompletion, parseJsonLoose } = require("./gemini");
const Question = require("../../models/Question");

const FILL_TYPES = new Set(["fill_blank", "listen_fill"]);
const SUPPORTED_TYPES = new Set(["multiple_choice", "true_false", "fill_blank", "listen_choice", "listen_fill"]);
const IMAGE_REF_RE = /\b(hình bên|trong hình|nhìn hình|xem hình|bức tranh|ảnh bên|hình vẽ|hình dưới|hình trên|quan sát hình)\b/i;

function norm(s) {
  return String(s || "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, " ");
}

function shuffleWithIndex(items, correctIndex, parallelImages = []) {
  const paired = items.map((text, idx) => ({
    text,
    image: parallelImages?.[idx] || "",
    isCorrect: idx === correctIndex,
  }));
  for (let i = paired.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [paired[i], paired[j]] = [paired[j], paired[i]];
  }
  if (paired.length >= 2 && paired.every((p, i) => p.text === items[i])) {
    [paired[0], paired[1]] = [paired[1], paired[0]];
  }
  return {
    choices: paired.map((p) => p.text),
    choiceImages: parallelImages?.length ? paired.map((p) => p.image) : [],
    correctIndex: Math.max(0, paired.findIndex((p) => p.isCorrect)),
  };
}

function isSimpleNumber(str) {
  return /^-?\d+$/.test(String(str || "").trim());
}

function evalOp(a, op, b) {
  if (op === "+") return a + b;
  if (op === "-" || op === "−" || op === "–") return a - b;
  if (op === "×" || op === "x" || op === "X" || op === "*") return a * b;
  if (op === ":" || op === "÷" || op === "/") return b !== 0 && a % b === 0 ? a / b : null;
  return null;
}

function canonicalOp(op) {
  if (op === "−" || op === "–") return "-";
  if (op === "x" || op === "X" || op === "*") return "×";
  if (op === "÷" || op === "/") return ":";
  return op;
}

function pickPerturbedPair(a, op, b, usedExprs = new Set()) {
  const cOp = canonicalOp(op);
  const maxVal = Math.max(a, b, 10);
  const cap = maxVal <= 10 ? 10 : maxVal <= 20 ? 20 : maxVal <= 100 ? 100 : maxVal + 50;

  for (let attempt = 0; attempt < 40; attempt++) {
    const spread = attempt < 15 ? 4 : 9;
    const deltaA = Math.floor(Math.random() * (spread * 2 + 1)) - spread;
    const deltaB = Math.floor(Math.random() * (spread * 2 + 1)) - spread;
    let na = a + (deltaA || 1);
    let nb = b + (deltaB || -1);

    if (cOp === "+") {
      na = Math.max(0, Math.min(cap, na));
      nb = Math.max(0, Math.min(cap, nb));
      if (na + nb > cap && maxVal <= 20) continue;
    } else if (cOp === "-") {
      na = Math.max(1, Math.min(cap, na));
      nb = Math.max(0, Math.min(na, nb));
    } else if (cOp === "×") {
      na = Math.max(1, Math.min(Math.max(10, a + 3), na));
      nb = Math.max(1, Math.min(Math.max(10, b + 3), nb));
    } else if (cOp === ":") {
      nb = Math.max(2, Math.min(Math.max(9, b + 3), nb));
      const baseQ = b > 0 ? Math.max(1, Math.round(a / b)) : 2;
      const nq = Math.max(1, Math.min(10, baseQ + (Math.floor(Math.random() * 5) - 2)));
      na = nb * nq;
    }

    if (na === a && nb === b) continue;
    const key = `${na}${cOp}${nb}`;
    if (usedExprs.has(key)) continue;
    const ans = evalOp(na, cOp, nb);
    if (ans === null || !Number.isInteger(ans) || ans < 0) continue;
    usedExprs.add(key);
    return { na, nb, ans, cOp };
  }
  return null;
}

function buildNumericDistractors(ans) {
  const set = new Set([String(ans)]);
  const offsets = [1, -1, 2, -2, 3, -3, 4, 5, 10, -10];
  for (const off of offsets) {
    if (set.size >= 4) break;
    const v = ans + off;
    if (v >= 0) set.add(String(v));
  }
  let extra = ans + 6;
  while (set.size < 4) set.add(String(extra++));
  return [...set];
}

// Lập kế hoạch đa dạng dạng câu hỏi cho 3 / 5 / 10 câu ôn tương tự.
function planDiverseTypes(orig, count) {
  const n = Math.max(1, Math.min(10, Number(count) || 3));
  const cycle = ["multiple_choice", "true_false", "fill_blank", "listen_choice", "listen_fill"];
  const list = [];
  for (let i = 0; i < n; i++) {
    list.push(cycle[i % cycle.length]);
  }
  return list;
}

// Fallback A: phát hiện phép tính số học trong câu hỏi và sinh theo đúng targetType (multiple_choice, true_false, fill_blank, listen_choice, listen_fill).
function tryArithmeticVariant(orig, targetType = null, usedExprs = new Set()) {
  const text = String(orig.text || "");
  const m = text.match(/(\d+)\s*([+\-−–×xX*:÷/])\s*(\d+)/);
  if (!m) return null;

  const a = Number(m[1]);
  const op = m[2];
  const b = Number(m[3]);
  const expected = evalOp(a, op, b);
  if (expected === null) return null;

  const isOrigFill = FILL_TYPES.has(orig.type);
  const origAnsStr = isOrigFill ? String(orig.correctText || "").trim() : String(orig.choices?.[orig.correctIndex] || "").trim();
  if (!isSimpleNumber(origAnsStr) || Number(origAnsStr) !== expected) return null;

  const next = pickPerturbedPair(a, op, b, usedExprs);
  if (!next) return null;

  const { na, nb, ans, cOp } = next;
  const newExpr = `${na} ${cOp} ${nb}`;
  const type = SUPPORTED_TYPES.has(targetType) ? targetType : (orig.type === "true_false" ? "multiple_choice" : orig.type);
  const explanation = `Ta tính: ${na} ${cOp} ${nb} = ${ans}.`;

  if (type === "true_false") {
    const isRight = Math.random() >= 0.5;
    const shown = isRight ? ans : Math.max(0, ans + (Math.random() >= 0.5 ? 1 : 2));
    return {
      type: "true_false",
      text: `Phép tính sau đúng hay sai?\n${newExpr} = ${shown}`,
      audioText: "",
      imageUrl: "",
      choices: ["Đúng", "Sai"],
      choiceImages: [],
      correctIndex: isRight ? 0 : 1,
      correctText: "",
      explanation: isRight ? `Đúng rồi! ${newExpr} = ${ans}.` : `Sai rồi! Kết quả đúng là ${newExpr} = ${ans} (không phải ${shown}).`,
    };
  }

  if (type === "fill_blank" || type === "listen_fill") {
    const promptText = type === "listen_fill"
      ? `Nghe phép tính và điền kết quả vào chỗ trống:\n${newExpr} = ___`
      : `Điền số thích hợp vào chỗ trống:\n${newExpr} = ___`;
    const opWord = cOp === "+" ? "cộng" : cOp === "-" ? "trừ" : cOp === "×" ? "nhân" : "chia";
    return {
      type,
      text: promptText,
      audioText: type === "listen_fill" ? `${na} ${opWord} ${nb} bằng mấy?` : "",
      imageUrl: "",
      choices: [],
      choiceImages: [],
      correctIndex: 0,
      correctText: String(ans),
      explanation,
    };
  }

  const rawChoices = buildNumericDistractors(ans);
  const shuffled = shuffleWithIndex(rawChoices, 0);
  const opWord = cOp === "+" ? "cộng" : cOp === "-" ? "trừ" : cOp === "×" ? "nhân" : "chia";
  const newText = type === "listen_choice"
    ? `Nghe và chọn kết quả đúng của phép tính: ${newExpr} = ?`
    : text.replace(m[0], newExpr);
  return {
    type: type === "listen_choice" ? "listen_choice" : "multiple_choice",
    text: norm(newText) === norm(text) ? `Tính kết quả: ${newExpr} = ?` : newText,
    audioText: type === "listen_choice" ? `${na} ${opWord} ${nb} bằng mấy?` : "",
    imageUrl: "",
    choices: shuffled.choices,
    choiceImages: [],
    correctIndex: shuffled.correctIndex,
    correctText: "",
    explanation,
  };
}

// Kiểm tra và chuẩn hóa câu hỏi do AI sinh ra (cho phép đổi sang targetType để đa dạng dạng câu hỏi).
function validateAiVariant(orig, cand, expectedType = null) {
  if (!cand || typeof cand !== "object") return null;
  let text = String(cand.text || "").trim();
  if (!text || text.length < 4) return null;
  if (norm(text) === norm(orig.text)) return null;
  if (IMAGE_REF_RE.test(text)) return null;

  const rawType = String(cand.type || expectedType || orig.type || "multiple_choice").trim();
  const type = SUPPORTED_TYPES.has(rawType) ? rawType : (SUPPORTED_TYPES.has(expectedType) ? expectedType : orig.type);
  const audioText = (type === "listen_choice" || type === "listen_fill")
    ? String(cand.audioText || text.replace(/___/g, "mấy")).trim()
    : "";
  const explanation = String(cand.explanation || "").trim();

  if (FILL_TYPES.has(type)) {
    const correctText = String(cand.correctText ?? "").trim();
    if (!correctText) return null;
    if (!text.includes("___")) text = `${text}\nĐáp án: ___`;
    return {
      type,
      text,
      audioText,
      imageUrl: "",
      choices: [],
      choiceImages: [],
      correctIndex: 0,
      correctText,
      explanation,
    };
  }

  let choices = Array.isArray(cand.choices) ? cand.choices.map((c) => String(c ?? "").trim()).filter(Boolean) : [];
  if (type === "true_false" && choices.length !== 2) {
    choices = ["Đúng", "Sai"];
  }
  const problem = Question.choicesProblem(type, choices);
  if (problem) return null;

  const correctIndex = Number(cand.correctIndex);
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= choices.length) return null;

  const shuffled = type === "true_false"
    ? { choices, choiceImages: [], correctIndex }
    : shuffleWithIndex(choices, correctIndex);

  return {
    type,
    text,
    audioText,
    imageUrl: "",
    choices: shuffled.choices,
    choiceImages: [],
    correctIndex: shuffled.correctIndex,
    correctText: "",
    explanation,
  };
}

// Chuyển đổi 1 câu nguồn (câu gốc hoặc câu cùng bài) sang targetType khi fallback offline.
function adaptQuestionToType(src, targetType, variantIdx = 0) {
  const effectiveTarget = SUPPORTED_TYPES.has(targetType) ? targetType : src.type;
  const isSrcFill = FILL_TYPES.has(src.type);
  const srcAns = isSrcFill ? String(src.correctText || "").trim() : String(src.choices?.[src.correctIndex] || "").trim();

  // Chuyển sang Đúng / Sai từ câu trắc nghiệm có đáp án chữ
  if (effectiveTarget === "true_false" && !isSrcFill && src.choices?.length >= 2 && srcAns && !src.choiceImages?.some(Boolean)) {
    const wrongChoices = src.choices.filter((_, idx) => idx !== src.correctIndex && src.choices[idx]);
    const showRight = variantIdx % 2 === 0 || !wrongChoices.length;
    const shownAns = showRight ? srcAns : wrongChoices[variantIdx % wrongChoices.length];
    return {
      type: "true_false",
      text: `Nhận định sau đúng hay sai?\nCâu hỏi: ${src.text}\n→ Trả lời: "${shownAns}"`,
      audioText: "",
      imageUrl: src.imageUrl || "",
      choices: ["Đúng", "Sai"],
      choiceImages: [],
      correctIndex: showRight ? 0 : 1,
      correctText: "",
      explanation: src.explanation || `Đáp án đúng là: ${srcAns}.`,
    };
  }

  // Chuyển sang Điền khuyết nếu đáp án ngắn gọn (<= 22 ký tự) và không phụ thuộc ảnh đáp án
  if ((effectiveTarget === "fill_blank" || effectiveTarget === "listen_fill") && srcAns && srcAns.length <= 22 && !src.choiceImages?.some(Boolean)) {
    const cleanPrompt = src.text.includes("___") ? src.text : `${src.text}\nĐiền đáp án: ___`;
    return {
      type: effectiveTarget,
      text: cleanPrompt,
      audioText: effectiveTarget === "listen_fill" ? (src.audioText || src.text.replace(/___/g, "")) : "",
      imageUrl: src.imageUrl || "",
      choices: [],
      choiceImages: [],
      correctIndex: 0,
      correctText: srcAns,
      explanation: src.explanation || `Đáp án đúng là: ${srcAns}.`,
    };
  }

  // Chuyển sang Nghe chọn từ trắc nghiệm
  if (effectiveTarget === "listen_choice" && !isSrcFill && src.choices?.length >= 2) {
    const shuffled = shuffleWithIndex(src.choices, src.correctIndex, src.choiceImages || []);
    return {
      type: "listen_choice",
      text: `Nghe câu hỏi và chọn đáp án đúng:\n${src.text}`,
      audioText: src.audioText || src.text,
      imageUrl: src.imageUrl || "",
      choices: shuffled.choices,
      choiceImages: shuffled.choiceImages,
      correctIndex: shuffled.correctIndex,
      correctText: "",
      explanation: src.explanation || "",
    };
  }

  // Mặc định: giữ kiểu của src nhưng đảo đáp án & đổi lời dẫn để không lặp y nguyên
  const prefixes = [
    "Thử sức lại nhé: ",
    "Em hãy suy nghĩ kỹ: ",
    "Ôn lại dạng bài này: ",
    "Làm lại cho thật chắc nhé: ",
    "Câu luyện thêm: ",
  ];
  const prefix = prefixes[variantIdx % prefixes.length];
  const newText = src.text.startsWith(prefix) ? `${src.text} (lượt ${variantIdx + 1})` : `${prefix}${src.text}`;

  if (isSrcFill) {
    return {
      type: src.type,
      text: newText.includes("___") ? newText : `${newText}\nĐáp án: ___`,
      audioText: src.audioText || "",
      imageUrl: src.imageUrl || "",
      choices: [],
      choiceImages: [],
      correctIndex: 0,
      correctText: src.correctText || "",
      explanation: src.explanation || "",
    };
  }

  const shuffled = src.type === "true_false"
    ? { choices: src.choices || ["Đúng", "Sai"], choiceImages: [], correctIndex: src.correctIndex }
    : shuffleWithIndex(src.choices || [], src.correctIndex, src.choiceImages || []);
  return {
    type: src.type,
    text: newText,
    audioText: src.audioText || "",
    imageUrl: src.imageUrl || "",
    choices: shuffled.choices,
    choiceImages: shuffled.choiceImages,
    correctIndex: shuffled.correctIndex,
    correctText: "",
    explanation: src.explanation || "",
  };
}

// Fallback khi AI bận / tắt / trả về không hợp lệ.
function buildFallbackVariant(orig, siblingPool = [], usedSiblingIds = new Set(), targetType = null, variantIdx = 0, usedExprs = new Set()) {
  const arith = tryArithmeticVariant(orig, targetType, usedExprs);
  if (arith) return arith;

  const lessonId = String(orig.lesson?._id || orig.lesson || "");
  const sibling = siblingPool.find(
    (s) =>
      String(s._id) !== String(orig._id) &&
      String(s.lesson?._id || s.lesson || "") === lessonId &&
      s.type !== "multi_choice" &&
      !usedSiblingIds.has(String(s._id))
  );
  if (sibling) {
    usedSiblingIds.add(String(sibling._id));
    if (targetType && targetType !== sibling.type) {
      return adaptQuestionToType(sibling, targetType, variantIdx);
    }
    if (FILL_TYPES.has(sibling.type)) {
      return {
        type: sibling.type,
        text: sibling.text.includes("___") ? sibling.text : `${sibling.text}\nĐáp án: ___`,
        audioText: sibling.audioText || "",
        imageUrl: sibling.imageUrl || "",
        choices: [],
        choiceImages: [],
        correctIndex: 0,
        correctText: sibling.correctText || "",
        explanation: sibling.explanation || "",
      };
    }
    const shuffled = sibling.type === "true_false"
      ? { choices: sibling.choices || ["Đúng", "Sai"], choiceImages: [], correctIndex: sibling.correctIndex }
      : shuffleWithIndex(sibling.choices || [], sibling.correctIndex, sibling.choiceImages || []);
    return {
      type: sibling.type,
      text: sibling.text,
      audioText: sibling.audioText || "",
      imageUrl: sibling.imageUrl || "",
      choices: shuffled.choices,
      choiceImages: shuffled.choiceImages,
      correctIndex: shuffled.correctIndex,
      correctText: "",
      explanation: sibling.explanation || "",
    };
  }

  return adaptQuestionToType(orig, targetType, variantIdx);
}

async function generateWithGemini(sourceQuestions, targetTypes = null) {
  if (process.env.DISABLE_AI_SIMILAR === "true" || !(process.env.GEMINI_API_KEY || "").trim()) {
    return null;
  }

  const items = sourceQuestions.map((q, index) => ({
    index,
    grade: q.lesson?.grade?.name || "Tiểu học",
    subject: q.lesson?.subject?.name || "",
    lesson: q.lesson?.title || "",
    originalType: q.type,
    targetType: targetTypes?.[index] || q.type,
    difficulty: q.difficulty || "easy",
    text: q.text,
    ...(q.audioText ? { audioText: q.audioText } : {}),
    ...(q.imageUrl || q.choiceImages?.some(Boolean) ? { hasImage: true } : {}),
    ...(FILL_TYPES.has(q.type)
      ? { correctText: q.correctText }
      : { choices: q.choices, correctAnswer: q.choices?.[q.correctIndex] ?? "" }),
  }));

  const systemPrompt = [
    "Bạn là giáo viên tiểu học Việt Nam (Lớp 1–5).",
    "Nhiệm vụ: Với mỗi mục trong danh sách đầu vào, hãy tạo ĐÚNG 1 CÂU HỎI TƯƠNG TỰ HOÀN TOÀN MỚI theo đúng trường `targetType` để học sinh ôn tập lại kỹ năng/kiến thức của câu sai cũ.",
    "Quy tắc bắt buộc:",
    "1. KHÔNG lặp lại nguyên văn câu cũ và KHÔNG để các câu trong cùng mảng trùng lặp nhau; hãy đổi số liệu, đồ vật, tên nhân vật, tình huống hoặc cách hỏi nhưng giữ nguyên lớp, môn và kiến thức trọng tâm.",
    "2. Nếu câu cũ có hasImage=true, hãy viết câu tương tự HOÀN TOÀN BẰNG CHỮ (tự đủ dữ kiện), KHÔNG dùng các cụm như 'hình bên', 'trong hình', 'nhìn hình', 'bức tranh'.",
    "3. Kiểm tra kỹ tính toán/chính tả để đáp án đúng 100% chính xác.",
    "4. Định dạng bắt buộc theo đúng `targetType` của từng mục:",
    "   - multiple_choice: `type`=\"multiple_choice\", `choices` có ĐÚNG 4 đáp án khác nhau, không trống; `correctIndex` là số nguyên 0..3.",
    "   - true_false: `type`=\"true_false\", `choices`=[\"Đúng\",\"Sai\"]; `correctIndex` là 0 (Đúng) hoặc 1 (Sai). Nội dung là một phát biểu/nhận định rõ ràng để học sinh chọn Đúng hoặc Sai.",
    "   - listen_choice: `type`=\"listen_choice\", `audioText` là câu đọc rõ ràng để học sinh nghe; `choices` có ĐÚNG 4 đáp án khác nhau; `correctIndex` là 0..3.",
    "   - fill_blank: `type`=\"fill_blank\", `text` BẮT BUỘC chứa chuỗi \"___\" tại vị trí cần điền; `correctText` là đáp án ngắn gọn chính xác.",
    "   - listen_fill: `type`=\"listen_fill\", `audioText` là câu đọc rõ ràng; `text` BẮT BUỘC chứa \"___\"; `correctText` là đáp án ngắn gọn chính xác.",
    "5. `explanation` ngắn gọn (1-2 câu), thân thiện với học sinh tiểu học.",
    "Chỉ trả về duy nhất 1 mảng JSON hợp lệ theo mẫu: [{\"index\":0,\"type\":\"multiple_choice\",\"text\":\"...\",\"audioText\":\"\",\"choices\":[\"...\",\"...\",\"...\",\"...\"],\"correctIndex\":0,\"correctText\":\"\",\"explanation\":\"...\"}]",
  ].join("\n");

  const raw = await chatCompletion(
    [
      { role: "system", content: systemPrompt },
      { role: "user", content: JSON.stringify(items) },
    ],
    { maxTokens: Math.min(4000, 400 * items.length + 300), temperature: 0.75 }
  );
  const parsed = parseJsonLoose(raw);
  return Array.isArray(parsed) ? parsed : null;
}

/**
 * Sinh danh sách câu hỏi tương tự tạm thời (không lưu DB) tương ứng 1-1 với sourceQuestions.
 */
async function generateSimilarQuestions(sourceQuestions, siblingPool = [], { diverseTypes = false } = {}) {
  if (!sourceQuestions.length) return [];

  const targetTypes = diverseTypes
    ? planDiverseTypes(sourceQuestions[0], sourceQuestions.length)
    : sourceQuestions.map((q) => q.type);

  let aiList = null;
  try {
    aiList = await generateWithGemini(sourceQuestions, targetTypes);
  } catch (err) {
    console.warn("[similarQuestions] Gemini fallback:", err.message);
  }

  const aiByIndex = new Map();
  if (Array.isArray(aiList)) {
    aiList.forEach((item, pos) => {
      const key = Number.isInteger(item?.index) ? item.index : pos;
      if (!aiByIndex.has(key)) aiByIndex.set(key, item);
    });
  }

  const usedSiblingIds = new Set(sourceQuestions.map((q) => String(q._id)));
  const usedTexts = new Set();
  const usedExprs = new Set();

  return sourceQuestions.map((orig, index) => {
    const tType = targetTypes[index];
    const validated = validateAiVariant(orig, aiByIndex.get(index), tType);
    if (validated && !usedTexts.has(norm(validated.text))) {
      usedTexts.add(norm(validated.text));
      return validated;
    }
    const fb = buildFallbackVariant(orig, siblingPool, usedSiblingIds, diverseTypes ? tType : null, index, usedExprs);
    usedTexts.add(norm(fb.text));
    return fb;
  });
}

/**
 * Từ 1 câu sai cũ, sinh ra `count` (3 / 5 / 10) câu hỏi tương tự đa dạng dạng câu hỏi (không lưu DB).
 */
async function generateDiverseSimilarSet(origQuestion, count = 5, siblingPool = []) {
  const n = Math.max(1, Math.min(10, Number(count) || 5));
  const repeated = Array.from({ length: n }, () => origQuestion);
  return generateSimilarQuestions(repeated, siblingPool, { diverseTypes: true });
}

module.exports = {
  generateSimilarQuestions,
  generateDiverseSimilarSet,
  planDiverseTypes,
  tryArithmeticVariant,
  validateAiVariant,
  buildFallbackVariant,
};
