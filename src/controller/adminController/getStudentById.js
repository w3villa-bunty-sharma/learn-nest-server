const { pool } = require("../../config/db");

const getStudentById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
        SELECT
          id,
          name,
          email,
          is_email_verified,
          is_active,
          created_at
        FROM public.users
        WHERE id = $1
          AND role = 'student'
      `,
      [id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    return res.status(200).json({
      success: true,
      student: result.rows[0],
    });
  } catch (error) {
    console.error("Get student details error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch student details",
    });
  }
};

// Activate or deactivate a student

module.exports = getStudentById;
