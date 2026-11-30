exports.up = (pgm) => {
  pgm.createTable("courses", {
    slug: {
      type: "varchar(255)",
      primaryKey: true,
    },
    title: {
      type: "varchar(255)",
      notNull: true,
    },
    category: {
      type: "varchar(255)",
      notNull: true,
    },
    description: {
      type: "text",
      notNull: true,
    },
    duration: {
      type: "varchar(255)",
      notNull: true,
    },
    level: {
      type: "varchar(100)",
      notNull: true,
    },
    price_paise: {
      type: "integer",
      notNull: true,
      check: "price_paise > 0",
    },
    popularity: {
      type: "integer",
      notNull: true,
      default: 0,
    },
    gradient: {
      type: "text",
    },
    image: {
      type: "text",
    },
    is_active: {
      type: "boolean",
      notNull: true,
      default: true,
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
  pgm.dropTable("courses");
};
