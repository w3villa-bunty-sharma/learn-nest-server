
exports.up = (pgm) => {
  pgm.addColumn("test_attempts", {
    user_id: {
      type: "integer",
      notNull: true,
      references: "users(id)",
      onDelete: "CASCADE",
    },
  });

  pgm.createIndex("test_attempts", ["user_id"]);
};

exports.down = (pgm) => {
  pgm.dropIndex("test_attempts", ["user_id"]);
  pgm.dropColumn("test_attempts", "user_id");
};
