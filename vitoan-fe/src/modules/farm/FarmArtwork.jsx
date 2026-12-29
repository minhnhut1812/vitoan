// ============================================================================
// BỘ ĐỒ HỌA 3D HOẠT HỌA (BÓNG NỔI SPECULAR + CHIỀU SÂU 3D) CHO NÔNG TRẠI VITOAN
// - 5 Chậu hoa 3D nhiều tầng bóng sáng (Đất Nung, Gỗ Mầm Xanh, Sóng Biển, Sao Pha Lê, Rồng Vàng)
// - 8 Cây trồng 3D hoạt họa 3 giai đoạn (mầm, lớn, chín có mắt long lanh)
// - Nhà Pet 3D cỡ lớn có mái ngói, gối êm, bát thức ăn & cún con ló đầu
// - Cúp Thành Tích 3D cỡ lớn, Hòm thư Đơn hàng 3D, Chồng xu vàng 3D
// ============================================================================

export function GoldCoinIcon({ className = "h-5 w-5" }) {
  return (
    <svg viewBox="0 0 36 36" className={className} aria-hidden>
      <defs>
        <radialGradient id="fgCoin3D" cx="30%" cy="26%" r="74%">
          <stop offset="0%" stopColor="#fefce8" />
          <stop offset="42%" stopColor="#fde047" />
          <stop offset="82%" stopColor="#d97706" />
          <stop offset="100%" stopColor="#92400e" />
        </radialGradient>
      </defs>
      <circle cx="18" cy="19.5" r="14.5" fill="#78350f" opacity="0.5" />
      <circle cx="18" cy="17.5" r="14.5" fill="url(#fgCoin3D)" stroke="#a16207" strokeWidth="2" />
      <circle cx="18" cy="17.5" r="10.8" fill="none" stroke="#fef08a" strokeWidth="1.6" strokeDasharray="3.2 2" />
      <path d="M18 10.5l2.1 4.2 4.6.6-3.3 3.2.8 4.6-4.2-2.2-4.2 2.2.8-4.6-3.3-3.2 4.6-.6z" fill="#fffbeb" stroke="#b45309" strokeWidth="1" />
      <ellipse cx="13" cy="11.5" rx="3.8" ry="1.7" fill="#ffffff" opacity="0.7" transform="rotate(-25 13 11.5)" />
    </svg>
  );
}

// Chồng xu vàng 3D rơi cạnh chậu khi cây chín
export function CoinStackArt({ className = "h-9 w-11" }) {
  return (
    <svg viewBox="0 0 48 40" className={className} aria-hidden>
      <g transform="translate(0,8)">
        <ellipse cx="16" cy="25" rx="11.5" ry="6" fill="rgba(69,26,3,0.45)" />
        <ellipse cx="16" cy="23" rx="11" ry="6" fill="#b45309" />
        <ellipse cx="16" cy="20" rx="11" ry="6" fill="#facc15" stroke="#a16207" strokeWidth="1.4" />
        <ellipse cx="16" cy="16.5" rx="11" ry="6" fill="#fde047" stroke="#a16207" strokeWidth="1.4" />
      </g>
      <g transform="translate(15,0)">
        <ellipse cx="16" cy="29.5" rx="11.5" ry="6" fill="rgba(69,26,3,0.45)" />
        <ellipse cx="16" cy="27" rx="11" ry="6" fill="#b45309" />
        <ellipse cx="16" cy="23.5" rx="11" ry="6" fill="#facc15" stroke="#a16207" strokeWidth="1.4" />
        <ellipse cx="16" cy="19.5" rx="11" ry="6" fill="#fde047" stroke="#a16207" strokeWidth="1.4" />
        <ellipse cx="16" cy="15" rx="11" ry="6" fill="#fef08a" stroke="#a16207" strokeWidth="1.4" />
        <path d="M16 11.5l1.2 2.2 2.5.4-1.8 1.6.4 2.4-2.3-1.1-2.3 1.1.4-2.4-1.8-1.6 2.5-.4z" fill="#d97706" />
      </g>
    </svg>
  );
}

// Cúp vàng Thành Tích 3D cỡ lớn (thay thế hoàn toàn hộp quà bị trùng)
export function Trophy3DArt({ className = "h-12 w-12" }) {
  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden>
      <defs>
        <linearGradient id="trGold" x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor="#fef9c3" />
          <stop offset="35%" stopColor="#fde047" />
          <stop offset="72%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </linearGradient>
        <linearGradient id="trBase" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#78350f" />
          <stop offset="45%" stopColor="#b45309" />
          <stop offset="100%" stopColor="#451a03" />
        </linearGradient>
      </defs>
      <ellipse cx="40" cy="72" rx="22" ry="5" fill="rgba(45,20,5,0.4)" />
      {/* Quai cúp 2 bên nổi khối 3D */}
      <path d="M22 20 C8 20 8 42 24 42" fill="none" stroke="url(#trGold)" strokeWidth="6" strokeLinecap="round" />
      <path d="M58 20 C72 20 72 42 56 42" fill="none" stroke="url(#trGold)" strokeWidth="6" strokeLinecap="round" />
      <path d="M22 20 C8 20 8 42 24 42" fill="none" stroke="#92400e" strokeWidth="1.6" strokeLinecap="round" />
      <path d="M58 20 C72 20 72 42 56 42" fill="none" stroke="#92400e" strokeWidth="1.6" strokeLinecap="round" />
      {/* Thân cúp */}
      <path d="M20 12 H60 L55 38 C53 48 46 53 40 53 C34 53 27 48 25 38 Z" fill="url(#trGold)" stroke="#92400e" strokeWidth="2.5" strokeLinejoin="round" />
      {/* Vệt sáng bóng 3D */}
      <path d="M26 18 L29 38" stroke="#ffffff" strokeWidth="4.5" strokeLinecap="round" opacity="0.55" />
      {/* Ngôi sao nổi giữa thân cúp */}
      <path d="M40 21 L42.8 27 L49.5 27.8 L44.5 32.2 L45.8 38.8 L40 35.5 L34.2 38.8 L35.5 32.2 L30.5 27.8 L37.2 27 Z" fill="#fffbeb" stroke="#b45309" strokeWidth="1.4" />
      {/* Trụ & Đế gỗ 3D */}
      <rect x="35" y="52" width="10" height="9" rx="2" fill="url(#trGold)" stroke="#92400e" strokeWidth="2" />
      <path d="M22 61 H58 L62 71 H18 Z" fill="url(#trBase)" stroke="#451a03" strokeWidth="2.2" strokeLinejoin="round" />
      <rect x="29" y="64" width="22" height="4" rx="2" fill="#fde047" />
    </svg>
  );
}

// Nhà Pet 3D Vòm Xanh "Home" + Đệm vàng chấm bi + Bé Cún Ong mập mạp & Bát inox (giống hệt ảnh mẫu anh6!)
export function PetHouseArt({ className = "h-36 w-56" }) {
  return (
    <svg viewBox="0 0 240 150" className={className} aria-hidden>
      <defs>
        <radialGradient id="blueDome" cx="35%" cy="22%" r="75%">
          <stop offset="0%" stopColor="#bae6fd" />
          <stop offset="45%" stopColor="#38bdf8" />
          <stop offset="88%" stopColor="#0284c7" />
          <stop offset="100%" stopColor="#0369a1" />
        </radialGradient>
        <radialGradient id="goldPillow" cx="45%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fef08a" />
          <stop offset="55%" stopColor="#f59e0b" />
          <stop offset="100%" stopColor="#b45309" />
        </radialGradient>
        <radialGradient id="pupFur" cx="40%" cy="30%" r="70%">
          <stop offset="0%" stopColor="#fef3c7" />
          <stop offset="55%" stopColor="#e6b07e" />
          <stop offset="100%" stopColor="#a16236" />
        </radialGradient>
        <linearGradient id="metalBowl" x1="0%" y1="0%" x2="100%" y2="0%">
          <stop offset="0%" stopColor="#94a3b8" />
          <stop offset="35%" stopColor="#f8fafc" />
          <stop offset="70%" stopColor="#cbd5e1" />
          <stop offset="100%" stopColor="#475569" />
        </linearGradient>
      </defs>

      {/* Bóng đổ mềm dưới cả nhà Pet và bé Cún Ong */}
      <ellipse cx="152" cy="126" rx="70" ry="16" fill="rgba(20,75,35,0.32)" />
      <ellipse cx="70" cy="126" rx="46" ry="13" fill="rgba(20,75,35,0.34)" />

      {/* ===== 1. NHÀ PET VÒM XANH "HOME" CÓ GỐI ĐỆM CAM-VÀNG (bên phải) ===== */}
      <g transform="translate(88, 6)">
        {/* Bảng gỗ "Home" gắn trên đỉnh vòm */}
        <path d="M36 22 C36 6 92 6 92 22 L88 30 H40 Z" fill="#fef3c7" stroke="#b45309" strokeWidth="2.5" />
        <text x="64" y="21" textAnchor="middle" fill="#b45309" fontSize="13" fontWeight="900" fontFamily="sans-serif">Home</text>

        {/* Khối vòm xanh bóng 3D */}
        <path
          d="M10 88 C6 42 28 18 64 18 C100 18 122 42 118 88 C116 116 96 124 64 124 C32 124 12 116 10 88 Z"
          fill="url(#blueDome)"
          stroke="#0369a1"
          strokeWidth="3"
        />
        {/* Vệt bóng sáng 3D trên vòm xanh */}
        <path d="M24 52 C28 32 46 25 60 25" fill="none" stroke="#ffffff" strokeWidth="5" strokeLinecap="round" opacity="0.55" />

        {/* Cửa vòm sâu bên trong */}
        <ellipse cx="60" cy="88" rx="44" ry="27" fill="#0c4a6e" stroke="#7dd3fc" strokeWidth="3.5" />

        {/* Gối đệm cam-vàng chấm trắng êm ái bên trong */}
        <ellipse cx="60" cy="96" rx="39" ry="18" fill="url(#goldPillow)" stroke="#b45309" strokeWidth="2" />
        <ellipse cx="44" cy="92" rx="18" ry="11" fill="url(#goldPillow)" stroke="#d97706" strokeWidth="1.6" />
        <ellipse cx="76" cy="94" rx="18" ry="10" fill="url(#goldPillow)" stroke="#d97706" strokeWidth="1.6" />
        {/* Chấm bi trắng trên gối */}
        {[
          [34, 90], [44, 87], [52, 95], [66, 90], [78, 95], [86, 91], [60, 102],
        ].map(([cx, cy], i) => (
          <circle key={i} cx={cx} cy={cy} r="2.1" fill="#fef9c3" opacity="0.9" />
        ))}

        {/* Huy hiệu dấu chân cún bên hông phải mái vòm */}
        <circle cx="101" cy="48" r="11" fill="#ffffff" stroke="#0284c7" strokeWidth="2" />
        <circle cx="101" cy="51" r="3.6" fill="#451a03" />
        <circle cx="96" cy="45.5" r="1.8" fill="#451a03" />
        <circle cx="101" cy="43.5" r="1.8" fill="#451a03" />
        <circle cx="106" cy="45.5" r="1.8" fill="#451a03" />
      </g>

      {/* ===== 2. BÉ CÚN ONG MẬP MẠP DỄ THƯƠNG (bên trái nhà Pet — giống anh6!) ===== */}
      <g className="farm-breathe" style={{ transformOrigin: "72px 124px" }}>
        {/* Đôi cánh ong nhỏ trắng sau lưng */}
        <ellipse cx="38" cy="70" rx="13" ry="8" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="2" transform="rotate(-30 38 70)" />
        <ellipse cx="52" cy="64" rx="11" ry="7" fill="#ffffff" stroke="#38bdf8" strokeWidth="1.8" transform="rotate(-12 52 64)" />

        {/* Thân cún mặc áo sọc ong vàng-xanh đậm */}
        <ellipse cx="64" cy="96" rx="34" ry="26" fill="#facc15" stroke="#78350f" strokeWidth="2.8" />
        <path d="M35 86 Q56 100 94 86" fill="none" stroke="#1e293b" strokeWidth="7.5" />
        <path d="M34 102 Q58 114 93 102" fill="none" stroke="#1e293b" strokeWidth="7" />
        {/* Vòng cổ xanh dương đính hạt vàng */}
        <path d="M62 82 Q82 96 98 84" fill="none" stroke="#2563eb" strokeWidth="6" strokeLinecap="round" />
        <circle cx="76" cy="91" r="2.8" fill="#fde047" />
        <circle cx="88" cy="90" r="2.8" fill="#fde047" />

        {/* 2 chân mập trước */}
        <ellipse cx="52" cy="118" rx="11" ry="9" fill="url(#pupFur)" stroke="#78350f" strokeWidth="2.4" />
        <ellipse cx="82" cy="119" rx="11" ry="9" fill="url(#pupFur)" stroke="#78350f" strokeWidth="2.4" />

        {/* Đầu cún tròn mập mạp + râu ăng-ten ong phát sáng */}
        <line x1="74" y1="52" x2="66" y2="38" stroke="#78350f" strokeWidth="2.6" strokeLinecap="round" />
        <line x1="88" y1="52" x2="96" y2="38" stroke="#78350f" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="66" cy="36" r="5.5" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.8" />
        <circle cx="96" cy="36" r="5.5" fill="#fef08a" stroke="#ca8a04" strokeWidth="1.8" />

        {/* Tai cún cụp */}
        <ellipse cx="60" cy="64" rx="7" ry="12" fill="#92400e" stroke="#451a03" strokeWidth="2" transform="rotate(18 60 64)" />
        <ellipse cx="105" cy="64" rx="7" ry="12" fill="#92400e" stroke="#451a03" strokeWidth="2" transform="rotate(-18 105 64)" />

        {/* Mặt cún bulldog vui vẻ */}
        <circle cx="82" cy="70" r="22" fill="url(#pupFur)" stroke="#78350f" strokeWidth="2.6" />
        {/* Hai má phính trắng */}
        <ellipse cx="75" cy="80" rx="11" ry="8.5" fill="#fffbeb" stroke="#d97706" strokeWidth="1.5" />
        <ellipse cx="93" cy="80" rx="11" ry="8.5" fill="#fffbeb" stroke="#d97706" strokeWidth="1.5" />
        {/* Lưỡi hồng thè ra dễ thương */}
        <ellipse cx="85" cy="87" rx="5.5" ry="6.5" fill="#fb7185" stroke="#be123c" strokeWidth="1.6" />
        {/* Mắt to tròn + mũi nâu */}
        <circle cx="75" cy="67" r="4.5" fill="#ffffff" stroke="#451a03" strokeWidth="1.2" />
        <circle cx="93" cy="67" r="4.5" fill="#ffffff" stroke="#451a03" strokeWidth="1.2" />
        <circle cx="75.5" cy="67.5" r="2.6" fill="#1e293b" />
        <circle cx="93.5" cy="67.5" r="2.6" fill="#1e293b" />
        <circle cx="74.5" cy="66.2" r="1" fill="#ffffff" />
        <circle cx="92.5" cy="66.2" r="1" fill="#ffffff" />
        <ellipse cx="85" cy="74" rx="5.5" ry="3.8" fill="#5c2807" />
      </g>

      {/* Bát ăn inox sáng bóng đặt trước mặt bé Cún (giống anh6!) */}
      <g transform="translate(8, 114)">
        <ellipse cx="19" cy="21" rx="19" ry="6" fill="rgba(20,75,35,0.34)" />
        <path d="M3 10 H35 L38 20 C38 25 0 25 0 20 Z" fill="url(#metalBowl)" stroke="#475569" strokeWidth="2" />
        <ellipse cx="19" cy="10" rx="16" ry="5" fill="#e2e8f0" stroke="#64748b" strokeWidth="1.8" />
        <ellipse cx="19" cy="10.5" rx="11.5" ry="3.2" fill="#94a3b8" />
      </g>
    </svg>
  );
}

// Hòm thư Đơn hàng 3D
export function MailboxArt({ className = "h-20 w-20" }) {
  return (
    <svg viewBox="0 0 90 96" className={className} aria-hidden>
      <defs>
        <linearGradient id="mbRed" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#fb7185" />
          <stop offset="50%" stopColor="#ef4444" />
          <stop offset="100%" stopColor="#991b1b" />
        </linearGradient>
      </defs>
      <ellipse cx="46" cy="88" rx="22" ry="6" fill="rgba(20,50,15,0.38)" />
      <rect x="40" y="48" width="12" height="40" rx="4" fill="#b45309" stroke="#78350f" strokeWidth="2.6" />
      <path d="M16 34 L44 12 L74 29 L74 56 L16 56 Z" fill="url(#mbRed)" stroke="#7f1d1d" strokeWidth="2.8" strokeLinejoin="round" />
      <path d="M16 34 L44 12 L44 56 L16 56 Z" fill="#fbbf24" stroke="#78350f" strokeWidth="2.6" strokeLinejoin="round" />
      <circle cx="30" cy="39" r="5.5" fill="#451a03" />
      <rect x="49" y="31" width="19" height="14" rx="2.5" fill="#fffbeb" stroke="#92400e" strokeWidth="1.8" />
      <path d="M49 32 L58.5 39 L68 32" fill="none" stroke="#ef4444" strokeWidth="2" />
    </svg>
  );
}

// ============================================================================
// CHẬU HOA 3D BÓNG NỔI SPECULAR (tạo cảm giác vật thể 3D thực thụ đặt trên đảo)
// ============================================================================
export function FarmPotArt({ potCode = "pot_clay", className = "h-20 w-28" }) {
  const styles = {
    pot_clay: {
      c0: "#fdb68a", c1: "#e6763f", c2: "#b4481c", c3: "#7c2a0d",
      rimTop: "#fed7aa", rimMid: "#f0854b", rimBot: "#9a3412",
      stroke: "#642009", glow: null,
    },
    pot_wood: {
      c0: "#e2a76f", c1: "#a76632", c2: "#78421a", c3: "#4c260c",
      rimTop: "#f3c694", rimMid: "#b9753c", rimBot: "#643412",
      stroke: "#3f1c07", glow: "#86efac",
    },
    pot_ocean: {
      c0: "#bae6fd", c1: "#38bdf8", c2: "#0284c7", c3: "#075985",
      rimTop: "#e0f2fe", rimMid: "#38bdf8", rimBot: "#0369a1",
      stroke: "#0c4a6e", glow: "#7dd3fc",
    },
    pot_star: {
      c0: "#f5d0fe", c1: "#c084fc", c2: "#7c3aed", c3: "#4c1d95",
      rimTop: "#fae8ff", rimMid: "#c084fc", rimBot: "#5b21b6",
      stroke: "#3b0764", glow: "#fde047",
    },
    pot_dragon: {
      c0: "#fef9c3", c1: "#facc15", c2: "#d97706", c3: "#854d0e",
      rimTop: "#fefce8", rimMid: "#fbbf24", rimBot: "#b45309",
      stroke: "#713f12", glow: "#fde047",
    },
  };
  const s = styles[potCode] || styles.pot_clay;
  const uid = `p3d_${potCode}`;

  return (
    <svg viewBox="0 0 124 88" className={className} aria-hidden>
      <defs>
        {/* Gradient trụ tròn 3D ngang tạo độ cong ánh sáng thật */}
        <linearGradient id={`${uid}_body`} x1="12%" y1="15%" x2="92%" y2="35%">
          <stop offset="0%" stopColor={s.c1} />
          <stop offset="24%" stopColor={s.c0} />
          <stop offset="56%" stopColor={s.c1} />
          <stop offset="84%" stopColor={s.c2} />
          <stop offset="100%" stopColor={s.c3} />
        </linearGradient>
        <linearGradient id={`${uid}_rim`} x1="10%" y1="0%" x2="90%" y2="100%">
          <stop offset="0%" stopColor={s.rimTop} />
          <stop offset="48%" stopColor={s.rimMid} />
          <stop offset="100%" stopColor={s.rimBot} />
        </linearGradient>
        <radialGradient id={`${uid}_soil`} cx="45%" cy="40%" r="65%">
          <stop offset="0%" stopColor="#854d27" />
          <stop offset="65%" stopColor="#52290e" />
          <stop offset="100%" stopColor="#2e1305" />
        </radialGradient>
        <radialGradient id={`${uid}_glow`} cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor={s.glow || "#ffffff"} stopOpacity="0.55" />
          <stop offset="100%" stopColor={s.glow || "#ffffff"} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Bóng tiếp xúc 3D đậm mềm xuống mặt đảo */}
      <ellipse cx="62" cy="79" rx="42" ry="8.5" fill="rgba(28,15,4,0.45)" />
      <ellipse cx="62" cy="77" rx="30" ry="5" fill="rgba(20,10,2,0.35)" />

      {/* Hào quang nhẹ cho chậu hiếm/sử thi/huyền thoại */}
      {s.glow && <ellipse cx="62" cy="48" rx="56" ry="34" fill={`url(#${uid}_glow)`} />}

      {/* Đáy bo tròn + thân chậu trụ 3D */}
      <path
        d="M24 30 H100 L89 72 C86 78 38 78 35 72 Z"
        fill={`url(#${uid}_body)`}
        stroke={s.stroke}
        strokeWidth="2.8"
        strokeLinejoin="round"
      />
      {/* Bóng hắt dưới miệng chậu (ambient occlusion 3D) */}
      <path d="M25.5 31 H98.5 L96.5 38 C76 42 48 42 27.5 38 Z" fill="rgba(25,10,0,0.28)" />

      {/* Vệt phản chiếu sáng bóng 3D mềm bên trái thân chậu */}
      <path d="M35 37 C37 49 40 60 43 68" stroke="rgba(255,255,255,0.48)" strokeWidth="6.5" strokeLinecap="round" fill="none" />
      <path d="M46 40 L49 62" stroke="rgba(255,255,255,0.22)" strokeWidth="2.6" strokeLinecap="round" fill="none" />

      {/* Hoa văn nổi 3D đặc trưng cho từng loại chậu */}
      {potCode === "pot_clay" && (
        <path d="M31 53 Q62 60 93 53" fill="none" stroke="rgba(255,237,213,0.4)" strokeWidth="2.5" strokeLinecap="round" />
      )}

      {potCode === "pot_wood" && (
        <>
          <path d="M28 48 Q62 54 96 48" fill="none" stroke="#3f1c07" strokeWidth="3.2" />
          <path d="M32 63 Q62 69 92 63" fill="none" stroke="#3f1c07" strokeWidth="3.2" />
          {/* Huy hiệu mầm lá nổi 3D */}
          <circle cx="62" cy="56" r="10.5" fill="#14532d" stroke="#fde68a" strokeWidth="2" />
          <path d="M62 62 V53 M62 56 C56 54 55 48 61 48 M62 55 C68 53 69 47 63 47" stroke="#4ade80" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </>
      )}

      {potCode === "pot_ocean" && (
        <>
          <path d="M29 51 Q41 42 52 51 T74 51 T95 51" fill="none" stroke="#e0f2fe" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M33 62 Q45 55 56 62 T78 62 T91 62" fill="none" stroke="#bae6fd" strokeWidth="3" strokeLinecap="round" opacity="0.8" />
          <circle cx="62" cy="56" r="4.5" fill="#fef08a" stroke="#0284c7" strokeWidth="1.6" />
        </>
      )}

      {potCode === "pot_star" && (
        <>
          <path
            d="M62 39 L65.5 47.5 L74.5 48.5 L67.5 54.5 L69.5 63.5 L62 58.8 L54.5 63.5 L56.5 54.5 L49.5 48.5 L58.5 47.5 Z"
            fill="#fde047"
            stroke="#a16207"
            strokeWidth="1.8"
          />
          <circle cx="40" cy="57" r="3" fill="#fef9c3" />
          <circle cx="84" cy="55" r="3" fill="#fef9c3" />
          <circle cx="45" cy="44" r="2" fill="#f5d0fe" />
          <circle cx="79" cy="44" r="2" fill="#f5d0fe" />
        </>
      )}

      {potCode === "pot_dragon" && (
        <>
          <path d="M31 46 Q62 68 93 46" fill="none" stroke="#fef08a" strokeWidth="5" strokeLinecap="round" />
          <path d="M35 58 Q62 72 89 58" fill="none" stroke="#fde047" strokeWidth="2.5" strokeLinecap="round" opacity="0.85" />
          {/* Viên ngọc rồng đỏ 3D phát sáng */}
          <circle cx="62" cy="54" r="8.5" fill="#dc2626" stroke="#fef08a" strokeWidth="2.6" />
          <circle cx="59" cy="51" r="2.6" fill="#fecaca" />
        </>
      )}

      {/* Miệng chậu bo dày 3D */}
      <ellipse cx="62" cy="27" rx="45" ry="11.5" fill={`url(#${uid}_rim)`} stroke={s.stroke} strokeWidth="2.8" />
      <ellipse cx="62" cy="21" rx="45" ry="11" fill={`url(#${uid}_rim)`} stroke={s.stroke} strokeWidth="2.6" />
      {/* Đất trồng sâu nổi hạt bên trong miệng chậu */}
      <ellipse cx="62" cy="21" rx="36" ry="7.8" fill={`url(#${uid}_soil)`} />
      <circle cx="48" cy="21" r="2.2" fill="#7c421e" />
      <circle cx="66" cy="23.5" r="2.6" fill="#6b3716" />
      <circle cx="76" cy="20" r="2" fill="#7c421e" />
      {/* Vệt bóng sáng chạy trên vành miệng chậu */}
      <path d="M24 22 C31 28 45 30 56 30" fill="none" stroke="rgba(255,255,255,0.55)" strokeWidth="2.6" strokeLinecap="round" />
    </svg>
  );
}

// Khuôn mặt long lanh hoạt hình 3D cho cây
function CuteFace({ cx = 50, cy = 44, scale = 1 }) {
  return (
    <g transform={`translate(${cx},${cy}) scale(${scale})`}>
      <ellipse cx="-8" cy="0" rx="5.2" ry="6.2" fill="#ffffff" stroke="#1e293b" strokeWidth="1.4" />
      <ellipse cx="8" cy="0" rx="5.2" ry="6.2" fill="#ffffff" stroke="#1e293b" strokeWidth="1.4" />
      <ellipse cx="-7.5" cy="0.5" rx="3.4" ry="4.4" fill="#15803d" />
      <ellipse cx="7.5" cy="0.5" rx="3.4" ry="4.4" fill="#15803d" />
      <circle cx="-7.5" cy="0.8" r="2.2" fill="#0f172a" />
      <circle cx="7.5" cy="0.8" r="2.2" fill="#0f172a" />
      <circle cx="-9" cy="-1.6" r="1.5" fill="#ffffff" />
      <circle cx="6" cy="-1.6" r="1.5" fill="#ffffff" />
      <circle cx="-6" cy="2.2" r="0.8" fill="#ffffff" />
      <circle cx="9" cy="2.2" r="0.8" fill="#ffffff" />
      <ellipse cx="-13.5" cy="4.2" rx="3" ry="1.6" fill="#fb7185" opacity="0.7" />
      <ellipse cx="13.5" cy="4.2" rx="3" ry="1.6" fill="#fb7185" opacity="0.7" />
      <path d="M-3.5 5.2 Q0 9 3.5 5.2" fill="none" stroke="#1e293b" strokeWidth="2" strokeLinecap="round" />
    </g>
  );
}

export function FarmPlantArt({ iconKey = "radish", stage = "ready", animated = true, className = "h-24 w-24" }) {
  const animCls = animated ? (stage === "ready" ? "farm-breathe" : "farm-sway") : "";

  if (stage === "sprout") {
    return (
      <svg viewBox="0 0 100 100" className={`${className} ${animCls}`} aria-hidden>
        <defs>
          <radialGradient id="seedNut" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="60%" stopColor="#d97706" />
            <stop offset="100%" stopColor="#78350f" />
          </radialGradient>
        </defs>
        <path d="M50 84 Q50 66 50 54" stroke="#16a34a" strokeWidth="5.5" strokeLinecap="round" fill="none" />
        <path d="M50 64 C32 59 24 44 37 40 C46 37 50 51 50 64 Z" fill="#4ade80" stroke="#15803d" strokeWidth="2.5" />
        <path d="M50 60 C68 55 76 40 63 36 C54 33 50 47 50 60 Z" fill="#22c55e" stroke="#15803d" strokeWidth="2.5" />
        <ellipse cx="50" cy="83" rx="15" ry="8" fill="url(#seedNut)" stroke="#713f12" strokeWidth="2.2" />
        <ellipse cx="45" cy="80" rx="4.5" ry="2" fill="#ffffff" opacity="0.45" />
      </svg>
    );
  }

  if (stage === "growing") {
    return (
      <svg viewBox="0 0 100 100" className={`${className} ${animCls}`} aria-hidden>
        <path d="M50 88 Q48 62 50 38" stroke="#15803d" strokeWidth="6.5" strokeLinecap="round" fill="none" />
        <path d="M50 76 C22 71 14 50 32 46 C44 43 49 60 50 76 Z" fill="#4ade80" stroke="#15803d" strokeWidth="2.6" />
        <path d="M50 70 C78 65 86 44 68 40 C56 37 51 54 50 70 Z" fill="#22c55e" stroke="#15803d" strokeWidth="2.6" />
        <circle cx="50" cy="34" r="16" fill="#86efac" stroke="#15803d" strokeWidth="2.6" />
        <ellipse cx="43" cy="26" rx="5" ry="3" fill="#ffffff" opacity="0.55" transform="rotate(-25 43 26)" />
        <CuteFace cx={50} cy={35} scale={0.75} />
      </svg>
    );
  }

  switch (iconKey) {
    case "tulip":
      return (
        <svg viewBox="0 0 100 100" className={`${className} ${animCls}`} aria-hidden>
          <defs>
            <linearGradient id="tulip3D" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fef08a" />
              <stop offset="55%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#ca8a04" />
            </linearGradient>
          </defs>
          <path d="M50 92 Q49 68 50 52" stroke="#16a34a" strokeWidth="7" strokeLinecap="round" />
          <path d="M50 84 C20 75 12 56 26 54 C40 52 48 68 50 84 Z" fill="#22c55e" stroke="#15803d" strokeWidth="2.4" />
          <path d="M50 84 C80 75 88 56 74 54 C60 52 52 68 50 84 Z" fill="#4ade80" stroke="#15803d" strokeWidth="2.4" />
          <path d="M24 32 C24 14 38 12 43 25 C47 11 53 11 57 25 C62 12 76 14 76 32 C76 52 65 60 50 60 C35 60 24 52 24 32 Z" fill="url(#tulip3D)" stroke="#a16207" strokeWidth="2.8" />
          <ellipse cx="36" cy="26" rx="5" ry="9" fill="#ffffff" opacity="0.4" transform="rotate(-12 36 26)" />
          <CuteFace cx={50} cy={42} scale={0.95} />
        </svg>
      );
    case "carrot":
      return (
        <svg viewBox="0 0 100 100" className={`${className} ${animCls}`} aria-hidden>
          <defs>
            <linearGradient id="carrot3D" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fdba74" />
              <stop offset="50%" stopColor="#f97316" />
              <stop offset="100%" stopColor="#c2410c" />
            </linearGradient>
          </defs>
          <path d="M50 32 C36 12 24 22 40 34 Z" fill="#22c55e" stroke="#15803d" strokeWidth="2.2" />
          <path d="M50 32 C50 8 62 8 55 34 Z" fill="#4ade80" stroke="#15803d" strokeWidth="2.2" />
          <path d="M50 32 C64 12 76 22 60 34 Z" fill="#16a34a" stroke="#15803d" strokeWidth="2.2" />
          <path d="M26 40 C26 26 74 26 74 40 L59 86 C56 93 44 93 41 86 Z" fill="url(#carrot3D)" stroke="#9a3412" strokeWidth="2.8" />
          <ellipse cx="38" cy="44" rx="4.5" ry="12" fill="#ffffff" opacity="0.32" transform="rotate(-10 38 44)" />
          <path d="M36 66 H48 M54 74 H62" stroke="#9a3412" strokeWidth="2.5" strokeLinecap="round" opacity="0.7" />
          <CuteFace cx={50} cy={47} scale={0.95} />
        </svg>
      );
    case "sunflower":
      return (
        <svg viewBox="0 0 100 100" className={`${className} ${animCls}`} aria-hidden>
          <path d="M50 93 V56" stroke="#16a34a" strokeWidth="7" strokeLinecap="round" />
          <path d="M50 83 C26 78 20 62 34 60 C44 59 48 70 50 83Z" fill="#22c55e" stroke="#15803d" strokeWidth="2.2" />
          <path d="M50 79 C74 74 80 58 66 56 C56 55 52 66 50 79Z" fill="#4ade80" stroke="#15803d" strokeWidth="2.2" />
          {Array.from({ length: 12 }).map((_, i) => (
            <ellipse key={i} cx="50" cy="16" rx="7" ry="13" fill="#facc15" stroke="#b45309" strokeWidth="1.8" transform={`rotate(${i * 30} 50 40)`} />
          ))}
          <circle cx="50" cy="40" r="19.5" fill="#92400e" stroke="#78350f" strokeWidth="2.6" />
          <CuteFace cx={50} cy={40} scale={0.82} />
        </svg>
      );
    case "strawberry":
      return (
        <svg viewBox="0 0 100 100" className={`${className} ${animCls}`} aria-hidden>
          <defs>
            <radialGradient id="berry3D" cx="35%" cy="30%" r="70%">
              <stop offset="0%" stopColor="#fda4af" />
              <stop offset="45%" stopColor="#f43f5e" />
              <stop offset="100%" stopColor="#9f1239" />
            </radialGradient>
          </defs>
          <path d="M24 42 C22 24 78 24 76 42 C74 70 59 90 50 90 C41 90 26 70 24 42 Z" fill="url(#berry3D)" stroke="#9f1239" strokeWidth="2.8" />
          <path d="M30 29 Q50 15 70 29 L59 38 L50 30 L41 38 Z" fill="#22c55e" stroke="#15803d" strokeWidth="2.4" />
          <circle cx="35" cy="60" r="2.2" fill="#fde047" />
          <circle cx="65" cy="58" r="2.2" fill="#fde047" />
          <circle cx="50" cy="76" r="2.2" fill="#fde047" />
          <circle cx="41" cy="72" r="2" fill="#fde047" />
          <circle cx="59" cy="72" r="2" fill="#fde047" />
          <CuteFace cx={50} cy={50} scale={0.95} />
        </svg>
      );
    case "lilac":
      return (
        <svg viewBox="0 0 100 100" className={`${className} ${animCls}`} aria-hidden>
          <path d="M50 93 V56" stroke="#16a34a" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M50 83 C26 77 20 62 34 60 C44 58 48 70 50 83Z" fill="#22c55e" stroke="#15803d" strokeWidth="2.2" />
          <path d="M50 83 C74 77 80 62 66 60 C56 58 52 70 50 83Z" fill="#4ade80" stroke="#15803d" strokeWidth="2.2" />
          <circle cx="50" cy="21" r="13" fill="#e9d5ff" stroke="#7e22ce" strokeWidth="2.2" />
          <circle cx="35" cy="34" r="13" fill="#d8b4fe" stroke="#7e22ce" strokeWidth="2.2" />
          <circle cx="65" cy="34" r="13" fill="#d8b4fe" stroke="#7e22ce" strokeWidth="2.2" />
          <circle cx="39" cy="49" r="13" fill="#a855f7" stroke="#6b21a8" strokeWidth="2.2" />
          <circle cx="61" cy="49" r="13" fill="#a855f7" stroke="#6b21a8" strokeWidth="2.2" />
          <circle cx="50" cy="40" r="15" fill="#c084fc" />
          <CuteFace cx={50} cy={40} scale={0.9} />
        </svg>
      );
    case "eggplant":
      return (
        <svg viewBox="0 0 100 100" className={`${className} ${animCls}`} aria-hidden>
          <defs>
            <radialGradient id="eggp3D" cx="35%" cy="30%" r="72%">
              <stop offset="0%" stopColor="#c4b5fd" />
              <stop offset="45%" stopColor="#7c3aed" />
              <stop offset="100%" stopColor="#3b0764" />
            </radialGradient>
          </defs>
          <path d="M34 32 C24 54 22 86 52 88 C78 90 80 58 65 34 Z" fill="url(#eggp3D)" stroke="#3b0764" strokeWidth="2.8" />
          <path d="M34 32 Q50 15 66 32 L58 43 L50 34 L42 43 Z" fill="#22c55e" stroke="#15803d" strokeWidth="2.4" />
          <path d="M37 48 Q33 63 39 74" fill="none" stroke="#ede9fe" strokeWidth="4.5" strokeLinecap="round" opacity="0.65" />
          <CuteFace cx={52} cy={58} scale={0.95} />
        </svg>
      );
    case "golden_apple":
      return (
        <svg viewBox="0 0 100 100" className={`${className} ${animCls}`} aria-hidden>
          <defs>
            <radialGradient id="gApple3D" cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#fef9c3" />
              <stop offset="50%" stopColor="#facc15" />
              <stop offset="100%" stopColor="#b45309" />
            </radialGradient>
          </defs>
          <circle cx="50" cy="54" r="37" fill="#fde047" opacity="0.32" />
          <path d="M50 31 C28 21 18 46 25 68 C31 86 44 88 50 82 C56 88 69 86 75 68 C82 46 72 21 50 31 Z" fill="url(#gApple3D)" stroke="#92400e" strokeWidth="2.8" />
          <path d="M50 29 Q52 15 63 13" stroke="#78350f" strokeWidth="4.5" strokeLinecap="round" fill="none" />
          <path d="M54 21 C68 11 78 19 65 28 Z" fill="#4ade80" stroke="#15803d" strokeWidth="2.2" />
          <ellipse cx="36" cy="43" rx="5.5" ry="9" fill="#ffffff" opacity="0.5" transform="rotate(-18 36 43)" />
          <path d="M20 22 L23 28 L29 30 L23 32 L20 38 L17 32 L11 30 L17 28 Z" fill="#fef08a" />
          <CuteFace cx={50} cy={56} scale={1} />
        </svg>
      );
    case "radish":
    default:
      return (
        <svg viewBox="0 0 100 100" className={`${className} ${animCls}`} aria-hidden>
          <defs>
            <radialGradient id="radish3D" cx="34%" cy="28%" r="72%">
              <stop offset="0%" stopColor="#ffffff" />
              <stop offset="68%" stopColor="#e2e8f0" />
              <stop offset="100%" stopColor="#94a3b8" />
            </radialGradient>
          </defs>
          <path d="M50 34 C32 12 20 22 38 38 Z" fill="#4ade80" stroke="#15803d" strokeWidth="2.4" />
          <path d="M50 34 C45 8 59 8 54 36 Z" fill="#22c55e" stroke="#15803d" strokeWidth="2.4" />
          <path d="M50 34 C68 12 80 22 62 38 Z" fill="#4ade80" stroke="#15803d" strokeWidth="2.4" />
          <path d="M24 54 C24 34 76 34 76 54 C76 74 59 86 50 90 C41 86 24 74 24 54 Z" fill="url(#radish3D)" stroke="#475569" strokeWidth="2.8" />
          <ellipse cx="37" cy="46" rx="6.5" ry="10" fill="#ffffff" opacity="0.9" transform="rotate(-15 37 46)" />
          <CuteFace cx={50} cy={56} scale={1} />
        </svg>
      );
  }
}

export function FarmItemArt({ item, iconKey: rawKey, category: rawCat, className = "h-12 w-12" }) {
  const iconKey = rawKey || item?.iconKey || "radish";
  const category = rawCat || item?.category || "seed";

  if (category === "pot") return <FarmPotArt potCode={iconKey} className={className} />;
  if (category === "seed" || category === "crop") return <FarmPlantArt iconKey={iconKey} stage="ready" animated={false} className={className} />;

  if (iconKey === "fert_basic" || iconKey === "fert_super" || category === "fertilizer") {
    const isSuper = iconKey === "fert_super";
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden>
        <path d="M22 22 L58 22 L66 66 C66 72 14 72 14 66 Z" fill={isSuper ? "#f59e0b" : "#22c55e"} stroke={isSuper ? "#78350f" : "#14532d"} strokeWidth="3" />
        <path d="M27 22 L20 11 L60 11 L53 22 Z" fill={isSuper ? "#fde047" : "#86efac"} stroke={isSuper ? "#78350f" : "#14532d"} strokeWidth="2.5" />
        <circle cx="40" cy="46" r="14" fill="#ffffff" opacity="0.95" />
        <path d="M40 37 C33 44 35 54 40 54 C45 54 47 44 40 37 Z" fill={isSuper ? "#ea580c" : "#16a34a"} />
      </svg>
    );
  }

  if (iconKey === "pest_spray" || category === "pesticide") {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden>
        <rect x="24" y="30" width="32" height="42" rx="11" fill="#38bdf8" stroke="#0369a1" strokeWidth="3" />
        <path d="M33 30 V20 H47 V30" fill="#e2e8f0" stroke="#475569" strokeWidth="2.5" />
        <path d="M31 15 H58 L64 21 H46" fill="#facc15" stroke="#a16207" strokeWidth="2.5" strokeLinejoin="round" />
        <circle cx="40" cy="51" r="10" fill="#ffffff" />
        <path d="M34 45 L46 57 M46 45 L34 57" stroke="#ef4444" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    );
  }

  if (category === "pet_egg") {
    const eggColors = {
      egg_bee_pup: ["#fef08a", "#f59e0b"],
      egg_white_cat: ["#ffffff", "#f472b6"],
      egg_penguin: ["#bae6fd", "#2563eb"],
    };
    const [c1, c2] = eggColors[iconKey] || ["#fde68a", "#f59e0b"];
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden>
        <path d="M40 10 C57 10 65 38 63 57 C61 69 51 74 40 74 C29 74 19 69 17 57 C15 38 23 10 40 10 Z" fill={c1} stroke={c2} strokeWidth="3.2" />
        <circle cx="31" cy="39" r="5.5" fill={c2} opacity="0.55" />
        <circle cx="49" cy="51" r="7" fill={c2} opacity="0.55" />
        <ellipse cx="32" cy="24" rx="4" ry="7" fill="#ffffff" opacity="0.75" transform="rotate(-18 32 24)" />
      </svg>
    );
  }

  if (category === "pet_food") {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden>
        <rect x="15" y="28" width="50" height="38" rx="11" fill="#fb7185" stroke="#be123c" strokeWidth="3" />
        <ellipse cx="40" cy="28" rx="25" ry="8.5" fill="#fda4af" stroke="#be123c" strokeWidth="2.5" />
        <path d="M27 48 Q40 38 53 48 Q40 58 27 48 Z" fill="#fef08a" stroke="#b45309" strokeWidth="2.2" />
      </svg>
    );
  }

  if (category === "pet_bed") {
    return (
      <svg viewBox="0 0 80 80" className={className} aria-hidden>
        <ellipse cx="40" cy="53" rx="31" ry="19" fill="#38bdf8" stroke="#0369a1" strokeWidth="3" />
        <ellipse cx="40" cy="50" rx="22" ry="12" fill="#fde68a" stroke="#d97706" strokeWidth="2.4" />
        <circle cx="40" cy="50" r="4.5" fill="#f59e0b" />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 80 80" className={className} aria-hidden>
      <circle cx="40" cy="40" r="27" fill="#a855f7" stroke="#6b21a8" strokeWidth="3" />
      <circle cx="40" cy="40" r="16" fill="#e9d5ff" />
      <path d="M40 29 L43.5 36.5 L51 37.5 L45.5 43 L47 50.5 L40 46.5 L33 50.5 L34.5 43 L29 37.5 L36.5 36.5 Z" fill="#7e22ce" />
    </svg>
  );
}

export function PestBugIcon({ className = "h-9 w-9" }) {
  return (
    <svg viewBox="0 0 48 48" className={`${className} farm-buzz`} aria-hidden>
      <ellipse cx="16" cy="14" rx="8" ry="5.5" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.6" transform="rotate(-22 16 14)" />
      <ellipse cx="32" cy="14" rx="8" ry="5.5" fill="#e0f2fe" stroke="#38bdf8" strokeWidth="1.6" transform="rotate(22 32 14)" />
      <ellipse cx="24" cy="28" rx="13.5" ry="11.5" fill="#facc15" stroke="#854d0e" strokeWidth="2.4" />
      <path d="M12.5 25 H35.5 M13.5 31.5 H34.5" stroke="#1e293b" strokeWidth="3.4" />
      <circle cx="19" cy="21.5" r="2.3" fill="#1e293b" />
      <circle cx="29" cy="21.5" r="2.3" fill="#1e293b" />
      <circle cx="18.3" cy="20.7" r="0.8" fill="#ffffff" />
      <circle cx="28.3" cy="20.7" r="0.8" fill="#ffffff" />
    </svg>
  );
}
