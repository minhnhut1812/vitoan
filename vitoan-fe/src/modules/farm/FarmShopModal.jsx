import { useState } from "react";
import { Link } from "react-router-dom";
import { Check, Gem, Lock, Sparkles, X } from "../../components/ui/icons.jsx";
import { FarmItemArt } from "./FarmArtwork.jsx";
import { cn } from "../../lib/utils";

const SHOP_TABS = [
  { key: "seed", label: "Hạt giống", categories: ["seed"] },
  { key: "pot", label: "Chậu hoa", categories: ["pot"] },
  { key: "care", label: "Chăm sóc", categories: ["fertilizer", "pesticide"] },
  { key: "pet", label: "Thú cưng", categories: ["pet_egg", "pet_food", "pet_bed", "pet_toy"] },
];

const RARITY_BADGE = {
  common: { label: "Thường", cls: "bg-slate-100 text-slate-600" },
  rare: { label: "Hiếm", cls: "bg-sky-100 text-sky-700" },
  epic: { label: "Sử thi", cls: "bg-violet-100 text-violet-700" },
  legendary: { label: "Huyền thoại", cls: "bg-amber-100 text-amber-800" },
};

export default function FarmShopModal({ initialTab = "seed", catalog, inventoryMap, profile, userPoints, busy, statusMsg, onBuy, onClose }) {
  const [tab, setTab] = useState(initialTab);
  const [qtyByCode, setQtyByCode] = useState({});

  const activeTab = SHOP_TABS.find((t) => t.key === tab) || SHOP_TABS[0];
  const items = (catalog || []).filter((it) => activeTab.categories.includes(it.category) && it.pricePoints > 0);

  function getQty(code) {
    return qtyByCode[code] || 1;
  }

  function stepQty(code, delta) {
    setQtyByCode((prev) => ({
      ...prev,
      [code]: Math.max(1, Math.min(20, (prev[code] || 1) + delta)),
    }));
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5" onClick={onClose}>
      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] border-4 border-amber-400 bg-[#fffbeb] shadow-[0_28px_70px_-15px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header gỗ/cam kiểu game anh5 */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-amber-600 via-orange-500 to-amber-500 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 text-xl shadow-inner">🏪</span>
            <div>
              <h2 className="font-display text-2xl font-black leading-none">Cửa hàng Nông trại</h2>
              <p className="mt-0.5 text-xs font-bold text-amber-100">Mua bằng Điểm thưởng học tập</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 font-display text-base font-black text-sky-700 shadow">
              <Gem className="h-4 w-4 text-sky-500" /> {userPoints} điểm
            </span>
            <Link
              to="/nhiem-vu"
              className="hidden rounded-full bg-emerald-500 px-3 py-1.5 text-xs font-black text-white shadow hover:bg-emerald-600 sm:inline-flex"
            >
              + Học kiếm điểm
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng cửa hàng"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/35"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tabs + 1 dòng trạng thái mua nhanh gọn (không bắn popup chồng chất) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50/90 px-5 py-2.5">
          <div className="flex flex-wrap gap-2">
            {SHOP_TABS.map((t) => (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={cn(
                  "rounded-full px-4 py-1.5 font-display text-sm font-black transition",
                  tab === t.key
                    ? "bg-amber-500 text-white shadow-[0_3px_0_0_#b45309]"
                    : "bg-white text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100"
                )}
              >
                {t.label}
              </button>
            ))}
          </div>

          {statusMsg?.text && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black transition",
                statusMsg.type === "error" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"
              )}
            >
              {statusMsg.type !== "error" && <Check className="h-3.5 w-3.5" />}
              {statusMsg.text}
            </span>
          )}
        </div>

        {/* Danh sách vật phẩm */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item) => {
              const locked = (profile?.level || 1) < item.unlockLevel;
              const owned = inventoryMap.get(item.code) || 0;
              const qty = getQty(item.code);
              const totalCost = item.pricePoints * qty;
              const canAfford = userPoints >= totalCost;
              const rarity = RARITY_BADGE[item.rarity] || RARITY_BADGE.common;

              return (
                <article
                  key={item.code}
                  className={cn(
                    "relative flex flex-col rounded-3xl border-2 bg-white p-4 shadow-sm transition",
                    locked ? "border-slate-200 bg-slate-50/90 opacity-85" : "border-amber-200 hover:-translate-y-0.5 hover:shadow-md"
                  )}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className={cn("rounded-full px-2.5 py-0.5 text-[11px] font-extrabold", rarity.cls)}>{rarity.label}</span>
                    {owned > 0 && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-extrabold text-emerald-700">
                        Đang có: {owned}
                      </span>
                    )}
                  </div>

                  <div className="my-2 flex justify-center">
                    <FarmItemArt item={item} className="h-20 w-20 drop-shadow-md" />
                  </div>

                  <h3 className="text-center font-display text-lg font-black text-slate-800">{item.name}</h3>
                  <p className="mt-1 min-h-[2.25rem] text-center text-xs font-semibold text-slate-500">{item.description}</p>

                  <div className="mt-2.5 flex flex-wrap justify-center gap-1.5 text-[11px] font-extrabold">
                    {item.category === "seed" && (
                      <>
                        <span className="rounded-full bg-sky-50 px-2 py-0.5 text-sky-700">⏱ {item.effects?.growMinutes} phút</span>
                        <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">🌾 x{item.effects?.yieldQty}</span>
                        <span className="rounded-full bg-amber-50 px-2 py-0.5 text-amber-700">⭐ +{item.effects?.expReward} EXP</span>
                      </>
                    )}
                    {item.category === "pot" && (
                      <>
                        {item.effects?.speedBonusPct > 0 && (
                          <span className="rounded-full bg-sky-50 px-2 py-0.5 text-sky-700">⚡ -{item.effects.speedBonusPct}% thời gian</span>
                        )}
                        {item.effects?.yieldBonus > 0 && (
                          <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">🌾 +{item.effects.yieldBonus} nông sản</span>
                        )}
                        {!item.effects?.speedBonusPct && !item.effects?.yieldBonus && (
                          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-600">Chậu tiêu chuẩn</span>
                        )}
                      </>
                    )}
                    {item.category === "fertilizer" && (
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700">⚡ Giảm {item.effects?.reduceMinutes} phút</span>
                    )}
                    {item.category === "pesticide" && (
                      <span className="rounded-full bg-sky-50 px-2 py-0.5 text-sky-700">🛡 Diệt sâu +10 EXP</span>
                    )}
                    {item.category === "pet_egg" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-violet-700">
                        <Sparkles className="h-3 w-3" /> Ấp nở ở GĐ4
                      </span>
                    )}
                  </div>

                  <div className="mt-auto pt-3">
                    {locked ? (
                      <div className="flex items-center justify-center gap-1.5 rounded-2xl bg-rose-50 py-2.5 text-sm font-black text-rose-600 ring-1 ring-rose-200">
                        <Lock className="h-4 w-4" /> Cần cấp {item.unlockLevel}
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <div className="flex items-center rounded-xl bg-slate-100 p-0.5">
                          <button
                            type="button"
                            onClick={() => stepQty(item.code, -1)}
                            className="flex h-8 w-7 items-center justify-center rounded-lg font-black text-slate-600 hover:bg-white"
                          >
                            −
                          </button>
                          <span className="w-7 text-center text-sm font-black text-slate-800">{qty}</span>
                          <button
                            type="button"
                            onClick={() => stepQty(item.code, 1)}
                            className="flex h-8 w-7 items-center justify-center rounded-lg font-black text-slate-600 hover:bg-white"
                          >
                            +
                          </button>
                        </div>
                        <button
                          type="button"
                          disabled={busy || !canAfford}
                          onClick={() => onBuy(item.code, qty)}
                          className={cn(
                            "flex flex-1 items-center justify-center gap-1.5 rounded-2xl py-2 font-display text-sm font-black transition",
                            canAfford
                              ? "bg-emerald-500 text-white shadow-[0_3px_0_0_#15803d] hover:bg-emerald-600 active:translate-y-0.5"
                              : "cursor-not-allowed bg-slate-200 text-slate-500"
                          )}
                        >
                          <Gem className="h-4 w-4" /> {totalCost} điểm
                        </button>
                      </div>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
