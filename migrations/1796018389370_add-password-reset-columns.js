
exports.up = (pgm) => {
  pgm.addColumns("users", {
    password_reset_token_hash: {
      type: "varchar(255)",
    },
    password_reset_expires_at: {
      type: "timestamptz",
    },
  });
};

exports.down = (pgm) => {
  pgm.dropColumns("users", [
    "password_reset_token_hash",
    "password_reset_expires_at",
  ]);
};
