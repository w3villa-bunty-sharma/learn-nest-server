
const { pool } = require("../../config/db");

const FIXED_PLANS = {
 FREE: {
  price: 0,
  durationHours: 1,
  },
  SILVER: {
    price: 2500,
    durationHours: 6,
  },
  GOLD: {
    price: 5000,
    durationHours: 12,
  },
};

const updateSubscriptionPlan = async (req, res) => {
  const client = await pool.connect();

  try {
    const { id } = req.params;
    const { name, description, price, testSeriesIds } = req.body;

    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid plan ID",
      });
    }

    if (!name || typeof name !== "string" || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Plan name is required",
      });
    }

    if (
      typeof description !== "string" &&
      description !== null &&
      description !== undefined
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid plan description",
      });
    }

    if (!Array.isArray(testSeriesIds) || testSeriesIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Select at least one test series",
      });
    }

    const ids = [...new Set(testSeriesIds.map(Number))];

    if (ids.some((seriesId) => !Number.isSafeInteger(seriesId) || seriesId <= 0)) {
      return res.status(400).json({
        success: false,
        message: "Invalid test series ID",
      });
    }

    await client.query("BEGIN");

    const existingPlan = await client.query(
      `
        SELECT id, plan_code, price_paise, duration_hours
        FROM subscription_plans
        WHERE id = $1
        FOR UPDATE
      `,
      [id],
    );

    if (existingPlan.rows.length === 0) {
      await client.query("ROLLBACK");

      return res.status(404).json({
        success: false,
        message: "Subscription plan not found",
      });
    }

    const currentPlan = existingPlan.rows[0];
    const fixedPlan = FIXED_PLANS[currentPlan.plan_code];

    if (!fixedPlan) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Invalid subscription plan",
      });
    }

    const planPrice = Number(price);

    if (!Number.isFinite(planPrice) || planPrice < 0) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Invalid plan price",
      });
    }

    if (planPrice !== fixedPlan.price) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: `${currentPlan.plan_code} plan price is fixed at ₹${fixedPlan.price.toLocaleString("en-IN")}`,
      });
    }

    if (currentPlan.duration_hours !== fixedPlan.durationHours) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Existing plan duration does not match the fixed plan configuration",
      });
    }

    const seriesResult = await client.query(
      `
        SELECT id
        FROM test_series
        WHERE id = ANY($1::bigint[])
          AND is_active = TRUE
      `,
      [ids],
    );

    if (seriesResult.rows.length !== ids.length) {
      await client.query("ROLLBACK");

      return res.status(400).json({
        success: false,
        message: "Some test series are invalid or inactive",
      });
    }

    const updatedPlan = await client.query(
      `
        UPDATE subscription_plans
        SET
          name = $1,
          description = $2,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $3
        RETURNING *
      `,
      [
        name.trim(),
        description?.trim() || null,
        id,
      ],
    );

    await client.query(
      `DELETE FROM plan_test_series WHERE plan_id = $1`,
      [id],
    );

    for (const seriesId of ids) {
      await client.query(
        `
          INSERT INTO plan_test_series (plan_id, test_series_id)
          VALUES ($1, $2)
        `,
        [id, seriesId],
      );
    }

    await client.query("COMMIT");

    return res.status(200).json({
      success: true,
      message: "Subscription plan updated successfully",
      plan: updatedPlan.rows[0],
    });
  } catch (error) {
    await client.query("ROLLBACK");

    console.error("Update plan error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update subscription plan",
    });
  } finally {
    client.release();
  }
};

module.exports = updateSubscriptionPlan;
