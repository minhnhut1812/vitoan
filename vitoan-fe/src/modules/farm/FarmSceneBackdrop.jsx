// ============================================================================
// PHÔNG NỀN THIÊN ĐƯỜNG ĐẢO NỔI THEO MÙA (Noel, Tết/Xuân, Trung thu, Thu, Hè)
// + Hiệu ứng hạt rơi nhẹ nhàng (tuyết Noel, hoa mai/đào Tết, lá phong Thu, sao Trung thu)
// ============================================================================
import { useMemo } from "react";
import { FARM_SEASON_META, resolveFarmSeason } from "./FarmSeasonDecor.jsx";

export default function FarmSceneBackdrop({ season: rawSeason = "summer" }) {
  const season = resolveFarmSeason(rawSeason);
  const meta = FARM_SEASON_META[season];
  const isNoel = season === "christmas";
  const isMidAutumn = season === "mid_autumn";

  const particles = useMemo(() => {
    const list = meta.particles || [];
    return Array.from({ length: 18 }, (_, i) => ({
      id: i,
      char: list[i % list.length],
      left: `${(i * 5.7 + 3) % 96}%`,
      size: 14 + (i % 4) * 5,
      dur: `${10 + (i % 6) * 2.2}s`,
      delay: `${-((i * 1.4) % 12)}s`,
      drift: `${(i % 2 === 0 ? 1 : -1) * (18 + (i % 4) * 12)}px`,
      opacity: isNoel ? 0.9 : 0.72,
    }));
  }, [meta.particles, isNoel]);

  return (
    <div aria-hidden className="pointer-events-none fixed inset-0 overflow-hidden select-none">
      {/* Nền trời đổi màu mượt theo mùa */}
      <div className="absolute inset-0 transition-all duration-700" style={{ background: meta.skyGradient }} />

      <svg
        viewBox="0 0 1440 900"
        preserveAspectRatio="xMidYMid slice"
        className="absolute inset-0 h-full w-full"
      >
        <defs>
          <radialGradient id="morningSun" cx="14%" cy="10%" r="48%">
            <stop offset="0%" stopColor={isMidAutumn ? "#fef08a" : "#ffffff"} stopOpacity={isNoel ? "0.45" : "0.95"} />
            <stop offset="35%" stopColor={isMidAutumn ? "#fde047" : "#fef9c3"} stopOpacity={isNoel ? "0.2" : "0.75"} />
            <stop offset="100%" stopColor="#ffffff" stopOpacity="0" />
          </radialGradient>
          <linearGradient id="oceanShimmer" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={meta.oceanFill[0]} stopOpacity="0.88" />
            <stop offset="55%" stopColor={meta.oceanFill[1]} stopOpacity="0.92" />
            <stop offset="100%" stopColor={meta.oceanFill[2]} stopOpacity="0.96" />
          </linearGradient>
          <radialGradient id="flowerNest" cx="40%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#fdf2f8" />
            <stop offset="55%" stopColor="#f472b6" />
            <stop offset="100%" stopColor="#be185d" />
          </radialGradient>
        </defs>

        {/* Trăng rằm to sáng rực vào mùa Trung thu hoặc sao trời Noel */}
        {isMidAutumn && (
          <g>
            <circle cx="720" cy="110" r="88" fill="#fef08a" opacity="0.28" />
            <circle cx="720" cy="110" r="56" fill="#fef9c3" />
          </g>
        )}
        {(isNoel || isMidAutumn) &&
          [
            [180, 62, 3], [320, 44, 2.5], [510, 74, 3], [880, 56, 3.2],
            [1060, 72, 2.5], [1220, 52, 3], [1340, 88, 2.2],
          ].map(([x, y, r], i) => <circle key={i} cx={x} cy={y} r={r} fill="#fef9c3" opacity="0.85" />)}

        {/* Mặt biển trải rộng phía dưới & bên phải */}
        <path d="M0 320 Q420 260 920 290 T1440 245 V900 H0 Z" fill="url(#oceanShimmer)" />

        {/* Sóng nước lấp lánh nhẹ */}
        <g stroke="#ffffff" strokeLinecap="round" opacity="0.4" fill="none">
          <path d="M1080 365 Q1145 356 1210 365" strokeWidth="4" />
          <path d="M1190 430 Q1270 420 1355 430" strokeWidth="3.5" />
          <path d="M1140 540 Q1225 530 1310 540" strokeWidth="4" />
          <path d="M60 720 Q135 710 215 720" strokeWidth="4" />
        </g>

        {/* Mây trắng bồng bềnh ngang chân trời */}
        <g className="farm-cloud" opacity={isNoel || isMidAutumn ? "0.45" : "0.85"}>
          <ellipse cx="260" cy="185" rx="150" ry="44" fill="#ffffff" />
          <ellipse cx="420" cy="150" rx="130" ry="42" fill="#f0f9ff" />
          <ellipse cx="780" cy="135" rx="190" ry="48" fill="#ffffff" />
          <ellipse cx="1060" cy="165" rx="145" ry="40" fill="#f0f9ff" />
        </g>

        {/* Quầng sáng góc trên-trái */}
        <rect width="1440" height="900" fill="url(#morningSun)" />

        {/* Cành lá góc trên-trái (Noel: cành thông tuyết; Tết/Xuân: cành hoa đào; Hè: lá xanh & bọ rùa) */}
        <g transform="translate(-10, -8)">
          <path d="M0 10 C45 50 75 95 105 160" stroke="#78350f" strokeWidth="16" strokeLinecap="round" fill="none" />
          <path
            d="M35 80 C95 62 155 110 175 198 C105 190 48 148 35 80 Z"
            fill={isNoel ? "#15803d" : season === "autumn" ? "#ea580c" : "#84cc16"}
            stroke={isNoel ? "#052e16" : season === "autumn" ? "#9a3412" : "#3f6212"}
            strokeWidth="3.5"
          />
          {isNoel && <path d="M44 82 C92 70 138 104 166 172" stroke="#ffffff" strokeWidth="8" strokeLinecap="round" fill="none" opacity="0.9" />}
          {(season === "tet" || season === "spring") && (
            <>
              <circle cx="84" cy="108" r="14" fill="#f472b6" stroke="#be185d" strokeWidth="2" />
              <circle cx="84" cy="108" r="4" fill="#fde047" />
              <circle cx="122" cy="144" r="12" fill="#fde047" stroke="#ca8a04" strokeWidth="2" />
              <circle cx="122" cy="144" r="3.5" fill="#ea580c" />
            </>
          )}
          {season === "summer" && (
            <g transform="translate(76, 102) rotate(18)">
              <ellipse cx="0" cy="4" rx="18" ry="13" fill="#ef4444" stroke="#7f1d1d" strokeWidth="2.4" />
              <circle cx="-13" cy="5" r="7.5" fill="#1e293b" />
              <path d="M-6 4 H17" stroke="#1e293b" strokeWidth="2.2" />
              <circle cx="2" cy="-2" r="2.6" fill="#1e293b" />
              <circle cx="9" cy="8" r="2.4" fill="#1e293b" />
            </g>
          )}
        </g>

        {/* Góc trên-phải: Tổ hoa hồng "Home" (Xuân/Hè) hoặc Chuông Noel / Lồng đèn Tết */}
        <g transform="translate(1200, -10)">
          <path d="M245 40 Q170 48 92 85" stroke={isNoel ? "#15803d" : "#65a30d"} strokeWidth="9" strokeLinecap="round" fill="none" />
          <g className="farm-sway" style={{ transformOrigin: "130px 64px" }}>
            <line x1="130" y1="64" x2="130" y2="96" stroke="#a16207" strokeWidth="3.5" />
            {isNoel ? (
              <g transform="translate(130, 128)">
                <path d="M-26 14 C-24 -18 24 -18 26 14 L32 22 H-32 Z" fill="#facc15" stroke="#a16207" strokeWidth="3" />
                <circle cx="0" cy="24" r="8" fill="#ca8a04" />
                <circle cx="-10" cy="-14" r="8" fill="#ef4444" />
                <circle cx="10" cy="-14" r="8" fill="#ef4444" />
              </g>
            ) : season === "tet" || isMidAutumn ? (
              <g transform="translate(130, 132)">
                <ellipse cx="0" cy="0" rx="28" ry="32" fill="#ef4444" stroke="#991b1b" strokeWidth="3" />
                <ellipse cx="0" cy="0" rx="12" ry="32" fill="#facc15" opacity="0.45" />
                <rect x="-14" y="-36" width="28" height="8" rx="3" fill="#facc15" />
                <rect x="-14" y="28" width="28" height="8" rx="3" fill="#facc15" />
                <line x1="0" y1="36" x2="0" y2="58" stroke="#facc15" strokeWidth="4" />
              </g>
            ) : (
              <g>
                <circle cx="130" cy="136" r="40" fill="url(#flowerNest)" stroke="#9d174d" strokeWidth="2.5" />
                <ellipse cx="122" cy="144" rx="12" ry="14" fill="#451a03" stroke="#92400e" strokeWidth="2" />
                <text x="128" y="124" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="900" fontFamily="sans-serif">Home</text>
              </g>
            )}
          </g>
        </g>

        {/* Bướm tím-hồng bay lượn (khi không phải Noel/Trung thu) */}
        {!isNoel && !isMidAutumn && (
          <g transform="translate(1065, 112)">
            <g className="farm-buzz">
              <ellipse cx="-18" cy="-10" rx="26" ry="18" fill="#d946ef" stroke="#86198f" strokeWidth="2.5" transform="rotate(-24 -18 -10)" />
              <ellipse cx="18" cy="-14" rx="22" ry="16" fill="#f472b6" stroke="#9d174d" strokeWidth="2.5" transform="rotate(24 18 -14)" />
              <ellipse cx="0" cy="4" rx="11" ry="14" fill="#fde68a" stroke="#92400e" strokeWidth="2.4" />
            </g>
          </g>
        )}
      </svg>

      {/* Hiệu ứng hạt theo mùa rơi/bay nhẹ toàn màn hình (tuyết Noel, hoa mai/đào Tết, lá thu...) */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {particles.map((p) => (
          <span
            key={`${season}_${p.id}`}
            className={meta.motion === "float" ? "season-float absolute" : "season-fall absolute"}
            style={{
              left: p.left,
              top: 0,
              fontSize: `${p.size}px`,
              color: meta.particleColor,
              textShadow: isNoel ? "0 2px 8px rgba(56,189,248,0.7)" : "0 2px 6px rgba(0,0,0,0.2)",
              "--p-dur": p.dur,
              "--p-delay": p.delay,
              "--p-drift": p.drift,
              "--p-opacity": p.opacity,
            }}
          >
            {p.char}
          </span>
        ))}
      </div>
    </div>
  );
}
