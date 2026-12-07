const express = require("express");
const router = express.Router();
const authMiddleware = require("../../middleware/authMiddleware");
const adminMiddleware = require("../../middleware/adminMiddleware");
const getDashboardStats = require("../../controller/adminController/getDashboardStats");

router.get("/dashboard", authMiddleware, adminMiddleware, getDashboardStats);
module.exports = router;
