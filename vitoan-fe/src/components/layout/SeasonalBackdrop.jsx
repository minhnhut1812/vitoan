import { useEffect, useMemo, useState } from "react";
import { X } from "../ui/icons.jsx";
import { siteThemeService } from "../../api/services";
import { useSocket } from "../../context/SocketContext.jsx";

export const SEASON_VISUALS = {
  christmas: {
    label: "Giáng sinh (Noel)",
    bg: "linear-gradient(180deg, #cfe8ff 0%, #e4f1ff 38%, #f2ecff 72%, #fde7f3 100%)",
    orb1: "rgba(56, 189, 248, 0.28)",
    orb2: "rgba(244, 63, 94, 0.16)",
    orb3: "rgba(16, 185, 129, 0.18)",
    particles: ["❄", "❅", "✦", "❄", "✨"],
    motion: "fall",
    particleColor: "#ffffff",
    particleShadow: "0 2px 8px rgba(59,130,246,0.45)",
    hillFill1: "#dbeafe",
    hillFill2: "#bfdbfe",
    cornerEmoji: ["🎄", "🎅", "🎁"],
    badgeCls: "bg-gradient-to-r from-rose-500 to-emerald-600 text-white",
  },
  tet: {
    label: "Tết Nguyên Đán",
    bg: "linear-gradient(180deg, #fef0c7 0%, #ffedd5 42%, #ffe4e6 78%, #fef3c7 100%)",
    orb1: "rgba(245, 158, 11, 0.32)",
    orb2: "rgba(244, 63, 94, 0.22)",
    orb3: "rgba(251, 146, 60, 0.24)",
    particles: ["🌸", "🌼", "✨", "🧧", "🌸", "🌼"],
    motion: "fall",
    particleColor: "#f43f5e",
    particleShadow: "0 2px 6px rgba(245,158,11,0.35)",
    hillFill1: "#fde68a",
    hillFill2: "#fecdd3",
    cornerEmoji: ["🏮", "🧧", "🌸"],
    badgeCls: "bg-gradient-to-r from-red-500 to-amber-500 text-white",
  },
  spring: {
    label: "Mùa xuân tươi mới",
    bg: "linear-gradient(180deg, #d8f3ff 0%, #e7f9ef 48%, #fce7f3 100%)",
    orb1: "rgba(52, 211, 153, 0.25)",
    orb2: "rgba(244, 114, 182, 0.22)",
    orb3: "rgba(56, 189, 248, 0.22)",
    particles: ["🌸", "🍃", "🌼", "✨"],
    motion: "fall",
    particleColor: "#ec4899",
    particleShadow: "0 2px 6px rgba(236,72,153,0.25)",
    hillFill1: "#bbf7d0",
    hillFill2: "#dcfce7",
    cornerEmoji: ["🌷", "🦋", "🌱"],
    badgeCls: "bg-gradient-to-r from-emerald-500 to-pink-500 text-white",
  },
  summer: {
    label: "Mùa hè năng động",
    bg: "linear-gradient(180deg, #bae6fd 0%, #e0f7ff 46%, #fef9c3 100%)",
    orb1: "rgba(250, 204, 21, 0.32)",
    orb2: "rgba(6, 182, 212, 0.24)",
    orb3: "rgba(59, 130, 246, 0.2)",
    particles: ["🫧", "✨", "⭐", "🫧"],
    motion: "float",
    particleColor: "#0284c7",
    particleShadow: "0 2px 8px rgba(14,165,233,0.35)",
    hillFill1: "#bae6fd",
    hillFill2: "#fde68a",
    cornerEmoji: ["☀️", "🌈", "⛱️"],
    badgeCls: "bg-gradient-to-r from-sky-500 to-amber-500 text-white",
  },
  mid_autumn: {
    label: "Tết Trung thu",
    bg: "linear-gradient(180deg, #dbe4ff 0%, #ede9fe 48%, #fef3c7 100%)",
    orb1: "rgba(251, 191, 36, 0.36)",
    orb2: "rgba(139, 92, 246, 0.24)",
    orb3: "rgba(244, 114, 182, 0.18)",
    particles: ["⭐", "✨", "🏮", "✦"],
    motion: "float",
    particleColor: "#f59e0b",
    particleShadow: "0 2px 8px rgba(245,158,11,0.45)",
    hillFill1: "#ddd6fe",
    hillFill2: "#fde68a",
    cornerEmoji: ["🌕", "🏮", "🐇"],
    badgeCls: "bg-gradient-to-r from-indigo-500 to-amber-500 text-white",
  },
  autumn: {
    label: "Mùa thu & 20/11",
    bg: "linear-gradient(180deg, #ffedd5 0%, #fef3c7 48%, #fce7f3 100%)",
    orb1: "rgba(251, 146, 60, 0.3)",
    orb2: "rgba(245, 158, 11, 0.24)",
    orb3: "rgba(244, 63, 94, 0.16)",
    particles: ["🍁", "🍂", "✨", "🍂"],
    motion: "fall",
    particleColor: "#ea580c",
    particleShadow: "0 2px 6px rgba(234,88,12,0.3)",
    hillFill1: "#fed7aa",
    hillFill2: "#fde68a",
    cornerEmoji: ["🍁", "📚", "🌻"],
    badgeCls: "bg-gradient-to-r from-orange-500 to-amber-500 text-white",
  },
  default: {
    label: "ViToan Sống động",
    bg: "linear-gradient(180deg, #d6e9ff 0%, #e9e4ff 48%, #fce8f6 100%)",
    orb1: "rgba(59, 130, 246, 0.24)",
    orb2: "rgba(168, 85, 247, 0.2)",
    orb3: "rgba(236, 72, 153, 0.18)",
    particles: ["✨", "⭐", "✦"],
    motion: "float",
    particleColor: "#6366f1",
    particleShadow: "0 2px 8px rgba(99,102,241,0.35)",
    hillFill1: "#dbeafe",
    hillFill2: "#e9d5ff",
    cornerEmoji: ["☁️", "⭐", "🎈"],
    badgeCls: "bg-gradient-to-r from-primary to-violet-500 text-white",
  },
};

const COUNT_BY_INTENSITY = { light: 10, medium: 18, vivid: 28 };

// Sinh danh sách hạt ổn định theo seed (không nhấp nháy khi re-render).
function buildParticles(count, symbols) {
  return Array.from({ length: count }, (_, i) => {
    const left = ((i * 37 + 11) % 96) + 2;
    const size = 13 + ((i * 19) % 14);
    const dur = 10 + ((i * 7) % 10);
    const delay = -((i * 1.7) % 14);
    const drift = ((i % 2 === 0 ? 1 : -1) * (18 + ((i * 13) % 45)));
    const rot = (i % 2 === 0 ? 1 : -1) * (180 + ((i * 41) % 220));
    const opacity = 0.45 + ((i * 11) % 40) / 100;
    return {
      id: i,
      symbol: symbols[i % symbols.length],
      style: {
        left: `${left}%`,
        fontSize: `${size}px`,
        "--p-dur": `${dur}s`,
        "--p-delay": `${delay}s`,
        "--p-drift": `${drift}px`,
        "--p-rot": `${rot}deg`,
        "--p-opacity": opacity,
      },
    };
  });
}

/**
 * Nền sinh động theo mùa / lễ hội (Noel, Tết, Trung thu, Xuân/Hạ/Thu, Mặc định)
 * tự động đồng bộ từ cấu hình Admin và cập nhật realtime qua Socket.IO.
 */
export default function SeasonalBackdrop({ hideBanner = false }) {
  const { subscribe } = useSocket();
  const [config, setConfig] = useState({
    activeTheme: "default",
    intensity: "medium",
    effectsEnabled: true,
    bannerText: "",
  });
  const [bannerClosed, setBannerClosed] = useState(false);

  useEffect(() => {
    let mounted = true;
    siteThemeService
      .get()
      .then((res) => {
        if (mounted && res.data) setConfig(res.data);
      })
      .catch(() => {});
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    return subscribe("site:theme_update", (next) => {
      if (next) {
        setConfig(next);
        setBannerClosed(false);
      }
    });
  }, [subscribe]);

  const visual = SEASON_VISUALS[config.activeTheme] || SEASON_VISUALS.default;
  const count = COUNT_BY_INTENSITY[config.intensity] || COUNT_BY_INTENSITY.medium;

  const particles = useMemo(
    () => (config.effectsEnabled ? buildParticles(count, visual.particles) : []),
    [config.effectsEnabled, count, visual.particles]
  );

  return (
    <>
      <div
        aria-hidden
        className="pointer-events-none fixed inset-0 z-0 overflow-hidden transition-colors duration-700"
        style={{ background: visual.bg }}
      >
        {/* Các vầng sáng pastel tạo chiều sâu sinh động */}
        <div
          className="absolute -left-24 -top-24 h-96 w-96 rounded-full blur-3xl"
          style={{ background: visual.orb1 }}
        />
        <div
          className="absolute -right-24 top-1/4 h-[28rem] w-[28rem] rounded-full blur-3xl"
          style={{ background: visual.orb2 }}
        />
        <div
          className="absolute bottom-0 left-1/3 h-80 w-96 rounded-full blur-3xl"
          style={{ background: visual.orb3 }}
        />

        {/* Dải trang trí trên góc cho Noel / Tết / Trung thu */}
        {config.effectsEnabled && (config.activeTheme === "tet" || config.activeTheme === "mid_autumn") && (
          <>
            <div className="season-sway absolute left-5 top-16 hidden text-4xl opacity-75 drop-shadow-md xl:block">
              {visual.cornerEmoji[0]}
            </div>
            <div
              className="season-sway absolute right-20 top-16 hidden text-4xl opacity-75 drop-shadow-md xl:block"
              style={{ animationDelay: "-1.6s" }}
            >
              {visual.cornerEmoji[1]}
            </div>
          </>
        )}

        {config.effectsEnabled && config.activeTheme === "christmas" && (
          <div className="absolute inset-x-0 top-14 hidden justify-around opacity-55 lg:flex">
            {["🔴", "🟡", "🟢", "🔵", "🟡", "🔴", "🟢", "🔵"].map((dot, idx) => (
              <span key={idx} className="text-xs drop-shadow">
                {dot}
              </span>
            ))}
          </div>
        )}

        {/* Hạt rơi / bay theo mùa */}
        {particles.map((p) => (
          <span
            key={`${config.activeTheme}-${p.id}`}
            className={visual.motion === "float" ? "season-float absolute select-none" : "season-fall absolute select-none"}
            style={{
              ...p.style,
              color: visual.particleColor,
              textShadow: visual.particleShadow,
            }}
          >
            {p.symbol}
          </span>
        ))}

        {/* Đường đồi / nền chân trang mềm mại ở đáy màn hình */}
        <svg
          viewBox="0 0 1440 180"
          preserveAspectRatio="none"
          className="absolute inset-x-0 bottom-0 h-28 w-full opacity-75 sm:h-36"
        >
          <path
            d="M0,120 C240,55 480,155 760,95 C1040,35 1260,125 1440,80 L1440,180 L0,180 Z"
            fill={visual.hillFill1}
          />
          <path
            d="M0,145 C320,95 620,175 960,120 C1200,85 1340,145 1440,125 L1440,180 L0,180 Z"
            fill={visual.hillFill2}
          />
        </svg>

        {/* Biểu tượng trang trí nhẹ 2 góc dưới cùng */}
        {config.effectsEnabled && (
          <>
            <span className="absolute bottom-3 left-5 hidden text-3xl opacity-65 drop-shadow sm:block">
              {visual.cornerEmoji[0]}
            </span>
            <span className="absolute bottom-3 right-20 hidden text-3xl opacity-65 drop-shadow sm:block">
              {visual.cornerEmoji[2]}
            </span>
          </>
        )}
      </div>

      {/* Lời chúc lễ hội nhỏ gọn ở góc trái dưới (nếu Admin có cài đặt) */}
      {!hideBanner && config.bannerText && !bannerClosed && (
        <div
          className={`fixed bottom-4 left-4 z-30 hidden max-w-xs items-center gap-2 rounded-full px-4 py-2 text-xs font-extrabold shadow-lg ring-2 ring-white/80 sm:inline-flex ${visual.badgeCls}`}
        >
          <span>{visual.cornerEmoji[0]}</span>
          <span className="line-clamp-1">{config.bannerText}</span>
          <button
            type="button"
            onClick={() => setBannerClosed(true)}
            aria-label="Ẩn lời chúc"
            className="ml-1 rounded-full p-0.5 hover:bg-white/20"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </>
  );
}
