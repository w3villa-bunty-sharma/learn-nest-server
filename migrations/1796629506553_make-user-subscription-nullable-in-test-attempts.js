
exports.up = (pgm) => {
  pgm.alterColumn("test_attempts", "user_subscription_id", {
    notNull: false,
  });
};

exports.down = (pgm) => {
  pgm.alterColumn("test_attempts", "user_subscription_id", {
    notNull: true,
  });
};
