const { pool } = require("../../config/db");

const generateSlug = (title) => title.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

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

    if (!Number.isInteger(coursePopularity) || coursePopularity < 0) {
      return res.status(400).json({
        success: false,
        message: "Popularity must be a non-negative integer",
      });
    }

    // Optional fields validation
    if (
      (duration !== undefined &&
        duration !== null &&
        typeof duration !== "string") ||
      (level !== undefined && level !== null && typeof level !== "string") ||
      (gradient !== undefined &&
        gradient !== null &&
        typeof gradient !== "string") ||
      (image !== undefined && image !== null && typeof image !== "string")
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

module.exports = createCourse;
