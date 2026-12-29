// ============================================================================
// CẤU HÌNH NỀN & HIỆU ỨNG THEO MÙA / LỄ HỘI (Noel, Tết, Trung thu, Xuân/Hạ/Thu)
// ============================================================================
const SiteThemeConfig = require("../models/SiteThemeConfig");
const { THEME_KEYS } = require("../models/SiteThemeConfig");
const { badRequest } = require("../utils/httpError");
const { getIO } = require("./socket");

const THEME_CATALOG = [
  { key: "christmas", name: "Giáng sinh (Noel)", period: "10/12 – 31/12", desc: "Tuyết rơi nhẹ, ánh đèn mùa đông & cây thông Noel ấm áp" },
  { key: "tet", name: "Tết Nguyên Đán", period: "01/01 – 20/02", desc: "Hoa mai vàng, hoa đào hồng bay, đèn lồng & sắc xuân rực rỡ" },
  { key: "spring", name: "Mùa xuân tươi mới", period: "21/02 – 30/04", desc: "Nền trời xuân trong trẻo, cánh hoa đào & lá non bay nhẹ" },
  { key: "summer", name: "Mùa hè năng động", period: "01/05 – 15/08", desc: "Bầu trời biển xanh mát, ánh nắng dịu & bong bóng mùa hè" },
  { key: "mid_autumn", name: "Tết Trung thu", period: "16/08 – 10/10", desc: "Trăng rằm lung linh, đèn lồng & sao vàng lấp lánh" },
  { key: "autumn", name: "Mùa thu & 20/11", period: "11/10 – 25/11", desc: "Sắc vàng cam ấm áp, lá phong & lá thu rơi dịu dàng" },
  { key: "default", name: "ViToan Sống động", period: "Quanh năm", desc: "Nền bầu trời học đường pastel rực rỡ, mây bồng bềnh & sao nhẹ" },
];

// Tự động xác định chủ đề theo ngày/tháng hiện tại (giờ địa phương).
function resolveAutoTheme(date = new Date()) {
  const m = date.getMonth() + 1;
  const d = date.getDate();
  const md = m * 100 + d;

  if (md >= 1210 && md <= 1231) return "christmas";
  if (md >= 101 && md <= 220) return "tet";
  if (md >= 221 && md <= 430) return "spring";
  if (md >= 501 && md <= 815) return "summer";
  if (md >= 816 && md <= 1010) return "mid_autumn";
  if (md >= 1011 && md <= 1125) return "autumn";
  return "default";
}

async function getSiteTheme() {
  let cfg = await SiteThemeConfig.findOne({ key: "main" }).populate("updatedBy", "fullName username").lean();
  if (!cfg) {
    cfg = {
      mode: "auto",
      theme: "default",
      intensity: "medium",
      effectsEnabled: true,
      bannerText: "",
      updatedAt: null,
      updatedBy: null,
    };
  }
  const autoTheme = resolveAutoTheme(new Date());
  const activeTheme = cfg.mode === "manual" ? cfg.theme : autoTheme;
  return {
    mode: cfg.mode || "auto",
    theme: cfg.theme || "default",
    autoTheme,
    activeTheme,
    intensity: cfg.intensity || "medium",
    effectsEnabled: cfg.effectsEnabled !== false,
    bannerText: cfg.bannerText || "",
    updatedAt: cfg.updatedAt || null,
    updatedBy: cfg.updatedBy ? { fullName: cfg.updatedBy.fullName, username: cfg.updatedBy.username } : null,
    catalog: THEME_CATALOG,
  };
}

async function updateSiteTheme(adminUser, body = {}) {
  const update = { updatedBy: adminUser._id };
  if (body.mode !== undefined) {
    if (!["auto", "manual"].includes(body.mode)) throw badRequest("Chế độ hiển thị không hợp lệ");
    update.mode = body.mode;
  }
  if (body.theme !== undefined) {
    if (!THEME_KEYS.includes(body.theme)) throw badRequest("Chủ đề mùa/lễ hội không hợp lệ");
    update.theme = body.theme;
  }
  if (body.intensity !== undefined) {
    if (!["light", "medium", "vivid"].includes(body.intensity)) throw badRequest("Mức hiệu ứng không hợp lệ");
    update.intensity = body.intensity;
  }
  if (body.effectsEnabled !== undefined) {
    update.effectsEnabled = !!body.effectsEnabled;
  }
  if (body.bannerText !== undefined) {
    const txt = String(body.bannerText || "").trim();
    if (txt.length > 140) throw badRequest("Lời chúc tối đa 140 ký tự");
    update.bannerText = txt;
  }

  await SiteThemeConfig.findOneAndUpdate(
    { key: "main" },
    { $set: update, $setOnInsert: { key: "main" } },
    { upsert: true, returnDocument: "after" }
  );

  const resolved = await getSiteTheme();
  const io = getIO();
  if (io) io.emit("site:theme_update", resolved);
  return resolved;
}

module.exports = { THEME_CATALOG, resolveAutoTheme, getSiteTheme, updateSiteTheme };
