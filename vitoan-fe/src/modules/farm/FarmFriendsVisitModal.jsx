import { useMemo } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, Check, Users, X } from "../../components/ui/icons.jsx";
import UserAvatar from "../../components/common/UserAvatar.jsx";
import FarmFloatingIsland from "./FarmFloatingIsland.jsx";
import FarmSceneBackdrop from "./FarmSceneBackdrop.jsx";
import { FarmPlantArt, FarmPotArt, GoldCoinIcon, PestBugIcon } from "./FarmArtwork.jsx";
import { PetCharacterArt } from "./FarmPetsModal.jsx";
import { cn } from "../../lib/utils";

export default function FarmFriendsVisitModal({
  season,
  friendsData,
  visitData,
  loadingVisit,
  busy,
  statusMsg,
  onSelectFriend,
  onBackToList,
  onHelpPlot,
  onClose,
}) {
  const catalogMap = useMemo(
    () => new Map((visitData?.catalog || []).map((c) => [c.code, c])),
    [visitData?.catalog]
  );

  // Chế độ đang đứng trên đảo vườn của bạn bè
  if (visitData) {
    const { friend, profile, plots = [], pets = [], helpedToday, remainingHelpsToday, rewardGold } = visitData;
    const nowMs = Date.now();
    return (
      <div className="fixed inset-0 z-50 flex h-dvh w-screen flex-col overflow-hidden select-none">
        <FarmSceneBackdrop season={season} />

        <header className="relative z-20 flex flex-wrap items-center justify-between gap-2 px-3 pt-3 sm:px-5">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onBackToList}
              className="inline-flex items-center gap-1.5 rounded-full border-2 border-white bg-gradient-to-b from-sky-400 to-blue-600 px-4 py-2 font-display text-sm font-black text-white shadow-[0_4px_0_0_#1e3a8a] hover:-translate-y-0.5"
            >
              <ArrowLeft className="h-4 w-4" /> Danh sách bạn
            </button>
            <div className="flex items-center gap-2 rounded-full border-2 border-white/85 bg-slate-900/65 py-1 pl-1.5 pr-3.5 text-white shadow-lg backdrop-blur">
              <UserAvatar user={friend} size="h-8 w-8" decoSize="text-[9px]" />
              <div className="leading-tight">
                <p className="font-display text-sm font-black">Vườn của {friend?.fullName}</p>
                <p className="text-[10px] font-bold text-amber-200">
                  Cấp {profile?.level || 1} · {profile?.unlockedSlots || 5} chậu · {pets.length} Pet
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="rounded-full border-2 border-amber-200 bg-slate-900/70 px-3 py-1.5 text-xs font-black text-amber-200 shadow backdrop-blur">
              {helpedToday
                ? "✓ Đã giúp bạn này hôm nay"
                : `Giúp miễn phí (+${rewardGold} xu) · Còn ${remainingHelpsToday} lượt`}
            </span>
            <button
              type="button"
              onClick={onClose}
              className="rounded-full border-2 border-white bg-emerald-600 px-4 py-2 font-display text-xs font-black text-white shadow hover:bg-emerald-500 sm:text-sm"
            >
              Về vườn của em
            </button>
          </div>
        </header>

        {statusMsg?.text && (
          <div className="pointer-events-none fixed left-1/2 top-16 z-30 -translate-x-1/2">
            <span
              className={cn(
                "rounded-full border-2 px-4 py-1.5 font-display text-xs font-black shadow-xl sm:text-sm",
                statusMsg.type === "error"
                  ? "border-rose-200 bg-rose-600/95 text-white"
                  : "border-emerald-200 bg-emerald-600/95 text-white"
              )}
            >
              {statusMsg.text}
            </span>
          </div>
        )}

        <main className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-3 pb-4 pt-6 sm:px-6">
          <FarmFloatingIsland
            season={season}
            topProps={
              pets.length > 0 ? (
                <div className="flex items-end gap-2">
                  {pets.slice(0, 3).map((pet) => (
                    <div key={pet.id} className="flex flex-col items-center">
                      <PetCharacterArt
                        speciesCode={pet.speciesCode}
                        stage={pet.stage}
                        hasBed={Boolean(pet.equippedBedCode)}
                        className="h-16 w-16 drop-shadow-md sm:h-20 sm:w-20"
                      />
                      <span className="-mt-1 rounded-full bg-slate-900/70 px-2 py-0.5 text-[9px] font-black text-white">
                        {pet.nickname}
                      </span>
                    </div>
                  ))}
                </div>
              ) : null
            }
          >
            <div
              className={cn(
                "relative grid gap-x-2 gap-y-2 sm:gap-x-3 sm:gap-y-2.5",
                plots.length > 12 ? "grid-cols-3 sm:grid-cols-5" : "grid-cols-3 sm:grid-cols-4"
              )}
            >
              {plots.map((plot) => {
                const seed = plot.seedCode ? catalogMap.get(plot.seedCode) : null;
                const readyMs = plot.readyAt ? new Date(plot.readyAt).getTime() : 0;
                const isReady = plot.status === "ready" || (plot.status === "growing" && readyMs > 0 && readyMs <= nowMs);
                const canWater = plot.status === "growing" && !isReady && !plot.wateredAt;
                const canPest = Boolean(plot.hasPest);
                const canHelp = !helpedToday && remainingHelpsToday > 0 && (canWater || canPest);

                return (
                  <button
                    key={plot.slotIndex}
                    type="button"
                    disabled={busy || !canHelp}
                    onClick={() => onHelpPlot(visitData.friendId, plot.slotIndex, canPest ? "pesticide" : "water")}
                    className={cn(
                      "group relative flex h-[126px] w-full max-w-[156px] flex-col items-center justify-end rounded-3xl p-1 transition lg:h-[138px]",
                      canHelp ? "cursor-pointer hover:-translate-y-1 hover:bg-white/30" : "cursor-default"
                    )}
                  >
                    {canPest && (
                      <span className="absolute left-1 top-3 z-20 drop-shadow-lg">
                        <PestBugIcon className="h-9 w-9" />
                      </span>
                    )}
                    {canWater && (
                      <span className="farm-float absolute right-2 top-3 z-20 text-xl drop-shadow">💧</span>
                    )}
                    {canHelp && (
                      <span className="absolute top-0 z-20 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-white shadow ring-2 ring-white">
                        {canPest ? "🧴 Bắt sâu hộ" : "💧 Tưới hộ"}
                      </span>
                    )}

                    <div className="-mb-6 z-10 flex h-20 items-end justify-center">
                      {plot.status !== "empty" && seed ? (
                        <FarmPlantArt
                          iconKey={seed.iconKey}
                          stage={isReady ? "ready" : "growing"}
                          className="h-20 w-20 drop-shadow"
                        />
                      ) : (
                        <span className="mb-6 rounded-full bg-white/70 px-2 py-0.5 text-[10px] font-bold text-slate-600">
                          Đang trống
                        </span>
                      )}
                    </div>
                    <FarmPotArt potCode={plot.potCode} className="h-[3.75rem] w-[5.5rem] shrink-0 drop-shadow-md" />
                    <span className="mt-0.5 max-w-full truncate rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-black text-emerald-950">
                      {seed ? seed.name.replace(/^Hạt\s+/i, "") : `Ô #${plot.slotIndex + 1}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </FarmFloatingIsland>
        </main>
      </div>
    );
  }

  // Modal danh sách bạn bè để chọn ghé thăm vườn
  const friends = friendsData?.friends || [];
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-3 backdrop-blur-sm sm:p-5"
      onClick={onClose}
    >
      <div
        className="flex max-h-[88vh] w-full max-w-3xl flex-col overflow-hidden rounded-[2rem] border-4 border-emerald-400 bg-[#f0fdf4] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex flex-wrap items-center justify-between gap-3 bg-gradient-to-r from-emerald-500 via-teal-500 to-sky-500 px-5 py-3.5 text-white">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-white/25 text-xl">🤝</span>
            <div>
              <h2 className="font-display text-xl font-black leading-none">Thăm Vườn Bạn Bè (Lớp 1–5)</h2>
              <p className="mt-0.5 text-xs font-bold text-emerald-50">
                Tưới nước hoặc bắt sâu hộ bạn miễn phí → nhận ngay +5 Xu vàng & +8 EXP (tối đa {friendsData?.dailyLimit || 5} bạn/ngày)!
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng danh sách bạn bè"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/20 text-white hover:bg-white/35"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex items-center justify-between border-b border-emerald-200 bg-white px-5 py-2.5 text-xs font-black text-emerald-900">
          <span>
            Lượt giúp bạn hôm nay: <b className="text-emerald-600">{friendsData?.helpedTodayCount || 0}/{friendsData?.dailyLimit || 5}</b>
          </span>
          <Link to="/ban-be" className="inline-flex items-center gap-1 text-primary hover:underline">
            <Users className="h-3.5 w-3.5" /> Kết thêm bạn bè →
          </Link>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {friends.length === 0 ? (
            <div className="rounded-3xl border-2 border-dashed border-emerald-300 bg-white px-6 py-10 text-center">
              <p className="text-4xl">🌱</p>
              <p className="mt-2 font-display text-base font-black text-emerald-950">Em chưa kết bạn với ai!</p>
              <p className="mt-1 text-xs font-bold text-slate-500">
                Hãy kết bạn cùng các bạn học lớp 1–5 để ghé thăm vườn, tưới cây hộ và trao đổi đơn hàng nhé.
              </p>
              <Link
                to="/ban-be"
                className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-emerald-500 px-5 py-2 font-display text-sm font-black text-white shadow hover:bg-emerald-600"
              >
                Tìm bạn bè ngay →
              </Link>
            </div>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {friends.map((f) => (
                <div
                  key={f.id}
                  className={cn(
                    "flex items-center justify-between gap-3 rounded-3xl border-2 bg-white p-3.5 shadow-xs",
                    f.helpableCount > 0 && !f.helpedToday ? "border-emerald-400" : "border-slate-200"
                  )}
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <UserAvatar user={f} size="h-11 w-11" decoSize="text-[10px]" />
                    <div className="min-w-0">
                      <p className="truncate font-display text-sm font-black text-slate-800">{f.fullName}</p>
                      <p className="text-[11px] font-bold text-slate-500">
                        {f.gradeName ? `${f.gradeName} · ` : ""}Cấp {f.level} · {f.petsCount} Pet
                      </p>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {f.needWaterCount > 0 && (
                          <span className="rounded-full bg-sky-100 px-2 py-0.5 text-[10px] font-black text-sky-700">
                            💧 {f.needWaterCount} cần tưới
                          </span>
                        )}
                        {f.pestCount > 0 && (
                          <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[10px] font-black text-rose-700">
                            🐛 {f.pestCount} có sâu
                          </span>
                        )}
                        {f.helpedToday && (
                          <span className="inline-flex items-center gap-0.5 rounded-full bg-emerald-100 px-2 py-0.5 text-[10px] font-black text-emerald-700">
                            <Check className="h-3 w-3" /> Đã giúp
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={loadingVisit}
                    onClick={() => onSelectFriend(f.id)}
                    className="shrink-0 rounded-2xl bg-gradient-to-b from-emerald-400 to-emerald-600 px-3.5 py-2 font-display text-xs font-black text-white shadow-[0_3px_0_0_#065f46] hover:brightness-105"
                  >
                    Ghé thăm
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
