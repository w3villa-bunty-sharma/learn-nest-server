const { pool } = require("../../config/db");

const updateTestSeries = async (req, res) => {
  try {
    const { id } = req.params;

    const {
      title,
      category,
      description,
      durationMinutes,
      totalMarks,
      passingMarks,
    } = req.body;

    if (!title || !category || !durationMinutes || !totalMarks) {
      return res.status(400).json({
        success: false,
        message: "Title, category, duration and total marks are required",
      });
    }

    const slug = title
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "");

    const result = await pool.query(
      `UPDATE test_series
       SET title = $1,
           slug = $2,
           category = $3,
           description = $4,
           duration_minutes = $5,
           total_marks = $6,
           passing_marks = $7,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = $8
       RETURNING *`,
      [
        title.trim(),
        slug,
        category.trim(),
        description || null,
        Number(durationMinutes),
        Number(totalMarks),
        Number(passingMarks || 0),
        id,
      ],
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Test series not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Test series updated successfully",
      testSeries: result.rows[0],
    });
  } catch (error) {
    console.error("Update test series error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to update test series",
    });
  }
};

// Activate or deactivate test series

module.exports = updateTestSeries;
