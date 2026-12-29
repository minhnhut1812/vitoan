const express = require("express");
const handle = require("../utils/asyncHandler");
const adminFarmService = require("../services/adminFarmService");
const { protect, authorize } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(protect, authorize("Operator"));

router.get(
  "/overview",
  handle(async (req, res) => {
    res.json({ success: true, data: await adminFarmService.getOverview() });
  })
);

router.get(
  "/catalog",
  handle(async (req, res) => {
    res.json({ success: true, data: await adminFarmService.listCatalog() });
  })
);

router.patch(
  "/catalog/:code",
  handle(async (req, res) => {
    const updated = await adminFarmService.updateCatalogItem(req.params.code, req.body);
    res.json({ success: true, message: `Đã cập nhật ${updated.name}`, data: updated });
  })
);

router.get(
  "/config",
  handle(async (req, res) => {
    res.json({ success: true, data: await adminFarmService.getConfig() });
  })
);

router.put(
  "/config",
  handle(async (req, res) => {
    const updated = await adminFarmService.updateConfig(req.body);
    res.json({ success: true, message: "Đã lưu cấu hình cân bằng Nông trại!", data: updated });
  })
);

module.exports = router;
