import { useEffect, useRef, useState } from "react";
import { Mic, Send, Trash2 } from "../../components/ui/icons.jsx";
import { useToast } from "../../context/ToastContext.jsx";

const MAX_SECONDS = 60;

function pickMimeType() {
  if (typeof MediaRecorder === "undefined") return "";
  const candidates = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg;codecs=opus"];
  return candidates.find((m) => MediaRecorder.isTypeSupported?.(m)) || "";
}

function fmtSec(s) {
  const m = Math.floor(s / 60);
  const r = s % 60;
  return `${String(m).padStart(2, "0")}:${String(r).padStart(2, "0")}`;
}

/**
 * Thanh ghi âm tin nhắn thoại đơn giản (tối đa 60 giây) dùng MediaRecorder API.
 */
export default function VoiceRecorderBar({ onSendBlob, onCancel, sending }) {
  const toast = useToast();
  const [seconds, setSeconds] = useState(0);
  const [ready, setReady] = useState(false);

  const recorderRef = useRef(null);
  const streamRef = useRef(null);
  const chunksRef = useRef([]);
  const secondsRef = useRef(0);
  const actionRef = useRef("cancel"); // "send" | "cancel"

  useEffect(() => {
    let active = true;
    let timer = null;

    async function start() {
      if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
        toast.error("Trình duyệt này chưa hỗ trợ ghi âm giọng nói");
        onCancel?.();
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        if (!active) {
          stream.getTracks().forEach((t) => t.stop());
          return;
        }
        streamRef.current = stream;
        const mimeType = pickMimeType();
        const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
        recorderRef.current = rec;
        chunksRef.current = [];

        rec.ondataavailable = (e) => {
          if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
        };

        rec.onstop = () => {
          stream.getTracks().forEach((t) => t.stop());
          if (actionRef.current === "send" && chunksRef.current.length > 0) {
            const finalMime = rec.mimeType || mimeType || "audio/webm";
            const blob = new Blob(chunksRef.current, { type: finalMime });
            const ext = finalMime.includes("mp4") ? "m4a" : finalMime.includes("ogg") ? "ogg" : "webm";
            onSendBlob?.(blob, Math.max(1, secondsRef.current), `voice.${ext}`);
          } else {
            onCancel?.();
          }
        };

        rec.start(250);
        setReady(true);
        timer = setInterval(() => {
          secondsRef.current += 1;
          setSeconds(secondsRef.current);
          if (secondsRef.current >= MAX_SECONDS) {
            actionRef.current = "send";
            clearInterval(timer);
            if (rec.state !== "inactive") rec.stop();
          }
        }, 1000);
      } catch {
        toast.error("Em hãy cho phép trình duyệt dùng micro để ghi âm nhé!");
        onCancel?.();
      }
    }

    start();

    return () => {
      active = false;
      clearInterval(timer);
      if (recorderRef.current && recorderRef.current.state !== "inactive") {
        actionRef.current = "cancel";
        try {
          recorderRef.current.stop();
        } catch {
          // bỏ qua
        }
      }
      streamRef.current?.getTracks?.().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function handleCancel() {
    actionRef.current = "cancel";
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    } else {
      onCancel?.();
    }
  }

  function handleSend() {
    actionRef.current = "send";
    if (recorderRef.current && recorderRef.current.state !== "inactive") {
      recorderRef.current.stop();
    }
  }

  return (
    <div className="flex flex-1 items-center justify-between gap-3 rounded-full bg-rose-50 px-4 py-2 ring-1 ring-rose-200">
      <div className="flex items-center gap-2.5">
        <span className="relative flex h-3 w-3">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-rose-400 opacity-75" />
          <span className="relative inline-flex h-3 w-3 rounded-full bg-rose-500" />
        </span>
        <Mic className="h-4 w-4 text-rose-500" />
        <span className="font-display text-sm font-black text-rose-700">
          {ready ? `Đang ghi âm ${fmtSec(seconds)} / 01:00` : "Đang mở micro..."}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          disabled={sending}
          onClick={handleCancel}
          className="inline-flex items-center gap-1 rounded-full bg-white px-3 py-1.5 text-xs font-extrabold text-slate-600 ring-1 ring-slate-200 hover:bg-slate-100"
        >
          <Trash2 className="h-3.5 w-3.5" /> Huỷ
        </button>
        <button
          type="button"
          disabled={!ready || sending}
          onClick={handleSend}
          className="inline-flex items-center gap-1 rounded-full bg-rose-500 px-3.5 py-1.5 text-xs font-extrabold text-white shadow-sm hover:bg-rose-600 disabled:opacity-50"
        >
          <Send className="h-3.5 w-3.5" /> {sending ? "Đang gửi..." : "Gửi thoại"}
        </button>
      </div>
    </div>
  );
}
