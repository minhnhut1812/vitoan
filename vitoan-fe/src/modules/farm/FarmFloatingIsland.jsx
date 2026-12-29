// ============================================================================
// ĐẢO NỔI CỠ LỚN ĐẶT TRỌN 12–15 CHẬU KHÔNG CẦN SCROLL + TRANG TRÍ RÌA THEO MÙA
// - Noel: nền tuyết trắng-xanh băng, hàng rào phủ tuyết, cây thông Noel, người tuyết, hộp quà
// - Tết/Xuân: cỏ xuân rực rỡ, hàng rào treo lồng đèn, cây Mai Vàng, Hoa Đào, chậu hoa xuân
// - Trung thu / Thu / Hè: rìa đảo biến hóa đồng bộ 100% theo mùa!
// ============================================================================
import { FARM_SEASON_META, resolveFarmSeason, SeasonalFence3D, SeasonalRimProps } from "./FarmSeasonDecor.jsx";

export default function FarmFloatingIsland({ season: rawSeason = "summer", topProps, children }) {
  const season = resolveFarmSeason(rawSeason);
  const meta = FARM_SEASON_META[season];
  const isNoel = season === "christmas";

  return (
    <div className="relative flex h-full w-full max-w-[1320px] flex-col items-center justify-center">
      {/* Hàng rào theo mùa 2 bên + Nhà Pet & Hòm thư trên đỉnh đảo */}
      <div className="relative z-20 -mb-7 flex w-full items-end justify-between px-10 pt-4 sm:-mb-9 sm:px-20">
        <div className="hidden -mb-1 sm:block">
          <SeasonalFence3D season={season} className="h-14 w-44 drop-shadow-md lg:h-16 lg:w-52" />
        </div>

        <div className="mx-auto flex items-end justify-center gap-4 sm:gap-7">{topProps}</div>

        <div className="hidden -mb-1 sm:block">
          <SeasonalFence3D season={season} flip className="h-14 w-44 drop-shadow-md lg:h-16 lg:w-52" />
        </div>
      </div>

      {/* Khối Đảo Nổi MỞ RỘNG TO & CAO + Trang trí rìa 4 góc theo mùa */}
      <div className="relative flex min-h-0 w-full flex-1 flex-col justify-center">
        {/* Vật trang trí 3D quanh 4 góc rìa đảo (Cây thông & Người tuyết Noel / Mai Vàng & Hoa Đào Xuân / Bí ngô Thu / Bụi hoa Hè) */}
        <SeasonalRimProps season={season} />

        <svg
          viewBox="0 0 1280 620"
          preserveAspectRatio="none"
          aria-hidden
          className="pointer-events-none absolute -inset-x-4 -bottom-6 -top-5 z-0 h-[calc(100%+2.75rem)] w-[calc(100%+2rem)] drop-shadow-[0_22px_32px_rgba(14,75,110,0.4)]"
        >
          <defs>
            <radialGradient id={`meadowSun_${season}`} cx="50%" cy="44%" r="62%">
              <stop offset="0%" stopColor={meta.islandSurface[0]} />
              <stop offset="24%" stopColor={meta.islandSurface[1]} />
              <stop offset="60%" stopColor={meta.islandSurface[2]} />
              <stop offset="88%" stopColor={meta.islandSurface[3]} />
              <stop offset="100%" stopColor={meta.islandSurface[4]} />
            </radialGradient>
            <linearGradient id="leftSandCliff" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={isNoel ? "#f8fafc" : "#fef3c7"} />
              <stop offset="48%" stopColor={isNoel ? "#cbd5e1" : "#eab676"} />
              <stop offset="100%" stopColor={isNoel ? "#64748b" : "#a1622f"} />
            </linearGradient>
            <linearGradient id="bottomCliff" x1="0%" y1="0%" x2="0%" y2="100%">
              <stop offset="0%" stopColor={isNoel ? "#475569" : "#7c4722"} />
              <stop offset="100%" stopColor={isNoel ? "#1e293b" : "#3b1d0a"} />
            </linearGradient>
            <linearGradient id="bigMillWood" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fde68a" />
              <stop offset="45%" stopColor="#d98c45" />
              <stop offset="100%" stopColor="#854d1e" />
            </linearGradient>
          </defs>

          {/* Cánh quạt cối xay gió gỗ lớn bên phải đảo */}
          <g transform="translate(1142, 315)">
            <g className="farm-sway" style={{ transformOrigin: "0px 0px" }}>
              <path d="M0 0 L-48 -170 L-8 -182 L28 -14 Z" fill="url(#bigMillWood)" stroke="#6b3710" strokeWidth="3.5" strokeLinejoin="round" />
              <path d="M12 -6 L132 -106 L150 -68 L28 22 Z" fill="url(#bigMillWood)" stroke="#6b3710" strokeWidth="3.5" strokeLinejoin="round" />
              <path d="M16 10 L146 32 L134 78 L8 42 Z" fill="url(#bigMillWood)" stroke="#6b3710" strokeWidth="3.5" strokeLinejoin="round" />
            </g>
          </g>

          {/* Mảng đá đáy đảo */}
          <path d="M95 500 L1185 495 L1120 598 Q640 618 160 592 Z" fill="url(#bottomCliff)" />

          {/* Mỏm đá bên trái */}
          <path d="M110 200 L14 285 L44 438 L155 495 L210 235 Z" fill="url(#leftSandCliff)" stroke={isNoel ? "#475569" : "#925224"} strokeWidth="3" strokeLinejoin="round" />

          {/* Cầu ván gỗ nhỏ góc dưới-trái */}
          <g transform="translate(36, 442) rotate(22)">
            <rect x="0" y="0" width="96" height="44" rx="5" fill="#d98c45" stroke="#6b3710" strokeWidth="3" />
            <line x1="24" y1="2" x2="24" y2="42" stroke="#78350f" strokeWidth="2.5" />
            <line x1="48" y1="2" x2="48" y2="42" stroke="#78350f" strokeWidth="2.5" />
            <line x1="72" y1="2" x2="72" y2="42" stroke="#78350f" strokeWidth="2.5" />
            <rect x="0" y="42" width="96" height="8" rx="3" fill="#78350f" />
          </g>

          {/* Mặt đảo chính đổi màu theo mùa (Noel: nền tuyết trắng-băng; Xuân/Hè: cỏ xanh ngập nắng; Thu: cỏ vàng xanh) */}
          <path
            d="M150 56
               Q390 14 640 18
               Q890 14 1130 56
               Q1235 140 1244 310
               Q1236 475 1125 546
               Q890 584 640 584
               Q390 584 155 546
               Q48 470 52 310
               Q58 140 150 56 Z"
            fill={`url(#meadowSun_${season})`}
            stroke={meta.islandStroke}
            strokeWidth="5"
          />

          {/* 3 dải quầng sáng dịu cho 3 hàng chậu */}
          <ellipse cx="640" cy="170" rx="465" ry="52" fill={meta.rowGlow} opacity="0.2" />
          <ellipse cx="640" cy="322" rx="490" ry="56" fill={meta.rowGlow} opacity="0.2" />
          <ellipse cx="640" cy="472" rx="465" ry="52" fill={meta.rowGlow} opacity="0.18" />

          {/* Rìa cỏ / tuyết rủ tự nhiên xuống vách đá phía trước */}
          <path
            d="M140 532 Q175 574 205 544 Q245 582 285 550 Q335 584 385 558 Q510 590 640 584 Q780 590 915 558 Q975 580 1025 548 Q1075 568 1110 528 Q890 572 640 574 Q380 572 140 532 Z"
            fill={meta.islandRimDrop}
            opacity={isNoel ? "0.95" : "0.75"}
          />
        </svg>

        {/* Nội dung chậu đặt trực tiếp lên mặt đảo — vừa khít 12–15 chậu không cần scroll */}
        <div className="relative z-10 w-full px-8 py-4 sm:px-20 sm:py-5 lg:px-24">
          {children}
        </div>
      </div>
    </div>
  );
}
