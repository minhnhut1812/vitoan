import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Gem, RefreshCw, Sparkles, Star, Trash2, Users, X } from "../../components/ui/icons.jsx";
import UserAvatar from "../../components/common/UserAvatar.jsx";
import { FarmItemArt, GoldCoinIcon } from "./FarmArtwork.jsx";
import { cn } from "../../lib/utils";

// Chân dung 4 nhân vật NPC dễ thương theo phong cách quầy chợ anh9
function NpcPortrait({ npcKey, className = "h-24 w-24" }) {
  if (npcKey === "teacher_lan") {
    return (
      <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="npc-skin-lan" cx="42%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#ffe7d1" />
            <stop offset="100%" stopColor="#f3b68c" />
          </radialGradient>
        </defs>
        {/* Mũ rộng vành hồng */}
        <ellipse cx="50" cy="30" rx="42" ry="15" fill="#ec4899" stroke="#9d174d" strokeWidth="2.5" />
        <path d="M22 30 Q50 5 78 30 Z" fill="#f472b6" stroke="#9d174d" strokeWidth="2.5" />
        <ellipse cx="50" cy="28" rx="22" ry="5" fill="#fbcfe8" opacity="0.7" />
        {/* Tóc nâu uốn nhẹ */}
        <path d="M22 36 Q18 60 28 72 L72 72 Q82 60 78 36 Z" fill="#7c2d12" />
        {/* Áo trắng + khăn choàng hồng */}
        <path d="M24 98 C24 76 76 76 76 98 Z" fill="#f8fafc" stroke="#cbd5e1" strokeWidth="2" />
        <path d="M32 74 Q50 86 68 74 L64 84 Q50 93 36 84 Z" fill="#db2777" />
        {/* Khuôn mặt */}
        <ellipse cx="50" cy="52" rx="22" ry="23" fill="url(#npc-skin-lan)" stroke="#b45309" strokeWidth="1.8" />
        <path d="M28 44 Q42 30 72 42 Q64 31 50 30 Q35 30 28 44 Z" fill="#7c2d12" />
        {/* Kính tím sành điệu */}
        <rect x="33" y="45" width="14" height="10" rx="4" fill="#ffffff" fillOpacity="0.65" stroke="#a21caf" strokeWidth="2.5" />
        <rect x="53" y="45" width="14" height="10" rx="4" fill="#ffffff" fillOpacity="0.65" stroke="#a21caf" strokeWidth="2.5" />
        <path d="M47 49 L53 49" stroke="#a21caf" strokeWidth="2.5" />
        <circle cx="40" cy="50" r="2.6" fill="#1e293b" />
        <circle cx="60" cy="50" r="2.6" fill="#1e293b" />
        <circle cx="41" cy="49" r="0.9" fill="#fff" />
        <circle cx="61" cy="49" r="0.9" fill="#fff" />
        {/* Má hồng & nụ cười hiền */}
        <ellipse cx="35" cy="59" rx="4" ry="2.2" fill="#fb7185" opacity="0.45" />
        <ellipse cx="65" cy="59" rx="4" ry="2.2" fill="#fb7185" opacity="0.45" />
        <path d="M42 63 Q50 70 58 63" fill="none" stroke="#9f1239" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (npcKey === "kid_bi") {
    return (
      <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="npc-skin-bi" cx="42%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#ffedd5" />
            <stop offset="100%" stopColor="#f5b88a" />
          </radialGradient>
        </defs>
        {/* Yếm xanh dương + áo nâu */}
        <path d="M26 98 C26 78 74 78 74 98 Z" fill="#78350f" />
        <rect x="36" y="79" width="28" height="19" rx="4" fill="#2563eb" stroke="#1e3a8a" strokeWidth="2" />
        <circle cx="41" cy="84" r="2" fill="#fde047" />
        <circle cx="59" cy="84" r="2" fill="#fde047" />
        {/* Tai */}
        <circle cx="26" cy="55" r="5" fill="#f5b88a" />
        <circle cx="74" cy="55" r="5" fill="#f5b88a" />
        {/* Khuôn mặt tròn */}
        <ellipse cx="50" cy="55" rx="22" ry="21" fill="url(#npc-skin-bi)" stroke="#b45309" strokeWidth="1.8" />
        {/* Tóc vuốt dựng nhí nhảnh */}
        <path d="M27 48 Q26 22 48 16 Q56 12 66 22 Q76 30 73 48 Q64 34 50 35 Q36 35 27 48 Z" fill="#292524" stroke="#0c0a09" strokeWidth="1.8" />
        <path d="M44 22 Q54 18 62 25" fill="none" stroke="#57534e" strokeWidth="2.5" strokeLinecap="round" />
        {/* Mắt to sáng */}
        <circle cx="41" cy="53" r="4.5" fill="#ffffff" />
        <circle cx="59" cy="53" r="4.5" fill="#ffffff" />
        <circle cx="41.5" cy="53.5" r="2.8" fill="#1d4ed8" />
        <circle cx="59.5" cy="53.5" r="2.8" fill="#1d4ed8" />
        <circle cx="42.5" cy="52" r="1.1" fill="#ffffff" />
        <circle cx="60.5" cy="52" r="1.1" fill="#ffffff" />
        <ellipse cx="34" cy="60" rx="3.8" ry="2" fill="#fb7185" opacity="0.45" />
        <ellipse cx="66" cy="60" rx="3.8" ry="2" fill="#fb7185" opacity="0.45" />
        <path d="M43 65 Q50 71 57 65" fill="none" stroke="#9a3412" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  if (npcKey === "mom_mai") {
    return (
      <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
        <defs>
          <radialGradient id="npc-skin-mai" cx="42%" cy="35%" r="65%">
            <stop offset="0%" stopColor="#ffedd5" />
            <stop offset="100%" stopColor="#f3b68c" />
          </radialGradient>
        </defs>
        {/* Tóc xoăn dài nâu đỏ */}
        <path d="M18 45 C14 20 86 20 82 45 C86 68 80 86 72 92 L28 92 C20 86 14 68 18 45 Z" fill="#9a3412" stroke="#431407" strokeWidth="2" />
        {/* Áo len xanh ngọc */}
        <path d="M24 98 C24 76 76 76 76 98 Z" fill="#14b8a6" stroke="#0f766e" strokeWidth="2" />
        <path d="M42 78 L50 86 L58 78" fill="#ffffff" />
        {/* Khuôn mặt */}
        <ellipse cx="50" cy="52" rx="20" ry="22" fill="url(#npc-skin-mai)" stroke="#b45309" strokeWidth="1.8" />
        {/* Tóc mái chéo */}
        <path d="M30 45 Q44 26 70 46 Q56 36 46 37 Q36 38 30 45 Z" fill="#9a3412" />
        {/* Mắt long lanh */}
        <circle cx="41" cy="52" r="3.4" fill="#292524" />
        <circle cx="59" cy="52" r="3.4" fill="#292524" />
        <circle cx="42.2" cy="50.8" r="1.2" fill="#ffffff" />
        <circle cx="60.2" cy="50.8" r="1.2" fill="#ffffff" />
        <ellipse cx="35" cy="59" rx="4" ry="2.2" fill="#fb7185" opacity="0.45" />
        <ellipse cx="65" cy="59" rx="4" ry="2.2" fill="#fb7185" opacity="0.45" />
        <path d="M43 64 Q50 70 57 64" fill="none" stroke="#be123c" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    );
  }

  // chef_nam: Chú Bếp Nam thân thiện
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden="true">
      <defs>
        <radialGradient id="npc-skin-nam" cx="42%" cy="35%" r="65%">
          <stop offset="0%" stopColor="#fde4cc" />
          <stop offset="100%" stopColor="#e6a374" />
        </radialGradient>
      </defs>
      {/* Mũ đầu bếp phồng trắng */}
      <path d="M28 32 C22 18 36 10 44 16 C48 8 56 8 60 16 C68 10 78 18 72 32 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2.2" />
      <rect x="30" y="28" width="40" height="9" rx="3" fill="#f1f5f9" stroke="#94a3b8" strokeWidth="1.8" />
      {/* Áo bếp trắng + khăn cổ đỏ */}
      <path d="M22 98 C22 76 78 76 78 98 Z" fill="#ffffff" stroke="#cbd5e1" strokeWidth="2" />
      <path d="M36 75 L50 86 L64 75 L58 88 L50 84 L42 88 Z" fill="#ef4444" />
      {/* Khuôn mặt */}
      <ellipse cx="50" cy="54" rx="22" ry="22" fill="url(#npc-skin-nam)" stroke="#9a3412" strokeWidth="1.8" />
      {/* Lông mày rậm & mắt vui */}
      <path d="M35 45 Q41 42 46 45" fill="none" stroke="#292524" strokeWidth="2.8" strokeLinecap="round" />
      <path d="M54 45 Q59 42 65 45" fill="none" stroke="#292524" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="41" cy="52" r="3" fill="#1e293b" />
      <circle cx="59" cy="52" r="3" fill="#1e293b" />
      <circle cx="42" cy="51" r="1" fill="#fff" />
      <circle cx="60" cy="51" r="1" fill="#fff" />
      {/* Ria mép & nụ cười */}
      <path d="M38 62 Q44 57 50 61 Q56 57 62 62 Q56 65 50 63 Q44 65 38 62 Z" fill="#292524" />
      <path d="M44 67 Q50 72 56 67" fill="none" stroke="#7f1d1d" strokeWidth="2.2" strokeLinecap="round" />
    </svg>
  );
}

const ORDER_TABS = [
  { key: "npc", label: "Khách NPC", emoji: "🛒" },
  { key: "friend", label: "Đơn Bạn bè", emoji: "🤝" },
  { key: "exchange", label: "Đổi Xu → Điểm học", emoji: "✨" },
];

export default function FarmOrdersModal({
  initialTab = "npc",
  ordersData,
  catalog,
  inventoryMap,
  goldCoins,
  userPoints,
  busy,
  statusMsg,
  onFulfill,
  onSkipNpc,
  onCreateFriendOrder,
  onCancelFriendOrder,
  onExchange,
  onClose,
}) {
  const [tab, setTab] = useState(initialTab);
  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const crops = useMemo(
    () => (catalog || []).filter((it) => it.category === "crop"),
    [catalog]
  );

  // Form đặt đơn mua từ bạn bè
  const [orderCropCode, setOrderCropCode] = useState(() => crops[0]?.code || "crop_radish");
  const [orderQty, setOrderQty] = useState(2);

  useEffect(() => {
    if (crops.length && !crops.some((c) => c.code === orderCropCode)) {
      setOrderCropCode(crops[0].code);
    }
  }, [crops, orderCropCode]);

  const selectedCrop = crops.find((c) => c.code === orderCropCode) || crops[0];
  const escrowGold = selectedCrop ? Math.max(5, Math.round((Number(selectedCrop.sellGold) || 6) * orderQty * 1.1)) : 10;

  // Form đổi 10 Xu vàng = 1 Điểm thưởng học tập
  const exchange = ordersData?.exchange || {
    goldCoins,
    userPoints,
    rateGoldPerPoint: 10,
    baseDailyLimit: 5,
    bonusPerStudy: 5,
    maxDailyLimit: 25,
    studySessionsToday: 0,
    dailyLimit: 5,
    convertedToday: 0,
    remainingToday: 5,
    maxConvertibleNow: Math.min(5, Math.floor((goldCoins || 0) / 10)),
  };
  const [convertPoints, setConvertPoints] = useState(1);

  useEffect(() => {
    const cap = Math.max(1, exchange.maxConvertibleNow || 1);
    setConvertPoints((prev) => Math.min(prev, cap));
  }, [exchange.maxConvertibleNow]);

  const npcOrders = ordersData?.npcOrders || [];
  const friendOrders = ordersData?.friendOrders || [];
  const myFriendOrders = ordersData?.myFriendOrders || [];

  const isOrderReady = (order) =>
    (order.items || []).every((it) => (inventoryMap.get(it.cropCode) || 0) >= it.quantity);

  const readyNpcCount = npcOrders.filter(isOrderReady).length;
  const readyFriendCount = friendOrders.filter(isOrderReady).length;

  const dailyPct = Math.min(100, Math.round(((exchange.convertedToday || 0) / Math.max(1, exchange.dailyLimit || 5)) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-[2rem] border-4 border-amber-400 bg-[#fffbeb] shadow-[0_28px_70px_-15px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header gỗ ấm kiểu Quầy Buôn bán mê say */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-amber-600 via-orange-500 to-amber-500 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/20 text-xl shadow-inner">📬</span>
            <div>
              <h2 className="font-display text-xl font-black leading-none sm:text-2xl">Quầy Đơn Hàng & Đổi Xu</h2>
              <p className="mt-0.5 text-xs font-bold text-amber-100">
                Giao nông sản nhận Xu vàng · 10 Xu vàng = 1 Điểm thưởng học tập
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-display text-sm font-black text-amber-800 shadow sm:text-base">
              <GoldCoinIcon className="h-5 w-5" /> {goldCoins} xu
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1.5 font-display text-sm font-black text-sky-700 shadow sm:text-base">
              <Gem className="h-4 w-4 text-sky-500" /> {userPoints} điểm
            </span>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng quầy đơn hàng"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/35"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tabs + 1 thanh trạng thái gọn nhẹ (không popup chồng chất) */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50/90 px-5 py-2.5">
          <div className="flex flex-wrap gap-2">
            {ORDER_TABS.map((t) => {
              const badge =
                t.key === "npc"
                  ? readyNpcCount
                  : t.key === "friend"
                  ? readyFriendCount
                  : exchange.maxConvertibleNow > 0
                  ? `+${exchange.maxConvertibleNow}`
                  : 0;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-display text-sm font-black transition",
                    tab === t.key
                      ? "bg-amber-500 text-white shadow-[0_3px_0_0_#b45309]"
                      : "bg-white text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100"
                  )}
                >
                  <span>{t.emoji}</span>
                  <span>{t.label}</span>
                  {badge ? (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none",
                        tab === t.key ? "bg-white text-emerald-700" : "bg-emerald-500 text-white"
                      )}
                    >
                      {badge}
                    </span>
                  ) : null}
                </button>
              );
            })}
          </div>

          {statusMsg?.text && (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-black transition",
                statusMsg.type === "error" ? "bg-rose-100 text-rose-700" : "bg-emerald-100 text-emerald-700"
              )}
            >
              {statusMsg.type === "error" ? "⚠️" : "✓"} {statusMsg.text}
            </span>
          )}
        </div>

        {/* Nội dung từng Tab */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {/* ================= TAB 1: KHÁCH HÀNG NPC (kiểu anh9) ================= */}
          {tab === "npc" && (
            <div>
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-amber-900/80 sm:text-sm">
                  4 vị khách thân quen đang chờ mua nông sản từ vườn của em. Giao đủ món để nhận <b>Xu vàng</b> & <b>EXP lên cấp</b>!
                </p>
                {readyNpcCount > 0 && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-100 px-3 py-1 text-xs font-black text-emerald-700">
                    <Check className="h-3.5 w-3.5" /> {readyNpcCount} đơn sẵn sàng giao ngay
                  </span>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {npcOrders.map((order) => {
                  const canDeliver = isOrderReady(order);
                  return (
                    <div
                      key={order.id}
                      className={cn(
                        "relative flex flex-col justify-between overflow-hidden rounded-3xl border-2 bg-gradient-to-b from-sky-50 via-amber-50/70 to-amber-100/90 shadow-md transition",
                        canDeliver ? "border-emerald-400 ring-2 ring-emerald-200" : "border-amber-200"
                      )}
                    >
                      {/* Bong bóng lời nói đặt món kiểu anh9 */}
                      <div className="p-3 pb-1">
                        <div className="relative rounded-2xl border-2 border-amber-200/90 bg-[#fffdf4] p-2.5 shadow-sm">
                          <div className="flex flex-wrap items-center justify-center gap-2">
                            {(order.items || []).map((it) => {
                              const owned = inventoryMap.get(it.cropCode) || 0;
                              const ok = owned >= it.quantity;
                              return (
                                <div
                                  key={it.cropCode}
                                  className="flex items-center gap-1 rounded-xl bg-amber-50/90 px-2 py-1 ring-1 ring-amber-200/70"
                                  title={it.name}
                                >
                                  <div className="relative">
                                    <FarmItemArt item={{ category: "crop", iconKey: it.iconKey }} className="h-9 w-9" />
                                    {ok && (
                                      <span className="absolute -bottom-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
                                        <Check className="h-3 w-3 stroke-[3]" />
                                      </span>
                                    )}
                                  </div>
                                  <div className="text-left leading-tight">
                                    <p className="max-w-[74px] truncate text-[11px] font-black text-slate-700">{it.name}</p>
                                    <p
                                      className={cn(
                                        "text-xs font-black tabular-nums",
                                        ok ? "text-emerald-600" : "text-amber-700"
                                      )}
                                    >
                                      {owned}/{it.quantity}
                                    </p>
                                  </div>
                                </div>
                              );
                            })}
                          </div>

                          {/* Thanh phần thưởng Xu + EXP */}
                          <div className="mt-2 flex items-center justify-center gap-3 rounded-xl bg-slate-700/85 px-2.5 py-1 text-xs font-black text-white shadow-inner">
                            <span className="inline-flex items-center gap-1 text-yellow-300">
                              <GoldCoinIcon className="h-4 w-4" /> +{order.rewardGold}
                            </span>
                            <span className="inline-flex items-center gap-1 text-sky-200">
                              <Star className="h-3.5 w-3.5 fill-yellow-300 text-yellow-300" /> +{order.rewardExp}
                            </span>
                          </div>

                          {/* Đuôi bong bóng */}
                          <span className="absolute -bottom-2 left-1/2 h-3.5 w-3.5 -translate-x-1/2 rotate-45 border-b-2 border-r-2 border-amber-200/90 bg-[#fffdf4]" />
                        </div>
                      </div>

                      {/* Nhân vật NPC đứng sau quầy gỗ */}
                      <div className="flex flex-col items-center pt-1">
                        <NpcPortrait npcKey={order.npc?.key} className="h-24 w-24 drop-shadow-md" />
                        <div className="w-full border-t-4 border-amber-600 bg-gradient-to-b from-amber-500 to-amber-700 px-3 py-2 text-center text-white shadow-inner">
                          <p className="font-display text-sm font-black leading-tight">{order.npc?.name || "Khách hàng"}</p>
                          <p className="truncate text-[10px] font-bold text-amber-100">{order.npc?.title}</p>
                        </div>
                      </div>

                      {/* Nút Giao hàng / Đổi khách */}
                      <div className="flex items-center gap-1.5 bg-amber-50/90 p-2.5">
                        <button
                          type="button"
                          disabled={busy || !canDeliver}
                          onClick={() => onFulfill(order.id)}
                          className={cn(
                            "flex-1 rounded-2xl py-2 font-display text-xs font-black transition sm:text-sm",
                            canDeliver
                              ? "bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-[0_3px_0_0_#065f46] hover:brightness-105 active:translate-y-0.5"
                              : "cursor-not-allowed bg-slate-200 text-slate-500"
                          )}
                        >
                          {canDeliver ? "✓ Giao hàng" : "Thiếu nông sản"}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onSkipNpc(order.id)}
                          title="Đổi sang vị khách khác"
                          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-2xl border border-amber-300 bg-white text-amber-800 transition hover:bg-amber-100 active:scale-95"
                        >
                          <RefreshCw className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* ================= TAB 2: ĐƠN HÀNG BẠN BÈ ================= */}
          {tab === "friend" && (
            <div className="space-y-5">
              {/* Form đăng đơn đặt mua từ bạn bè */}
              <div className="rounded-3xl border-2 border-amber-300 bg-gradient-to-r from-amber-50 to-orange-50 p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="font-display text-base font-black text-amber-950">
                      📝 Đăng đơn đặt mua nông sản từ Bạn bè
                    </h3>
                    <p className="text-xs font-bold text-amber-800/80">
                      Xu vàng ký quỹ sẽ trả cho bạn giao hàng giúp em · Hủy đơn hoặc quá 24h sẽ tự động hoàn 100% xu!
                    </p>
                  </div>
                  <span className="rounded-full bg-white px-3 py-1 text-xs font-black text-amber-900 ring-1 ring-amber-200">
                    Đang mở: {myFriendOrders.length}/3
                  </span>
                </div>

                <div className="mt-3 flex flex-wrap items-center gap-3">
                  <div className="flex min-w-[200px] flex-1 items-center gap-2 rounded-2xl border border-amber-300 bg-white px-3 py-2">
                    {selectedCrop && <FarmItemArt item={selectedCrop} className="h-8 w-8 shrink-0" />}
                    <select
                      value={orderCropCode}
                      onChange={(e) => setOrderCropCode(e.target.value)}
                      className="w-full bg-transparent text-sm font-black text-slate-800 outline-none"
                    >
                      {crops.map((c) => (
                        <option key={c.code} value={c.code}>
                          {c.name} (kho em: {inventoryMap.get(c.code) || 0})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="flex items-center gap-1 rounded-2xl border border-amber-300 bg-white px-2 py-1.5">
                    <button
                      type="button"
                      onClick={() => setOrderQty((q) => Math.max(1, q - 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-100 font-black text-amber-900 hover:bg-amber-200"
                    >
                      −
                    </button>
                    <span className="min-w-[2.5rem] text-center font-display text-sm font-black tabular-nums text-slate-800">
                      x{orderQty}
                    </span>
                    <button
                      type="button"
                      onClick={() => setOrderQty((q) => Math.min(20, q + 1))}
                      className="flex h-7 w-7 items-center justify-center rounded-xl bg-amber-100 font-black text-amber-900 hover:bg-amber-200"
                    >
                      +
                    </button>
                  </div>

                  <button
                    type="button"
                    disabled={busy || myFriendOrders.length >= 3 || goldCoins < escrowGold || !selectedCrop}
                    onClick={() => onCreateFriendOrder(orderCropCode, orderQty)}
                    className={cn(
                      "inline-flex items-center gap-1.5 rounded-2xl px-4 py-2.5 font-display text-sm font-black transition",
                      myFriendOrders.length < 3 && goldCoins >= escrowGold
                        ? "bg-gradient-to-b from-amber-400 to-orange-500 text-white shadow-[0_3px_0_0_#9a3412] hover:brightness-105 active:translate-y-0.5"
                        : "cursor-not-allowed bg-slate-200 text-slate-500"
                    )}
                  >
                    <span>Đăng đơn</span>
                    <span className="inline-flex items-center gap-0.5 rounded-full bg-black/15 px-2 py-0.5 text-xs">
                      <GoldCoinIcon className="h-3.5 w-3.5" /> {escrowGold}
                    </span>
                  </button>
                </div>
              </div>

              {/* Đơn của chính em đang chờ bạn giao */}
              {myFriendOrders.length > 0 && (
                <div>
                  <h4 className="mb-2 font-display text-sm font-black text-amber-950">
                    Đơn của em đang chờ bạn bè giao ({myFriendOrders.length})
                  </h4>
                  <div className="grid gap-2.5 sm:grid-cols-3">
                    {myFriendOrders.map((o) => (
                      <div
                        key={o.id}
                        className="flex items-center justify-between gap-2 rounded-2xl border border-amber-200 bg-white p-3 shadow-xs"
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {o.items?.[0] && (
                            <FarmItemArt
                              item={{ category: "crop", iconKey: o.items[0].iconKey }}
                              className="h-9 w-9 shrink-0"
                            />
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-xs font-black text-slate-800">
                              {o.items?.map((i) => `${i.quantity} ${i.name}`).join(", ")}
                            </p>
                            <p className="inline-flex items-center gap-1 text-[11px] font-bold text-amber-700">
                              <GoldCoinIcon className="h-3.5 w-3.5" /> Ký quỹ {o.rewardGold} xu
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onCancelFriendOrder(o.id)}
                          title="Hủy đơn và hoàn 100% xu vàng"
                          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-rose-50 px-2.5 py-1.5 text-xs font-black text-rose-600 transition hover:bg-rose-100"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Hủy
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Danh sách đơn của bạn bè đang cần mua */}
              <div>
                <div className="mb-2 flex items-center justify-between">
                  <h4 className="font-display text-sm font-black text-amber-950">
                    🤝 Đơn bạn bè đang cần mua ({friendOrders.length})
                  </h4>
                  <Link
                    to="/ban-be"
                    className="inline-flex items-center gap-1 text-xs font-black text-primary hover:underline"
                  >
                    <Users className="h-3.5 w-3.5" /> Kết thêm bạn bè
                  </Link>
                </div>

                {friendOrders.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-amber-200 bg-white/70 px-6 py-10 text-center">
                    <span className="text-4xl">🌾</span>
                    <p className="mt-2 font-display text-base font-black text-amber-950">
                      Hiện chưa có đơn đặt mua nào từ bạn bè!
                    </p>
                    <p className="mt-1 max-w-md text-xs font-bold text-slate-500">
                      Em có thể rủ bạn bè cùng lớp 1–5 kết bạn và đặt mua nông sản giúp nhau kiếm thêm Xu vàng & EXP.
                    </p>
                  </div>
                ) : (
                  <div className="grid gap-3 sm:grid-cols-2">
                    {friendOrders.map((order) => {
                      const canDeliver = isOrderReady(order);
                      return (
                        <div
                          key={order.id}
                          className={cn(
                            "flex flex-col justify-between gap-3 rounded-3xl border-2 bg-white p-3.5 shadow-sm",
                            canDeliver ? "border-emerald-400" : "border-amber-200"
                          )}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <UserAvatar user={order.buyer} size="h-10 w-10" decoSize="text-[10px]" />
                              <div className="min-w-0">
                                <p className="truncate font-display text-sm font-black text-slate-800">
                                  {order.buyer?.fullName || "Bạn học"}
                                </p>
                                {order.buyer?.gradeName && (
                                  <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-black text-sky-700">
                                    {order.buyer.gradeName}
                                  </span>
                                )}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 rounded-2xl bg-amber-50 px-2.5 py-1 text-xs font-black">
                              <span className="inline-flex items-center gap-1 text-amber-700">
                                <GoldCoinIcon className="h-4 w-4" /> +{order.rewardGold}
                              </span>
                              <span className="inline-flex items-center gap-0.5 text-sky-700">
                                <Star className="h-3.5 w-3.5 fill-amber-400 text-amber-500" /> +{order.rewardExp}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap gap-2">
                              {(order.items || []).map((it) => {
                                const owned = inventoryMap.get(it.cropCode) || 0;
                                const ok = owned >= it.quantity;
                                return (
                                  <div
                                    key={it.cropCode}
                                    className="flex items-center gap-1.5 rounded-xl bg-slate-50 px-2.5 py-1 ring-1 ring-slate-200"
                                  >
                                    <FarmItemArt item={{ category: "crop", iconKey: it.iconKey }} className="h-7 w-7" />
                                    <span className="text-xs font-black text-slate-700">{it.name}</span>
                                    <span
                                      className={cn(
                                        "text-xs font-black tabular-nums",
                                        ok ? "text-emerald-600" : "text-rose-500"
                                      )}
                                    >
                                      {owned}/{it.quantity}
                                    </span>
                                  </div>
                                );
                              })}
                            </div>

                            <button
                              type="button"
                              disabled={busy || !canDeliver}
                              onClick={() => onFulfill(order.id)}
                              className={cn(
                                "rounded-2xl px-4 py-2 font-display text-xs font-black transition",
                                canDeliver
                                  ? "bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-[0_3px_0_0_#065f46] hover:brightness-105"
                                  : "cursor-not-allowed bg-slate-200 text-slate-500"
                              )}
                            >
                              {canDeliver ? "Giao giúp bạn" : "Chưa đủ hàng"}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* ================= TAB 3: QUY ĐỔI 10 XU VÀNG = 1 ĐIỂM THƯỞNG HỌC TẬP ================= */}
          {tab === "exchange" && (
            <div className="mx-auto max-w-2xl space-y-4">
              {/* Banner tỷ giá */}
              <div className="flex flex-wrap items-center justify-center gap-4 rounded-3xl border-2 border-amber-300 bg-gradient-to-r from-amber-100 via-yellow-50 to-sky-100 p-5 text-center shadow-sm">
                <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 shadow">
                  <GoldCoinIcon className="h-8 w-8" />
                  <span className="font-display text-2xl font-black text-amber-700">10 Xu vàng</span>
                </div>
                <ArrowRight className="h-6 w-6 text-amber-700" />
                <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 shadow">
                  <Gem className="h-7 w-7 text-sky-500" />
                  <span className="font-display text-2xl font-black text-sky-700">1 Điểm thưởng</span>
                </div>
              </div>

              {/* Thanh hạn mức gắn việc học chống lạm phát */}
              <div className="rounded-3xl border-2 border-sky-200 bg-white p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-sky-500" />
                    <h3 className="font-display text-base font-black text-slate-800">
                      Hạn mức quy đổi hôm nay
                    </h3>
                  </div>
                  <span className="rounded-full bg-sky-50 px-3 py-1 font-display text-sm font-black text-sky-700">
                    {exchange.convertedToday}/{exchange.dailyLimit} điểm (còn {exchange.remainingToday})
                  </span>
                </div>

                <div className="mt-2.5 h-3.5 w-full overflow-hidden rounded-full bg-slate-100 p-0.5 ring-1 ring-slate-200">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-sky-400 to-emerald-500 transition-all duration-300"
                    style={{ width: `${dailyPct}%` }}
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-600">
                  <p>
                    Hôm nay em đã học <b className="text-emerald-600">{exchange.studySessionsToday} bài</b> · Mỗi bài luyện tập / kiểm tra mở thêm{" "}
                    <b className="text-sky-700">+{exchange.bonusPerStudy} điểm</b> hạn mức (tối đa {exchange.maxDailyLimit} điểm/ngày).
                  </p>
                  {exchange.dailyLimit < exchange.maxDailyLimit && (
                    <Link
                      to="/on-tap"
                      className="inline-flex shrink-0 items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-black text-white shadow hover:brightness-105"
                    >
                      Đi học mở thêm hạn mức →
                    </Link>
                  )}
                </div>
              </div>

              {/* Bộ chọn số điểm muốn quy đổi */}
              <div className="rounded-3xl border-2 border-amber-300 bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-display text-base font-black text-amber-950">Chọn số Điểm thưởng muốn đổi</p>
                    <p className="text-xs font-bold text-slate-500">
                      Em đang có <b>{goldCoins} xu vàng</b> · Có thể đổi tối đa ngay bây giờ:{" "}
                      <b className="text-emerald-600">{exchange.maxConvertibleNow} điểm</b>
                    </p>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {[1, 5, exchange.maxConvertibleNow]
                      .filter((v, i, arr) => v > 0 && arr.indexOf(v) === i)
                      .map((preset) => (
                        <button
                          key={preset}
                          type="button"
                          onClick={() => setConvertPoints(preset)}
                          className={cn(
                            "rounded-full px-3 py-1 text-xs font-black transition",
                            convertPoints === preset
                              ? "bg-amber-500 text-white shadow"
                              : "bg-amber-50 text-amber-900 hover:bg-amber-100"
                          )}
                        >
                          {preset === exchange.maxConvertibleNow && preset > 5 ? `Tối đa (${preset})` : `+${preset}đ`}
                        </button>
                      ))}
                  </div>
                </div>

                <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-amber-50/80 p-3.5">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setConvertPoints((p) => Math.max(1, p - 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-white font-display text-lg font-black text-amber-900 shadow-xs ring-1 ring-amber-200 hover:bg-amber-100"
                    >
                      −
                    </button>
                    <span className="min-w-[4.5rem] text-center font-display text-xl font-black tabular-nums text-sky-700">
                      +{convertPoints} điểm
                    </span>
                    <button
                      type="button"
                      onClick={() => setConvertPoints((p) => Math.min(Math.max(1, exchange.maxConvertibleNow), p + 1))}
                      className="flex h-9 w-9 items-center justify-center rounded-xl bg-white font-display text-lg font-black text-amber-900 shadow-xs ring-1 ring-amber-200 hover:bg-amber-100"
                    >
                      +
                    </button>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-1 text-sm font-black text-amber-800">
                      Trả <GoldCoinIcon className="h-5 w-5" /> {convertPoints * (exchange.rateGoldPerPoint || 10)} xu
                    </span>
                    <button
                      type="button"
                      disabled={busy || exchange.maxConvertibleNow < 1 || convertPoints > exchange.maxConvertibleNow}
                      onClick={() => onExchange(convertPoints)}
                      className={cn(
                        "rounded-2xl px-6 py-2.5 font-display text-sm font-black transition",
                        exchange.maxConvertibleNow >= 1 && convertPoints <= exchange.maxConvertibleNow
                          ? "bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-[0_4px_0_0_#065f46] hover:brightness-105 active:translate-y-0.5"
                          : "cursor-not-allowed bg-slate-200 text-slate-500"
                      )}
                    >
                      Đổi ngay ✨
                    </button>
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
