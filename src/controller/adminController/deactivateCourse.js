const { pool } = require("../../config/db");

const deactivateCourse = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id || !/^\d+$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const result = await pool.query(
      `UPDATE courses
       SET is_active = FALSE,
           updated_at = NOW()
       WHERE id = $1
       AND is_active = TRUE
       RETURNING id, title, is_active`,
      [id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found or already deleted",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Course deleted successfully",
      course: result.rows[0],
    });
  } catch (error) {
    console.error("Delete course error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to delete course",
    });
  }
};

// ACTIVATE COURSE

module.exports = deactivateCourse;
