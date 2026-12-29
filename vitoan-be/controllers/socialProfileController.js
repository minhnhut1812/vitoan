const socialProfileService = require("../services/socialProfileService");
const handle = require("../utils/asyncHandler");

const getProfile = handle(async (req, res) => {
  res.json({ success: true, data: await socialProfileService.getPublicProfile(req.user, req.params.id) });
});

const updateMySocialProfile = handle(async (req, res) => {
  res.json({
    success: true,
    data: await socialProfileService.updateMySocialProfile(req.user, req.body),
    message: "Đã cập nhật trang cá nhân",
  });
});

module.exports = { getProfile, updateMySocialProfile };
