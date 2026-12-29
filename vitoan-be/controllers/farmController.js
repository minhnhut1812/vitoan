const farmService = require("../services/farmService");
const farmOrderService = require("../services/farmOrderService");
const farmQuestService = require("../services/farmQuestService");
const farmPetService = require("../services/farmPetService");
const farmSocialService = require("../services/farmSocialService");
const handle = require("../utils/asyncHandler");

const getState = handle(async (req, res) => {
  res.json({ success: true, data: await farmService.getState(req.user._id) });
});

const buyItem = handle(async (req, res) => {
  const result = await farmService.buyItem(req.user._id, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const unlockSlot = handle(async (req, res) => {
  const result = await farmService.unlockSlot(req.user._id);
  res.json({ success: true, message: result.message, data: result });
});

const equipPot = handle(async (req, res) => {
  const result = await farmService.equipPot(req.user._id, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const plantSeed = handle(async (req, res) => {
  const result = await farmService.plantSeed(req.user._id, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const waterPlot = handle(async (req, res) => {
  const result = await farmService.waterPlot(req.user._id, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const fertilizePlot = handle(async (req, res) => {
  const result = await farmService.fertilizePlot(req.user._id, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const pesticidePlot = handle(async (req, res) => {
  const result = await farmService.pesticidePlot(req.user._id, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const harvestPlot = handle(async (req, res) => {
  const result = await farmService.harvestPlot(req.user._id, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const clearPlot = handle(async (req, res) => {
  const result = await farmService.clearPlot(req.user._id, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const batchPlots = handle(async (req, res) => {
  const result = await farmService.batchPlotsAction(req.user._id, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const listOrders = handle(async (req, res) => {
  res.json({ success: true, data: await farmOrderService.listOrders(req.user._id) });
});

const fulfillOrder = handle(async (req, res) => {
  const result = await farmOrderService.fulfillOrder(req.user._id, req.params.id);
  res.json({ success: true, message: result.message, data: result });
});

const skipNpcOrder = handle(async (req, res) => {
  const result = await farmOrderService.skipNpcOrder(req.user._id, req.params.id);
  res.json({ success: true, message: result.message, data: result });
});

const createFriendOrder = handle(async (req, res) => {
  const result = await farmOrderService.createFriendOrder(req.user._id, req.body);
  res.status(201).json({ success: true, message: result.message, data: result });
});

const cancelFriendOrder = handle(async (req, res) => {
  const result = await farmOrderService.cancelFriendOrder(req.user._id, req.params.id);
  res.json({ success: true, message: result.message, data: result });
});

const exchangeGold = handle(async (req, res) => {
  const result = await farmOrderService.exchangeGoldToPoints(req.user._id, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const getQuests = handle(async (req, res) => {
  res.json({ success: true, data: await farmQuestService.getQuests(req.user._id) });
});

const claimDailyQuest = handle(async (req, res) => {
  const result = await farmQuestService.claimDailyQuest(req.user._id, req.params.questCode);
  res.json({ success: true, message: result.message, data: result });
});

const claimJourneyDay = handle(async (req, res) => {
  const result = await farmQuestService.claimJourneyDay(req.user._id, req.params.day);
  res.json({ success: true, message: result.message, data: result });
});

const startNextJourneyCycle = handle(async (req, res) => {
  const result = await farmQuestService.startNextJourneyCycle(req.user._id);
  res.json({ success: true, message: result.message, data: result });
});

const getPets = handle(async (req, res) => {
  res.json({ success: true, data: await farmPetService.getPetsState(req.user._id) });
});

const hatchEgg = handle(async (req, res) => {
  const result = await farmPetService.hatchEgg(req.user._id, req.body);
  res.status(201).json({ success: true, message: result.message, data: result });
});

const warmEgg = handle(async (req, res) => {
  const result = await farmPetService.warmEgg(req.user._id, req.params.id);
  res.json({ success: true, message: result.message, data: result });
});

const feedPet = handle(async (req, res) => {
  const result = await farmPetService.feedPet(req.user._id, req.params.id, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const playWithPet = handle(async (req, res) => {
  const result = await farmPetService.playWithPet(req.user._id, req.params.id, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const equipPetBed = handle(async (req, res) => {
  const result = await farmPetService.equipPetBed(req.user._id, req.params.id, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const restPet = handle(async (req, res) => {
  const result = await farmPetService.restPet(req.user._id, req.params.id);
  res.json({ success: true, message: result.message, data: result });
});

const claimPetDailyGift = handle(async (req, res) => {
  const result = await farmPetService.claimPetDailyGift(req.user._id, req.params.id);
  res.json({ success: true, message: result.message, data: result });
});

const renamePet = handle(async (req, res) => {
  const result = await farmPetService.renamePet(req.user._id, req.params.id, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const applyStudyBoost = handle(async (req, res) => {
  const result = await farmQuestService.applyStudyBoost(req.user._id, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const listFriendsGardens = handle(async (req, res) => {
  res.json({ success: true, data: await farmSocialService.listFriendsGardens(req.user._id) });
});

const visitFriendGarden = handle(async (req, res) => {
  res.json({ success: true, data: await farmSocialService.visitFriendGarden(req.user._id, req.params.friendId) });
});

const helpFriendPlot = handle(async (req, res) => {
  const result = await farmSocialService.helpFriendPlot(req.user._id, req.params.friendId, req.body);
  res.json({ success: true, message: result.message, data: result });
});

const shareFarm = handle(async (req, res) => {
  const result = await farmSocialService.shareFarmToFeed(req.user._id, req.body);
  res.status(201).json({ success: true, message: result.message, data: result });
});

module.exports = {
  getState,
  buyItem,
  unlockSlot,
  equipPot,
  plantSeed,
  waterPlot,
  fertilizePlot,
  pesticidePlot,
  harvestPlot,
  clearPlot,
  batchPlots,
  listOrders,
  fulfillOrder,
  skipNpcOrder,
  createFriendOrder,
  cancelFriendOrder,
  exchangeGold,
  getQuests,
  claimDailyQuest,
  claimJourneyDay,
  startNextJourneyCycle,
  applyStudyBoost,
  getPets,
  hatchEgg,
  warmEgg,
  feedPet,
  playWithPet,
  equipPetBed,
  restPet,
  claimPetDailyGift,
  renamePet,
  listFriendsGardens,
  visitFriendGarden,
  helpFriendPlot,
  shareFarm,
};
