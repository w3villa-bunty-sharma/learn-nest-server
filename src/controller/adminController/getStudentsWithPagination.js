const { pool } = require("../../config/db");

const getStudentsWithPagination = async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit, 10) || 10),
    );
    const search = (req.query.search || "").trim();

    const offset = (page - 1) * limit;
    const searchValue = `%${search}%`;

    const countResult = await pool.query(
      `
        SELECT COUNT(*) AS total
        FROM public.users
        WHERE role = 'student'
        AND (name ILIKE $1 OR email ILIKE $1)
      `,
      [searchValue],
    );

    const totalStudents = Number(countResult.rows[0].total);
    const totalPages = Math.ceil(totalStudents / limit);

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
        WHERE role = 'student'
        AND (name ILIKE $1 OR email ILIKE $1)
        ORDER BY id DESC
        LIMIT $2 OFFSET $3
      `,
      [searchValue, limit, offset],
    );

    return res.status(200).json({
      success: true,
      students: result.rows,
      pagination: {
        currentPage: page,
        limit,
        totalStudents,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
      },
    });
  } catch (error) {
    console.error("Get students with pagination error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch students",
    });
  }
};

// Get student details by ID

module.exports = getStudentsWithPagination;
