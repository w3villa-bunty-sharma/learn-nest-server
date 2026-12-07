const express = require("express");
const router = express.Router();
const authMiddleware = require("../../middleware/authMiddleware");
const adminMiddleware = require("../../middleware/adminMiddleware");
const getAllSubscriptionPlans = require("../../controller/adminController/getAllSubscriptionPlans");
const createSubscriptionPlan = require("../../controller/adminController/createSubscriptionPlan");
const updateSubscriptionPlan = require("../../controller/adminController/updateSubscriptionPlan");
const updateSubscriptionPlanStatus = require("../../controller/adminController/updateSubscriptionPlanStatus");

router.get("/subscription-plans", authMiddleware, adminMiddleware, getAllSubscriptionPlans);
router.post("/subscription-plans", authMiddleware, adminMiddleware, createSubscriptionPlan);
router.put("/subscription-plans/:id", authMiddleware, adminMiddleware, updateSubscriptionPlan);
router.patch("/subscription-plans/:id/status", authMiddleware, adminMiddleware, updateSubscriptionPlanStatus);
module.exports = router;
