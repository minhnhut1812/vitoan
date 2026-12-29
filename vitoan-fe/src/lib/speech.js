import { API_BASE } from "./assetUrl.js";
let currentAudio = null;

export function speak(text) {
  if (!text) return;
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = "";
  }
  const audio = new Audio(`${API_BASE}/tts/speak?text=${encodeURIComponent(text)}`);
  currentAudio = audio;
  audio.play().catch(() => {
  });
}

export function stopSpeaking() {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = "";
    currentAudio = null;
  }
}

export function speakQuestionText(text) {
  speak(String(text || "").replace(/___/g, "chỗ trống").replace(/\n/g, ". "));
}

const CHOICE_LABELS = ["A", "B", "C", "D", "E", "F"];

export function speakQuestionAndChoices(question) {
  if (!question) return;
  const prompt = String(question.audioText || question.text || "")
    .replace(/___/g, "chỗ trống")
    .replace(/\n+/g, ". ")
    .trim();
  const choices = Array.isArray(question.choices) ? question.choices.filter(Boolean) : [];
  if (!choices.length) {
    speak(prompt);
    return;
  }
  if (question.type === "true_false") {
    speak(`${prompt}. Chọn ${choices.join(" hoặc ")}.`);
    return;
  }
  const optionsText = choices.map((c, i) => `Đáp án ${CHOICE_LABELS[i] || i + 1}: ${c}`).join(". ");
  speak(`${prompt}. ${optionsText}.`);
}

export const FILL_TYPES = ["fill_blank", "listen_fill"];
