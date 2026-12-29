const siteThemeService = require("../services/siteThemeService");
const handle = require("../utils/asyncHandler");

const getPublicTheme = handle(async (_req, res) => {
  res.json({ success: true, data: await siteThemeService.getSiteTheme() });
});

const updateTheme = handle(async (req, res) => {
  res.json({
    success: true,
    data: await siteThemeService.updateSiteTheme(req.user, req.body),
    message: "Đã cập nhật giao diện mùa/lễ hội",
  });
});

module.exports = { getPublicTheme, updateTheme };
