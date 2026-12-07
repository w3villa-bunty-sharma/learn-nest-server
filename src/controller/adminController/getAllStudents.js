const { pool } = require("../../config/db");

const getAllStudents = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        name,
        email,
        is_email_verified,
        is_active,
        created_at
      FROM public.users
      WHERE role = 'student'
      ORDER BY id DESC
    `);

    return res.status(200).json({
      success: true,
      totalStudents: result.rows.length,
      students: result.rows,
    });
  } catch (error) {
    console.error("Get students error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch students",
    });
  }
};

module.exports = getAllStudents;
