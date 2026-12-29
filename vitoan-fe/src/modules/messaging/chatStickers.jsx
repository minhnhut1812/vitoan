import { OwlAvatarArt } from "../../lib/owls.jsx";
import { cn } from "../../lib/utils";

export const QUICK_EMOJIS = ["😊", "🎉", "👏", "🔥", "❤️", "👍", "🌟", "💪", "🏆", "😂", "😮", "🙌"];

export const MESSAGE_REACTIONS = ["❤️", "👍", "😂", "🔥", "👏", "😮"];

export const OWL_STICKERS = [
  { id: "owl_hi", owlIdx: 0, label: "Chào bạn!", bg: "from-sky-100 to-blue-50", text: "text-sky-700" },
  { id: "owl_cheer", owlIdx: 1, label: "Cố lên nhé!", bg: "from-emerald-100 to-green-50", text: "text-emerald-700" },
  { id: "owl_smart", owlIdx: 2, label: "Quá giỏi!", bg: "from-amber-100 to-yellow-50", text: "text-amber-700" },
  { id: "owl_star", owlIdx: 3, label: "Tuyệt vời!", bg: "from-violet-100 to-purple-50", text: "text-violet-700" },
  { id: "owl_duel", owlIdx: 4, label: "Đấu không?", bg: "from-rose-100 to-pink-50", text: "text-rose-700" },
  { id: "owl_thanks", owlIdx: 5, label: "Cảm ơn bạn!", bg: "from-pink-100 to-fuchsia-50", text: "text-pink-700" },
  { id: "owl_happy", owlIdx: 6, label: "Vui quá!", bg: "from-cyan-100 to-sky-50", text: "text-cyan-700" },
  { id: "owl_fire", owlIdx: 7, label: "Cháy hết mình!", bg: "from-orange-100 to-amber-50", text: "text-orange-700" },
];

const STICKER_MAP = new Map(OWL_STICKERS.map((s) => [s.id, s]));

export function StickerView({ stickerId, size = "md" }) {
  const s = STICKER_MAP.get(stickerId) || OWL_STICKERS[0];
  return (
    <div
      className={cn(
        "inline-flex flex-col items-center gap-1 rounded-3xl bg-gradient-to-br shadow-sm ring-1 ring-white/80",
        s.bg,
        size === "sm" ? "p-2" : "px-4 py-3"
      )}
    >
      <OwlAvatarArt idx={s.owlIdx} className={size === "sm" ? "h-12 w-12 rounded-full" : "h-20 w-20 rounded-full shadow"} />
      <span className={cn("font-display font-black", s.text, size === "sm" ? "text-[11px]" : "text-sm")}>
        {s.label}
      </span>
    </div>
  );
}
