
const { pool } = require("../../config/db");

const createSubscriptionPlan = async (req, res) => {
  try {
    return res.status(403).json({
      success: false,
      message:
        "Creating new subscription plans is not allowed. Only Free, Silver and Gold plans are supported.",
    });
  } catch (error) {
    console.error("Create plan error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to process subscription plan request",
    });
  }
};

module.exports = createSubscriptionPlan;
