const { pool } = require("../../config/db");

const getAllTestSeries = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        ts.id,
        ts.title,
        ts.slug,
        ts.category,
        ts.description,
        ts.duration_minutes,
        ts.total_marks,
        ts.passing_marks,
        ts.is_active,
        ts.created_at,
        COUNT(tq.id)::int AS total_questions
      FROM test_series ts
      LEFT JOIN test_questions tq
        ON tq.test_series_id = ts.id
      GROUP BY ts.id
      ORDER BY ts.id DESC
    `);

    return res.status(200).json({
      success: true,
      totalTestSeries: result.rows.length,
      testSeries: result.rows,
    });
  } catch (error) {
    console.error("Get test series error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch test series",
    });
  }
};

// Create test series

module.exports = getAllTestSeries;
