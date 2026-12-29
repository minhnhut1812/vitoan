import { useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { ArrowRight, Check, Gift, Lock, Sparkles, Star, X } from "../../components/ui/icons.jsx";
import { FarmItemArt, GoldCoinIcon } from "./FarmArtwork.jsx";
import { cn } from "../../lib/utils";

const QUEST_TABS = [
  { key: "daily", label: "Nhiệm vụ mỗi ngày", emoji: "☀️" },
  { key: "journey30", label: "Hành trình 30 Ngày học", emoji: "🗓️" },
];

export default function FarmQuestsModal({
  questsData,
  busy,
  statusMsg,
  onClaimDaily,
  onClaimJourneyDay,
  onStartNextCycle,
  onApplyStudyBoost,
  onClose,
}) {
  const [tab, setTab] = useState("daily");
  const [selectedDay, setSelectedDay] = useState(null);

  const dailyQuests = questsData?.dailyQuests || [];
  const dailyBonus = questsData?.dailyBonus || null;
  const journey = questsData?.journey30 || {
    cycleNumber: 1,
    completedDays: 0,
    totalDays: 30,
    claimedCount: 0,
    todayStudied: false,
    canStartNextCycle: false,
    days: [],
  };

  // Mặc định chọn ngày gần nhất có thể nhận, hoặc ngày kế tiếp đang phấn đấu
  const highlightedDay = useMemo(() => {
    const days = journey.days || [];
    if (selectedDay) {
      return days.find((d) => d.day === selectedDay) || days[0] || null;
    }
    return (
      days.find((d) => d.canClaim) ||
      days.find((d) => !d.unlocked) ||
      days[days.length - 1] ||
      null
    );
  }, [journey.days, selectedDay]);

  const journeyPct = Math.min(100, Math.round(((journey.completedDays || 0) / 30) * 100));

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-[2rem] border-4 border-amber-400 bg-[#fffbeb] shadow-[0_28px_70px_-15px_rgba(0,0,0,0.65)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header rực rỡ kiểu Nhiệm vụ mỗi ngày (anh10) */}
        <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-orange-500 via-amber-500 to-yellow-500 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/25 text-xl shadow-inner">📅</span>
            <div>
              <h2 className="font-display text-xl font-black leading-none drop-shadow-xs sm:text-2xl">
                Nhiệm vụ Nông trại & Hành trình 30 Ngày
              </h2>
              <p className="mt-0.5 text-xs font-bold text-amber-50">
                Học bài đều đặn mỗi ngày để nhận Hạt giống, Chậu hoa hiếm, Trứng & Đồ dùng Thú cưng!
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              to="/on-tap"
              className="hidden items-center gap-1 rounded-full bg-white px-3.5 py-1.5 font-display text-xs font-black text-orange-600 shadow transition hover:bg-orange-50 sm:inline-flex"
            >
              📚 Vào học ngay <ArrowRight className="h-3.5 w-3.5" />
            </Link>
            <button
              type="button"
              onClick={onClose}
              aria-label="Đóng bảng nhiệm vụ"
              className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white transition hover:bg-white/35"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Tabs + 1 dòng trạng thái duy nhất */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200 bg-amber-50/90 px-5 py-2.5">
          <div className="flex flex-wrap gap-2">
            {QUEST_TABS.map((t) => {
              const badge = t.key === "daily" ? questsData?.claimableDaily || 0 : questsData?.claimableJourney || 0;
              return (
                <button
                  key={t.key}
                  type="button"
                  onClick={() => setTab(t.key)}
                  className={cn(
                    "inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 font-display text-sm font-black transition",
                    tab === t.key
                      ? "bg-orange-500 text-white shadow-[0_3px_0_0_#9a3412]"
                      : "bg-white text-amber-900 ring-1 ring-amber-200 hover:bg-amber-100"
                  )}
                >
                  <span>{t.emoji}</span>
                  <span>{t.label}</span>
                  {badge > 0 && (
                    <span
                      className={cn(
                        "rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none",
                        tab === t.key ? "bg-white text-emerald-700" : "bg-emerald-500 text-white"
                      )}
                    >
                      {badge}
                    </span>
                  )}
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
              {statusMsg.type === "error" ? "⚠️" : "🎁"} {statusMsg.text}
            </span>
          )}
        </div>

        {/* Nội dung 2 Tab */}
        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {/* ================= TAB 1: NHIỆM VỤ MỖI NGÀY (kiểu anh10) ================= */}
          {tab === "daily" && (
            <div className="mx-auto max-w-3xl space-y-3.5">
              {/* Thẻ Trợ lực Học tập (Nước tưới Tri thức): làm bài học thật → rút ngắn thời gian cây lớn & chăm toàn bộ Pet */}
              {questsData?.studyBoost && (
                <div className="rounded-3xl border-2 border-violet-300 bg-gradient-to-r from-violet-100 via-fuchsia-50 to-sky-100 p-4 shadow-sm">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded-full bg-violet-600 px-2.5 py-0.5 font-display text-xs font-black text-white">
                          ⚡ Trợ lực Học tập
                        </span>
                        <h3 className="font-display text-base font-black text-violet-950">
                          Đang có {questsData.studyBoost.available} lượt (đã kiếm {questsData.studyBoost.earnedToday} lượt hôm nay)
                        </h3>
                      </div>
                      <p className="mt-0.5 text-xs font-bold text-violet-900/80">
                        Mỗi bài Luyện tập / Kiểm tra hoàn thành hôm nay tặng 1 lượt <b>tăng tốc toàn bộ cây lớn nhanh hơn 25% (≥3p)</b> hoặc <b>chăm cả đàn Pet (+25% & ủ trứng)</b>!
                      </p>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-2">
                    {questsData.studyBoost.available > 0 ? (
                      <>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onApplyStudyBoost?.("garden")}
                          className="rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-2 font-display text-xs font-black text-white shadow-[0_3px_0_0_#065f46] hover:brightness-105 sm:text-sm"
                        >
                          🌱 Tăng tốc toàn bộ vườn (-25% / ≥3p)
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => onApplyStudyBoost?.("pet")}
                          className="rounded-2xl bg-gradient-to-b from-violet-500 to-fuchsia-600 px-4 py-2 font-display text-xs font-black text-white shadow-[0_3px_0_0_#701a75] hover:brightness-105 sm:text-sm"
                        >
                          🐾 Chăm toàn bộ Pet (+25% & ủ trứng)
                        </button>
                      </>
                    ) : (
                      <Link
                        to="/on-tap"
                        className="inline-flex items-center gap-1 rounded-2xl bg-violet-600 px-4 py-2 font-display text-xs font-black text-white shadow hover:bg-violet-700"
                      >
                        📚 Làm 1 bài học ngay để nhận lượt Trợ lực →
                      </Link>
                    )}
                  </div>
                </div>
              )}

              {/* Danh sách 5 thanh nhiệm vụ vàng tươi kiểu anh10 */}
              <div className="space-y-2.5">
                {dailyQuests.map((q) => {
                  const pct = Math.min(100, Math.round((q.progress / Math.max(1, q.target)) * 100));
                  return (
                    <div
                      key={q.code}
                      className={cn(
                        "relative overflow-hidden rounded-3xl border-2 px-4 py-3 shadow-sm transition",
                        q.claimed
                          ? "border-emerald-200 bg-emerald-50/70"
                          : q.canClaim
                          ? "border-amber-400 bg-gradient-to-r from-yellow-200 via-amber-200 to-yellow-300 shadow-[0_4px_0_0_#d97706]"
                          : "border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50"
                      )}
                    >
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex min-w-0 flex-1 items-center gap-3">
                          <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/90 shadow-inner ring-2 ring-amber-300/70">
                            <FarmItemArt
                              item={{ category: q.rewards?.items?.[0]?.category || "seed", iconKey: q.iconKey }}
                              className="h-10 w-10"
                            />
                            {q.completed && (
                              <span className="absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white shadow">
                                <Check className="h-3.5 w-3.5 stroke-[3]" />
                              </span>
                            )}
                          </div>

                          <div className="min-w-0 flex-1">
                            <div className="flex flex-wrap items-center gap-2">
                              <span
                                className={cn(
                                  "rounded-full px-2 py-0.5 font-display text-xs font-black tabular-nums",
                                  q.completed ? "bg-emerald-600 text-white" : "bg-amber-900/10 text-amber-950"
                                )}
                              >
                                {q.progress}/{q.target}
                              </span>
                              <h3 className="font-display text-sm font-black text-amber-950 sm:text-base">{q.title}</h3>
                            </div>
                            <p className="mt-0.5 text-xs font-bold text-amber-900/75">{q.subtitle}</p>

                            {/* Dãy quà nhỏ của nhiệm vụ */}
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              {(q.rewards?.items || []).map((it) => (
                                <span
                                  key={it.code}
                                  className="inline-flex items-center gap-1 rounded-full bg-white/85 px-2 py-0.5 text-[11px] font-black text-slate-700 ring-1 ring-amber-200"
                                >
                                  <FarmItemArt item={it} className="h-4 w-4" />
                                  {it.name} x{it.qty}
                                </span>
                              ))}
                              {q.rewards?.gold > 0 && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-white/85 px-2 py-0.5 text-[11px] font-black text-amber-800 ring-1 ring-amber-200">
                                  <GoldCoinIcon className="h-3.5 w-3.5" /> +{q.rewards.gold}
                                </span>
                              )}
                              {q.rewards?.exp > 0 && (
                                <span className="inline-flex items-center gap-0.5 rounded-full bg-white/85 px-2 py-0.5 text-[11px] font-black text-sky-700 ring-1 ring-sky-200">
                                  <Star className="h-3 w-3 fill-yellow-400 text-amber-500" /> +{q.rewards.exp}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="shrink-0">
                          {q.claimed ? (
                            <span className="inline-flex items-center gap-1 rounded-2xl bg-emerald-600/15 px-3.5 py-2 font-display text-xs font-black text-emerald-700">
                              <Check className="h-4 w-4" /> Đã nhận
                            </span>
                          ) : q.canClaim ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => onClaimDaily(q.code)}
                              className="rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-5 py-2.5 font-display text-sm font-black text-white shadow-[0_4px_0_0_#065f46] transition hover:brightness-105 active:translate-y-0.5"
                            >
                              Nhận thưởng
                            </button>
                          ) : q.ctaLink ? (
                            <Link
                              to={q.ctaLink}
                              className="inline-flex items-center gap-1 rounded-2xl bg-gradient-to-b from-sky-400 to-blue-600 px-4 py-2 font-display text-xs font-black text-white shadow-[0_3px_0_0_#1e3a8a] transition hover:brightness-105"
                            >
                              {q.ctaLabel}
                            </Link>
                          ) : (
                            <div className="flex flex-col items-end gap-1">
                              <span className="text-xs font-black text-amber-900/70">{pct}%</span>
                              <div className="h-2 w-20 overflow-hidden rounded-full bg-amber-900/15">
                                <div className="h-full rounded-full bg-amber-500" style={{ width: `${pct}%` }} />
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Khung Rương Thưởng Đặc Biệt Trong Ngày (thiết kế hộp tối sang trọng giống anh10) */}
              {dailyBonus && (
                <div className="rounded-3xl border-4 border-slate-200 bg-gradient-to-b from-slate-800 via-slate-900 to-indigo-950 p-4 text-white shadow-xl sm:p-5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Gift className="h-6 w-6 text-amber-300" />
                      <div>
                        <h3 className="font-display text-base font-black text-amber-200 sm:text-lg">{dailyBonus.title}</h3>
                        <p className="text-xs font-bold text-slate-300">{dailyBonus.subtitle}</p>
                      </div>
                    </div>
                    <span className="rounded-full bg-white/15 px-3 py-1 font-display text-sm font-black text-yellow-300">
                      {dailyBonus.progress}/{dailyBonus.target} nhiệm vụ
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-2xl bg-white/10 p-3.5">
                    <div className="flex flex-wrap items-center gap-3">
                      <div className="flex items-center gap-1.5 rounded-2xl bg-slate-950/60 px-3 py-2 ring-1 ring-white/15">
                        <GoldCoinIcon className="h-6 w-6" />
                        <span className="font-display text-sm font-black text-yellow-300">+{dailyBonus.rewards.gold} xu</span>
                      </div>
                      <div className="flex items-center gap-1.5 rounded-2xl bg-slate-950/60 px-3 py-2 ring-1 ring-white/15">
                        <Star className="h-5 w-5 fill-sky-300 text-sky-300" />
                        <span className="font-display text-sm font-black text-sky-200">+{dailyBonus.rewards.exp} EXP</span>
                      </div>
                      {(dailyBonus.rewards.items || []).map((it) => (
                        <div
                          key={it.code}
                          className="flex items-center gap-1.5 rounded-2xl bg-slate-950/60 px-3 py-1.5 ring-1 ring-amber-300/40"
                        >
                          <FarmItemArt item={it} className="h-7 w-7" />
                          <span className="text-xs font-black text-amber-100">
                            {it.name} x{it.qty}
                          </span>
                        </div>
                      ))}
                    </div>

                    {dailyBonus.claimed ? (
                      <span className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-500/20 px-4 py-2 font-display text-sm font-black text-emerald-300">
                        <Check className="h-4 w-4" /> Đã mở rương hôm nay
                      </span>
                    ) : (
                      <button
                        type="button"
                        disabled={busy || !dailyBonus.canClaim}
                        onClick={() => onClaimDaily(dailyBonus.code)}
                        className={cn(
                          "rounded-2xl px-6 py-2.5 font-display text-sm font-black transition",
                          dailyBonus.canClaim
                            ? "bg-gradient-to-b from-emerald-400 to-emerald-600 text-white shadow-[0_4px_0_0_#065f46] hover:brightness-105 active:translate-y-0.5"
                            : "cursor-not-allowed bg-white/15 text-slate-400"
                        )}
                      >
                        {dailyBonus.canClaim ? "Nhận thưởng 🎁" : `Cần thêm ${dailyBonus.target - dailyBonus.progress} NV`}
                      </button>
                    )}
                  </div>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-slate-300">
                    <span>Mẹo: Em còn có thêm hệ thống Nhiệm vụ Học tập ViToan để kiếm nhiều Điểm thưởng hơn!</span>
                    <Link to="/nhiem-vu" className="font-black text-amber-300 hover:underline">
                      Xem Nhiệm vụ Học tập →
                    </Link>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* ================= TAB 2: CHUỖI NHIỆM VỤ HỌC TẬP 30 NGÀY ================= */}
          {tab === "journey30" && (
            <div className="space-y-4">
              {/* Thanh tiến độ tổng 30 ngày */}
              <div className="rounded-3xl border-2 border-amber-300 bg-gradient-to-r from-amber-100 via-yellow-50 to-emerald-50 p-4 shadow-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="rounded-full bg-amber-500 px-2.5 py-0.5 font-display text-xs font-black text-white">
                        Chu kỳ #{journey.cycleNumber}
                      </span>
                      <h3 className="font-display text-lg font-black text-amber-950">
                        Đã hoàn thành {journey.completedDays}/30 ngày học bài
                      </h3>
                    </div>
                    <p className="mt-0.5 text-xs font-bold text-amber-900/80">
                      Mỗi ngày làm ít nhất 1 bài Luyện tập, Kiểm tra hoặc 3 câu Ôn câu sai đúng sẽ mở khóa thêm 1 mốc quà Nông trại!
                    </p>
                  </div>

                  {journey.canStartNextCycle ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={onStartNextCycle}
                      className="rounded-2xl bg-gradient-to-b from-violet-500 to-indigo-600 px-4 py-2 font-display text-sm font-black text-white shadow-[0_4px_0_0_#3730a3] hover:brightness-105"
                    >
                      🎉 Mở Chu kỳ 30 Ngày mới!
                    </button>
                  ) : journey.todayStudied ? (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 px-3.5 py-1.5 text-xs font-black text-emerald-700 ring-1 ring-emerald-300">
                      <Check className="h-4 w-4" /> Hôm nay em đã điểm danh học bài!
                    </span>
                  ) : (
                    <Link
                      to="/on-tap"
                      className="inline-flex items-center gap-1 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-4 py-2 font-display text-xs font-black text-white shadow-[0_3px_0_0_#065f46] hover:brightness-105"
                    >
                      📚 Làm bài hôm nay để mở mốc mới →
                    </Link>
                  )}
                </div>

                <div className="mt-3 h-3.5 w-full overflow-hidden rounded-full bg-white p-0.5 ring-1 ring-amber-200">
                  <div
                    className="h-full rounded-full bg-gradient-to-r from-amber-400 via-orange-500 to-emerald-500 transition-all duration-300"
                    style={{ width: `${Math.max(3, journeyPct)}%` }}
                  />
                </div>
              </div>

              {/* Panel xem chi tiết & nhận quà mốc ngày đang chọn */}
              {highlightedDay && (
                <div
                  className={cn(
                    "flex flex-wrap items-center justify-between gap-4 rounded-3xl border-2 p-4 shadow-sm",
                    highlightedDay.milestone
                      ? "border-violet-300 bg-gradient-to-r from-violet-50 via-amber-50 to-yellow-50"
                      : "border-amber-200 bg-white"
                  )}
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={cn(
                          "rounded-full px-2.5 py-0.5 font-display text-xs font-black text-white",
                          highlightedDay.milestone ? "bg-violet-600" : "bg-amber-500"
                        )}
                      >
                        Ngày {highlightedDay.day}
                      </span>
                      <h4 className="font-display text-base font-black text-slate-900">{highlightedDay.title}</h4>
                      {highlightedDay.milestone && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-amber-200 px-2 py-0.5 text-[10px] font-black text-amber-950">
                          <Sparkles className="h-3 w-3" /> Mốc quà hiếm
                        </span>
                      )}
                    </div>

                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      {(highlightedDay.rewards?.items || []).map((it) => (
                        <div
                          key={it.code}
                          className="flex items-center gap-1.5 rounded-2xl bg-amber-50 px-2.5 py-1.5 ring-1 ring-amber-200"
                        >
                          <FarmItemArt item={it} className="h-7 w-7" />
                          <span className="text-xs font-black text-slate-800">
                            {it.name} <b className="text-orange-600">x{it.qty}</b>
                          </span>
                        </div>
                      ))}
                      <div className="flex items-center gap-1 rounded-2xl bg-yellow-50 px-2.5 py-1.5 text-xs font-black text-amber-800 ring-1 ring-amber-200">
                        <GoldCoinIcon className="h-4 w-4" /> +{highlightedDay.rewards?.gold || 0} xu
                      </div>
                      <div className="flex items-center gap-1 rounded-2xl bg-sky-50 px-2.5 py-1.5 text-xs font-black text-sky-700 ring-1 ring-sky-200">
                        <Star className="h-3.5 w-3.5 fill-yellow-400 text-amber-500" /> +{highlightedDay.rewards?.exp || 0} EXP
                      </div>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {highlightedDay.claimed ? (
                      <span className="inline-flex items-center gap-1.5 rounded-2xl bg-emerald-100 px-4 py-2.5 font-display text-sm font-black text-emerald-700">
                        <Check className="h-4 w-4" /> Đã nhận quà Ngày {highlightedDay.day}
                      </span>
                    ) : highlightedDay.canClaim ? (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => onClaimJourneyDay(highlightedDay.day)}
                        className="rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-6 py-2.5 font-display text-sm font-black text-white shadow-[0_4px_0_0_#065f46] transition hover:brightness-105 active:translate-y-0.5"
                      >
                        Nhận quà Ngày {highlightedDay.day} 🎁
                      </button>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 rounded-2xl bg-slate-100 px-4 py-2.5 text-xs font-black text-slate-500">
                        <Lock className="h-4 w-4" /> Cần {highlightedDay.day} ngày học ({journey.completedDays}/{highlightedDay.day})
                      </span>
                    )}
                  </div>
                </div>
              )}

              {/* Lưới 30 ô mốc quà học tập */}
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-5 lg:grid-cols-6">
                {(journey.days || []).map((d) => {
                  const mainItem = d.rewards?.items?.[0];
                  const isSelected = highlightedDay?.day === d.day;
                  return (
                    <button
                      key={d.day}
                      type="button"
                      onClick={() => setSelectedDay(d.day)}
                      className={cn(
                        "relative flex flex-col items-center rounded-2xl border-2 p-2 text-center transition hover:-translate-y-0.5",
                        isSelected && "ring-2 ring-orange-500 ring-offset-1",
                        d.claimed
                          ? "border-emerald-300 bg-emerald-50/80"
                          : d.canClaim
                          ? "border-emerald-500 bg-gradient-to-b from-yellow-100 to-emerald-100 shadow-md"
                          : d.milestone
                          ? "border-violet-300 bg-gradient-to-b from-violet-50 to-amber-50"
                          : "border-amber-200/80 bg-white/90"
                      )}
                    >
                      <div className="flex w-full items-center justify-between text-[10px] font-black">
                        <span
                          className={cn(
                            "rounded-full px-1.5 py-0.5",
                            d.milestone ? "bg-violet-600 text-white" : "bg-amber-100 text-amber-900"
                          )}
                        >
                          N{d.day}
                        </span>
                        {d.claimed ? (
                          <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-500 text-white">
                            <Check className="h-3 w-3 stroke-[3]" />
                          </span>
                        ) : d.canClaim ? (
                          <span className="rounded-full bg-emerald-500 px-1.5 py-0.5 text-[9px] text-white">Nhận!</span>
                        ) : (
                          <Lock className="h-3 w-3 text-slate-400" />
                        )}
                      </div>

                      <div className={cn("my-1.5", !d.unlocked && "opacity-75")}>
                        {mainItem && <FarmItemArt item={mainItem} className="h-10 w-10" />}
                      </div>

                      <p className="line-clamp-1 w-full text-[10px] font-black text-slate-700">
                        {mainItem ? `${mainItem.name.replace(/^Hạt\s+/i, "")}` : `Ngày ${d.day}`}
                      </p>
                      <p className="text-[9px] font-bold text-amber-700">
                        {mainItem ? `x${mainItem.qty}` : ""}
                        {d.rewards?.items?.length > 1 ? ` +${d.rewards.items.length - 1} món` : ""}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
