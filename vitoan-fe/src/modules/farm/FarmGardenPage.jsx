import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { Gem, Lock, LogOut, Star } from "../../components/ui/icons.jsx";
import { farmService, siteThemeService } from "../../api/services";
import { useAuth } from "../../context/AuthContext.jsx";
import { useSocket } from "../../context/SocketContext.jsx";
import { useDialog } from "../../context/DialogContext.jsx";
import { FARM_SEASON_META, resolveFarmSeason } from "./FarmSeasonDecor.jsx";
import UserAvatar from "../../components/common/UserAvatar.jsx";
import Spinner from "../../components/ui/Spinner.jsx";
import LoadError from "../../components/ui/LoadError.jsx";
import { playCorrectSound } from "../../lib/sound.js";
import { cn } from "../../lib/utils";
import FarmSceneBackdrop from "./FarmSceneBackdrop.jsx";
import FarmFloatingIsland from "./FarmFloatingIsland.jsx";
import {
  CoinStackArt,
  FarmItemArt,
  FarmPlantArt,
  FarmPotArt,
  GoldCoinIcon,
  MailboxArt,
  PestBugIcon,
  PetHouseArt,
  Trophy3DArt,
} from "./FarmArtwork.jsx";
import FarmShopModal from "./FarmShopModal.jsx";
import FarmInventoryModal from "./FarmInventoryModal.jsx";
import FarmOrdersModal from "./FarmOrdersModal.jsx";
import FarmQuestsModal from "./FarmQuestsModal.jsx";
import FarmPetsModal from "./FarmPetsModal.jsx";
import FarmFriendsVisitModal from "./FarmFriendsVisitModal.jsx";

function formatCountdown(ms) {
  if (ms <= 0) return "00:00";
  const totalSec = Math.ceil(ms / 1000);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export default function FarmGardenPage() {
  const { user, refreshUser } = useAuth();
  const { subscribe } = useSocket();
  const dialog = useDialog();

  // Đồng bộ tự động chủ đề mùa/lễ hội từ Admin (/admin/giao-dien) + cho phép xem nhanh các mùa ngay trên vườn
  const [adminTheme, setAdminTheme] = useState("summer");
  const [seasonOverride, setSeasonOverride] = useState("");
  const [seasonMenuOpen, setSeasonMenuOpen] = useState(false);

  useEffect(() => {
    let alive = true;
    siteThemeService
      .get()
      .then((res) => {
        if (alive && res.data?.activeTheme) setAdminTheme(res.data.activeTheme);
      })
      .catch(() => {});
    const unsub = subscribe("site:theme_update", (next) => {
      if (next?.activeTheme) setAdminTheme(next.activeTheme);
    });
    return () => {
      alive = false;
      unsub?.();
    };
  }, [subscribe]);

  const activeSeason = resolveFarmSeason(seasonOverride || adminTheme);
  const seasonMeta = FARM_SEASON_META[activeSeason];

  const [farm, setFarm] = useState(null);
  const [serverOffsetMs, setServerOffsetMs] = useState(0);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const [loading, setLoading] = useState(true);
  const [loadFail, setLoadFail] = useState("");
  const [busy, setBusy] = useState(false);

  // Công cụ đang chọn: smart | plant | water | fertilize | pesticide | harvest | clear
  const [activeTool, setActiveTool] = useState("smart");
  const [selectedSeed, setSelectedSeed] = useState("");
  const [selectedFert, setSelectedFert] = useState("fert_basic");

  // Bảng chọn ngay tại chậu khi bấm vào ô trống: tab "seed" (gieo hạt) hoặc "pot" (đổi chậu đang sở hữu)
  const [selectedPlotSlot, setSelectedPlotSlot] = useState(null);
  const [plotPickerTab, setPlotPickerTab] = useState("seed");

  const [shopOpen, setShopOpen] = useState(false);
  const [shopInitialTab, setShopInitialTab] = useState("seed");
  const [invOpen, setInvOpen] = useState(false);
  const [ordersOpen, setOrdersOpen] = useState(false);
  const [ordersInitialTab, setOrdersInitialTab] = useState("npc");
  const [ordersData, setOrdersData] = useState(null);
  const [questsOpen, setQuestsOpen] = useState(false);
  const [questsData, setQuestsData] = useState(null);
  const [petsOpen, setPetsOpen] = useState(false);
  const [petsState, setPetsState] = useState(null);
  const [friendsOpen, setFriendsOpen] = useState(false);
  const [friendsData, setFriendsData] = useState(null);
  const [visitData, setVisitData] = useState(null);
  const [loadingVisit, setLoadingVisit] = useState(false);
  const [statsOpen, setStatsOpen] = useState(false);

  // Phản hồi nổi nhẹ ngay trên từng chậu (không spam popup toàn cục)
  const [plotFx, setPlotFx] = useState({});
  const [notice, setNotice] = useState(null);
  const noticeTimerRef = useRef(null);
  const [modalStatus, setModalStatus] = useState(null);
  const modalTimerRef = useRef(null);

  const showNotice = useCallback((text, tone = "info", durationMs = 2400) => {
    if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
    setNotice({ text, tone });
    noticeTimerRef.current = setTimeout(() => setNotice(null), durationMs);
  }, []);

  const showModalStatus = useCallback((text, type = "ok") => {
    if (modalTimerRef.current) clearTimeout(modalTimerRef.current);
    setModalStatus({ text, type });
    modalTimerRef.current = setTimeout(() => setModalStatus(null), 2200);
  }, []);

  const triggerPlotFx = useCallback((slotIndex, text, tone = "gold") => {
    const id = `${Date.now()}_${Math.random()}`;
    setPlotFx((prev) => ({ ...prev, [slotIndex]: { id, text, tone } }));
    setTimeout(() => {
      setPlotFx((prev) => (prev[slotIndex]?.id === id ? { ...prev, [slotIndex]: null } : prev));
    }, 1300);
  }, []);

  useEffect(
    () => () => {
      if (noticeTimerRef.current) clearTimeout(noticeTimerRef.current);
      if (modalTimerRef.current) clearTimeout(modalTimerRef.current);
    },
    []
  );

  const applyState = useCallback((nextState) => {
    if (!nextState) return;
    setFarm(nextState);
    if (nextState.serverTime) {
      setServerOffsetMs(new Date(nextState.serverTime).getTime() - Date.now());
    }
  }, []);

  const loadOrders = useCallback(async () => {
    try {
      const res = await farmService.orders();
      if (res.data) setOrdersData(res.data);
    } catch {
      // bỏ qua im lặng nếu tải nền chưa kịp
    }
  }, []);

  const loadQuests = useCallback(async () => {
    try {
      const res = await farmService.quests();
      if (res.data) setQuestsData(res.data);
    } catch {
      // bỏ qua im lặng
    }
  }, []);

  const loadPets = useCallback(async () => {
    try {
      const res = await farmService.pets();
      if (res.data) setPetsState(res.data);
    } catch {
      // bỏ qua im lặng
    }
  }, []);

  const loadFarm = useCallback(async () => {
    try {
      const [stateRes, ordersRes, questsRes, petsRes] = await Promise.all([
        farmService.state(),
        farmService.orders().catch(() => null),
        farmService.quests().catch(() => null),
        farmService.pets().catch(() => null),
      ]);
      applyState(stateRes.data);
      if (ordersRes?.data) setOrdersData(ordersRes.data);
      if (questsRes?.data) setQuestsData(questsRes.data);
      if (petsRes?.data) setPetsState(petsRes.data);
      setLoadFail("");
    } catch (err) {
      setLoadFail(err.apiMessage || "Không tải được Nông trại học tập");
    } finally {
      setLoading(false);
    }
  }, [applyState]);

  useEffect(() => {
    loadFarm();
  }, [loadFarm]);

  useEffect(() => {
    const id = setInterval(() => setNowMs(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const catalogMap = useMemo(
    () => new Map((farm?.catalog || []).map((item) => [item.code, item])),
    [farm?.catalog]
  );

  const inventoryMap = useMemo(
    () => new Map((farm?.inventory || []).map((row) => [row.itemCode, row.quantity])),
    [farm?.inventory]
  );

  const ownedSeeds = useMemo(
    () =>
      (farm?.inventory || [])
        .filter((row) => row.category === "seed" && row.quantity > 0)
        .map((row) => ({ ...row, item: catalogMap.get(row.itemCode) }))
        .filter((row) => row.item),
    [farm?.inventory, catalogMap]
  );

  const ownedPots = useMemo(
    () =>
      (farm?.inventory || [])
        .filter((row) => row.category === "pot" && row.quantity > 0)
        .map((row) => ({ ...row, item: catalogMap.get(row.itemCode) }))
        .filter((row) => row.item),
    [farm?.inventory, catalogMap]
  );

  const ownedFerts = useMemo(
    () =>
      (farm?.inventory || [])
        .filter((row) => row.category === "fertilizer" && row.quantity > 0)
        .map((row) => ({ ...row, item: catalogMap.get(row.itemCode) }))
        .filter((row) => row.item),
    [farm?.inventory, catalogMap]
  );

  useEffect(() => {
    if (ownedSeeds.length && !inventoryMap.get(selectedSeed)) {
      setSelectedSeed(ownedSeeds[0].itemCode);
    }
  }, [ownedSeeds, inventoryMap, selectedSeed]);

  useEffect(() => {
    if (ownedFerts.length && !inventoryMap.get(selectedFert)) {
      setSelectedFert(ownedFerts[0].itemCode);
    }
  }, [ownedFerts, inventoryMap, selectedFert]);

  const currentServerMs = nowMs + serverOffsetMs;

  const hasJustFinished = useMemo(() => {
    if (!farm?.plots) return false;
    return farm.plots.some((p) => p.status === "growing" && p.readyAt && new Date(p.readyAt).getTime() <= currentServerMs);
  }, [farm?.plots, currentServerMs]);

  const hasEggJustHatched = useMemo(() => {
    if (!petsState?.pets) return false;
    return petsState.pets.some((p) => p.stage === "egg" && p.hatchAt && new Date(p.hatchAt).getTime() <= currentServerMs);
  }, [petsState?.pets, currentServerMs]);

  useEffect(() => {
    if (!hasJustFinished || busy) return;
    const t = setTimeout(() => {
      farmService.state().then((r) => applyState(r.data)).catch(() => {});
    }, 800);
    return () => clearTimeout(t);
  }, [hasJustFinished, busy, applyState]);

  useEffect(() => {
    if (!hasEggJustHatched || busy) return;
    const t = setTimeout(() => {
      loadPets();
    }, 900);
    return () => clearTimeout(t);
  }, [hasEggJustHatched, busy, loadPets]);

  async function runAction(fn, { sound = false, syncUser = false, slotIndex = null, fxText = "", fxTone = "gold", inModal = false } = {}) {
    if (busy) return null;
    setBusy(true);
    try {
      const res = await fn();
      if (res.data?.state) applyState(res.data.state);
      if (res.data?.orders) setOrdersData(res.data.orders);
      if (res.data?.petsState) setPetsState(res.data.petsState);
      if (res.data?.quests) setQuestsData(res.data.quests);
      else if (res.data?.state) loadQuests();
      if (res.data?.exchange) {
        setOrdersData((prev) => (prev ? { ...prev, exchange: res.data.exchange } : prev));
      }
      if (sound) playCorrectSound();
      if (syncUser) refreshUser?.().catch?.(() => {});
      if (slotIndex !== null && fxText) {
        triggerPlotFx(slotIndex, fxText, fxTone);
      }
      if (inModal && res.message) {
        showModalStatus(res.message, "ok");
      }
      if (res.data?.harvested?.leveledUp) {
        showNotice(`🎉 Chúc mừng em lên Cấp Nông Trại ${res.data.harvested.newLevel}!`, "levelup", 3500);
      } else if (res.data?.leveledUp && res.data?.newLevel) {
        showNotice(`🎉 Chúc mừng em lên Cấp Nông Trại ${res.data.newLevel}!`, "levelup", 3500);
      }
      return res;
    } catch (err) {
      const msg = err.apiMessage || "Thao tác chưa thực hiện được";
      if (inModal) showModalStatus(msg, "error");
      else showNotice(msg, "error", 2400);
      return null;
    } finally {
      setBusy(false);
    }
  }

  async function handleBuy(itemCode, quantity) {
    await runAction(() => farmService.buy({ itemCode, quantity }), { sound: true, syncUser: true, inModal: true });
  }

  function openOrdersModal(tab = "npc") {
    setModalStatus(null);
    setOrdersInitialTab(tab);
    setOrdersOpen(true);
    loadOrders();
  }

  async function handleFulfillOrder(orderId) {
    await runAction(() => farmService.fulfillOrder(orderId), { sound: true, inModal: true });
  }

  async function handleSkipNpcOrder(orderId) {
    await runAction(() => farmService.skipNpcOrder(orderId), { inModal: true });
  }

  async function handleCreateFriendOrder(cropCode, quantity) {
    await runAction(() => farmService.createFriendOrder({ cropCode, quantity }), { sound: true, inModal: true });
  }

  async function handleCancelFriendOrder(orderId) {
    await runAction(() => farmService.cancelFriendOrder(orderId), { inModal: true });
  }

  async function handleExchangeGold(points) {
    await runAction(() => farmService.exchange({ points }), { sound: true, syncUser: true, inModal: true });
  }

  function openQuestsModal() {
    setModalStatus(null);
    setQuestsOpen(true);
    loadQuests();
  }

  async function handleClaimDailyQuest(questCode) {
    await runAction(() => farmService.claimDailyQuest(questCode), { sound: true, inModal: true });
  }

  async function handleClaimJourneyDay(day) {
    await runAction(() => farmService.claimJourneyDay(day), { sound: true, inModal: true });
  }

  async function handleStartNextCycle() {
    await runAction(() => farmService.startNextJourneyCycle(), { sound: true, inModal: true });
  }

  function openPetsModal() {
    setModalStatus(null);
    setPetsOpen(true);
    loadPets();
  }

  async function handleHatchEgg(eggCode) {
    await runAction(() => farmService.hatchEgg({ eggCode }), { sound: true, inModal: true });
  }

  async function handleWarmEgg(petId) {
    await runAction(() => farmService.warmEgg(petId), { sound: true, inModal: true });
  }

  async function handleFeedPet(petId) {
    await runAction(() => farmService.feedPet(petId, { itemCode: "pet_food_fish" }), { sound: true, inModal: true });
  }

  async function handlePlayPet(petId) {
    await runAction(() => farmService.playWithPet(petId, { itemCode: "pet_toy_ball" }), { sound: true, inModal: true });
  }

  async function handleEquipPetBed(petId) {
    await runAction(() => farmService.equipPetBed(petId, { itemCode: "pet_bed_cloud" }), { sound: true, inModal: true });
  }

  async function handleRestPet(petId) {
    await runAction(() => farmService.restPet(petId), { sound: true, inModal: true });
  }

  async function handleClaimPetGift(petId) {
    await runAction(() => farmService.claimPetDailyGift(petId), { sound: true, inModal: true });
  }

  async function handleRenamePet(petId, nickname) {
    await runAction(() => farmService.renamePet(petId, nickname), { inModal: true });
  }

  async function handleBatchAction(action, itemCode) {
    const res = await runAction(() => farmService.batch({ action, itemCode }), { sound: true });
    if (res?.message) showNotice(res.message, res.data?.leveledUp ? "levelup" : "ok", 2500);
  }

  async function handleApplyStudyBoost(mode, { inModal = false } = {}) {
    const res = await runAction(() => farmService.studyBoost(mode), { sound: true, inModal });
    if (res?.message && !inModal) showNotice(res.message, "levelup", 2800);
  }

  async function openFriendsModal() {
    setModalStatus(null);
    setVisitData(null);
    setFriendsOpen(true);
    try {
      const res = await farmService.friends();
      setFriendsData(res.data);
    } catch (err) {
      showNotice(err.apiMessage || "Không tải được danh sách bạn bè", "error");
    }
  }

  async function handleVisitFriend(friendId) {
    setLoadingVisit(true);
    setModalStatus(null);
    try {
      const res = await farmService.visitFriend(friendId);
      setVisitData(res.data);
    } catch (err) {
      showNotice(err.apiMessage || "Không ghé thăm được vườn bạn bè", "error");
    } finally {
      setLoadingVisit(false);
    }
  }

  async function handleHelpFriendPlot(friendId, slotIndex, action) {
    const res = await runAction(() => farmService.helpFriend(friendId, { slotIndex, action }), {
      sound: true,
      inModal: true,
    });
    if (res?.data?.visit) setVisitData(res.data.visit);
    farmService.friends().then((r) => setFriendsData(r.data)).catch(() => {});
  }

  async function handleShareFarm() {
    setStatsOpen(false);
    const res = await runAction(() => farmService.share({}), { sound: true });
    if (res?.message) showNotice(res.message, "levelup", 3000);
  }

  async function handleUnlockSlot() {
    const nextSlot = farm?.profile?.nextSlot;
    if (!nextSlot) return;
    const ok = await dialog.confirm({
      message: `Mở khóa ô vườn số ${nextSlot.slotIndex + 1} bằng ${nextSlot.costPoints} điểm thưởng học tập?`,
      confirmText: `Mở ô (-${nextSlot.costPoints} điểm)`,
    });
    if (!ok) return;
    const res = await runAction(() => farmService.unlockSlot(), { sound: true, syncUser: true });
    if (res) showNotice(`✨ Đã mở khóa ô vườn số ${nextSlot.slotIndex + 1}!`, "levelup", 2500);
  }

  async function handleEquipPot(slotIndex, potCode, { inModal = false } = {}) {
    await runAction(() => farmService.equipPot({ slotIndex, potCode }), {
      sound: true,
      inModal,
      slotIndex: inModal ? null : slotIndex,
      fxText: "🪴 Đã đổi chậu!",
      fxTone: "gold",
    });
  }

  async function handleHarvestAll(readyPlots) {
    if (!readyPlots.length || busy) return;
    setBusy(true);
    let count = 0;
    let totalGold = 0;
    let leveledUpTo = 0;
    let lastState = null;
    try {
      for (const p of readyPlots) {
        const res = await farmService.harvest({ slotIndex: p.slotIndex });
        count += 1;
        const h = res.data?.harvested;
        totalGold += h?.goldGain || 0;
        if (h?.leveledUp) leveledUpTo = h.newLevel;
        if (h) triggerPlotFx(p.slotIndex, `+${h.goldGain} 🪙  +${h.quantity}`, "gold");
        if (res.data?.state) lastState = res.data.state;
      }
      if (lastState) applyState(lastState);
      playCorrectSound();
      if (leveledUpTo) {
        showNotice(`🎉 Thu hoạch ${count} chậu (+${totalGold} xu) · Lên Cấp ${leveledUpTo}!`, "levelup", 3500);
      } else {
        showNotice(`🧺 Thu hoạch ${count} chậu (+${totalGold} xu vàng)`, "ok", 2000);
      }
    } catch (err) {
      showNotice(err.apiMessage || "Thu hoạch gián đoạn", "error");
      await loadFarm();
    } finally {
      setBusy(false);
    }
  }

  async function harvestOne(slotIndex) {
    const res = await runAction(() => farmService.harvest({ slotIndex }), { sound: true });
    const h = res?.data?.harvested;
    if (h) {
      triggerPlotFx(slotIndex, `+${h.goldGain} 🪙  +${h.quantity} 🌾`, "gold");
    }
  }

  function openPlotPicker(slotIndex, defaultTab = "seed") {
    if (selectedPlotSlot === slotIndex) {
      setSelectedPlotSlot(null);
      return;
    }
    setSelectedPlotSlot(slotIndex);
    // Nếu hết hạt nhưng có chậu dự phòng thì mở luôn tab Đổi chậu cho tiện
    if (defaultTab === "seed" && ownedSeeds.length === 0 && ownedPots.length > 0) {
      setPlotPickerTab("pot");
    } else {
      setPlotPickerTab(defaultTab);
    }
  }

  async function handlePlotClick(plot) {
    if (busy) return;
    const isReady = plot.status === "ready" || (plot.status === "growing" && plot.readyAt && new Date(plot.readyAt).getTime() <= currentServerMs);

    if (activeTool === "clear") {
      if (plot.status === "empty") {
        // Bấm vào ô trống khi đang cầm xẻng -> mở bảng đổi chậu nhanh!
        openPlotPicker(plot.slotIndex, "pot");
        return;
      }
      const ok = await dialog.confirm({
        message: `Dùng xẻng dọn bỏ cây ở ô số ${plot.slotIndex + 1}? (Chậu hoa vẫn giữ nguyên)`,
        danger: true,
        confirmText: "Dọn cây",
      });
      if (!ok) return;
      await runAction(() => farmService.clear({ slotIndex: plot.slotIndex }), {
        slotIndex: plot.slotIndex,
        fxText: "⛏️ Đã dọn",
        fxTone: "info",
      });
      return;
    }

    if (activeTool === "harvest") {
      if (!isReady) {
        triggerPlotFx(plot.slotIndex, "⏳ Chưa chín", "info");
        return;
      }
      await harvestOne(plot.slotIndex);
      return;
    }

    if (activeTool === "pesticide") {
      if (!plot.hasPest) {
        triggerPlotFx(plot.slotIndex, "✨ Sạch sâu", "info");
        return;
      }
      await runAction(() => farmService.pesticide({ slotIndex: plot.slotIndex, itemCode: "pest_spray" }), {
        sound: true,
        slotIndex: plot.slotIndex,
        fxText: "🛡️ +3 🪙 +10 EXP",
        fxTone: "sky",
      });
      return;
    }

    if (activeTool === "fertilize") {
      if (plot.status !== "growing" || isReady) return;
      const code = inventoryMap.get(selectedFert) ? selectedFert : ownedFerts[0]?.itemCode;
      if (!code) {
        triggerPlotFx(plot.slotIndex, "Hết phân dưỡng", "info");
        return;
      }
      const mins = catalogMap.get(code)?.effects?.reduceMinutes || 3;
      await runAction(() => farmService.fertilize({ slotIndex: plot.slotIndex, itemCode: code }), {
        sound: true,
        slotIndex: plot.slotIndex,
        fxText: `⚡ -${mins} phút!`,
        fxTone: "green",
      });
      return;
    }

    if (activeTool === "water") {
      if (plot.status !== "growing" || isReady) return;
      if (plot.wateredAt) {
        triggerPlotFx(plot.slotIndex, "💧 Đủ nước", "sky");
        return;
      }
      await runAction(() => farmService.water({ slotIndex: plot.slotIndex }), {
        sound: true,
        slotIndex: plot.slotIndex,
        fxText: "💧 -15% · +3 EXP",
        fxTone: "sky",
      });
      return;
    }

    if (activeTool === "plant") {
      if (plot.status !== "empty") return;
      if (!selectedSeed || !inventoryMap.get(selectedSeed)) {
        openPlotPicker(plot.slotIndex, "seed");
        return;
      }
      await runAction(() => farmService.plant({ slotIndex: plot.slotIndex, seedCode: selectedSeed }), {
        sound: true,
        slotIndex: plot.slotIndex,
        fxText: "🌱 Đã gieo!",
        fxTone: "green",
      });
      return;
    }

    // Chế độ Chạm nhanh (Smart Tap)
    if (isReady) {
      await harvestOne(plot.slotIndex);
      return;
    }
    if (plot.hasPest) {
      if (inventoryMap.get("pest_spray") > 0) {
        await runAction(() => farmService.pesticide({ slotIndex: plot.slotIndex, itemCode: "pest_spray" }), {
          sound: true,
          slotIndex: plot.slotIndex,
          fxText: "🛡️ +3 🪙 +10 EXP",
          fxTone: "sky",
        });
      } else {
        triggerPlotFx(plot.slotIndex, "🧴 Cần thuốc trừ sâu", "info");
      }
      return;
    }
    if (plot.status === "growing") {
      if (!plot.wateredAt) {
        await runAction(() => farmService.water({ slotIndex: plot.slotIndex }), {
          sound: true,
          slotIndex: plot.slotIndex,
          fxText: "💧 -15% · +3 EXP",
          fxTone: "sky",
        });
      } else if (totalFertCount > 0) {
        triggerPlotFx(plot.slotIndex, "🧪 Dùng Phân để tăng tốc", "green");
      }
      return;
    }

    // Ô trống: LUÔN mở bảng chọn Hạt để gieo hoặc chọn Chậu đang sở hữu để đổi (KHÔNG tự nhảy vào Cửa hàng!)
    openPlotPicker(plot.slotIndex, "seed");
  }

  if (loadFail) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center bg-sky-100 p-4">
        <LoadError message={loadFail} />
        <Link to="/" className="mt-4 rounded-full bg-primary px-6 py-2.5 font-black text-white">
          ← Quay về ViToan
        </Link>
      </div>
    );
  }

  if (loading || !farm) {
    return (
      <div className="relative flex h-dvh w-screen items-center justify-center overflow-hidden">
        <FarmSceneBackdrop season={activeSeason} />
        <div className="relative z-10 flex flex-col items-center gap-3 rounded-3xl bg-white/90 px-8 py-6 shadow-2xl backdrop-blur">
          <Spinner />
          <p className="font-display text-lg font-black text-sky-900">Đang mở cánh cửa Đảo Nông Trại...</p>
        </div>
      </div>
    );
  }

  const { profile, plots = [], inventory = [] } = farm;
  const expPct = Math.min(100, Math.round(((profile.exp || 0) / Math.max(1, profile.nextLevelExp || 60)) * 100));
  const totalFertCount = ownedFerts.reduce((sum, r) => sum + r.quantity, 0);
  const totalPestCount = inventoryMap.get("pest_spray") || 0;
  const totalSeedCount = ownedSeeds.reduce((sum, r) => sum + r.quantity, 0);
  const totalInvItems = inventory.reduce((sum, r) => sum + (r.quantity || 0), 0);
  const readyPlots = plots.filter(
    (p) => p.status === "ready" || (p.status === "growing" && p.readyAt && new Date(p.readyAt).getTime() <= currentServerMs)
  );
  const emptyPlotsCount = plots.filter((p) => p.status === "empty").length;
  const growingPlotsCount = plots.filter(
    (p) => p.status === "growing" && (!p.readyAt || new Date(p.readyAt).getTime() > currentServerMs)
  ).length;
  const unwateredPlotsCount = plots.filter(
    (p) => p.status === "growing" && !p.wateredAt && (!p.readyAt || new Date(p.readyAt).getTime() > currentServerMs)
  ).length;
  const pestPlotsCount = plots.filter((p) => p.hasPest).length;
  const studyBoostAvailable = questsData?.studyBoost?.available || 0;
  const deliverableOrderCount = [
    ...(ordersData?.npcOrders || []),
    ...(ordersData?.friendOrders || []),
  ].filter((order) =>
    (order.items || []).every((it) => (inventoryMap.get(it.cropCode) || 0) >= it.quantity)
  ).length;
  const activePlotDoc = selectedPlotSlot !== null ? plots.find((p) => p.slotIndex === selectedPlotSlot) : null;

  return (
    <div className="relative flex h-dvh w-screen flex-col overflow-hidden select-none">
      {/* Phông nền bầu trời & hiệu ứng theo mùa (Noel, Tết/Xuân, Trung thu, Thu, Hè) */}
      <FarmSceneBackdrop season={activeSeason} />

      {/* ===== TOP GAME HUD (nổi trên 2 góc trời để không chiếm chiều cao của Đảo cỏ!) ===== */}
      <header className="pointer-events-none fixed inset-x-0 top-0 z-30 flex items-start justify-between gap-2 px-3 pt-2.5 sm:px-5 sm:pt-3">
        {/* Góc trên-trái: Ngôi sao Cấp + Thanh EXP + Avatar + Xu vàng + Điểm thưởng học tập */}
        <div className="pointer-events-auto flex items-start gap-2 sm:gap-3">
          <div className="flex flex-col items-center gap-1">
            <div
              title={`Cấp nông trại ${profile.level} (${profile.exp}/${profile.nextLevelExp} EXP)`}
              className="relative flex h-11 w-11 items-center justify-center rounded-full bg-gradient-to-b from-yellow-300 to-amber-500 shadow-[0_4px_0_0_#92400e] ring-2 ring-white sm:h-12 sm:w-12"
            >
              <Star className="absolute h-9 w-9 fill-yellow-200 text-amber-600 opacity-50" />
              <span className="relative font-display text-lg font-black text-amber-950 drop-shadow-sm">{profile.level}</span>
            </div>
            <div className="h-10 w-3 overflow-hidden rounded-full bg-slate-900/55 p-0.5 ring-2 ring-white/75 sm:h-12">
              <div className="flex h-full w-full flex-col justify-end overflow-hidden rounded-full">
                <div className="w-full rounded-full bg-gradient-to-t from-amber-500 to-yellow-300 transition-all duration-300" style={{ height: `${Math.max(8, expPct)}%` }} />
              </div>
            </div>
          </div>

          <div className="hidden flex-col items-center sm:flex">
            <div className="rounded-2xl border-2 border-sky-200 bg-gradient-to-b from-sky-300 to-blue-600 p-1 shadow-[0_5px_0_0_#1e3a8a]">
              <UserAvatar user={user} size="h-12 w-12" decoSize="text-xs" />
            </div>
            <span className="mt-1 max-w-[92px] truncate rounded-full bg-slate-900/60 px-2 py-0.5 text-[11px] font-black text-white shadow">
              {user?.fullName?.split(" ").slice(-2).join(" ") || "Nông dân"}
            </span>
          </div>

          <div className="flex flex-col gap-1.5 pt-0.5">
            <button
              type="button"
              onClick={() => openOrdersModal("exchange")}
              title="Đổi Xu vàng sang Điểm thưởng học tập (10 xu = 1 điểm)"
              className="flex items-center gap-2 rounded-full border-2 border-amber-200/80 bg-slate-900/55 py-1 pl-1.5 pr-1.5 text-white shadow-lg backdrop-blur-md transition hover:bg-slate-900/70"
            >
              <GoldCoinIcon className="h-6 w-6 shrink-0" />
              <span className="min-w-[46px] text-right font-display text-base font-black tabular-nums text-yellow-200 sm:min-w-[60px]">
                {profile.goldCoins}
              </span>
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-xs font-black text-white shadow">
                +
              </span>
            </button>

            <Link
              to="/nhiem-vu"
              title="Điểm thưởng học tập — Nhấn + để làm bài & nhiệm vụ kiếm thêm điểm"
              className="flex items-center gap-2 rounded-full border-2 border-sky-200/80 bg-slate-900/55 py-1 pl-2 pr-1.5 text-white shadow-lg backdrop-blur-md transition hover:bg-slate-900/70"
            >
              <Gem className="h-5 w-5 shrink-0 text-sky-300" />
              <span className="min-w-[46px] text-right font-display text-base font-black tabular-nums text-sky-100 sm:min-w-[60px]">
                {farm.userPoints}
              </span>
              <span className="flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-xs font-black text-white shadow">
                +
              </span>
            </Link>
          </div>
        </div>

        {/* Góc trên-phải: Bạn bè, Nhiệm vụ, Kho, Shop, Quay về ViToan */}
        <div className="pointer-events-auto flex items-center gap-2 sm:gap-2.5">
          <button
            type="button"
            onClick={openFriendsModal}
            title="Thăm vườn Bạn bè — Tưới cây & Bắt sâu hộ kiếm Xu vàng"
            className="group relative flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-teal-200 to-emerald-500 shadow-[0_5px_0_0_#065f46] transition hover:-translate-y-0.5 active:translate-y-0.5 sm:h-14 sm:w-14"
          >
            <span className="text-xl sm:text-2xl">🤝</span>
            <span className="absolute -bottom-2 rounded-full bg-teal-800 px-1.5 py-0.5 text-[9px] font-black text-white shadow">
              Bạn bè
            </span>
          </button>

          <button
            type="button"
            onClick={openQuestsModal}
            title="Nhiệm vụ Nông trại Hàng ngày & Hành trình Học tập 30 Ngày"
            className="group relative flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-amber-100 to-orange-200 shadow-[0_5px_0_0_#9a3412] transition hover:-translate-y-0.5 active:translate-y-0.5 sm:h-14 sm:w-14"
          >
            <span className="text-xl sm:text-2xl">📅</span>
            {(questsData?.claimableCount || 0) > 0 && (
              <span className="farm-float absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-black text-white ring-2 ring-white">
                {questsData.claimableCount}
              </span>
            )}
            <span className="absolute -bottom-2 rounded-full bg-orange-600 px-1.5 py-0.5 text-[9px] font-black text-white shadow">
              Nhiệm vụ
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setModalStatus(null);
              setInvOpen(true);
            }}
            title="Kho Nông trại & Kệ Chậu"
            className="group relative flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-amber-200 to-amber-500 shadow-[0_5px_0_0_#78350f] transition hover:-translate-y-0.5 active:translate-y-0.5 sm:h-14 sm:w-14"
          >
            <span className="text-xl sm:text-2xl">🧺</span>
            {totalInvItems > 0 && (
              <span className="absolute -right-1 -top-1 flex h-5 min-w-[1.25rem] items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-black text-white ring-2 ring-white">
                {totalInvItems > 99 ? "99+" : totalInvItems}
              </span>
            )}
            <span className="absolute -bottom-2 rounded-full bg-amber-800 px-2 py-0.5 text-[9px] font-black text-white shadow">
              Kho
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setModalStatus(null);
              setShopOpen(true);
            }}
            title="Cửa hàng Nông trại"
            className="group relative flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-emerald-300 to-green-600 shadow-[0_5px_0_0_#14532d] transition hover:-translate-y-0.5 active:translate-y-0.5 sm:h-14 sm:w-14"
          >
            <span className="text-xl sm:text-2xl">🏪</span>
            <span className="absolute -bottom-2 rounded-full bg-emerald-700 px-2 py-0.5 text-[9px] font-black text-white shadow">
              Shop
            </span>
          </button>

          <Link
            to="/"
            title="Quay lại giao diện học tập ViToan"
            className="group relative flex h-12 w-12 flex-col items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-sky-300 to-blue-600 text-white shadow-[0_5px_0_0_#1e3a8a] transition hover:-translate-y-0.5 active:translate-y-0.5 sm:h-14 sm:w-14"
          >
            <LogOut className="h-5 w-5 sm:h-6 sm:w-6" />
            <span className="absolute -bottom-2 rounded-full bg-blue-800 px-1.5 py-0.5 text-[9px] font-black text-white shadow">
              ViToan
            </span>
          </Link>
        </div>
      </header>

      {/* Thanh thông báo đơn duy nhất (không xếp chồng) */}
      {notice && (
        <div className="pointer-events-none fixed left-1/2 top-16 z-40 -translate-x-1/2 sm:top-4">
          <div
            className={cn(
              "rounded-full border-2 px-4 py-1.5 font-display text-xs font-black shadow-xl backdrop-blur sm:text-sm",
              notice.tone === "error"
                ? "border-rose-200 bg-rose-600/95 text-white"
                : notice.tone === "levelup"
                ? "border-yellow-200 bg-gradient-to-r from-amber-500 to-yellow-400 text-amber-950"
                : "border-white/70 bg-slate-900/80 text-white"
            )}
          >
            {notice.text}
          </div>
        </div>
      )}

      {/* ===== SÂN KHẤU CHÍNH: ĐẢO CỎ XANH TO & CAO (để vừa 12–15 chậu không cần cuộn) ===== */}
      <main className="relative z-10 flex min-h-0 flex-1 items-center justify-center px-2 pb-1 pt-5 sm:px-6 sm:pt-7">
        {/* CÚP THÀNH TÍCH 3D CỠ LỚN + nút đổi/xem chủ đề mùa bên góc trái */}
        <div className="fixed bottom-24 left-3 z-20 flex flex-col items-center gap-2.5 sm:left-5">
          <button
            type="button"
            onClick={() => setSeasonMenuOpen((v) => !v)}
            title="Chủ đề mùa Nông trại (đồng bộ theo Admin)"
            className="flex items-center gap-1 rounded-full border-2 border-white bg-slate-900/70 px-3 py-1 text-xs font-black text-white shadow-lg backdrop-blur transition hover:bg-slate-900/90"
          >
            <span>{seasonMeta.emoji}</span>
            <span>{seasonMeta.label}</span>
          </button>

          {seasonMenuOpen && (
            <div className="absolute bottom-24 left-0 z-30 w-44 rounded-2xl border-2 border-white/80 bg-white/95 p-1.5 shadow-2xl backdrop-blur">
              <button
                type="button"
                onClick={() => {
                  setSeasonOverride("");
                  setSeasonMenuOpen(false);
                }}
                className={cn(
                  "flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-extrabold transition",
                  !seasonOverride ? "bg-primary/15 text-primary" : "text-slate-700 hover:bg-slate-100"
                )}
              >
                ✨ Theo mùa Admin
              </button>
              {Object.entries(FARM_SEASON_META).map(([key, info]) => (
                <button
                  key={key}
                  type="button"
                  onClick={() => {
                    setSeasonOverride(key);
                    setSeasonMenuOpen(false);
                  }}
                  className={cn(
                    "flex w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-xs font-extrabold transition",
                    seasonOverride === key ? "bg-primary/15 text-primary" : "text-slate-700 hover:bg-slate-100"
                  )}
                >
                  <span>{info.emoji}</span> {info.label}
                </button>
              ))}
            </div>
          )}
          <button
            type="button"
            onClick={() => setStatsOpen((v) => !v)}
            title="Thành tích Nông trại"
            className="group relative flex h-16 w-16 items-center justify-center rounded-full border-4 border-amber-200 bg-gradient-to-b from-yellow-200 via-amber-400 to-orange-500 shadow-[0_7px_0_0_#92400e,0_14px_28px_rgba(0,0,0,0.4)] transition hover:-translate-y-1 hover:scale-105 active:translate-y-0.5 sm:h-20 sm:w-20"
          >
            <Trophy3DArt className="h-12 w-12 drop-shadow-md transition group-hover:scale-110 sm:h-14 sm:w-14" />
            <span className="absolute -bottom-2.5 whitespace-nowrap rounded-full bg-amber-900 px-2.5 py-0.5 text-[10px] font-black text-amber-100 shadow ring-2 ring-amber-200">
              Thành tích
            </span>
          </button>

          {readyPlots.length >= 2 && (
            <button
              type="button"
              disabled={busy}
              onClick={() => handleHarvestAll(readyPlots)}
              title="Thu hoạch nhanh tất cả cây chín"
              className="farm-float flex h-14 w-14 flex-col items-center justify-center rounded-full border-2 border-white bg-gradient-to-b from-amber-300 to-orange-500 text-amber-950 shadow-[0_5px_0_0_#9a3412] transition hover:scale-105"
            >
              <GoldCoinIcon className="h-7 w-7" />
              <span className="text-[9px] font-black leading-none text-white drop-shadow">All ({readyPlots.length})</span>
            </button>
          )}
        </div>

        {/* Popover Thành tích Nông trại */}
        {statsOpen && (
          <div className="fixed bottom-48 left-4 z-30 w-64 rounded-3xl border-2 border-amber-300 bg-white/95 p-4 shadow-2xl backdrop-blur">
            <div className="flex items-center justify-between">
              <p className="font-display text-base font-black text-amber-900">🏆 Thành tích vườn</p>
              <button type="button" onClick={() => setStatsOpen(false)} className="text-xs font-black text-slate-400 hover:text-slate-700">
                ✕
              </button>
            </div>
            <div className="mt-2.5 grid grid-cols-2 gap-2 text-center">
              <div className="rounded-2xl bg-emerald-50 p-2">
                <p className="font-display text-xl font-black text-emerald-600">{profile.unlockedSlots}/{profile.maxSlots}</p>
                <p className="text-[11px] font-bold text-slate-500">Ô vườn</p>
              </div>
              <div className="rounded-2xl bg-amber-50 p-2">
                <p className="font-display text-xl font-black text-amber-600">{profile.stats?.totalHarvests || 0}</p>
                <p className="text-[11px] font-bold text-slate-500">Vụ thu hoạch</p>
              </div>
              <div className="rounded-2xl bg-sky-50 p-2">
                <p className="font-display text-xl font-black text-sky-600">{profile.stats?.totalOrdersCompleted || 0}</p>
                <p className="text-[11px] font-bold text-slate-500">Đơn đã giao</p>
              </div>
              <div className="rounded-2xl bg-violet-50 p-2">
                <p className="font-display text-xl font-black text-violet-600">Cấp {profile.level}</p>
                <p className="text-[11px] font-bold text-slate-500">{profile.exp}/{profile.nextLevelExp}</p>
              </div>
            </div>
            <button
              type="button"
              disabled={busy}
              onClick={handleShareFarm}
              className="mt-3 w-full rounded-2xl bg-gradient-to-r from-emerald-500 to-teal-500 py-2 font-display text-xs font-black text-white shadow transition hover:brightness-105"
            >
              📸 Khoe Nông trại lên Bảng tin
            </button>
          </div>
        )}

        {/* ĐẢO NỔI THEO MÙA (Noel tuyết + thông + người tuyết / Xuân mai đào / Hè...) */}
        <FarmFloatingIsland
          season={activeSeason}
          topProps={
            <>
              <button
                type="button"
                onClick={openPetsModal}
                title="Khu vực Thú cưng — Ấp trứng, cho ăn, chơi đồ chơi & bật Buff bảo vệ vườn"
                className="group relative transition duration-200 hover:-translate-y-1.5"
              >
                <PetHouseArt className="h-24 w-40 drop-shadow-[0_12px_16px_rgba(20,70,35,0.35)] sm:h-28 sm:w-48 lg:h-32 lg:w-52" />
                {(petsState?.needsAttentionCount || 0) > 0 ? (
                  <span className="farm-float absolute right-1 top-1 flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-rose-500 px-1.5 text-[11px] font-black text-white shadow-lg ring-2 ring-white">
                    🐾 {petsState.needsAttentionCount}
                  </span>
                ) : (petsState?.activeBuffs?.activePetCount || 0) > 0 ? (
                  <span className="absolute right-1 top-1 rounded-full bg-emerald-500 px-2 py-0.5 text-[10px] font-black text-white shadow ring-2 ring-white">
                    ✨ Buff x{petsState.activeBuffs.activePetCount}
                  </span>
                ) : null}
              </button>

              <button
                type="button"
                onClick={() => openOrdersModal("npc")}
                title="Quầy Đơn hàng NPC & Bạn bè (kiếm Xu vàng đổi Điểm học tập)"
                className="group relative mb-2 flex flex-col items-center transition duration-200 hover:-translate-y-1.5"
              >
                <MailboxArt className="h-14 w-14 drop-shadow-[0_8px_12px_rgba(20,70,35,0.3)] sm:h-16 sm:w-16" />
                {deliverableOrderCount > 0 && (
                  <span className="farm-float absolute -right-2 -top-2 flex h-6 min-w-[1.5rem] items-center justify-center rounded-full bg-emerald-500 px-1.5 text-[11px] font-black text-white shadow-lg ring-2 ring-white">
                    ✓ {deliverableOrderCount}
                  </span>
                )}
                <span className="-mt-1 rounded-full bg-amber-900/90 px-2 py-0.5 text-[10px] font-black text-amber-100 shadow ring-1 ring-amber-200/80">
                  Đơn hàng
                </span>
              </button>
            </>
          }
        >
          {/* Lưới 4 cột x 3 hàng (= 12 chậu vừa khít 1 màn hình không cuộn; tự mở rộng 5 cột khi > 12 ô) */}
          <div
            className={cn(
              "relative grid gap-x-2 gap-y-2 sm:gap-x-3 sm:gap-y-2.5",
              plots.length + (profile.nextSlot ? 1 : 0) > 12
                ? "grid-cols-3 sm:grid-cols-5"
                : "grid-cols-3 sm:grid-cols-4"
            )}
          >
            {plots.map((plot) => {
              const seed = plot.seedCode ? catalogMap.get(plot.seedCode) : null;
              const pot = catalogMap.get(plot.potCode);
              const readyMs = plot.readyAt ? new Date(plot.readyAt).getTime() : 0;
              const plantedMs = plot.plantedAt ? new Date(plot.plantedAt).getTime() : 0;
              const remainingMs = Math.max(0, readyMs - currentServerMs);
              const isReady = plot.status === "ready" || (plot.status === "growing" && readyMs > 0 && remainingMs <= 0);
              const progress =
                plot.status === "growing" && readyMs > plantedMs
                  ? Math.min(1, Math.max(0, (currentServerMs - plantedMs) / (readyMs - plantedMs)))
                  : 0;
              const visualStage = isReady ? "ready" : progress < 0.45 ? "sprout" : "growing";
              const fx = plotFx[plot.slotIndex];

              return (
                <div key={plot.slotIndex} className="relative flex flex-col items-center">
                  {/* Chữ bay lên trên từng chậu */}
                  {fx && (
                    <span
                      key={fx.id}
                      className={cn(
                        "farm-pop-rise absolute left-1/2 top-1 z-30 whitespace-nowrap rounded-full px-2.5 py-0.5 font-display text-xs font-black shadow-lg ring-2 ring-white",
                        fx.tone === "gold"
                          ? "bg-amber-400 text-amber-950"
                          : fx.tone === "sky"
                          ? "bg-sky-500 text-white"
                          : fx.tone === "green"
                          ? "bg-emerald-500 text-white"
                          : "bg-slate-800 text-white"
                      )}
                    >
                      {fx.text}
                    </span>
                  )}

                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handlePlotClick(plot)}
                    className={cn(
                      "group relative flex h-[126px] w-full max-w-[156px] flex-col items-center justify-end rounded-3xl p-1 transition duration-200 hover:-translate-y-1 active:scale-95 lg:h-[138px]",
                      selectedPlotSlot === plot.slotIndex && "bg-white/40 ring-4 ring-emerald-400 shadow-lg",
                      isReady && "bg-amber-200/25"
                    )}
                  >
                    {plot.status === "growing" && !isReady && (
                      <span className="absolute top-0 z-20 rounded-lg border border-amber-200/80 bg-white/95 px-2 py-0.5 font-mono text-[10px] font-black text-slate-800 shadow">
                        {formatCountdown(remainingMs)}
                      </span>
                    )}

                    {plot.status === "growing" && !isReady && !plot.wateredAt && (
                      <span
                        title="Chạm để tưới nước (-15% thời gian)"
                        className="farm-float absolute right-2 top-4 z-20 text-xl drop-shadow-[0_3px_4px_rgba(14,165,233,0.6)]"
                      >
                        💧
                      </span>
                    )}

                    {plot.hasPest && (
                      <span title="Chạm để diệt sâu (+3 xu)" className="absolute left-1 top-4 z-20 drop-shadow-lg">
                        <PestBugIcon className="h-9 w-9" />
                      </span>
                    )}

                    {/* Cây trồng 3D */}
                    <div className="-mb-6 z-10 flex h-20 items-end justify-center lg:h-22">
                      {plot.status !== "empty" && seed ? (
                        <FarmPlantArt
                          iconKey={seed.iconKey}
                          stage={visualStage}
                          className={cn(
                            "h-20 w-20 drop-shadow-[0_6px_8px_rgba(0,0,0,0.3)] transition duration-200 group-hover:scale-105 lg:h-22 lg:w-22",
                            isReady && "drop-shadow-[0_0_14px_rgba(250,204,21,0.95)]"
                          )}
                        />
                      ) : (
                        <span className="mb-6 rounded-full bg-white/85 px-2.5 py-0.5 text-[10px] font-black text-amber-900 shadow transition group-hover:bg-emerald-500 group-hover:text-white">
                          🌱 Trồng / Đổi chậu
                        </span>
                      )}
                    </div>

                    {/* Chậu cây 3D bóng nổi + chồng xu khi chín */}
                    <div className="relative flex items-end justify-center">
                      <FarmPotArt potCode={plot.potCode} className="h-[3.75rem] w-[5.5rem] shrink-0 drop-shadow-md lg:h-[4.25rem] lg:w-[6.25rem]" />
                      {isReady && (
                        <span className="farm-float absolute -bottom-1 -right-2 z-20 drop-shadow-lg">
                          <CoinStackArt className="h-8 w-10" />
                        </span>
                      )}
                    </div>

                    <span className="mt-0.5 max-w-full truncate rounded-full bg-white/80 px-2 py-0.5 text-[10px] font-black text-emerald-950 shadow-sm">
                      {seed ? seed.name.replace(/^Hạt\s+/i, "") : pot?.name || `Ô #${plot.slotIndex + 1}`}
                    </span>
                  </button>
                </div>
              );
            })}

            {/* Ô mở khóa mới tiếp theo */}
            {profile.nextSlot && (
              <div className="flex flex-col items-center justify-center">
                <button
                  type="button"
                  disabled={busy}
                  onClick={handleUnlockSlot}
                  className="flex h-[118px] w-full max-w-[144px] flex-col items-center justify-center gap-1 rounded-3xl border-2 border-dashed border-emerald-900/35 bg-white/35 p-2 text-center backdrop-blur-xs transition hover:bg-white/55 active:scale-95 lg:h-[130px]"
                >
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/95 text-emerald-800 shadow">
                    <Lock className="h-4 w-4" />
                  </span>
                  <span className="font-display text-xs font-black text-emerald-950">Mở ô #{profile.nextSlot.slotIndex + 1}</span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-white/95 px-2 py-0.5 text-[10px] font-black text-sky-700 shadow-sm">
                    <Gem className="h-3 w-3 text-sky-500" /> {profile.nextSlot.costPoints}đ · Cấp {profile.nextSlot.requiredLevel}
                  </span>
                </button>
              </div>
            )}
          </div>
        </FarmFloatingIsland>
      </main>

      {/* ===== BẢNG CHỌN NGAY TẠI CHẬU: GIEO HẠT HOẶC ĐỔI CHẬU ĐANG SỞ HỮU (không đẩy vào Cửa hàng!) ===== */}
      {(selectedPlotSlot !== null || (activeTool === "plant" && ownedSeeds.length > 0) || (activeTool === "fertilize" && ownedFerts.length > 0)) && (
        <div className="relative z-20 mx-auto mb-1.5 max-w-3xl px-3">
          <div className="rounded-3xl border-2 border-white/75 bg-slate-900/85 px-3.5 py-2.5 text-white shadow-2xl backdrop-blur-md">
            {selectedPlotSlot !== null ? (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/15 pb-2">
                  <div className="flex items-center gap-1.5">
                    <span className="mr-1 font-display text-xs font-black text-amber-300">Ô số {selectedPlotSlot + 1}:</span>
                    <button
                      type="button"
                      onClick={() => setPlotPickerTab("seed")}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-black transition",
                        plotPickerTab === "seed" ? "bg-emerald-400 text-emerald-950 shadow" : "bg-white/10 text-white hover:bg-white/20"
                      )}
                    >
                      🌱 Gieo hạt ({totalSeedCount})
                    </button>
                    <button
                      type="button"
                      onClick={() => setPlotPickerTab("pot")}
                      className={cn(
                        "rounded-full px-3 py-1 text-xs font-black transition",
                        plotPickerTab === "pot" ? "bg-amber-400 text-amber-950 shadow" : "bg-white/10 text-white hover:bg-white/20"
                      )}
                    >
                      🪴 Đổi chậu ({ownedPots.reduce((s, r) => s + r.quantity, 0)})
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() => setSelectedPlotSlot(null)}
                    className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-black text-slate-200 hover:bg-white/25"
                  >
                    ✕
                  </button>
                </div>

                {plotPickerTab === "seed" ? (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {ownedSeeds.length === 0 ? (
                      <div className="flex w-full flex-wrap items-center justify-between gap-2 py-1 text-xs font-bold text-slate-200">
                        <span>Kho hiện chưa có hạt giống nào.</span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPlotSlot(null);
                            setShopOpen(true);
                          }}
                          className="rounded-full bg-emerald-500 px-3 py-1 font-black text-white hover:bg-emerald-400"
                        >
                          Mở Shop mua hạt →
                        </button>
                      </div>
                    ) : (
                      ownedSeeds.map(({ itemCode, quantity, item }) => (
                        <button
                          key={itemCode}
                          type="button"
                          disabled={busy}
                          onClick={async () => {
                            const slot = selectedPlotSlot;
                            setSelectedPlotSlot(null);
                            setSelectedSeed(itemCode);
                            await runAction(() => farmService.plant({ slotIndex: slot, seedCode: itemCode }), {
                              sound: true,
                              slotIndex: slot,
                              fxText: "🌱 Đã gieo!",
                              fxTone: "green",
                            });
                          }}
                          className="flex items-center gap-1.5 rounded-2xl bg-white/15 px-3 py-1.5 text-xs font-black transition hover:bg-emerald-500"
                        >
                          <FarmItemArt item={item} className="h-7 w-7" />
                          <div className="text-left leading-tight">
                            <p>{item.name.replace(/^Hạt\s+/i, "")}</p>
                            <p className="text-[10px] text-amber-200">x{quantity} · {item.effects?.growMinutes}p</p>
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                ) : (
                  <div className="mt-2 flex flex-wrap items-center gap-1.5">
                    {ownedPots.length === 0 ? (
                      <div className="flex w-full flex-wrap items-center justify-between gap-2 py-1 text-xs font-bold text-slate-200">
                        <span>
                          Đang đặt: <b className="text-amber-300">{catalogMap.get(activePlotDoc?.potCode)?.name || "Chậu Đất Nung"}</b> · Chưa có chậu dự phòng trong kho.
                        </span>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedPlotSlot(null);
                            setShopOpen(true);
                          }}
                          className="rounded-full bg-amber-400 px-3 py-1 font-black text-amber-950 hover:bg-amber-300"
                        >
                          Xem chậu ở Shop →
                        </button>
                      </div>
                    ) : (
                      ownedPots.map(({ itemCode, quantity, item }) => {
                        const isSame = activePlotDoc?.potCode === itemCode;
                        return (
                          <button
                            key={itemCode}
                            type="button"
                            disabled={busy || isSame}
                            onClick={async () => {
                              const slot = selectedPlotSlot;
                              setSelectedPlotSlot(null);
                              await handleEquipPot(slot, itemCode, { inModal: false });
                            }}
                            className={cn(
                              "flex items-center gap-1.5 rounded-2xl px-3 py-1.5 text-xs font-black transition",
                              isSame
                                ? "cursor-default bg-white/10 text-slate-400"
                                : "bg-white/15 text-white hover:bg-amber-400 hover:text-amber-950"
                            )}
                          >
                            <FarmPotArt potCode={itemCode} className="h-7 w-9" />
                            <div className="text-left leading-tight">
                              <p>{item.name} {isSame ? "(đang đặt)" : ""}</p>
                              <p className="text-[10px] opacity-85">
                                x{quantity}
                                {item.effects?.speedBonusPct > 0 ? ` · -${item.effects.speedBonusPct}% tg` : ""}
                                {item.effects?.yieldBonus > 0 ? ` · +${item.effects.yieldBonus} quả` : ""}
                              </p>
                            </div>
                          </button>
                        );
                      })
                    )}
                  </div>
                )}
              </div>
            ) : activeTool === "plant" ? (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {ownedSeeds.map(({ itemCode, quantity, item }) => (
                  <button
                    key={itemCode}
                    type="button"
                    onClick={() => setSelectedSeed(itemCode)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-black transition",
                      selectedSeed === itemCode ? "bg-emerald-400 text-emerald-950" : "bg-white/15 hover:bg-white/25"
                    )}
                  >
                    <FarmItemArt item={item} className="h-6 w-6" />
                    <span>{item.name.replace(/^Hạt\s+/i, "")}</span>
                    <span className="opacity-80">x{quantity}</span>
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex flex-wrap items-center justify-center gap-1.5">
                {ownedFerts.map(({ itemCode, quantity, item }) => (
                  <button
                    key={itemCode}
                    type="button"
                    onClick={() => setSelectedFert(itemCode)}
                    className={cn(
                      "flex items-center gap-1.5 rounded-xl px-2.5 py-1 text-xs font-black transition",
                      selectedFert === itemCode ? "bg-amber-300 text-amber-950" : "bg-white/15 hover:bg-white/25"
                    )}
                  >
                    <FarmItemArt item={item} className="h-6 w-6" />
                    <span>{item.name} (-{item.effects?.reduceMinutes}p)</span>
                    <span className="opacity-80">x{quantity}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ===== THANH THAO TÁC ĐỒNG LOẠT + TRỢ LỰC HỌC TẬP + CÔNG CỤ ĐÁY DẠNG GAME DOCK ===== */}
      <footer className="relative z-20 flex shrink-0 flex-col items-center gap-1.5 px-3 pb-2.5 sm:pb-3">
        {/* Thanh thao tác nhanh đồng loạt cho tất cả chậu (chỉ hiện các nút đang thực hiện được) */}
        {(unwateredPlotsCount > 0 ||
          (pestPlotsCount > 0 && totalPestCount > 0) ||
          readyPlots.length > 0 ||
          (emptyPlotsCount > 0 && ownedSeeds.length > 0) ||
          (growingPlotsCount > 0 && ownedFerts.length > 0) ||
          studyBoostAvailable > 0) && (
          <div className="flex flex-wrap items-center justify-center gap-1.5">
            {studyBoostAvailable > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleApplyStudyBoost("garden")}
                title="Dùng 1 lượt Trợ lực Học tập tăng tốc toàn bộ cây đang trồng (-25% / ≥3 phút)"
                className="inline-flex items-center gap-1 rounded-full border-2 border-yellow-200 bg-gradient-to-r from-violet-600 to-fuchsia-500 px-3 py-1 text-[11px] font-black text-white shadow-lg transition hover:scale-105"
              >
                ⚡ Tăng tốc vườn ({studyBoostAvailable})
              </button>
            )}
            {emptyPlotsCount > 0 && ownedSeeds.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleBatchAction("plant_all", selectedSeed || ownedSeeds[0].itemCode)}
                className="inline-flex items-center gap-1 rounded-full border border-white/80 bg-emerald-600/90 px-3 py-1 text-[11px] font-black text-white shadow transition hover:bg-emerald-500"
              >
                🌱 Gieo hết ({Math.min(emptyPlotsCount, inventoryMap.get(selectedSeed || ownedSeeds[0].itemCode) || 0)})
              </button>
            )}
            {unwateredPlotsCount > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleBatchAction("water_all")}
                className="inline-flex items-center gap-1 rounded-full border border-white/80 bg-sky-600/90 px-3 py-1 text-[11px] font-black text-white shadow transition hover:bg-sky-500"
              >
                💧 Tưới hết ({unwateredPlotsCount})
              </button>
            )}
            {growingPlotsCount > 0 && ownedFerts.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleBatchAction("fertilize_all", selectedFert || ownedFerts[0].itemCode)}
                className="inline-flex items-center gap-1 rounded-full border border-white/80 bg-amber-600/90 px-3 py-1 text-[11px] font-black text-white shadow transition hover:bg-amber-500"
              >
                🧪 Bón hết ({Math.min(growingPlotsCount, inventoryMap.get(selectedFert || ownedFerts[0].itemCode) || 0)})
              </button>
            )}
            {pestPlotsCount > 0 && totalPestCount > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleBatchAction("pesticide_all", "pest_spray")}
                className="inline-flex items-center gap-1 rounded-full border border-white/80 bg-rose-600/90 px-3 py-1 text-[11px] font-black text-white shadow transition hover:bg-rose-500"
              >
                🧴 Diệt sâu hết ({Math.min(pestPlotsCount, totalPestCount)})
              </button>
            )}
            {readyPlots.length > 0 && (
              <button
                type="button"
                disabled={busy}
                onClick={() => handleBatchAction("harvest_all")}
                className="inline-flex items-center gap-1 rounded-full border-2 border-yellow-200 bg-gradient-to-r from-amber-400 to-orange-500 px-3.5 py-1 text-[11px] font-black text-amber-950 shadow-lg transition hover:scale-105"
              >
                🧺 Thu hoạch hết ({readyPlots.length})
              </button>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-1.5 rounded-[1.75rem] border-2 border-slate-300/60 bg-slate-900/75 px-3 py-2 text-white shadow-[0_12px_30px_rgba(0,0,0,0.55)] backdrop-blur-md sm:gap-2.5 sm:px-5">
          {[
            { key: "smart", icon: "👆", label: "Chạm nhanh", badge: "" },
            { key: "plant", icon: "🌱", label: "Gieo hạt", badge: `x${totalSeedCount}` },
            { key: "water", icon: "💧", label: "Tưới", badge: "Free" },
            { key: "fertilize", icon: "🧪", label: "Phân", badge: `x${totalFertCount}` },
            { key: "pesticide", icon: "🧴", label: "Trừ sâu", badge: `x${totalPestCount}` },
            { key: "harvest", icon: "🧺", label: "Thu hoạch", badge: readyPlots.length ? `${readyPlots.length}` : "" },
            { key: "clear", icon: "⛏️", label: "Xẻng", badge: "" },
          ].map((tool) => {
            const active = activeTool === tool.key;
            return (
              <button
                key={tool.key}
                type="button"
                onClick={() => {
                  setActiveTool(tool.key);
                  setSelectedPlotSlot(null);
                }}
                className={cn(
                  "relative flex items-center gap-1.5 rounded-2xl px-2.5 py-2 text-xs font-black transition sm:px-3.5 sm:text-sm",
                  active
                    ? "-translate-y-1 bg-gradient-to-b from-yellow-300 to-amber-500 text-amber-950 shadow-[0_4px_0_0_#92400e] ring-2 ring-white"
                    : "bg-white/15 text-white hover:bg-white/25"
                )}
              >
                <span className="text-lg leading-none">{tool.icon}</span>
                <span className="hidden sm:inline">{tool.label}</span>
                {tool.badge && (
                  <span
                    className={cn(
                      "rounded-full px-1.5 py-0.5 text-[10px] font-black leading-none",
                      active ? "bg-amber-950/20 text-amber-950" : "bg-black/45 text-amber-200"
                    )}
                  >
                    {tool.badge}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </footer>

      {/* Modals Cửa hàng, Kho, Đơn hàng, Nhiệm vụ & Khu vực Pet */}
      {shopOpen && (
        <FarmShopModal
          initialTab={shopInitialTab}
          catalog={farm.catalog}
          inventoryMap={inventoryMap}
          profile={profile}
          userPoints={farm.userPoints}
          busy={busy}
          statusMsg={modalStatus}
          onBuy={handleBuy}
          onClose={() => {
            setShopOpen(false);
            setShopInitialTab("seed");
          }}
        />
      )}

      {invOpen && (
        <FarmInventoryModal
          catalogMap={catalogMap}
          inventory={inventory}
          plots={plots}
          busy={busy}
          statusMsg={modalStatus}
          onSelectSeed={(code) => {
            setSelectedSeed(code);
            setActiveTool("plant");
          }}
          onSelectTool={(tool, code) => {
            setActiveTool(tool);
            if (tool === "fertilize" && code) setSelectedFert(code);
          }}
          onEquipPot={(slotIdx, potCode) => handleEquipPot(slotIdx, potCode, { inModal: true })}
          onOpenShop={() => {
            setModalStatus(null);
            setShopOpen(true);
          }}
          onClose={() => setInvOpen(false)}
        />
      )}

      {ordersOpen && (
        <FarmOrdersModal
          initialTab={ordersInitialTab}
          ordersData={ordersData}
          catalog={farm.catalog}
          inventoryMap={inventoryMap}
          goldCoins={profile.goldCoins || 0}
          userPoints={farm.userPoints || 0}
          busy={busy}
          statusMsg={modalStatus}
          onFulfill={handleFulfillOrder}
          onSkipNpc={handleSkipNpcOrder}
          onCreateFriendOrder={handleCreateFriendOrder}
          onCancelFriendOrder={handleCancelFriendOrder}
          onExchange={handleExchangeGold}
          onClose={() => setOrdersOpen(false)}
        />
      )}

      {questsOpen && (
        <FarmQuestsModal
          questsData={questsData}
          busy={busy}
          statusMsg={modalStatus}
          onClaimDaily={handleClaimDailyQuest}
          onClaimJourneyDay={handleClaimJourneyDay}
          onStartNextCycle={handleStartNextCycle}
          onApplyStudyBoost={(mode) => handleApplyStudyBoost(mode, { inModal: true })}
          onClose={() => setQuestsOpen(false)}
        />
      )}

      {petsOpen && (
        <FarmPetsModal
          petsState={petsState}
          catalog={farm.catalog}
          inventoryMap={inventoryMap}
          currentServerMs={currentServerMs}
          studyBoost={questsData?.studyBoost}
          busy={busy}
          statusMsg={modalStatus}
          onHatch={handleHatchEgg}
          onWarm={handleWarmEgg}
          onFeed={handleFeedPet}
          onPlay={handlePlayPet}
          onEquipBed={handleEquipPetBed}
          onRest={handleRestPet}
          onClaimGift={handleClaimPetGift}
          onRename={handleRenamePet}
          onApplyStudyBoost={(mode) => handleApplyStudyBoost(mode, { inModal: true })}
          onOpenShopPetTab={() => {
            setPetsOpen(false);
            setModalStatus(null);
            setShopInitialTab("pet");
            setShopOpen(true);
          }}
          onClose={() => setPetsOpen(false)}
        />
      )}

      {friendsOpen && (
        <FarmFriendsVisitModal
          season={activeSeason}
          friendsData={friendsData}
          visitData={visitData}
          loadingVisit={loadingVisit}
          busy={busy}
          statusMsg={modalStatus}
          onSelectFriend={handleVisitFriend}
          onBackToList={() => {
            setVisitData(null);
            setModalStatus(null);
          }}
          onHelpPlot={handleHelpFriendPlot}
          onClose={() => {
            setFriendsOpen(false);
            setVisitData(null);
          }}
        />
      )}
    </div>
  );
}
