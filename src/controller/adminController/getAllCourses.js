const { pool } = require("../../config/db");

const getAllCourses = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        title,
        slug,
        category,
        description,
        duration,
        level,
        price_paise,
        popularity,
        gradient,
        image,
        is_active,
        created_at,
        updated_at
      FROM public.courses
      ORDER BY id DESC
    `);

    return res.status(200).json({
      success: true,
      totalCourses: result.rows.length,
      courses: result.rows,
    });
  } catch (error) {
    console.error("Get courses error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch courses",
    });
  }
};

// GET ALL ENROLLMENTS FOR ADMIN

module.exports = getAllCourses;
