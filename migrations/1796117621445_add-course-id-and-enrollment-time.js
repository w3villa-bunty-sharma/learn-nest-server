exports.up = (pgm) => {
  // Keep slug as the course primary key for existing foreign keys, while
  // providing the numeric ID expected by the admin course endpoints.
  pgm.addColumn("courses", {
    id: {
      type: "serial",
      notNull: true,
      unique: true,
    },
  });

  // Preserve the enrollment creation time under the name used by admin queries.
  pgm.addColumn("enrollments", {
    enrolled_at: {
      type: "timestamptz",
    },
  });

  pgm.sql(`
    UPDATE public.enrollments
    SET enrolled_at = created_at
    WHERE enrolled_at IS NULL
  `);

  pgm.alterColumn("enrollments", "enrolled_at", {
    notNull: true,
    default: pgm.func("current_timestamp"),
  });
};

exports.down = (pgm) => {
  pgm.dropColumn("enrollments", "enrolled_at");
  pgm.dropColumn("courses", "id");
};
