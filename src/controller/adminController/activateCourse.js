const { pool } = require("../../config/db");

const activateCourse = async (req, res) => {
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
       SET is_active = TRUE,
           updated_at = NOW()
       WHERE id = $1
       AND is_active = FALSE
       RETURNING id, title, is_active`,
      [id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found or already active",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Course activated successfully",
      course: result.rows[0],
    });
  } catch (error) {
    console.error("Activate course error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Failed to activate course",
    });
  }
};

/* =========================================
   SUBSCRIPTION PLAN MANAGEMENT
========================================= */

// Fixed duration for each plan
const PLAN_DURATIONS = {
  FREE: 1,
  SILVER: 6,
  GOLD: 12,
};

// 1. GET ALL SUBSCRIPTION PLANS

module.exports = activateCourse;
