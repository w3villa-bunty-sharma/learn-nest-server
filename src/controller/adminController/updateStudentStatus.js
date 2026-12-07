const { pool } = require("../../config/db");

const updateStudentStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid student ID",
      });
    }

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    const result = await pool.query(
      `
        UPDATE public.users
        SET
          is_active = $1,
          updated_at = CURRENT_TIMESTAMP
        WHERE id = $2
          AND role = 'student'
        RETURNING
          id,
          name,
          email,
          is_active
      `,
      [isActive, id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Student not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Student account activated successfully"
        : "Student account deactivated successfully",
      student: result.rows[0],
    });
  } catch (error) {
    console.error("Update student status error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to update student status",
    });
  }
};

// Get all courses for admin

module.exports = updateStudentStatus;
