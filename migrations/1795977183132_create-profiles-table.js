exports.up = (pgm) => {
  pgm.createTable("profiles", {
    user_id: {
      type: "integer",
      primaryKey: true,
      references: "users",
      onDelete: "CASCADE",
    },
    address_line1: {
      type: "text",
    },
    address_line2: {
      type: "text",
    },
    city: {
      type: "text",
    },
    state: {
      type: "text",
    },
    postal_code: {
      type: "text",
    },
    country: {
      type: "text",
    },
    latitude: {
      type: "double precision",
      check: "latitude >= -90 AND latitude <= 90",
    },
    longitude: {
      type: "double precision",
      check: "longitude >= -180 AND longitude <= 180",
    },
    profile_picture_url: {
      type: "text",
    },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },
    updated_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },
  });
};

exports.down = (pgm) => {
  pgm.dropTable("profiles");
};
