const { pool } = require("../../config/db");

const createTestSeries = async (req, res) => {
  try {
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
      `INSERT INTO test_series
       (title, slug, category, description, duration_minutes,
        total_marks, passing_marks)
       VALUES ($1, $2, $3, $4, $5, $6, $7)
       RETURNING *`,
      [
        title.trim(),
        slug,
        category.trim(),
        description || null,
        Number(durationMinutes),
        Number(totalMarks),
        Number(passingMarks || 0),
      ],
    );

    return res.status(201).json({
      success: true,
      message: "Test series created successfully",
      testSeries: result.rows[0],
    });
  } catch (error) {
    console.error("Create test series error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to create test series",
    });
  }
};

// Update test series

module.exports = createTestSeries;
