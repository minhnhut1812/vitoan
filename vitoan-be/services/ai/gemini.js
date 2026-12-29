const MODELS = [
  process.env.GEMINI_MODEL || "gemini-3.5-flash-lite",
  ...(process.env.GEMINI_FALLBACK_MODELS || "gemini-3.1-flash-lite,gemini-3.8-flash,gemini-flash-latest").split(",").map((s) => s.trim()).filter(Boolean),
];
const cooldownUntil = new Map();
const REQUEST_TIMEOUT_MS = 20_000;

// Bộ lọc nội dung của Gemini đặt mức chặn thấp nhất vì người dùng là trẻ tiểu học.
const SAFETY_SETTINGS = [
  "HARM_CATEGORY_HARASSMENT",
  "HARM_CATEGORY_HATE_SPEECH",
  "HARM_CATEGORY_SEXUALLY_EXPLICIT",
  "HARM_CATEGORY_DANGEROUS_CONTENT",
].map((category) => ({ category, threshold: "BLOCK_LOW_AND_ABOVE" }));

const SAFETY_FINISH_REASONS = new Set([
  "SAFETY",
  "PROHIBITED_CONTENT",
  "SPII",
  "BLOCKLIST",
  "IMAGE_SAFETY",
]);

async function callGeminiPayload(payload, { timeoutMs = REQUEST_TIMEOUT_MS } = {}) {
  const apiKey = (process.env.GEMINI_API_KEY || "").trim();
  if (!apiKey) {
    const err = new Error("Tính năng AI chưa được cấu hình");
    err.statusCode = 503;
    throw err;
  }

  const body = JSON.stringify(payload);
  let response;
  let lastError = "";
  for (const model of MODELS) {
    if ((cooldownUntil.get(model) || 0) > Date.now()) continue;
    try {
      response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch (e) {
      // Quá hạn / lỗi mạng: model này đang treo, thử model khác.
      lastError = `Gemini (${model}) không phản hồi: ${e.message}`;
      cooldownUntil.set(model, Date.now() + 2 * 60_000);
      response = null;
      continue;
    }
    if (response.ok) break;
    const text = await response.text();
    lastError = `Gemini (${model}) trả về lỗi ${response.status}: ${text}`;
    if (![404, 429, 503].includes(response.status)) throw new Error(lastError);
    cooldownUntil.set(model, Date.now() + (response.status === 429 ? 30 * 60_000 : 60_000));
    response = null;
  }
  if (!response) {
    console.error(lastError || "Gemini: mọi model đang tạm không dùng được");
    const err = new Error("Cú đang hơi bận, em thử lại sau một lúc nhé!");
    err.statusCode = 503;
    throw err;
  }
  return response.json();
}

async function chatCompletion(messages, { maxTokens = 300, temperature = 0.7 } = {}) {
  const system = messages
    .filter((m) => m.role === "system")
    .map((m) => m.content)
    .join("\n");
  const contents = [];
  for (const m of messages.filter((x) => x.role !== "system")) {
    const role = m.role === "assistant" ? "model" : "user";
    const last = contents[contents.length - 1];
    if (last && last.role === role) last.parts[0].text += `\n${m.content}`;
    else contents.push({ role, parts: [{ text: m.content }] });
  }

  const data = await callGeminiPayload({
    ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
    contents,
    safetySettings: SAFETY_SETTINGS,
    generationConfig: {
      maxOutputTokens: maxTokens,
      temperature,
    },
  });

  const text = data.candidates?.[0]?.content?.parts?.map((p) => p.text || "").join("").trim();
  if (text) return text;
  // Bị bộ lọc an toàn chặn hoặc không có nội dung.
  return "Câu này mình chưa trả lời được. Em thử hỏi cách khác hoặc hỏi thầy cô nhé!";
}

// Kiểm tra / phân tích hình ảnh đa phương thức (Vision) với bộ lọc an toàn nghiêm ngặt.
async function visionCompletion({ system = "", prompt = "", imageBuffer, mimeType = "image/jpeg", maxTokens = 180, temperature = 0, timeoutMs = 15_000 } = {}) {
  const data = await callGeminiPayload(
    {
      ...(system ? { systemInstruction: { parts: [{ text: system }] } } : {}),
      contents: [
        {
          role: "user",
          parts: [
            { text: prompt },
            { inlineData: { mimeType, data: imageBuffer.toString("base64") } },
          ],
        },
      ],
      safetySettings: SAFETY_SETTINGS,
      generationConfig: {
        maxOutputTokens: maxTokens,
        temperature,
      },
    },
    { timeoutMs }
  );

  const blockReason = data.promptFeedback?.blockReason;
  const candidate = data.candidates?.[0];
  const finishReason = candidate?.finishReason;

  if (blockReason || (finishReason && SAFETY_FINISH_REASONS.has(finishReason))) {
    return { blocked: true, blockReason: blockReason || finishReason, text: "" };
  }

  const text = candidate?.content?.parts?.map((p) => p.text || "").join("").trim() || "";
  if (!text) {
    return { blocked: true, blockReason: finishReason || "EMPTY_SAFETY", text: "" };
  }
  return { blocked: false, blockReason: "", text };
}

function parseJsonLoose(raw) {
  const cleaned = raw.replace(/```json|```/gi, "").trim();
  const start = cleaned.search(/[[{]/);
  const end = Math.max(cleaned.lastIndexOf("}"), cleaned.lastIndexOf("]"));
  const jsonSlice = start >= 0 && end >= start ? cleaned.slice(start, end + 1) : cleaned;
  return JSON.parse(jsonSlice);
}

module.exports = { chatCompletion, visionCompletion, parseJsonLoose };
