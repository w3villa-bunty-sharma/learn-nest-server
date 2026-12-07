const { pool } = require("../../config/db");

const getTestSeriesQuestions = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if test series exists
    const seriesResult = await pool.query(
      `SELECT
      id,
      title,
      category,
      duration_minutes,
      total_marks,
      passing_marks
   FROM test_series
   WHERE id = $1`,
      [id],
    );

    if (seriesResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Test series not found",
      });
    }

    // Get questions
    const result = await pool.query(
      `SELECT id, test_series_id, question_text, question_type,
              options, correct_answer, explanation, marks,
              negative_marks, position
       FROM test_questions
       WHERE test_series_id = $1
       ORDER BY position ASC, id ASC`,
      [id],
    );

    return res.status(200).json({
      success: true,
      testSeries: seriesResult.rows[0],
      totalQuestions: result.rows.length,
      questions: result.rows,
    });
  } catch (error) {
    console.error("Get test series questions error:", error);

    return res.status(500).json({
      success: false,
      message: "Internal server error",
    });
  }
};

module.exports = getTestSeriesQuestions;
