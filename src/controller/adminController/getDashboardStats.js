const { pool } = require("../../config/db");

const getDashboardStats = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM public.users
         WHERE role = 'student') AS total_students,

        (SELECT COUNT(*) FROM public.courses
         WHERE is_active = TRUE) AS total_courses,

        (SELECT COUNT(*) FROM public.enrollments)
         AS total_enrollments,

        (SELECT COALESCE(SUM(amount_paise), 0)
         FROM public.payment_orders
         WHERE status = 'paid') AS total_revenue
    `);

    const stats = result.rows[0];

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents: Number(stats.total_students),
        totalCourses: Number(stats.total_courses),
        totalEnrollments: Number(stats.total_enrollments),
        totalRevenue: Number(stats.total_revenue) / 100,
        currency: "INR",
      },
    });
  } catch (error) {
    console.error("Admin dashboard error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard statistics",
    });
  }
};

// Get all students

module.exports = getDashboardStats;
