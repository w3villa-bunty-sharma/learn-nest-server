const { pool } = require("../../config/db");

const updateTestSeriesStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { isActive } = req.body;

    if (typeof isActive !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isActive must be true or false",
      });
    }

    const result = await pool.query(
      `UPDATE test_series
       SET is_active = $1,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $2
       RETURNING id, title, is_active`,
      [isActive, id],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Test series not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: isActive
        ? "Test series activated successfully"
        : "Test series deactivated successfully",
      testSeries: result.rows[0],
    });
  } catch (error) {
    console.error("Update test series status error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update test series status",
    });
  }
};

// Get all questions of a test series

module.exports = updateTestSeriesStatus;
