const { pool } = require("../../config/db");

const getAllEnrollments = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        e.id AS enrollment_id,
        e.user_id,
        u.name AS student_name,
        u.email AS student_email,
        u.is_active AS student_is_active,
        e.course_slug,
        e.course_title,
        e.payment_order_id,
        po.amount_paise,
        po.currency,
        po.status AS payment_status,
        po.razorpay_order_id,
        po.razorpay_payment_id,
        e.enrolled_at,
        po.paid_at,
        po.created_at AS payment_created_at

      FROM public.enrollments e

      INNER JOIN public.users u
        ON e.user_id = u.id

      INNER JOIN public.payment_orders po
        ON e.payment_order_id = po.id

      WHERE u.role = 'student'

      ORDER BY e.enrolled_at DESC
    `);

    return res.status(200).json({
      success: true,
      totalEnrollments: result.rows.length,
      enrollments: result.rows,
    });
  } catch (error) {
    console.error("Get enrollments error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch enrollments",
    });
  }
};

// Create a new course

module.exports = getAllEnrollments;
