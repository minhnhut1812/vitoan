const express = require("express");
const ctrl = require("../controllers/farmController");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect, authorize("Student"));

router.get("/state", ctrl.getState);
router.post("/shop/buy", ctrl.buyItem);
router.post("/plots/unlock", ctrl.unlockSlot);
router.post("/plots/equip-pot", ctrl.equipPot);
router.post("/plots/plant", ctrl.plantSeed);
router.post("/plots/water", ctrl.waterPlot);
router.post("/plots/fertilize", ctrl.fertilizePlot);
router.post("/plots/pesticide", ctrl.pesticidePlot);
router.post("/plots/harvest", ctrl.harvestPlot);
router.post("/plots/clear", ctrl.clearPlot);
router.post("/plots/batch", ctrl.batchPlots);

// Đơn hàng (NPC & Bạn bè) + Quy đổi 10 Xu vàng = 1 Điểm thưởng học tập
router.get("/orders", ctrl.listOrders);
router.post("/orders/friend", ctrl.createFriendOrder);
router.post("/orders/:id/fulfill", ctrl.fulfillOrder);
router.post("/orders/:id/skip", ctrl.skipNpcOrder);
router.delete("/orders/:id", ctrl.cancelFriendOrder);
router.post("/exchange", ctrl.exchangeGold);

// Nhiệm vụ Nông trại Hàng ngày & Chuỗi Nhiệm vụ Học tập 30 Ngày
router.get("/quests", ctrl.getQuests);
router.post("/quests/daily/:questCode/claim", ctrl.claimDailyQuest);
router.post("/quests/journey/:day/claim", ctrl.claimJourneyDay);
router.post("/quests/journey/next-cycle", ctrl.startNextJourneyCycle);
router.post("/quests/study-boost", ctrl.applyStudyBoost);

// Khu vực Pet (Ấp trứng, Ủ ấm, Cho ăn, Chơi đồ chơi, Đặt giường & Nghỉ ngơi, Quà ngày)
router.get("/pets", ctrl.getPets);
router.post("/pets/hatch", ctrl.hatchEgg);
router.post("/pets/:id/warm", ctrl.warmEgg);
router.post("/pets/:id/feed", ctrl.feedPet);
router.post("/pets/:id/play", ctrl.playWithPet);
router.post("/pets/:id/equip-bed", ctrl.equipPetBed);
router.post("/pets/:id/rest", ctrl.restPet);
router.post("/pets/:id/gift", ctrl.claimPetDailyGift);
router.patch("/pets/:id/rename", ctrl.renamePet);

// Cộng đồng Nông trại: Thăm vườn bạn bè, Giúp tưới/bắt sâu hộ & Khoe lên Bảng tin 1 chạm
router.get("/friends", ctrl.listFriendsGardens);
router.get("/friends/:friendId", ctrl.visitFriendGarden);
router.post("/friends/:friendId/help", ctrl.helpFriendPlot);
router.post("/share", ctrl.shareFarm);

module.exports = router;
