const express = require("express");
const router = express.Router();
const authMiddleware = require("../../middleware/authMiddleware");
const adminMiddleware = require("../../middleware/adminMiddleware");
const getAllTestSeries = require("../../controller/adminController/getAllTestSeries");
const createTestSeries = require("../../controller/adminController/createTestSeries");
const updateTestSeries = require("../../controller/adminController/updateTestSeries");
const updateTestSeriesStatus = require("../../controller/adminController/updateTestSeriesStatus");
const getTestSeriesQuestions = require("../../controller/adminController/getTestSeriesQuestions");

router.get("/test-series", authMiddleware, adminMiddleware, getAllTestSeries);
router.post("/test-series", authMiddleware, adminMiddleware, createTestSeries);
router.put("/test-series/:id", authMiddleware, adminMiddleware, updateTestSeries);
router.patch("/test-series/:id/status", authMiddleware, adminMiddleware, updateTestSeriesStatus);
router.get("/test-series/:id/questions", authMiddleware, adminMiddleware, getTestSeriesQuestions);
module.exports = router;
