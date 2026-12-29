// ============================================================================
// TRANG TRÍ RÌA ĐẢO 3D THEO MÙA / LỄ HỘI CHO GAME NÔNG TRẠI VITOAN
// Đồng bộ tự động với chủ đề Admin (/admin/giao-dien):
// - christmas (Noel): nền tuyết, hàng rào phủ tuyết, cây thông Noel, người tuyết, hộp quà
// - tet / spring (Tết & Xuân): mai vàng, hoa đào, chậu cúc/hoa xuân, hàng rào treo lồng đèn
// - mid_autumn (Trung thu): hàng rào treo đèn ông sao, cây đa, đèn lồng
// - autumn (Mùa thu): cây phong đỏ cam, hàng rào gỗ, bí ngô & nấm
// - summer / default (Mùa hè): hàng rào gỗ, cây dừa, chậu hoa & bụi cỏ 3D
// ============================================================================

export const FARM_SEASON_META = {
  christmas: {
    label: "Noel",
    emoji: "🎄",
    skyGradient: "linear-gradient(170deg, #0f172a 0%, #1e3a8a 26%, #38bdf8 62%, #bae6fd 100%)",
    oceanFill: ["#38bdf8", "#0284c7", "#0c4a6e"],
    islandSurface: ["#ffffff", "#f0f9ff", "#bae6fd", "#7dd3fc", "#38bdf8"],
    islandStroke: "#ffffff",
    islandRimDrop: "#bae6fd",
    rowGlow: "#7dd3fc",
    particles: ["❄", "❅", "✦", "❄", "✨"],
    motion: "fall",
    particleColor: "#ffffff",
  },
  tet: {
    label: "Tết",
    emoji: "🧧",
    skyGradient: "linear-gradient(165deg, #fef3c7 0%, #fde68a 22%, #7dd3fc 56%, #22d3ee 85%, #0284c7 100%)",
    oceanFill: ["#67e8f9", "#22d3ee", "#0284c7"],
    islandSurface: ["#f7fee7", "#d9f99d", "#84cc16", "#4ade80", "#16a34a"],
    islandStroke: "#fef08a",
    islandRimDrop: "#15803d",
    rowGlow: "#4ade80",
    particles: ["🌼", "🌸", "✨", "🧧", "🌼", "🌸"],
    motion: "fall",
    particleColor: "#f43f5e",
  },
  spring: {
    label: "Xuân",
    emoji: "🌸",
    skyGradient: "linear-gradient(165deg, #fdf2f8 0%, #e0f2fe 26%, #7dd3fc 56%, #22d3ee 84%, #0284c7 100%)",
    oceanFill: ["#67e8f9", "#22d3ee", "#0284c7"],
    islandSurface: ["#f7fee7", "#d9f99d", "#84cc16", "#4ade80", "#16a34a"],
    islandStroke: "#dcfce7",
    islandRimDrop: "#15803d",
    rowGlow: "#4ade80",
    particles: ["🌸", "🌼", "🍃", "✨"],
    motion: "fall",
    particleColor: "#ec4899",
  },
  mid_autumn: {
    label: "Trung thu",
    emoji: "🌕",
    skyGradient: "linear-gradient(170deg, #1e1b4b 0%, #312e81 30%, #4338ca 62%, #0284c7 100%)",
    oceanFill: ["#38bdf8", "#1d4ed8", "#1e1b4b"],
    islandSurface: ["#ecfccb", "#bef264", "#65a30d", "#22c55e", "#15803d"],
    islandStroke: "#fde68a",
    islandRimDrop: "#14532d",
    rowGlow: "#a3e635",
    particles: ["⭐", "✨", "🏮", "✦"],
    motion: "float",
    particleColor: "#fde047",
  },
  autumn: {
    label: "Thu",
    emoji: "🍁",
    skyGradient: "linear-gradient(165deg, #ffedd5 0%, #fed7aa 24%, #7dd3fc 58%, #38bdf8 86%, #0284c7 100%)",
    oceanFill: ["#67e8f9", "#0ea5e9", "#0369a1"],
    islandSurface: ["#fef9c3", "#d9f99d", "#a3e635", "#65a30d", "#4d7c0f"],
    islandStroke: "#fde68a",
    islandRimDrop: "#3f6212",
    rowGlow: "#bef264",
    particles: ["🍁", "🍂", "✨", "🍂"],
    motion: "fall",
    particleColor: "#ea580c",
  },
  summer: {
    label: "Hè",
    emoji: "☀️",
    skyGradient: "linear-gradient(165deg, #fefce8 0%, #e0f2fe 24%, #7dd3fc 52%, #22d3ee 80%, #0ea5e9 100%)",
    oceanFill: ["#67e8f9", "#22d3ee", "#0284c7"],
    islandSurface: ["#f7fee7", "#d9f99d", "#84cc16", "#4ade80", "#16a34a"],
    islandStroke: "#dcfce7",
    islandRimDrop: "#15803d",
    rowGlow: "#4ade80",
    particles: ["✨", "🫧", "✨"],
    motion: "float",
    particleColor: "#ffffff",
  },
};

export function resolveFarmSeason(themeKey) {
  if (FARM_SEASON_META[themeKey]) return themeKey;
  return "summer";
}

// Hàng rào gỗ 3D theo mùa (Noel phủ tuyết + vòng nguyệt quế; Tết/Trung thu treo lồng đèn; Xuân/Hè/Thu hàng rào gỗ mộc)
export function SeasonalFence3D({ season = "summer", flip = false, className = "h-14 w-44" }) {
  const snowy = season === "christmas";
  const lantern = season === "tet" || season === "spring" || season === "mid_autumn";
  const posts = [10, 44, 78, 112, 146];

  return (
    <svg
      viewBox="0 0 174 74"
      className={className}
      style={flip ? { transform: "scaleX(-1)" } : undefined}
      aria-hidden
    >
      <defs>
        <linearGradient id="sFenceWood" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor={snowy ? "#e2e8f0" : "#fde68a"} />
          <stop offset="48%" stopColor={snowy ? "#94a3b8" : "#d97706"} />
          <stop offset="100%" stopColor={snowy ? "#475569" : "#78350f"} />
        </linearGradient>
      </defs>
      {/* 2 thanh ngang cong nhẹ */}
      <path d="M6 38 Q86 24 166 30" fill="none" stroke={snowy ? "#475569" : "#78350f"} strokeWidth="10" strokeLinecap="round" />
      <path d="M6 36 Q86 22 166 28" fill="none" stroke={snowy ? "#cbd5e1" : "#f59e0b"} strokeWidth="6" strokeLinecap="round" />
      <path d="M6 56 Q86 44 166 48" fill="none" stroke={snowy ? "#334155" : "#5c2807"} strokeWidth="9" strokeLinecap="round" />
      <path d="M6 54 Q86 42 166 46" fill="none" stroke={snowy ? "#94a3b8" : "#d97706"} strokeWidth="5" strokeLinecap="round" />

      {posts.map((x, i) => {
        const yOff = [12, 7, 5, 6, 9][i];
        return (
          <g key={x} transform={`translate(${x}, ${yOff})`}>
            <path d="M0 10 L9 0 L18 10 V54 H0 Z" fill="url(#sFenceWood)" stroke={snowy ? "#334155" : "#5c2807"} strokeWidth="2.2" strokeLinejoin="round" />
            <line x1="5" y1="11" x2="5" y2="50" stroke="rgba(255,255,255,0.42)" strokeWidth="2.5" strokeLinecap="round" />
            {/* Mũ tuyết trên đầu mỗi cọc rào vào mùa Noel */}
            {snowy && (
              <path d="M-2 11 C1 1 17 1 20 11 C15 15 3 15 -2 11 Z" fill="#ffffff" stroke="#bae6fd" strokeWidth="1.5" />
            )}
          </g>
        );
      })}

      {/* Vòng nguyệt quế đỏ xanh gắn giữa hàng rào Noel */}
      {snowy && (
        <g transform="translate(87, 36)">
          <circle cx="0" cy="0" r="11" fill="none" stroke="#16a34a" strokeWidth="5.5" />
          <circle cx="-5" cy="-4" r="2.2" fill="#ef4444" />
          <circle cx="6" cy="-2" r="2.2" fill="#fde047" />
          <circle cx="2" cy="7" r="2.2" fill="#ef4444" />
          <path d="M-4 -10 L0 -6 L4 -10 Z" fill="#ef4444" />
        </g>
      )}

      {/* Lồng đèn đỏ vàng nhỏ treo trên hàng rào Tết / Xuân / Trung thu */}
      {lantern && (
        <>
          {[36, 128].map((lx) => (
            <g key={lx} transform={`translate(${lx}, 34)`}>
              <line x1="0" y1="-4" x2="0" y2="4" stroke="#92400e" strokeWidth="2" />
              <ellipse cx="0" cy="12" rx="8" ry="9" fill="#ef4444" stroke="#991b1b" strokeWidth="1.8" />
              <ellipse cx="0" cy="12" rx="3.5" ry="9" fill="#facc15" opacity="0.55" />
              <rect x="-4" y="2" width="8" height="3" rx="1" fill="#facc15" />
              <rect x="-4" y="20" width="8" height="3" rx="1" fill="#facc15" />
              <line x1="0" y1="23" x2="0" y2="30" stroke="#facc15" strokeWidth="2" />
            </g>
          ))}
        </>
      )}
    </svg>
  );
}

// ===== NOEL: Cây thông Noel 3D + Người tuyết 3D + Quà Noel =====
function ChristmasTree3D({ className = "h-28 w-24" }) {
  return (
    <svg viewBox="0 0 110 135" className={className} aria-hidden>
      <ellipse cx="55" cy="126" rx="34" ry="7" fill="rgba(15,23,42,0.28)" />
      <rect x="46" y="102" width="18" height="24" rx="4" fill="#78350f" stroke="#451a03" strokeWidth="2.5" />
      {/* 3 tầng tán thông 3D */}
      <path d="M12 106 L55 56 L98 106 Q55 116 12 106 Z" fill="#15803d" stroke="#052e16" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M18 102 Q55 112 92 102" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.9" />
      <path d="M20 76 L55 34 L90 76 Q55 84 20 76 Z" fill="#16a34a" stroke="#14532d" strokeWidth="2.5" strokeLinejoin="round" />
      <path d="M26 73 Q55 80 84 73" fill="none" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" opacity="0.9" />
      <path d="M28 50 L55 16 L82 50 Q55 57 28 50 Z" fill="#22c55e" stroke="#14532d" strokeWidth="2.5" strokeLinejoin="round" />
      {/* Ngôi sao vàng đỉnh cây */}
      <path d="M55 2 L59 12 L70 13 L61.5 20 L64 30 L55 24.5 L46 30 L48.5 20 L40 13 L51 12 Z" fill="#fde047" stroke="#ca8a04" strokeWidth="1.8" />
      {/* Bóng châu lấp lánh */}
      <circle cx="42" cy="46" r="4.5" fill="#ef4444" stroke="#ffffff" strokeWidth="1.2" />
      <circle cx="67" cy="44" r="4" fill="#fde047" stroke="#ffffff" strokeWidth="1.2" />
      <circle cx="34" cy="70" r="5" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.2" />
      <circle cx="57" cy="64" r="4.8" fill="#ef4444" stroke="#ffffff" strokeWidth="1.2" />
      <circle cx="75" cy="72" r="4.5" fill="#facc15" stroke="#ffffff" strokeWidth="1.2" />
      <circle cx="32" cy="96" r="5.2" fill="#fde047" stroke="#ffffff" strokeWidth="1.2" />
      <circle cx="56" cy="92" r="5.5" fill="#f43f5e" stroke="#ffffff" strokeWidth="1.2" />
      <circle cx="78" cy="97" r="5" fill="#38bdf8" stroke="#ffffff" strokeWidth="1.2" />
    </svg>
  );
}

function Snowman3D({ className = "h-24 w-20" }) {
  return (
    <svg viewBox="0 0 100 120" className={`${className} farm-breathe`} aria-hidden>
      <defs>
        <radialGradient id="snowBall" cx="35%" cy="30%" r="72%">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="68%" stopColor="#e0f2fe" />
          <stop offset="100%" stopColor="#93c5fd" />
        </radialGradient>
      </defs>
      <ellipse cx="50" cy="112" rx="30" ry="7" fill="rgba(15,23,42,0.24)" />
      {/* Tay cành cây */}
      <path d="M24 72 L6 56 M14 63 L12 52" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M76 72 L94 56 M86 63 L88 52" stroke="#78350f" strokeWidth="3.5" strokeLinecap="round" />
      {/* Thân & đầu tuyết */}
      <circle cx="50" cy="84" r="27" fill="url(#snowBall)" stroke="#7dd3fc" strokeWidth="2.4" />
      <circle cx="50" cy="46" r="20" fill="url(#snowBall)" stroke="#7dd3fc" strokeWidth="2.4" />
      {/* Khăn choàng đỏ */}
      <path d="M32 60 Q50 68 68 60 L66 68 Q50 76 34 68 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="1.8" />
      <path d="M58 65 L66 86 L56 88 L52 67 Z" fill="#dc2626" stroke="#991b1b" strokeWidth="1.6" />
      {/* Mắt, mũi cà rốt, má hồng & cúc áo */}
      <circle cx="43" cy="42" r="2.8" fill="#1e293b" />
      <circle cx="57" cy="42" r="2.8" fill="#1e293b" />
      <polygon points="50,45 66,49 50,52" fill="#f97316" stroke="#c2410c" strokeWidth="1.2" />
      <ellipse cx="38" cy="49" rx="3.2" ry="1.8" fill="#fb7185" opacity="0.65" />
      <ellipse cx="62" cy="49" rx="3.2" ry="1.8" fill="#fb7185" opacity="0.65" />
      <circle cx="50" cy="79" r="3" fill="#1e293b" />
      <circle cx="50" cy="91" r="3" fill="#1e293b" />
      {/* Mũ ông già Noel đỏ + quả bông trắng */}
      <path d="M31 32 C35 12 63 10 71 28 L66 34 H32 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="2" />
      <rect x="29" y="29" width="42" height="8" rx="4" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
      <circle cx="72" cy="26" r="6" fill="#ffffff" stroke="#cbd5e1" strokeWidth="1.5" />
    </svg>
  );
}

function XmasGifts3D({ className = "h-16 w-20" }) {
  return (
    <svg viewBox="0 0 96 76" className={className} aria-hidden>
      <ellipse cx="48" cy="68" rx="38" ry="7" fill="rgba(15,23,42,0.24)" />
      {/* Hộp quà đỏ lớn */}
      <rect x="14" y="28" width="38" height="36" rx="5" fill="#ef4444" stroke="#991b1b" strokeWidth="2.4" />
      <rect x="11" y="21" width="44" height="10" rx="4" fill="#f87171" stroke="#991b1b" strokeWidth="2.2" />
      <rect x="29" y="21" width="8" height="43" fill="#fde047" />
      {/* Hộp quà xanh nhỏ */}
      <rect x="46" y="38" width="32" height="28" rx="5" fill="#22c55e" stroke="#14532d" strokeWidth="2.4" />
      <rect x="44" y="32" width="36" height="9" rx="4" fill="#4ade80" stroke="#14532d" strokeWidth="2" />
      <rect x="59" y="32" width="6" height="34" fill="#f43f5e" />
    </svg>
  );
}

// ===== XUÂN / TẾT: Cây Mai Vàng + Cây Hoa Đào + Chậu Hoa Cúc Xuân =====
function BlossomTree3D({ variant = "mai", className = "h-28 w-28" }) {
  const isMai = variant === "mai";
  const c1 = isMai ? "#fde047" : "#fbcfe8";
  const c2 = isMai ? "#facc15" : "#f472b6";
  const stroke = isMai ? "#ca8a04" : "#be185d";
  const center = isMai ? "#ea580c" : "#fde047";

  const blooms = [
    [32, 36, 13], [56, 22, 14], [78, 34, 13], [44, 52, 13], [68, 52, 14],
    [24, 58, 11], [86, 56, 11], [56, 40, 14],
  ];

  return (
    <svg viewBox="0 0 116 130" className={`${className} farm-sway`} aria-hidden>
      <ellipse cx="58" cy="120" rx="34" ry="7" fill="rgba(20,60,20,0.28)" />
      {/* Chậu gốm đỏ Tết */}
      <path d="M36 96 H80 L74 120 H42 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2.4" strokeLinejoin="round" />
      <rect x="32" y="90" width="52" height="9" rx="4.5" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.2" />
      <rect x="49" y="102" width="18" height="10" rx="2" fill="#fde047" />
      {/* Thân cành bonsai uốn cong */}
      <path d="M58 92 Q50 68 58 48 Q64 34 78 34 M56 64 Q36 58 26 44 M58 54 Q76 58 86 52" fill="none" stroke="#78350f" strokeWidth="7" strokeLinecap="round" />
      {/* Tán hoa Mai Vàng / Hoa Đào 5 cánh */}
      {blooms.map(([bx, by, r], i) => (
        <g key={i} transform={`translate(${bx}, ${by})`}>
          {[0, 72, 144, 216, 288].map((deg) => (
            <circle key={deg} cx="0" cy={-r * 0.48} r={r * 0.42} fill={i % 2 === 0 ? c1 : c2} stroke={stroke} strokeWidth="1.2" transform={`rotate(${deg})`} />
          ))}
          <circle cx="0" cy="0" r={r * 0.24} fill={center} />
        </g>
      ))}
    </svg>
  );
}

function FlowerPotDecor3D({ color = "gold", className = "h-16 w-20" }) {
  const f1 = color === "gold" ? "#fde047" : "#f472b6";
  const f2 = color === "gold" ? "#f59e0b" : "#ec4899";
  return (
    <svg viewBox="0 0 92 80" className={className} aria-hidden>
      <ellipse cx="46" cy="72" rx="28" ry="6" fill="rgba(20,60,20,0.28)" />
      {/* Chậu đỏ / đất */}
      <path d="M24 44 H68 L62 70 H30 Z" fill="#dc2626" stroke="#7f1d1d" strokeWidth="2.4" />
      <rect x="20" y="38" width="52" height="8" rx="4" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2" />
      {/* Tán lá + chùm hoa cúc / hoa xuân đầy đặn */}
      <ellipse cx="46" cy="34" rx="28" ry="15" fill="#16a34a" stroke="#14532d" strokeWidth="2" />
      {[
        [28, 30], [46, 20], [64, 30], [38, 34], [55, 34], [46, 30],
      ].map(([cx, cy], i) => (
        <g key={i} transform={`translate(${cx}, ${cy})`}>
          <circle cx="0" cy="0" r="8" fill={i % 2 === 0 ? f1 : f2} stroke="#b45309" strokeWidth="1.2" />
          <circle cx="0" cy="0" r="2.6" fill="#fffbeb" />
        </g>
      ))}
    </svg>
  );
}

// ===== THU: Cây phong đỏ-cam + Bí ngô 3D =====
function AutumnTree3D({ className = "h-28 w-24" }) {
  return (
    <svg viewBox="0 0 110 130" className={`${className} farm-sway`} aria-hidden>
      <ellipse cx="55" cy="120" rx="30" ry="7" fill="rgba(45,25,10,0.28)" />
      <rect x="47" y="76" width="16" height="44" rx="4" fill="#78350f" stroke="#451a03" strokeWidth="2.4" />
      <circle cx="34" cy="64" r="22" fill="#ea580c" stroke="#9a3412" strokeWidth="2.4" />
      <circle cx="76" cy="64" r="22" fill="#f97316" stroke="#9a3412" strokeWidth="2.4" />
      <circle cx="55" cy="40" r="26" fill="#fb923c" stroke="#9a3412" strokeWidth="2.4" />
      <circle cx="52" cy="56" r="18" fill="#facc15" opacity="0.7" />
    </svg>
  );
}

function Pumpkin3D({ className = "h-14 w-16" }) {
  return (
    <svg viewBox="0 0 84 70" className={className} aria-hidden>
      <ellipse cx="42" cy="62" rx="28" ry="6" fill="rgba(45,20,5,0.28)" />
      <path d="M42 18 Q44 6 52 8" stroke="#15803d" strokeWidth="5" strokeLinecap="round" fill="none" />
      <ellipse cx="28" cy="40" rx="16" ry="20" fill="#ea580c" stroke="#9a3412" strokeWidth="2.2" />
      <ellipse cx="56" cy="40" rx="16" ry="20" fill="#ea580c" stroke="#9a3412" strokeWidth="2.2" />
      <ellipse cx="42" cy="40" rx="18" ry="22" fill="#f97316" stroke="#9a3412" strokeWidth="2.4" />
      <ellipse cx="36" cy="34" rx="4" ry="10" fill="#fed7aa" opacity="0.55" />
    </svg>
  );
}

// ===== HÈ / MẶC ĐỊNH: Bụi hoa 3D & Nấm đỏ =====
function SummerBush3D({ flip = false, className = "h-16 w-24" }) {
  return (
    <svg viewBox="0 0 116 74" className={className} style={flip ? { transform: "scaleX(-1)" } : undefined} aria-hidden>
      <ellipse cx="58" cy="65" rx="48" ry="7" fill="rgba(15,65,25,0.28)" />
      <circle cx="28" cy="46" r="20" fill="#16a34a" stroke="#14532d" strokeWidth="2.2" />
      <circle cx="88" cy="48" r="19" fill="#16a34a" stroke="#14532d" strokeWidth="2.2" />
      <circle cx="58" cy="36" r="26" fill="#4ade80" stroke="#14532d" strokeWidth="2.4" />
      <circle cx="42" cy="30" r="4.5" fill="#fde047" stroke="#ca8a04" strokeWidth="1.2" />
      <circle cx="72" cy="28" r="4.5" fill="#fb7185" stroke="#be123c" strokeWidth="1.2" />
      <circle cx="84" cy="46" r="4" fill="#ffffff" stroke="#ca8a04" strokeWidth="1.1" />
      {/* Nấm đỏ nhỏ xinh cạnh bụi cỏ */}
      <rect x="20" y="50" width="8" height="14" rx="3" fill="#fef3c7" stroke="#92400e" strokeWidth="1.5" />
      <path d="M12 52 C12 38 36 38 36 52 Z" fill="#ef4444" stroke="#991b1b" strokeWidth="1.8" />
      <circle cx="21" cy="45" r="2" fill="#ffffff" />
      <circle cx="28" cy="47" r="1.8" fill="#ffffff" />
    </svg>
  );
}

// ===== TRUNG THU: Lồng đèn ngôi sao lớn & Thỏ ngọc =====
function StarLantern3D({ className = "h-24 w-24" }) {
  return (
    <svg viewBox="0 0 100 110" className={`${className} farm-float`} aria-hidden>
      <line x1="50" y1="0" x2="50" y2="20" stroke="#fde047" strokeWidth="3" />
      <circle cx="50" cy="56" r="36" fill="#fef08a" opacity="0.28" />
      <path
        d="M50 16 L60 40 L86 43 L66 60 L72 86 L50 72 L28 86 L34 60 L14 43 L40 40 Z"
        fill="#ef4444"
        stroke="#fde047"
        strokeWidth="3.5"
        strokeLinejoin="round"
      />
      <circle cx="50" cy="54" r="10" fill="#fde047" />
      <line x1="50" y1="74" x2="50" y2="104" stroke="#facc15" strokeWidth="3" />
    </svg>
  );
}

// Tập hợp các vật trang trí gắn xung quanh 4 góc rìa của Đảo Nổi theo từng mùa!
export function SeasonalRimProps({ season = "summer" }) {
  if (season === "christmas") {
    return (
      <>
        <div aria-hidden className="pointer-events-none absolute -left-3 -top-14 z-20 hidden sm:block lg:-left-2">
          <ChristmasTree3D className="h-28 w-24 drop-shadow-xl lg:h-32 lg:w-28" />
        </div>
        <div aria-hidden className="pointer-events-none absolute -right-3 -top-14 z-20 hidden sm:block lg:-right-2">
          <ChristmasTree3D className="h-28 w-24 drop-shadow-xl lg:h-32 lg:w-28" />
        </div>
        <div aria-hidden className="pointer-events-none absolute -bottom-3 -left-2 z-20">
          <XmasGifts3D className="h-16 w-20 drop-shadow-lg sm:h-20 sm:w-24" />
        </div>
        <div aria-hidden className="pointer-events-none absolute -bottom-4 -right-2 z-20">
          <Snowman3D className="h-24 w-20 drop-shadow-xl sm:h-28 sm:w-24" />
        </div>
      </>
    );
  }

  if (season === "tet" || season === "spring") {
    return (
      <>
        <div aria-hidden className="pointer-events-none absolute -left-4 -top-14 z-20 hidden sm:block">
          <BlossomTree3D variant="mai" className="h-28 w-28 drop-shadow-xl lg:h-32 lg:w-32" />
        </div>
        <div aria-hidden className="pointer-events-none absolute -right-4 -top-14 z-20 hidden sm:block">
          <BlossomTree3D variant="dao" className="h-28 w-28 drop-shadow-xl lg:h-32 lg:w-32" />
        </div>
        <div aria-hidden className="pointer-events-none absolute -bottom-3 -left-2 z-20">
          <FlowerPotDecor3D color="gold" className="h-16 w-20 drop-shadow-lg sm:h-20 sm:w-24" />
        </div>
        <div aria-hidden className="pointer-events-none absolute -bottom-3 -right-2 z-20">
          <FlowerPotDecor3D color="pink" className="h-16 w-20 drop-shadow-lg sm:h-20 sm:w-24" />
        </div>
      </>
    );
  }

  if (season === "mid_autumn") {
    return (
      <>
        <div aria-hidden className="pointer-events-none absolute -left-2 -top-12 z-20 hidden sm:block">
          <StarLantern3D className="h-24 w-24 drop-shadow-xl" />
        </div>
        <div aria-hidden className="pointer-events-none absolute -right-2 -top-12 z-20 hidden sm:block">
          <StarLantern3D className="h-24 w-24 drop-shadow-xl" />
        </div>
        <div aria-hidden className="pointer-events-none absolute -bottom-3 -left-2 z-20">
          <FlowerPotDecor3D color="gold" className="h-16 w-20 drop-shadow-lg" />
        </div>
        <div aria-hidden className="pointer-events-none absolute -bottom-3 -right-2 z-20">
          <FlowerPotDecor3D color="gold" className="h-16 w-20 drop-shadow-lg" />
        </div>
      </>
    );
  }

  if (season === "autumn") {
    return (
      <>
        <div aria-hidden className="pointer-events-none absolute -left-3 -top-14 z-20 hidden sm:block">
          <AutumnTree3D className="h-28 w-24 drop-shadow-xl" />
        </div>
        <div aria-hidden className="pointer-events-none absolute -right-3 -top-14 z-20 hidden sm:block">
          <AutumnTree3D className="h-28 w-24 drop-shadow-xl" />
        </div>
        <div aria-hidden className="pointer-events-none absolute -bottom-2 -left-2 z-20">
          <Pumpkin3D className="h-14 w-16 drop-shadow-lg sm:h-16 sm:w-20" />
        </div>
        <div aria-hidden className="pointer-events-none absolute -bottom-2 -right-2 z-20">
          <Pumpkin3D className="h-14 w-16 drop-shadow-lg sm:h-16 sm:w-20" />
        </div>
      </>
    );
  }

  // summer / default
  return (
    <>
      <div aria-hidden className="pointer-events-none absolute -bottom-3 -left-3 z-20">
        <SummerBush3D className="h-16 w-24 drop-shadow-lg sm:h-18 sm:w-28" />
      </div>
      <div aria-hidden className="pointer-events-none absolute -bottom-3 -right-3 z-20">
        <SummerBush3D flip className="h-16 w-24 drop-shadow-lg sm:h-18 sm:w-28" />
      </div>
      <div aria-hidden className="pointer-events-none absolute -left-3 -top-6 z-20 hidden sm:block">
        <FlowerPotDecor3D color="pink" className="h-16 w-20 drop-shadow-lg" />
      </div>
      <div aria-hidden className="pointer-events-none absolute -right-3 -top-6 z-20 hidden sm:block">
        <FlowerPotDecor3D color="gold" className="h-16 w-20 drop-shadow-lg" />
      </div>
    </>
  );
}
