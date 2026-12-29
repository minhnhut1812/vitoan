import { useState } from "react";
import { Check, Sparkles, X } from "../../components/ui/icons.jsx";
import { FarmItemArt, GoldCoinIcon } from "./FarmArtwork.jsx";
import { cn } from "../../lib/utils";

const INV_TABS = [
  { key: "crop", label: "Nông sản", categories: ["crop"] },
  { key: "seed", label: "Hạt giống", categories: ["seed"] },
  { key: "pot", label: "Kệ Chậu hoa", categories: ["pot"] },
  { key: "care", label: "Chăm sóc", categories: ["fertilizer", "pesticide"] },
  { key: "pet", label: "Đồ Pet", categories: ["pet_egg", "pet_food", "pet_bed", "pet_toy"] },
];

export default function FarmInventoryModal({
  catalogMap,
  inventory,
  plots,
  busy,
  statusMsg,
  onSelectSeed,
  onSelectTool,
  onEquipPot,
  onOpenShop,
  onClose,
}) {
  const [tab, setTab] = useState("crop");
  const [pickingPotCode, setPickingPotCode] = useState("");

  const activeTab = INV_TABS.find((t) => t.key === tab) || INV_TABS[0];
  const entries = (inventory || [])
    .filter((row) => activeTab.categories.includes(row.category) && row.quantity > 0)
    .map((row) => ({ ...row, item: catalogMap.get(row.itemCode) }))
    .filter((row) => row.item);

  const emptyPlots = (plots || []).filter((p) => p.status === "empty");

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5" onClick={onClose}>
      <div
        className="flex max-h-[88vh] w-full max-w-4xl flex-col overflow-hidden rounded-[2rem] border-4 border-amber-700/80 bg-[#fef7e6] shadow-[0_28px_70px_-15px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-3 bg-gradient-to-r from-amber-800 via-amber-700 to-amber-800 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 text-xl">🧺</span>
            <div>
              <h2 className="font-display text-2xl font-black leading-none">Kho Nông Trại &amp; Kệ Chậu</h2>
              <p className="mt-0.5 text-xs font-bold text-amber-100">Quản lý nông sản thu hoạch, hạt giống, chậu hoa và đồ thú cưng</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng kho"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/35"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Tabs + 1 trạng thái inline gọn */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50 px-5 py-2.5">
          <div className="flex flex-wrap gap-2">
            {INV_TABS.map((t) => {
              const count = (inventory || [])
                .filter((row) => t.categories.includes(row.category) && row.quantity > 0)
                .reduce((sum, r) => sum + r.quantity, 0);
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => {
                    setTab(t.key);
                    setPickingPotCode("");
                  }}
                  className={cn(
                    "rounded-full px-4 py-1.5 font-display text-sm font-black transition",
                    tab === t.key
                      ? "bg-amber-700 text-white shadow-[0_3px_0_0_#78350f]"
                      : "bg-white text-amber-950 ring-1 ring-amber-200 hover:bg-amber-100"
                  )}
                >
                  {t.label} {count > 0 ? `(${count})` : ""}
                </button>
              );
            })}
          </div>

          {statusMsg?.text && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black",
                statusMsg.type === "error" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"
              )}
            >
              {statusMsg.type !== "error" && <Check className="h-3.5 w-3.5" />}
              {statusMsg.text}
            </span>
          )}
        </div>

        {/* Nội dung */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {entries.length === 0 ? (
            <div className="rounded-3xl bg-white/80 py-14 text-center ring-1 ring-amber-200">
              <p className="font-display text-xl font-black text-amber-950">Chưa có vật phẩm nào trong mục này</p>
              <p className="mt-1 text-sm font-semibold text-amber-800/75">
                {tab === "crop"
                  ? "Hãy thu hoạch cây chín ở Sảnh Vườn để gom nông sản giao đơn hàng nhé!"
                  : "Ghé Cửa hàng dùng Điểm thưởng học tập để mua thêm nhé!"}
              </p>
              {tab !== "crop" && (
                <button
                  type="button"
                  onClick={() => {
                    onClose();
                    onOpenShop();
                  }}
                  className="mt-4 rounded-full bg-amber-500 px-6 py-2 font-display text-sm font-black text-white shadow hover:bg-amber-600"
                >
                  Mở Cửa hàng →
                </button>
              )}
            </div>
          ) : tab === "pot" ? (
            <div className="space-y-4">
              <div className="rounded-3xl bg-gradient-to-b from-[#8b5a2b] to-[#6b4226] p-5 shadow-inner">
                <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
                  {entries.map(({ itemCode, quantity, item }) => (
                    <div
                      key={itemCode}
                      className="flex flex-col items-center rounded-2xl bg-amber-950/35 p-3.5 text-center ring-1 ring-amber-300/30"
                    >
                      <div className="relative">
                        <FarmItemArt item={item} className="h-20 w-24 drop-shadow-lg" />
                        <span className="absolute -right-2 -top-1 rounded-full bg-amber-400 px-2 py-0.5 text-xs font-black text-amber-950 shadow">
                          x{quantity}
                        </span>
                      </div>
                      <p className="mt-2 font-display text-base font-black text-amber-50">{item.name}</p>
                      <p className="mt-0.5 text-[11px] font-bold text-amber-200">
                        {item.effects?.speedBonusPct > 0 ? `-${item.effects.speedBonusPct}% thời gian` : "Chậu cơ bản"}
                        {item.effects?.yieldBonus > 0 ? ` · +${item.effects.yieldBonus} nông sản` : ""}
                      </p>
                      <button
                        type="button"
                        disabled={busy || emptyPlots.length === 0}
                        onClick={() => setPickingPotCode(pickingPotCode === itemCode ? "" : itemCode)}
                        className="mt-2.5 w-full rounded-full bg-amber-400 px-3 py-1.5 text-xs font-black text-amber-950 shadow hover:bg-amber-300 disabled:opacity-50"
                      >
                        {emptyPlots.length === 0 ? "Cần ô vườn trống" : "Đặt vào ô vườn"}
                      </button>
                    </div>
                  ))}
                </div>
                <div className="mt-3 h-3 rounded-full bg-gradient-to-r from-amber-900 via-amber-700 to-amber-900 shadow" />
              </div>

              {pickingPotCode && emptyPlots.length > 0 && (
                <div className="rounded-2xl bg-white p-4 ring-2 ring-amber-400">
                  <p className="flex items-center gap-1.5 font-display text-base font-black text-amber-900">
                    <Sparkles className="h-4 w-4 text-amber-500" />
                    Chọn ô vườn trống để đặt {catalogMap.get(pickingPotCode)?.name} (chậu cũ sẽ tự trả về Kho):
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {emptyPlots.map((p) => (
                      <button
                        key={p.slotIndex}
                        type="button"
                        disabled={busy}
                        onClick={async () => {
                          await onEquipPot(p.slotIndex, pickingPotCode);
                          setPickingPotCode("");
                        }}
                        className="rounded-xl bg-amber-100 px-3.5 py-2 text-xs font-black text-amber-950 transition hover:bg-amber-500 hover:text-white"
                      >
                        Ô số {p.slotIndex + 1} ({catalogMap.get(p.potCode)?.name || "Chậu đất"})
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
              {entries.map(({ itemCode, quantity, item }) => (
                <article key={itemCode} className="flex items-center gap-3.5 rounded-3xl bg-white p-4 shadow-sm ring-1 ring-amber-200/80">
                  <div className="relative shrink-0">
                    <FarmItemArt item={item} className="h-16 w-16" />
                    <span className="absolute -bottom-1 -right-1 rounded-full bg-amber-500 px-2 py-0.5 text-xs font-black text-white shadow">
                      x{quantity}
                    </span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate font-display text-base font-black text-slate-800">{item.name}</h3>
                    <p className="mt-0.5 line-clamp-2 text-xs font-semibold text-slate-500">{item.description}</p>
                    {item.category === "crop" && (
                      <p className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-extrabold text-amber-800">
                        <GoldCoinIcon className="h-3.5 w-3.5" /> ~{item.sellGold} xu/quả khi giao đơn
                      </p>
                    )}
                    {item.category === "seed" && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectSeed(itemCode);
                          onClose();
                        }}
                        className="mt-2 rounded-full bg-emerald-500 px-3.5 py-1 text-xs font-black text-white hover:bg-emerald-600"
                      >
                        Chọn để gieo →
                      </button>
                    )}
                    {(item.category === "fertilizer" || item.category === "pesticide") && (
                      <button
                        type="button"
                        onClick={() => {
                          onSelectTool(item.category === "fertilizer" ? "fertilize" : "pesticide", itemCode);
                          onClose();
                        }}
                        className="mt-2 rounded-full bg-sky-500 px-3.5 py-1 text-xs font-black text-white hover:bg-sky-600"
                      >
                        Dùng ngoài vườn →
                      </button>
                    )}
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
