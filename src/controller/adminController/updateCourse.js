const { pool } = require("../../config/db");

const generateSlug = (title) => title.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");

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

module.exports = updateCourse;
