
const { pool } = require("../../config/db");

const getAllSubscriptionPlans = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        sp.*,

        COALESCE(
          json_agg(
            json_build_object(
              'id', ts.id,
              'title', ts.title,
              'category', ts.category,
              'isActive', ts.is_active
            )
          ) FILTER (WHERE ts.id IS NOT NULL),
          '[]'
        ) AS test_series,

        (
          SELECT COUNT(DISTINCT us.user_id)::int
          FROM user_subscriptions us
          WHERE us.plan_id = sp.id
        ) AS total_purchases,

        (
          SELECT COUNT(DISTINCT us.user_id)::int
          FROM user_subscriptions us
          WHERE us.plan_id = sp.id
            AND us.status = 'active'
            AND us.started_at <= CURRENT_TIMESTAMP
            AND us.expires_at > CURRENT_TIMESTAMP
        ) AS currently_active,

        (
          SELECT COALESCE(
            json_agg(
              json_build_object(
                'user_id', subscribers.user_id,
                'name', subscribers.name,
                'email', subscribers.email,
                'status', subscribers.status,
                'is_current', subscribers.is_current,
                'purchased_at', subscribers.purchased_at,
                'started_at', subscribers.started_at,
                'expires_at', subscribers.expires_at
              )
              ORDER BY subscribers.purchased_at DESC
            ),
            '[]'::json
          )
          FROM (
            SELECT DISTINCT ON (us.user_id)
              us.user_id,
              u.name,
              u.email,
              us.status,
              (
                us.status = 'active'
                AND us.started_at <= CURRENT_TIMESTAMP
                AND us.expires_at > CURRENT_TIMESTAMP
              ) AS is_current,
              us.purchased_at,
              us.started_at,
              us.expires_at
            FROM user_subscriptions us
            INNER JOIN public.users u
              ON us.user_id = u.id
            WHERE us.plan_id = sp.id
              AND u.role = 'student'
            ORDER BY us.user_id, us.purchased_at DESC, us.id DESC
          ) AS subscribers
        ) AS subscribers

      FROM subscription_plans sp

      LEFT JOIN plan_test_series pts
        ON sp.id = pts.plan_id

      LEFT JOIN test_series ts
        ON pts.test_series_id = ts.id

      GROUP BY sp.id
      ORDER BY sp.id ASC
    `);

    return res.status(200).json({
      success: true,
      totalPlans: result.rows.length,
      plans: result.rows,
    });
  } catch (error) {
    console.error("Get plans error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch subscription plans",
    });
  }
};

module.exports = getAllSubscriptionPlans;
