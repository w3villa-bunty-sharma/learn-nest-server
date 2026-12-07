const express = require("express");
const router = express.Router();

const authMiddleware = require("../../middleware/authMiddleware");

const {
  getAvailableSubscriptionPlans,
  getMySubscription,
  createSubscriptionOrder,
  verifySubscriptionPayment,
} = require("../../controller/userController/subscriptionController");

// Get available subscription plans for logged-in users
router.get(
  "/plans",
  authMiddleware,
  getAvailableSubscriptionPlans
);


// Get current user's subscription
router.get(
  "/my-subscription",
  authMiddleware,
  getMySubscription
);

router.post("/orders", authMiddleware, createSubscriptionOrder);
router.post("/verify", authMiddleware, verifySubscriptionPayment);

module.exports = router;