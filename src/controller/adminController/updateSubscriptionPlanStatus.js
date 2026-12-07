
const { pool } = require("../../config/db");

const updateSubscriptionPlanStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid plan ID",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    // Free Plan cannot be deactivated
    if (!isActive) {
      const planResult = await pool.query(
        `
          SELECT plan_code
          FROM subscription_plans
          WHERE id = $1
        `,
        [id],
      );

      if (planResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: "Subscription plan not found",
        });
      }

      if (planResult.rows[0].plan_code === "FREE") {
        return res.status(400).json({
          success: false,
          message: "Free Plan cannot be deactivated",
        });
      }
    }

    const result = await pool.query(
      `
        UPDATE subscription_plans
        SET
          is_active = $1,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
        RETURNING id, plan_code, name, is_active
      `,
      [isActive, id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Subscription plan not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Plan activated successfully"
        : "Plan deactivated successfully",
      plan: result.rows[0],
    });
  } catch (error) {
    console.error("Update plan status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update plan status",
    });
  }
};

module.exports = updateSubscriptionPlanStatus;
