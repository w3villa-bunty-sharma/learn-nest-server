
const { pool } = require("../config/db");

// Generate URL-friendly slug from course title
const generateSlug = (title) => {
  return title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
};

// Dashboard statistics
const getDashboardStats = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        (SELECT COUNT(*) FROM public.users
         WHERE role = 'student') AS total_students,

        (SELECT COUNT(*) FROM public.courses
         WHERE is_active = TRUE) AS total_courses,

        (SELECT COUNT(*) FROM public.enrollments)
         AS total_enrollments,

        (SELECT COALESCE(SUM(amount_paise), 0)
         FROM public.payment_orders
         WHERE status = 'paid') AS total_revenue
    `);

    const stats = result.rows[0];

    return res.status(200).json({
      success: true,
      stats: {
        totalStudents: Number(stats.total_students),
        totalCourses: Number(stats.total_courses),
        totalEnrollments: Number(stats.total_enrollments),
        totalRevenue: Number(stats.total_revenue) / 100,
        currency: "INR",
      },
    });
  } catch (error) {
    console.error("Admin dashboard error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch dashboard statistics",
    });
  }
};

// Get all students
const getAllStudents = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        name,
        email,
        is_email_verified,
        is_active,
        created_at
      FROM public.users
      WHERE role = 'student'
      ORDER BY id DESC
    `);

    return res.status(200).json({
      success: true,
      totalStudents: result.rows.length,
      students: result.rows,
    });
  } catch (error) {
    console.error("Get students error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch students",
    });
  }
};

// Get student details by ID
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
const getAllCourses = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        title,
        slug,
        category,
        description,
        duration,
        level,
        price_paise,
        popularity,
        gradient,
        image,
        is_active,
        created_at,
        updated_at
      FROM public.courses
      ORDER BY id DESC
    `);

    return res.status(200).json({
      success: true,
      totalCourses: result.rows.length,
      courses: result.rows,
    });
  } catch (error) {
    console.error("Get courses error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch courses",
    });
  }
};


// GET ALL ENROLLMENTS FOR ADMIN
const getAllEnrollments = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        e.id AS enrollment_id,
        e.user_id,
        u.name AS student_name,
        u.email AS student_email,
        u.is_active AS student_is_active,
        e.course_slug,
        e.course_title,
        e.payment_order_id,
        po.amount_paise,
        po.currency,
        po.status AS payment_status,
        po.razorpay_order_id,
        po.razorpay_payment_id,
        e.enrolled_at,
        po.paid_at,
        po.created_at AS payment_created_at

      FROM public.enrollments e

      INNER JOIN public.users u
        ON e.user_id = u.id

      INNER JOIN public.payment_orders po
        ON e.payment_order_id = po.id

      WHERE u.role = 'student'

      ORDER BY e.enrolled_at DESC
    `);

    return res.status(200).json({
      success: true,
      totalEnrollments: result.rows.length,
      enrollments: result.rows,
    });
  } catch (error) {
    console.error("Get enrollments error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to fetch enrollments",
    });
  }
};


// Create a new course
const createCourse = async (req, res) => {
  try {
    const {
      title,
      category,
      description,
      duration,
      level,
      price,
      popularity = 0,
      gradient = null,
      image = null,
    } = req.body;

    // Required field validation
    if (
      typeof title !== "string" ||
      !title.trim() ||
      typeof category !== "string" ||
      !category.trim() ||
      typeof description !== "string" ||
      !description.trim()
    ) {
      return res.status(400).json({
        success: false,
        message: "Title, category and description are required",
      });
    }

    // Price validation (received in rupees)
    const coursePrice = Number(price);

    if (
      !Number.isSafeInteger(coursePrice) ||
      coursePrice <= 0 ||
      !Number.isSafeInteger(coursePrice * 100)
    ) {
      return res.status(400).json({
        success: false,
        message: "Price must be a positive whole number in rupees",
      });
    }

    // Popularity validation
    const coursePopularity = Number(popularity);

    if (
      !Number.isInteger(coursePopularity) ||
      coursePopularity < 0
    ) {
      return res.status(400).json({
        success: false,
        message: "Popularity must be a non-negative integer",
      });
    }

    // Optional fields validation
    if (
      (duration !== undefined && duration !== null &&
        typeof duration !== "string") ||
      (level !== undefined && level !== null &&
        typeof level !== "string") ||
      (gradient !== undefined && gradient !== null &&
        typeof gradient !== "string") ||
      (image !== undefined && image !== null &&
        typeof image !== "string")
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid optional course field",
      });
    }

    // Generate unique slug
    const baseSlug = generateSlug(title);

    if (!baseSlug) {
      return res.status(400).json({
        success: false,
        message: "Course title must contain English letters or numbers",
      });
    }

    let slug = baseSlug;
    let suffix = 2;

    while (true) {
      const existingSlug = await pool.query(
        "SELECT 1 FROM public.courses WHERE slug = $1",
        [slug],
      );

      if (existingSlug.rows.length === 0) {
        break;
      }

      slug = `${baseSlug}-${suffix}`;
      suffix++;
    }

    const result = await pool.query(
      `
        INSERT INTO public.courses (
          title,
          slug,
          category,
          description,
          duration,
          level,
          price_paise,
          popularity,
          gradient,
          image,
          is_active
        )
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, TRUE)
        RETURNING
          id,
          title,
          slug,
          category,
          description,
          duration,
          level,
          price_paise,
          popularity,
          gradient,
          image,
          is_active,
          created_at,
          updated_at
      `,
      [
        title.trim(),
        slug,
        category.trim(),
        description.trim(),
        duration?.trim() || null,
        level?.trim() || null,
        coursePrice * 100,
        coursePopularity,
        gradient?.trim() || null,
        image?.trim() || null,
      ],
    );

    return res.status(201).json({
      success: true,
      message: "Course created successfully",
      course: result.rows[0],
    });
  } catch (error) {
    console.error("Create course error:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Course with this slug already exists. Please try again.",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to create course",
    });
  }
};


// Update an existing course
const updateCourse = async (req, res) => {
  try {
    const { id } = req.params;

    if (!/^[1-9]\d*$/.test(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid course ID",
      });
    }

    const {
      title,
      category,
      description,
      duration,
      level,
      price,
      popularity,
      gradient,
      image,
    } = req.body;

    const currentResult = await pool.query(
      "SELECT * FROM public.courses WHERE id = $1",
      [id],
    );

    if (currentResult.rows.length === 0) {
      return res.status(404).json({
        success: false,
        message: "Course not found",
      });
    }

    const updates = [];
    const values = [];

    const addUpdate = (column, value) => {
      values.push(value);
      updates.push(`${column} = $${values.length}`);
    };

    if (title !== undefined) {
      if (typeof title !== "string" || !title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Course title is required",
        });
      }

      const baseSlug = generateSlug(title);

      if (!baseSlug) {
        return res.status(400).json({
          success: false,
          message: "Invalid course title",
        });
      }

      let slug = baseSlug;
      let suffix = 2;

      while (true) {
        const existingSlug = await pool.query(
          `SELECT 1 FROM public.courses
           WHERE slug = $1 AND id != $2`,
          [slug, id],
        );

        if (existingSlug.rows.length === 0) break;

        slug = `${baseSlug}-${suffix}`;
        suffix++;
      }

      addUpdate("title", title.trim());
      addUpdate("slug", slug);
    }

    if (category !== undefined) {
      if (typeof category !== "string" || !category.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid course category",
        });
      }
      addUpdate("category", category.trim());
    }

    if (description !== undefined) {
      if (typeof description !== "string" || !description.trim()) {
        return res.status(400).json({
          success: false,
          message: "Invalid course description",
        });
      }
      addUpdate("description", description.trim());
    }

    if (duration !== undefined) {
      if (duration !== null && typeof duration !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid course duration",
        });
      }
      addUpdate("duration", duration?.trim() || null);
    }

    if (level !== undefined) {
      if (level !== null && typeof level !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid course level",
        });
      }
      addUpdate("level", level?.trim() || null);
    }

    if (price !== undefined) {
      const coursePrice = Number(price);

      if (
        !Number.isSafeInteger(coursePrice) ||
        coursePrice <= 0 ||
        !Number.isSafeInteger(coursePrice * 100)
      ) {
        return res.status(400).json({
          success: false,
          message: "Price must be a positive whole number in rupees",
        });
      }

      addUpdate("price_paise", coursePrice * 100);
    }

    if (popularity !== undefined) {
      const coursePopularity = Number(popularity);

      if (!Number.isInteger(coursePopularity) || coursePopularity < 0) {
        return res.status(400).json({
          success: false,
          message: "Invalid popularity",
        });
      }
      addUpdate("popularity", coursePopularity);
    }

    if (gradient !== undefined) {
      if (gradient !== null && typeof gradient !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid course gradient",
        });
      }
      addUpdate("gradient", gradient?.trim() || null);
    }

    if (image !== undefined) {
      if (image !== null && typeof image !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid course image",
        });
      }
      addUpdate("image", image?.trim() || null);
    }

    if (updates.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide fields to update",
      });
    }

    values.push(id);

    const result = await pool.query(
      `
        UPDATE public.courses
        SET ${updates.join(", ")},
            updated_at = CURRENT_TIMESTAMP
        WHERE id = $${values.length}
        RETURNING *
      `,
      values,
    );

    return res.status(200).json({
      success: true,
      message: "Course updated successfully",
      course: result.rows[0],
    });
  } catch (error) {
    console.error("Update course error:", error.message);

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Course with this slug already exists",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Unable to update course",
    });
  }
};

// DEACTIVATE COURSE (Soft Delete)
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


module.exports = {
  getDashboardStats,
  getAllStudents,
  getStudentById,
  getAllCourses,
  getAllEnrollments,
  updateStudentStatus,
  createCourse,
  updateCourse,
  deactivateCourse,
  activateCourse,
};
