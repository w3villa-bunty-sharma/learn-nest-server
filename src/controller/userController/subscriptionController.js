const crypto = require("crypto");
const Razorpay = require("razorpay");
const { pool } = require("../../config/db");

const getAvailableSubscriptionPlans = async (req, res) => {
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
              'duration_minutes', ts.duration_minutes,
              'total_marks', ts.total_marks,
              'isActive', ts.is_active
            )
          ) FILTER (WHERE ts.id IS NOT NULL),
          '[]'
        ) AS test_series
      FROM subscription_plans sp
      LEFT JOIN plan_test_series pts ON pts.plan_id = sp.id
      LEFT JOIN test_series ts ON ts.id = pts.test_series_id
      GROUP BY sp.id
      ORDER BY sp.price_paise ASC, sp.id ASC
    `);

    return res.status(200).json({
      success: true,
      totalPlans: result.rows.length,
      plans: result.rows,
    });
  } catch (error) {
    console.error("Get available subscription plans error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load subscription plans",
    });
  }
};

const getMySubscription = async (req, res) => {
  try {
    const userId = req.user.id;
    const result = await pool.query(
      `
        SELECT
          us.id AS user_subscription_id,
          us.status,
          us.started_at,
          us.expires_at,
          sp.id AS plan_id,
          sp.plan_code,
          sp.name AS plan_name,
          sp.description,
          sp.price_paise,
          sp.duration_hours
        FROM user_subscriptions us
        JOIN subscription_plans sp ON sp.id = us.plan_id
        WHERE us.user_id = $1
          AND us.status IN ('purchased', 'active')
          AND (us.expires_at IS NULL OR us.expires_at > NOW())
          AND us.replaced_by_subscription_id IS NULL
        ORDER BY us.purchased_at DESC, us.id DESC
        LIMIT 1
      `,
      [userId],
    );

    if (result.rows.length > 0) {
      return res.status(200).json({ success: true, subscription: result.rows[0] });
    }

    const freePlan = await pool.query(
      `SELECT id AS plan_id, plan_code, name AS plan_name, description,
              price_paise, duration_hours
       FROM subscription_plans
       WHERE plan_code = 'FREE' AND is_active = TRUE
       LIMIT 1`,
    );

    if (freePlan.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "No active subscription plan found",
      });
    }

    return res.status(200).json({
      success: true,
      subscription: { ...freePlan.rows[0], status: "active" },
    });
  } catch (error) {
    console.error("Get current subscription error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to load your subscription",
    });
  }
};

const createSubscriptionOrder = async (req, res) => {
  let client;
  let transactionStarted = false;

  try {
    if (req.user?.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can purchase subscriptions",
      });
    }

    const { plan_id } = req.body;

    if (!/^[1-9]\d*$/.test(String(plan_id || ""))) {
      return res.status(400).json({
        success: false,
        message: "A valid plan ID is required",
      });
    }

    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      return res.status(500).json({
        success: false,
        message: "Payment gateway is not configured",
      });
    }

    client = await pool.connect();
    await client.query("BEGIN");
    transactionStarted = true;

    // Serialize subscription orders for this user.
    await client.query("SELECT id FROM users WHERE id = $1 FOR UPDATE", [
      req.user.id,
    ]);

    await client.query(
      `UPDATE user_subscriptions
       SET status = 'expired', updated_at = NOW()
       WHERE user_id = $1
         AND status = 'active'
         AND expires_at <= NOW()`,
      [req.user.id],
    );

    const currentResult = await client.query(
      `SELECT us.id, us.plan_id, us.status, sp.plan_code,
              spo.razorpay_order_id, spo.amount_paise, spo.currency,
              spo.status AS order_status
       FROM user_subscriptions us
       JOIN subscription_plans sp ON sp.id = us.plan_id
       LEFT JOIN subscription_payment_orders spo
         ON spo.subscription_id = us.id
       WHERE us.user_id = $1
         AND us.status IN ('purchased', 'active')
         AND us.replaced_by_subscription_id IS NULL
       ORDER BY us.purchased_at DESC, us.id DESC
       LIMIT 1
       FOR UPDATE OF us`,
      [req.user.id],
    );
    const currentSubscription = currentResult.rows[0];

    if (currentSubscription?.status === "active") {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(409).json({
        success: false,
        message: "You already have an active subscription",
      });
    }

    if (currentSubscription?.status === "purchased") {
      if (currentSubscription.order_status === "created") {
        await client.query("ROLLBACK");
        transactionStarted = false;

        if (String(currentSubscription.plan_id) !== String(plan_id)) {
          return res.status(409).json({
            success: false,
            message: "Finish your pending subscription payment before choosing another plan",
          });
        }

        return res.status(200).json({
          success: true,
          order: {
            id: currentSubscription.razorpay_order_id,
            amount: Number(currentSubscription.amount_paise),
            currency: currentSubscription.currency,
            keyId: process.env.RAZORPAY_KEY_ID,
          },
        });
      }

      if (currentSubscription.order_status === "paid") {
        await client.query("ROLLBACK");
        transactionStarted = false;
        return res.status(409).json({
          success: false,
          message: "Your subscription payment is being finalized",
        });
      }

      await client.query(
        `UPDATE user_subscriptions
         SET status = 'cancelled', updated_at = NOW()
         WHERE id = $1 AND status = 'purchased'`,
        [currentSubscription.id],
      );
    }

    const planResult = await client.query(
      `SELECT id, plan_code, name, price_paise
       FROM subscription_plans
       WHERE id = $1 AND is_active = TRUE`,
      [plan_id],
    );
    const plan = planResult.rows[0];

    if (!plan) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(404).json({
        success: false,
        message: "Subscription plan not found",
      });
    }

    const amountPaise = Number(plan.price_paise);

    if (plan.plan_code === "FREE" || !Number.isSafeInteger(amountPaise) || amountPaise <= 0) {
      await client.query("ROLLBACK");
      transactionStarted = false;
      return res.status(400).json({
        success: false,
        message: "This plan cannot be purchased through checkout",
      });
    }

    const subscriptionResult = await client.query(
      `INSERT INTO user_subscriptions (user_id, plan_id, status)
       VALUES ($1, $2, 'purchased')
       RETURNING id`,
      [req.user.id, plan.id],
    );
    const subscriptionId = subscriptionResult.rows[0].id;

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
    const razorpayOrder = await razorpay.orders.create({
      amount: amountPaise,
      currency: "INR",
      receipt: `sub_${crypto.randomUUID().replaceAll("-", "")}`,
      notes: {
        user_id: String(req.user.id),
        subscription_id: String(subscriptionId),
        plan_id: String(plan.id),
      },
    });

    await client.query(
      `INSERT INTO subscription_payment_orders
         (subscription_id, amount_paise, currency, razorpay_order_id, status)
       VALUES ($1, $2, $3, $4, 'created')`,
      [subscriptionId, amountPaise, razorpayOrder.currency, razorpayOrder.id],
    );

    await client.query("COMMIT");
    transactionStarted = false;

    return res.status(201).json({
      success: true,
      order: {
        id: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        keyId: process.env.RAZORPAY_KEY_ID,
      },
    });
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK");
    }

    console.error("Create subscription order error:", error.stack || error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to create subscription payment order",
    });
  } finally {
    client?.release();
  }
};

const verifySubscriptionPayment = async (req, res) => {
  let client;

  try {
    if (req.user?.role !== "student") {
      return res.status(403).json({
        success: false,
        message: "Only students can verify subscription payments",
      });
    }

    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
    } = req.body;

    if (
      typeof razorpay_order_id !== "string" ||
      typeof razorpay_payment_id !== "string" ||
      typeof razorpay_signature !== "string" ||
      !/^[a-f0-9]{64}$/i.test(razorpay_signature)
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment verification details are invalid",
      });
    }

    const orderResult = await pool.query(
      `SELECT spo.id, spo.subscription_id, spo.amount_paise, spo.currency,
              spo.razorpay_order_id, spo.status AS order_status,
              us.user_id, us.status AS subscription_status
       FROM subscription_payment_orders spo
       JOIN user_subscriptions us ON us.id = spo.subscription_id
       WHERE spo.razorpay_order_id = $1 AND us.user_id = $2`,
      [razorpay_order_id, req.user.id],
    );
    const order = orderResult.rows[0];

    if (!order) {
      return res.status(404).json({
        success: false,
        message: "Subscription payment order not found",
      });
    }

    const expectedSignature = crypto
      .createHmac("sha256", process.env.RAZORPAY_KEY_SECRET)
      .update(`${order.razorpay_order_id}|${razorpay_payment_id}`)
      .digest();
    const receivedSignature = Buffer.from(razorpay_signature, "hex");

    if (
      receivedSignature.length !== expectedSignature.length ||
      !crypto.timingSafeEqual(receivedSignature, expectedSignature)
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment signature is invalid",
      });
    }

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
    const payment = await razorpay.payments.fetch(razorpay_payment_id);

    if (
      payment.order_id !== order.razorpay_order_id ||
      Number(payment.amount) !== Number(order.amount_paise) ||
      payment.currency !== String(order.currency).trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Payment details do not match the order",
      });
    }

    if (payment.status !== "captured") {
      return res.status(202).json({
        success: false,
        message: "Payment is not captured yet",
      });
    }

    client = await pool.connect();
    await client.query("BEGIN");

    const lockedResult = await client.query(
      `SELECT spo.id, spo.subscription_id, spo.status AS order_status,
              us.status AS subscription_status
       FROM subscription_payment_orders spo
       JOIN user_subscriptions us ON us.id = spo.subscription_id
       WHERE spo.id = $1 AND us.user_id = $2
       FOR UPDATE OF spo, us`,
      [order.id, req.user.id],
    );
    const lockedOrder = lockedResult.rows[0];

    if (!lockedOrder) {
      await client.query("ROLLBACK");
      return res.status(404).json({
        success: false,
        message: "Subscription payment order not found",
      });
    }

    if (lockedOrder.order_status === "paid") {
      await client.query("COMMIT");
      return res.json({
        success: true,
        subscriptionActive: true,
        message: "Subscription payment was already verified",
      });
    }

    if (
      lockedOrder.order_status !== "created" ||
      lockedOrder.subscription_status !== "purchased"
    ) {
      await client.query("ROLLBACK");
      return res.status(409).json({
        success: false,
        message: "This subscription payment can no longer be applied",
      });
    }

    await client.query(
      `UPDATE subscription_payment_orders
       SET status = 'paid',
           razorpay_payment_id = $1,
           paid_at = NOW(),
           updated_at = NOW()
       WHERE id = $2`,
      [razorpay_payment_id, order.id],
    );
    await client.query(
      `UPDATE user_subscriptions us
       SET status = 'active',
           started_at = NOW(),
           expires_at = NOW() + (sp.duration_hours * INTERVAL '1 hour'),
           updated_at = NOW()
       FROM subscription_plans sp
       WHERE us.id = $1 AND sp.id = us.plan_id`,
      [order.subscription_id],
    );

    await client.query("COMMIT");
    return res.json({
      success: true,
      subscriptionActive: true,
      message: "Subscription payment verified and plan activated",
    });
  } catch (error) {
    if (client) {
      await client.query("ROLLBACK").catch(() => {});
    }

    console.error("Verify subscription payment error:", error.stack || error.message);
    return res.status(500).json({
      success: false,
      message: "Unable to verify subscription payment",
    });
  } finally {
    client?.release();
  }
};

module.exports = {
  getAvailableSubscriptionPlans,
  getMySubscription,
  createSubscriptionOrder,
  verifySubscriptionPayment,
};
