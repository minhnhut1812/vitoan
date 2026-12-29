const express = require("express");
const { getPublicTheme } = require("../controllers/siteThemeController");

const router = express.Router();
router.get("/", getPublicTheme);

module.exports = router;
