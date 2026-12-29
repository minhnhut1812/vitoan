import { useEffect, useState } from "react";
import { ArrowLeft, Check, Gift, Pencil, ShieldCheck, Sparkles, Star } from "../../components/ui/icons.jsx";
import { FarmItemArt, GoldCoinIcon } from "./FarmArtwork.jsx";
import { cn } from "../../lib/utils";

function formatCountdown(ms) {
  if (ms <= 0) return "00:00";
  const totalSec = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

// Bộ đồ họa 3D hoạt họa cho Trứng Pet & 3 loài Thú cưng (Cún Ong, Mèo Trắng, Chim Cánh Cụt giống anh7)
export function PetCharacterArt({ speciesCode, stage, hasBed, className = "h-32 w-32" }) {
  if (stage === "egg") {
    const palette =
      speciesCode === "white_cat"
        ? { top: "#fdf2f8", mid: "#f9a8d4", bot: "#db2777", spot: "#ffffff" }
        : speciesCode === "penguin"
        ? { top: "#e0f2fe", mid: "#38bdf8", bot: "#1d4ed8", spot: "#fef08a" }
        : { top: "#fef9c3", mid: "#facc15", bot: "#b45309", spot: "#78350f" };
    return (
      <svg viewBox="0 0 110 110" className={className} aria-hidden="true">
        <defs>
          <radialGradient id={`egg3d-${speciesCode}`} cx="35%" cy="28%" r="72%">
            <stop offset="0%" stopColor={palette.top} />
            <stop offset="52%" stopColor={palette.mid} />
            <stop offset="100%" stopColor={palette.bot} />
          </radialGradient>
        </defs>
        <ellipse cx="55" cy="91" rx="40" ry="12" fill="rgba(21,128,61,0.34)" />
        <path d="M18 82 Q55 100 92 82 Q88 94 55 96 Q22 94 18 82 Z" fill="#d97706" stroke="#92400e" strokeWidth="2.2" />
        <path d="M22 79 Q55 92 88 79" fill="none" stroke="#fde047" strokeWidth="4" strokeLinecap="round" strokeDasharray="8 5" />
        <g className="farm-sway" style={{ transformOrigin: "55px 84px" }}>
          <path
            d="M55 16 C36 16 26 44 28 65 C30 82 41 88 55 88 C69 88 80 82 82 65 C84 44 74 16 55 16 Z"
            fill={`url(#egg3d-${speciesCode})`}
            stroke="#78350f"
            strokeWidth="2.5"
          />
          <ellipse cx="44" cy="38" rx="6" ry="11" fill="#ffffff" opacity="0.55" transform="rotate(-18 44 38)" />
          <circle cx="64" cy="48" r="5" fill={palette.spot} opacity="0.7" />
          <circle cx="46" cy="64" r="6" fill={palette.spot} opacity="0.6" />
          <circle cx="67" cy="68" r="4" fill={palette.spot} opacity="0.7" />
        </g>
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 120" className={className} aria-hidden="true">
      {hasBed ? (
        <g>
          <ellipse cx="60" cy="103" rx="50" ry="13" fill="rgba(21,128,61,0.3)" />
          <ellipse cx="60" cy="99" rx="48" ry="15" fill="#bae6fd" stroke="#0284c7" strokeWidth="2.2" />
          <ellipse cx="38" cy="93" rx="16" ry="10" fill="#e0f2fe" />
          <ellipse cx="82" cy="93" rx="16" ry="10" fill="#e0f2fe" />
          <ellipse cx="60" cy="96" rx="34" ry="10" fill="#fef08a" stroke="#f59e0b" strokeWidth="1.5" />
        </g>
      ) : (
        <ellipse cx="60" cy="104" rx="38" ry="10" fill="rgba(21,128,61,0.35)" />
      )}

      {speciesCode === "bee_pup" && (
        <g className="farm-breathe" style={{ transformOrigin: "60px 98px" }}>
          <defs>
            <radialGradient id="pet-bee-fur" cx="40%" cy="32%" r="68%">
              <stop offset="0%" stopColor="#fef3c7" />
              <stop offset="60%" stopColor="#eab37c" />
              <stop offset="100%" stopColor="#a16236" />
            </radialGradient>
          </defs>
          <ellipse cx="33" cy="54" rx="13" ry="8" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="2" transform="rotate(-24 33 54)" />
          <ellipse cx="87" cy="54" rx="13" ry="8" fill="#e0f2fe" stroke="#7dd3fc" strokeWidth="2" transform="rotate(24 87 54)" />
          <ellipse cx="60" cy="76" rx="28" ry="23" fill="#facc15" stroke="#78350f" strokeWidth="2.5" />
          <path d="M35 70 Q60 77 85 70" fill="none" stroke="#292524" strokeWidth="6" />
          <path d="M37 83 Q60 90 83 83" fill="none" stroke="#292524" strokeWidth="5.5" />
          <ellipse cx="44" cy="96" rx="8" ry="6" fill="url(#pet-bee-fur)" stroke="#78350f" strokeWidth="2" />
          <ellipse cx="76" cy="96" rx="8" ry="6" fill="url(#pet-bee-fur)" stroke="#78350f" strokeWidth="2" />
          <path d="M51 32 Q44 16 39 18" fill="none" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
          <path d="M69 32 Q76 16 81 18" fill="none" stroke="#78350f" strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="38" cy="17" r="5" fill="#fde047" stroke="#b45309" strokeWidth="1.8" />
          <circle cx="82" cy="17" r="5" fill="#fde047" stroke="#b45309" strokeWidth="1.8" />
          <ellipse cx="36" cy="48" rx="9" ry="13" fill="#92400e" stroke="#451a03" strokeWidth="2" transform="rotate(15 36 48)" />
          <ellipse cx="84" cy="48" rx="9" ry="13" fill="#92400e" stroke="#451a03" strokeWidth="2" transform="rotate(-15 84 48)" />
          <ellipse cx="60" cy="49" rx="24" ry="21" fill="url(#pet-bee-fur)" stroke="#78350f" strokeWidth="2.4" />
          <ellipse cx="60" cy="57" rx="14" ry="10" fill="#fffbeb" />
          <circle cx="50" cy="46" r="4.2" fill="#1e293b" />
          <circle cx="70" cy="46" r="4.2" fill="#1e293b" />
          <circle cx="51.4" cy="44.6" r="1.5" fill="#ffffff" />
          <circle cx="71.4" cy="44.6" r="1.5" fill="#ffffff" />
          <ellipse cx="60" cy="54" rx="4.5" ry="3.2" fill="#292524" />
          <path d="M56 61 Q60 69 64 61 Z" fill="#fb7185" stroke="#be123c" strokeWidth="1.4" />
        </g>
      )}

      {speciesCode === "white_cat" && (
        <g className="farm-breathe" style={{ transformOrigin: "60px 98px" }}>
          <defs>
            <radialGradient id="pet-cat-fur" cx="40%" cy="30%" r="72%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="72%" stopColor="#f1f5f9" />
              <stop offset="100%" stopColor="#cbd5e1" />
            </radialGradient>
          </defs>
          <path d="M80 90 C102 88 104 62 90 62" fill="none" stroke="#ffffff" strokeWidth="9" strokeLinecap="round" />
          <path d="M80 90 C102 88 104 62 90 62" fill="none" stroke="#cbd5e1" strokeWidth="2" strokeLinecap="round" />
          <ellipse cx="60" cy="80" rx="23" ry="20" fill="url(#pet-cat-fur)" stroke="#94a3b8" strokeWidth="2.2" />
          <path d="M44 66 Q60 72 76 66" fill="none" stroke="#f43f5e" strokeWidth="4" strokeLinecap="round" />
          <circle cx="60" cy="72" r="4.5" fill="#fde047" stroke="#b45309" strokeWidth="1.6" />
          <path d="M36 42 L33 17 L53 31 Z" fill="#ffffff" stroke="#94a3b8" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M39 38 L37 23 L49 32 Z" fill="#fda4af" />
          <path d="M84 42 L87 17 L67 31 Z" fill="#ffffff" stroke="#94a3b8" strokeWidth="2.2" strokeLinejoin="round" />
          <path d="M81 38 L83 23 L71 32 Z" fill="#fda4af" />
          <ellipse cx="60" cy="48" rx="25" ry="21" fill="url(#pet-cat-fur)" stroke="#94a3b8" strokeWidth="2.2" />
          <circle cx="49" cy="47" r="5" fill="#0284c7" />
          <circle cx="71" cy="47" r="5" fill="#0284c7" />
          <circle cx="49" cy="47" r="2.6" fill="#0f172a" />
          <circle cx="71" cy="47" r="2.6" fill="#0f172a" />
          <circle cx="50.8" cy="45" r="1.7" fill="#ffffff" />
          <circle cx="72.8" cy="45" r="1.7" fill="#ffffff" />
          <ellipse cx="42" cy="54" rx="4" ry="2.2" fill="#fda4af" opacity="0.65" />
          <ellipse cx="78" cy="54" rx="4" ry="2.2" fill="#fda4af" opacity="0.65" />
          <path d="M57 53 L63 53 L60 56 Z" fill="#fb7185" />
          <path d="M54 58 Q57 62 60 58 Q63 62 66 58" fill="none" stroke="#64748b" strokeWidth="2" strokeLinecap="round" />
        </g>
      )}

      {speciesCode === "penguin" && (
        <g className="farm-breathe" style={{ transformOrigin: "60px 98px" }}>
          <defs>
            <radialGradient id="pet-peng-body" cx="35%" cy="25%" r="75%">
              <stop offset="0%" stopColor="#64748b" />
              <stop offset="55%" stopColor="#334155" />
              <stop offset="100%" stopColor="#0f172a" />
            </radialGradient>
          </defs>
          <ellipse cx="30" cy="70" rx="11" ry="18" fill="#1e293b" stroke="#0f172a" strokeWidth="2" transform="rotate(28 30 70)" />
          <ellipse cx="90" cy="70" rx="11" ry="18" fill="#1e293b" stroke="#0f172a" strokeWidth="2" transform="rotate(-28 90 70)" />
          <ellipse cx="47" cy="99" rx="10" ry="5.5" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
          <ellipse cx="73" cy="99" rx="10" ry="5.5" fill="#f59e0b" stroke="#b45309" strokeWidth="2" />
          <ellipse cx="60" cy="67" rx="28" ry="33" fill="url(#pet-peng-body)" stroke="#0f172a" strokeWidth="2.4" />
          <ellipse cx="60" cy="75" rx="21" ry="22" fill="#f8fafc" />
          <ellipse cx="60" cy="51" rx="21" ry="16" fill="#ffffff" />
          <path d="M35 39 C36 16 84 16 85 39 Z" fill="#38bdf8" stroke="#0369a1" strokeWidth="2.4" />
          <path d="M37 33 Q60 28 83 33" fill="none" stroke="#fde047" strokeWidth="5" />
          <circle cx="60" cy="16" r="5" fill="#fde047" stroke="#0369a1" strokeWidth="1.8" />
          <circle cx="49" cy="49" r="4.8" fill="#0f172a" />
          <circle cx="71" cy="49" r="4.8" fill="#0f172a" />
          <circle cx="50.5" cy="47.2" r="1.8" fill="#ffffff" />
          <circle cx="72.5" cy="47.2" r="1.8" fill="#ffffff" />
          <ellipse cx="42" cy="56" rx="4" ry="2.2" fill="#fb7185" opacity="0.55" />
          <ellipse cx="78" cy="56" rx="4" ry="2.2" fill="#fb7185" opacity="0.55" />
          <path d="M53 55 Q60 51 67 55 L60 65 Z" fill="#f97316" stroke="#9a3412" strokeWidth="1.8" strokeLinejoin="round" />
        </g>
      )}
    </svg>
  );
}

// Phông sân sau Thú cưng toàn màn hình 3D giống anh7 (tường hồng có cửa sổ, hàng rào pastel, đá lát vườn & hồ tắm bong bóng)
function PetBackyardScene() {
  return (
    <svg
      viewBox="0 0 1440 900"
      preserveAspectRatio="xMidYMid slice"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="petSky" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#60a5fa" />
          <stop offset="55%" stopColor="#bae6fd" />
          <stop offset="100%" stopColor="#fef9c3" />
        </linearGradient>
        <radialGradient id="petLawn" cx="50%" cy="40%" r="72%">
          <stop offset="0%" stopColor="#a3e635" />
          <stop offset="55%" stopColor="#65a30d" />
          <stop offset="100%" stopColor="#3f6212" />
        </radialGradient>
        <linearGradient id="pinkWall" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#fbcfe8" />
          <stop offset="50%" stopColor="#f9a8d4" />
          <stop offset="100%" stopColor="#ec4899" />
        </linearGradient>
      </defs>

      {/* Bầu trời & nắng nhẹ */}
      <rect width="1440" height="340" fill="url(#petSky)" />
      <circle cx="1180" cy="110" r="95" fill="#fef08a" opacity="0.45" />
      <circle cx="1180" cy="110" r="55" fill="#fef9c3" opacity="0.7" />
      {/* Mây bồng bềnh */}
      <g fill="#ffffff" opacity="0.85">
        <ellipse cx="420" cy="105" rx="68" ry="26" />
        <ellipse cx="465" cy="95" rx="50" ry="28" />
        <ellipse cx="920" cy="130" rx="75" ry="26" />
        <ellipse cx="970" cy="118" rx="45" ry="24" />
      </g>

      {/* Rặng cây xanh & bụi hoa phía sau hàng rào */}
      <g>
        <circle cx="260" cy="245" r="85" fill="#4ade80" />
        <circle cx="380" cy="230" r="95" fill="#22c55e" />
        <circle cx="520" cy="245" r="82" fill="#86efac" />
        <circle cx="670" cy="235" r="95" fill="#4ade80" />
        <circle cx="830" cy="245" r="90" fill="#22c55e" />
        <circle cx="990" cy="230" r="95" fill="#a3e635" />
        <circle cx="1160" cy="235" r="105" fill="#4ade80" />
        <circle cx="1330" cy="240" r="115" fill="#facc15" opacity="0.85" />
      </g>

      {/* Thảm cỏ xanh rộng toàn màn hình */}
      <path d="M0 285 Q720 245 1440 285 L1440 900 L0 900 Z" fill="url(#petLawn)" />
      <ellipse cx="720" cy="520" rx="520" ry="210" fill="#bef264" opacity="0.28" />

      {/* Hàng rào gỗ hồng pastel kiểu anh7 */}
      <g>
        <rect x="130" y="252" width="1310" height="14" rx="5" fill="#f9a8d4" stroke="#be185d" strokeWidth="2" />
        <rect x="130" y="294" width="1310" height="14" rx="5" fill="#f472b6" stroke="#be185d" strokeWidth="2" />
        {Array.from({ length: 24 }, (_, i) => {
          const x = 155 + i * 54;
          return (
            <path
              key={i}
              d={`M${x} 225 L${x + 12} 210 L${x + 24} 225 L${x + 24} 324 L${x} 324 Z`}
              fill="#fce7f3"
              stroke="#db2777"
              strokeWidth="2"
            />
          );
        })}
      </g>

      {/* Tường nhà hồng có cửa sổ bên trái giống anh7 */}
      <g>
        <polygon points="0,0 165,0 165,425 0,530" fill="url(#pinkWall)" stroke="#be185d" strokeWidth="3" />
        <polygon points="16,45 142,20 142,245 16,295" fill="#bae6fd" stroke="#f59e0b" strokeWidth="10" />
        <line x1="78" y1="32" x2="78" y2="270" stroke="#f59e0b" strokeWidth="6" />
        <line x1="16" y1="168" x2="142" y2="136" stroke="#f59e0b" strokeWidth="6" />
        <polygon points="28,60 66,52 46,245 24,255" fill="#ffffff" opacity="0.38" />
      </g>

      {/* Đá lát lối đi trên sân cỏ */}
      <g fill="#fde68a" stroke="#b45309" strokeWidth="2.5" opacity="0.88">
        <ellipse cx="420" cy="545" rx="68" ry="26" />
        <ellipse cx="560" cy="585" rx="48" ry="20" />
        <ellipse cx="755" cy="495" rx="56" ry="22" />
        <ellipse cx="890" cy="535" rx="46" ry="18" />
        <ellipse cx="1015" cy="575" rx="58" ry="22" />
      </g>

      {/* Hồ tắm phao xanh chấm bi vàng + vịt cao su ở góc dưới-trái giống anh7 */}
      <g transform="translate(36, 560)">
        <ellipse cx="155" cy="145" rx="142" ry="68" fill="rgba(20,83,45,0.34)" />
        <ellipse cx="155" cy="120" rx="135" ry="64" fill="#0284c7" stroke="#0369a1" strokeWidth="4" />
        <ellipse cx="155" cy="96" rx="132" ry="56" fill="#38bdf8" stroke="#0284c7" strokeWidth="4" />
        <ellipse cx="155" cy="96" rx="108" ry="42" fill="#0ea5e9" />
        <ellipse cx="155" cy="94" rx="95" ry="34" fill="#7dd3fc" opacity="0.65" />
        {/* Chấm bi vàng trên thành phao */}
        {[56, 108, 165, 224, 266].map((cx, i) => (
          <circle key={i} cx={cx} cy={132 - Math.abs(i - 2) * 8} r="10" fill="#fde047" opacity="0.9" />
        ))}
        {/* Bong bóng xà phòng & vịt vàng */}
        <circle cx="115" cy="92" r="14" fill="#ffffff" opacity="0.72" />
        <circle cx="145" cy="82" r="10" fill="#ffffff" opacity="0.8" />
        <circle cx="176" cy="96" r="12" fill="#ffffff" opacity="0.7" />
        <circle cx="212" cy="86" r="9" fill="#fde047" stroke="#d97706" strokeWidth="1.5" />
        <circle cx="218" cy="76" r="6" fill="#fde047" stroke="#d97706" strokeWidth="1.5" />
        <polygon points="223,76 230,78 223,80" fill="#f97316" />
      </g>

      {/* Quả bóng đá nhỏ vui nhộn trên cỏ */}
      <g transform="translate(260, 445)">
        <ellipse cx="26" cy="48" rx="22" ry="7" fill="rgba(20,83,45,0.3)" />
        <circle cx="26" cy="26" r="22" fill="#ffffff" stroke="#334155" strokeWidth="2.4" />
        <polygon points="26,14 34,21 31,31 21,31 18,21" fill="#1e293b" />
        <path d="M26,4 L26,14 M34,21 L45,18 M31,31 L38,42 M21,31 L14,42 M18,21 L7,18" stroke="#1e293b" strokeWidth="2" />
      </g>
    </svg>
  );
}

function StatBar({ label, value, colorClass }) {
  const pct = Math.max(0, Math.min(100, Math.round(value || 0)));
  return (
    <div className="flex items-center gap-2 text-xs font-black">
      <span className="w-20 shrink-0 text-amber-100">{label}</span>
      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-black/35">
        <div className={cn("h-full rounded-full transition-all duration-300", colorClass)} style={{ width: `${pct}%` }} />
      </div>
      <span className={cn("w-9 text-right tabular-nums", pct >= 60 ? "text-emerald-300" : "text-rose-300")}>{pct}%</span>
    </div>
  );
}

export default function FarmPetsModal({
  petsState,
  catalog,
  inventoryMap,
  currentServerMs,
  studyBoost,
  busy,
  statusMsg,
  onHatch,
  onWarm,
  onFeed,
  onPlay,
  onEquipBed,
  onRest,
  onClaimGift,
  onRename,
  onApplyStudyBoost,
  onOpenShopPetTab,
  onClose,
}) {
  const pets = petsState?.pets || [];
  const [selectedPetId, setSelectedPetId] = useState(() => pets[0]?.id || null);
  const [editingPetId, setEditingPetId] = useState(null);
  const [draftName, setDraftName] = useState("");

  useEffect(() => {
    if (!pets.length) {
      setSelectedPetId(null);
    } else if (!pets.some((p) => p.id === selectedPetId)) {
      setSelectedPetId(pets[0].id);
    }
  }, [pets, selectedPetId]);

  const buffs = petsState?.activeBuffs || { pestReducePct: 0, orderGoldBonusPct: 0, expBonusPct: 0, activePetCount: 0 };
  const maxPets = petsState?.maxPets || 6;
  const activePet = pets.find((p) => p.id === selectedPetId) || pets[0] || null;

  const ownedEggs = (catalog || [])
    .filter((it) => it.category === "pet_egg" && (inventoryMap.get(it.code) || 0) > 0)
    .map((it) => ({ item: it, qty: inventoryMap.get(it.code) || 0 }));

  const foodQty = inventoryMap.get("pet_food_fish") || 0;
  const toyQty = inventoryMap.get("pet_toy_ball") || 0;
  const bedQty = inventoryMap.get("pet_bed_cloud") || 0;

  // Tính live countdown từng giây cho Pet đang chọn (fix lỗi đếm ngược bị đứng!)
  const activeHatchRemainMs =
    activePet?.stage === "egg" && activePet.hatchAt
      ? Math.max(0, new Date(activePet.hatchAt).getTime() - currentServerMs)
      : 0;
  const activeWarmRemainMs = activePet?.warmReadyAt
    ? Math.max(0, new Date(activePet.warmReadyAt).getTime() - currentServerMs)
    : 0;
  const activeRestRemainMs = activePet?.restReadyAt
    ? Math.max(0, new Date(activePet.restReadyAt).getTime() - currentServerMs)
    : 0;

  return (
    <div className="fixed inset-0 z-50 flex h-dvh w-screen flex-col overflow-hidden select-none">
      {/* Phông Sân chơi Thú cưng toàn màn hình 3D giống anh7 */}
      <PetBackyardScene />

      {/* ===== TOP HUD KHU VỰC PET ===== */}
      <header className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3 pt-3 sm:px-5">
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onClose}
            className="inline-flex items-center gap-1.5 rounded-full border-2 border-white bg-gradient-to-b from-emerald-400 to-green-600 px-4 py-2 font-display text-sm font-black text-white shadow-[0_4px_0_0_#14532d] transition hover:-translate-y-0.5 active:translate-y-0.5"
          >
            <ArrowLeft className="h-4 w-4" /> Về Vườn cây
          </button>
          <span className="rounded-full border-2 border-white/90 bg-slate-900/65 px-3.5 py-1.5 font-display text-sm font-black text-white shadow-lg backdrop-blur">
            🐾 Sân Thú cưng ({pets.length}/{maxPets})
          </span>
        </div>

        {/* 3 Huy hiệu Buff đang bật */}
        <div className="hidden flex-wrap items-center gap-1.5 lg:flex">
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border-2 px-3 py-1 text-xs font-black shadow",
              buffs.pestReducePct > 0
                ? "border-emerald-200 bg-emerald-600/95 text-white"
                : "border-white/50 bg-slate-900/50 text-white/75"
            )}
          >
            <ShieldCheck className="h-3.5 w-3.5" /> Đuổi sâu -{buffs.pestReducePct || 50}% {buffs.pestReducePct > 0 ? "✓" : ""}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border-2 px-3 py-1 text-xs font-black shadow",
              buffs.orderGoldBonusPct > 0
                ? "border-amber-200 bg-amber-500/95 text-amber-950"
                : "border-white/50 bg-slate-900/50 text-white/75"
            )}
          >
            <GoldCoinIcon className="h-4 w-4" /> Xu đơn hàng +{buffs.orderGoldBonusPct || 20}% {buffs.orderGoldBonusPct > 0 ? "✓" : ""}
          </span>
          <span
            className={cn(
              "inline-flex items-center gap-1 rounded-full border-2 px-3 py-1 text-xs font-black shadow",
              buffs.expBonusPct > 0
                ? "border-sky-200 bg-sky-500/95 text-white"
                : "border-white/50 bg-slate-900/50 text-white/75"
            )}
          >
            <Star className="h-3.5 w-3.5 fill-yellow-300 text-yellow-300" /> EXP +{buffs.expBonusPct || 15}% {buffs.expBonusPct > 0 ? "✓" : ""}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {(studyBoost?.available || 0) > 0 && pets.length > 0 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => onApplyStudyBoost?.("pet")}
              title="Dùng 1 lượt Trợ lực Học tập hồi +25% chỉ số cả đàn Pet & ủ trứng nhanh 5 phút"
              className="farm-float inline-flex items-center gap-1.5 rounded-full border-2 border-yellow-200 bg-gradient-to-r from-violet-500 to-fuchsia-500 px-3.5 py-1.5 font-display text-xs font-black text-white shadow-lg hover:brightness-110"
            >
              ⚡ Chăm cả đàn ({studyBoost.available})
            </button>
          )}
          <button
            type="button"
            onClick={onOpenShopPetTab}
            className="rounded-full border-2 border-white bg-gradient-to-b from-amber-300 to-orange-500 px-4 py-2 font-display text-xs font-black text-white shadow-[0_4px_0_0_#9a3412] transition hover:-translate-y-0.5 sm:text-sm"
          >
            🏪 Shop Pet
          </button>
        </div>
      </header>

      {/* Thanh trạng thái đơn gọn nhẹ (không popup chồng chất) */}
      {statusMsg?.text && (
        <div className="pointer-events-none fixed left-1/2 top-16 z-30 -translate-x-1/2">
          <span
            className={cn(
              "inline-flex items-center gap-1.5 rounded-full border-2 px-4 py-1.5 font-display text-xs font-black shadow-xl backdrop-blur sm:text-sm",
              statusMsg.type === "error"
                ? "border-rose-200 bg-rose-600/95 text-white"
                : "border-emerald-200 bg-emerald-600/95 text-white"
            )}
          >
            {statusMsg.type === "error" ? "⚠️" : "🐾"} {statusMsg.text}
          </span>
        </div>
      )}

      {/* ===== SÂN CỎ RỘNG MỞ ĐỂ THÚ CƯNG VUI ĐÙA (không khung thẻ trắng chật chội!) ===== */}
      <main className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-4 pb-2 pt-16 sm:px-10 sm:pt-20">
        {pets.length === 0 ? (
          <div className="max-w-lg rounded-[2rem] border-4 border-white/90 bg-white/88 p-6 text-center shadow-2xl backdrop-blur-md">
            <PetCharacterArt speciesCode="bee_pup" stage="adult" hasBed={false} className="mx-auto h-32 w-32" />
            <h3 className="mt-1 font-display text-xl font-black text-emerald-950">
              Sân cỏ rộng lớn đang chờ bé Thú cưng đầu tiên!
            </h3>
            <p className="mt-1.5 text-xs font-bold text-slate-600 sm:text-sm">
              Em có thể mua <b>Trứng Pet</b> ở Cửa hàng bằng Điểm thưởng học tập, hoặc nhận miễn phí ở{" "}
              <b>Hành trình 30 Ngày học</b> (Ngày 15 Cún Ong, Ngày 27 Mèo Trắng, Ngày 30 Chim Cánh Cụt)!
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              {ownedEggs.length > 0 ? (
                ownedEggs.map(({ item, qty }) => (
                  <button
                    key={item.code}
                    type="button"
                    disabled={busy}
                    onClick={() => onHatch(item.code)}
                    className="inline-flex items-center gap-2 rounded-2xl bg-gradient-to-b from-amber-400 to-orange-500 px-5 py-2.5 font-display text-sm font-black text-white shadow-[0_4px_0_0_#9a3412] hover:brightness-105"
                  >
                    <FarmItemArt item={item} className="h-6 w-6" />
                    Đặt ấp {item.name} (x{qty})
                  </button>
                ))
              ) : (
                <button
                  type="button"
                  onClick={onOpenShopPetTab}
                  className="rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-2.5 font-display text-sm font-black text-white shadow-[0_4px_0_0_#065f46] hover:brightness-105"
                >
                  🏪 Ghé Shop chọn Trứng Pet →
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="grid w-full max-w-5xl grid-cols-2 items-end justify-items-center gap-x-6 gap-y-6 sm:grid-cols-3 lg:gap-x-10">
            {pets.map((pet) => {
              const isSelected = activePet?.id === pet.id;
              const hatchRemainMs =
                pet.stage === "egg" && pet.hatchAt
                  ? Math.max(0, new Date(pet.hatchAt).getTime() - currentServerMs)
                  : 0;

              return (
                <div key={pet.id} className="relative flex flex-col items-center">
                  {/* Bong bóng nhu cầu nổi tròn bóng ngay trên đầu Pet kiểu anh7 */}
                  {pet.stage === "adult" && pet.primaryNeed && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedPetId(pet.id);
                        if (pet.primaryNeed === "food") onFeed(pet.id);
                        else if (pet.primaryNeed === "play") onPlay(pet.id);
                        else if (pet.equippedBedCode) onRest(pet.id);
                        else onEquipBed(pet.id);
                      }}
                      title="Bấm vào bong bóng để chăm bé ngay!"
                      className="farm-float mb-1 flex h-12 w-12 items-center justify-center rounded-full border-[3px] border-white bg-gradient-to-b from-yellow-50 to-amber-100 text-2xl shadow-[0_8px_18px_rgba(0,0,0,0.3)] ring-2 ring-amber-400 transition hover:scale-110"
                    >
                      {pet.primaryNeed === "food" ? "🥫" : pet.primaryNeed === "play" ? "🟣" : "☁️"}
                    </button>
                  )}

                  {pet.canClaimDailyGift && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={(e) => {
                        e.stopPropagation();
                        onClaimGift(pet.id);
                      }}
                      className="farm-float mb-1 inline-flex items-center gap-1 rounded-full border-2 border-white bg-gradient-to-r from-amber-400 to-orange-500 px-3 py-1 font-display text-xs font-black text-white shadow-lg hover:scale-105"
                    >
                      <Gift className="h-3.5 w-3.5" /> Quà hôm nay!
                    </button>
                  )}

                  {pet.stage === "egg" && (
                    <span className="mb-1 rounded-full border-2 border-white bg-amber-500/95 px-3 py-0.5 font-mono text-xs font-black text-white shadow-lg">
                      🥚 {hatchRemainMs > 0 ? formatCountdown(hatchRemainMs) : "Sẵn sàng nở!"}
                    </span>
                  )}

                  {/* Bé Pet đứng trực tiếp trên thảm cỏ */}
                  <button
                    type="button"
                    onClick={() => setSelectedPetId(pet.id)}
                    className={cn(
                      "group relative flex flex-col items-center rounded-[2rem] px-4 py-1.5 transition duration-200 hover:-translate-y-1.5",
                      isSelected && "bg-white/25 ring-4 ring-yellow-300 shadow-[0_0_25px_rgba(253,224,71,0.75)]"
                    )}
                  >
                    <PetCharacterArt
                      speciesCode={pet.speciesCode}
                      stage={pet.stage}
                      hasBed={Boolean(pet.equippedBedCode)}
                      className="h-32 w-32 drop-shadow-[0_12px_16px_rgba(20,70,25,0.42)] transition group-hover:scale-105 sm:h-36 sm:w-36"
                    />
                    <div className="-mt-1 flex items-center gap-1.5 rounded-full border-2 border-white/90 bg-slate-900/75 px-3 py-0.5 text-xs font-black text-white shadow">
                      <span>{pet.nickname}</span>
                      {pet.stage === "adult" && (
                        <span className={pet.healthy ? "text-emerald-300" : "text-amber-300"}>
                          {pet.healthy ? "✨" : "!"}
                        </span>
                      )}
                    </div>
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* ===== HÀNG RÀO GỖ & BẢNG CHĂM SÓC PET PHÍA DƯỚI ===== */}
      <footer className="relative z-20 shrink-0 border-t-4 border-amber-300 bg-gradient-to-b from-amber-700 via-amber-800 to-amber-950 px-3 py-2.5 text-white shadow-[0_-12px_30px_rgba(0,0,0,0.45)] sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3">
          {/* Thông tin & chỉ số bé Pet đang chọn */}
          {activePet ? (
            <div className="flex min-w-[260px] flex-1 flex-wrap items-center gap-3">
              <div className="min-w-[140px]">
                {editingPetId === activePet.id ? (
                  <form
                    onSubmit={(e) => {
                      e.preventDefault();
                      if (draftName.trim()) onRename(activePet.id, draftName.trim());
                      setEditingPetId(null);
                    }}
                    className="flex items-center gap-1"
                  >
                    <input
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      maxLength={24}
                      autoFocus
                      className="w-32 rounded-xl border border-amber-300 bg-white px-2 py-1 text-xs font-black text-slate-900 outline-none"
                    />
                    <button type="submit" className="rounded-xl bg-emerald-500 p-1.5 text-white">
                      <Check className="h-3.5 w-3.5" />
                    </button>
                  </form>
                ) : (
                  <div className="flex items-center gap-1.5">
                    <span className="font-display text-base font-black text-yellow-200">{activePet.nickname}</span>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPetId(activePet.id);
                        setDraftName(activePet.nickname);
                      }}
                      title="Đổi tên bé"
                      className="text-amber-200/80 hover:text-white"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                  </div>
                )}
                <p className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-100/90">
                  <Sparkles className="h-3 w-3 text-yellow-300" /> {activePet.buffLabel}
                </p>
              </div>

              {activePet.stage === "egg" ? (
                <div className="flex flex-1 flex-wrap items-center gap-2">
                  <span className="rounded-2xl bg-black/30 px-3 py-1.5 font-mono text-xs font-black text-yellow-200">
                    ⏳ Còn {formatCountdown(activeHatchRemainMs)}
                  </span>
                  <button
                    type="button"
                    disabled={busy || (activeWarmRemainMs > 0 && activeHatchRemainMs > 0)}
                    onClick={() => onWarm(activePet.id)}
                    className={cn(
                      "rounded-2xl px-4 py-2 font-display text-xs font-black transition sm:text-sm",
                      activeWarmRemainMs <= 0 || activeHatchRemainMs <= 0
                        ? "bg-gradient-to-b from-yellow-300 to-orange-500 text-amber-950 shadow-[0_3px_0_0_#7c2d12] hover:brightness-105"
                        : "cursor-not-allowed bg-white/15 text-amber-200/75"
                    )}
                  >
                    {activeHatchRemainMs <= 0
                      ? "🐣 Nở trứng ngay!"
                      : activeWarmRemainMs <= 0
                      ? "🔥 Ủ ấm (-5 phút · +5 EXP)"
                      : `⏳ Đợi ủ ấm (${formatCountdown(activeWarmRemainMs)})`}
                  </button>
                </div>
              ) : (
                <div className="grid min-w-[210px] max-w-xs flex-1 gap-1">
                  <StatBar label="🥫 Độ no" value={activePet.hunger} colorClass="bg-gradient-to-r from-orange-400 to-amber-300" />
                  <StatBar label="🟣 Vui vẻ" value={activePet.happiness} colorClass="bg-gradient-to-r from-pink-400 to-violet-400" />
                  <StatBar label="⚡ Năng lượng" value={activePet.energy} colorClass="bg-gradient-to-r from-sky-400 to-emerald-400" />
                </div>
              )}

              {/* Các nút chăm sóc 1 chạm */}
              {activePet.stage === "adult" && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    disabled={busy || foodQty < 1}
                    onClick={() => onFeed(activePet.id)}
                    className={cn(
                      "rounded-2xl px-3.5 py-2 text-xs font-black transition",
                      foodQty > 0
                        ? "bg-orange-500 text-white shadow-[0_3px_0_0_#9a3412] hover:brightness-110"
                        : "cursor-not-allowed bg-white/10 text-white/45"
                    )}
                  >
                    🥫 Ăn (x{foodQty})
                  </button>
                  <button
                    type="button"
                    disabled={busy || toyQty < 1}
                    onClick={() => onPlay(activePet.id)}
                    className={cn(
                      "rounded-2xl px-3.5 py-2 text-xs font-black transition",
                      toyQty > 0
                        ? "bg-violet-500 text-white shadow-[0_3px_0_0_#5b21b6] hover:brightness-110"
                        : "cursor-not-allowed bg-white/10 text-white/45"
                    )}
                  >
                    🟣 Chơi (x{toyQty})
                  </button>
                  {activePet.equippedBedCode ? (
                    <button
                      type="button"
                      disabled={busy || activeRestRemainMs > 0 || (activePet.energy ?? 0) >= 100}
                      onClick={() => onRest(activePet.id)}
                      className={cn(
                        "rounded-2xl px-3.5 py-2 text-xs font-black transition",
                        activeRestRemainMs <= 0 && (activePet.energy ?? 0) < 100
                          ? "bg-sky-500 text-white shadow-[0_3px_0_0_#0369a1] hover:brightness-110"
                          : "cursor-not-allowed bg-white/10 text-white/55"
                      )}
                    >
                      {(activePet.energy ?? 0) >= 100
                        ? "⚡ Đầy năng lượng"
                        : activeRestRemainMs > 0
                        ? `☁️ Ngủ (${formatCountdown(activeRestRemainMs)})`
                        : "☁️ Ngủ trưa (+40)"}
                    </button>
                  ) : (
                    <button
                      type="button"
                      disabled={busy || bedQty < 1}
                      onClick={() => onEquipBed(activePet.id)}
                      className={cn(
                        "rounded-2xl px-3.5 py-2 text-xs font-black transition",
                        bedQty > 0
                          ? "bg-sky-500 text-white shadow-[0_3px_0_0_#0369a1] hover:brightness-110"
                          : "cursor-not-allowed bg-white/10 text-white/45"
                      )}
                    >
                      🛏️ Đặt giường (x{bedQty})
                    </button>
                  )}
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs font-bold text-amber-100">
              🥫 Đồ ăn: x{foodQty} · 🟣 Đồ chơi: x{toyQty} · 🛏️ Giường mây: x{bedQty}
            </div>
          )}

          {/* Khay ấp thêm Trứng Pet nếu còn trứng trong Kho */}
          {pets.length < maxPets && ownedEggs.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 border-l border-white/20 pl-3">
              {ownedEggs.map(({ item, qty }) => (
                <button
                  key={item.code}
                  type="button"
                  disabled={busy}
                  onClick={() => onHatch(item.code)}
                  className="inline-flex items-center gap-1 rounded-2xl bg-emerald-500 px-3 py-2 text-xs font-black text-white shadow-[0_3px_0_0_#065f46] hover:brightness-110"
                >
                  <FarmItemArt item={item} className="h-5 w-5" />
                  Ấp {item.name.replace(/^Trứng\s+/i, "")} (x{qty})
                </button>
              ))}
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
