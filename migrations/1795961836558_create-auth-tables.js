
exports.up = (pgm) => {
  // USERS TABLE
  pgm.createTable("users", {
    id: {
      type: "serial",
      primaryKey: true,
    },
    name: {
      type: "varchar(255)",
      notNull: true,
    },
    email: {
      type: "varchar(255)",
      notNull: true,
      unique: true,
    },
    password_hash: {
      type: "text",
    },
    role: {
      type: "varchar(50)",
      notNull: true,
      default: "student",
    },
    is_email_verified: {
      type: "boolean",
      notNull: true,
      default: false,
    },
    email_verification_token_hash: {
      type: "varchar(255)",
    },
    email_verification_expires_at: {
      type: "timestamptz",
    },
    
    google_id: {
      type: "varchar(255)",
      unique: true,
    },
    facebook_id: {
      type: "varchar(255)",
      unique: true,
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

  // OAUTH AUTHORIZATION CODES TABLE
  pgm.createTable("oauth_authorization_codes", {
    id: {
      type: "bigserial",
      primaryKey: true,
    },
    code_hash: {
      type: "varchar(255)",
      notNull: true,
      unique: true,
    },
    browser_binding_hash: {
      type: "varchar(255)",
      notNull: true,
    },
    user_id: {
      type: "integer",
      notNull: true,
      references: "users",
      onDelete: "CASCADE",
    },
    expires_at: {
      type: "timestamptz",
      notNull: true,
    },
    consumed_at: {
      type: "timestamptz",
    },
  });
};

exports.down = (pgm) => {
  pgm.dropTable("oauth_authorization_codes");
  pgm.dropTable("users");
};
