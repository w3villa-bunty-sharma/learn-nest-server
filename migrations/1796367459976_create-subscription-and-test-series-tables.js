
/**
 * @type {import('node-pg-migrate').ColumnDefinitions | undefined}
 */

exports.up = (pgm) => {
  // 1. Subscription Plans
  pgm.createTable("subscription_plans", {
    id: "id",

    plan_code: {
      type: "varchar(50)",
      notNull: true,
      unique: true,
    },

    name: {
      type: "varchar(100)",
      notNull: true,
    },

    description: {
      type: "text",
    },

    price_paise: {
      type: "bigint",
      notNull: true,
      default: 0,
    },

    duration_hours: {
      type: "integer",
      notNull: true,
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

  pgm.addConstraint("subscription_plans", "subscription_plans_price_check", {
    check: "price_paise >= 0",
  });

  pgm.addConstraint("subscription_plans", "subscription_plans_duration_check", {
    check: "duration_hours > 0",
  });

  // 2. Test Series
  pgm.createTable("test_series", {
    id: "id",

    title: {
      type: "varchar(255)",
      notNull: true,
    },

    slug: {
      type: "varchar(255)",
      notNull: true,
      unique: true,
    },

    category: {
      type: "varchar(100)",
    },

    description: {
      type: "text",
    },

    duration_minutes: {
      type: "integer",
    },

    total_marks: {
      type: "integer",
      notNull: true,
      default: 0,
    },

    passing_marks: {
      type: "integer",
      notNull: true,
      default: 0,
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

  pgm.addConstraint("test_series", "test_series_duration_check", {
    check: "duration_minutes IS NULL OR duration_minutes > 0",
  });

  // 3. Plan and Test Series Mapping
  pgm.createTable("plan_test_series", {
    id: "id",

    plan_id: {
      type: "bigint",
      notNull: true,
      references: "subscription_plans",
      onDelete: "CASCADE",
    },

    test_series_id: {
      type: "bigint",
      notNull: true,
      references: "test_series",
      onDelete: "CASCADE",
    },

    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },
  });

  pgm.addConstraint("plan_test_series", "plan_test_series_unique", {
    unique: ["plan_id", "test_series_id"],
  });

  // 4. User Subscriptions
  pgm.createTable("user_subscriptions", {
    id: "id",

    user_id: {
      type: "bigint",
      notNull: true,
      references: "users",
      onDelete: "RESTRICT",
    },

    plan_id: {
      type: "bigint",
      notNull: true,
      references: "subscription_plans",
      onDelete: "RESTRICT",
    },

    purchased_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },

    started_at: {
      type: "timestamptz",
    },

    expires_at: {
      type: "timestamptz",
    },

    status: {
      type: "varchar(30)",
      notNull: true,
      default: "purchased",
    },

    replaced_by_subscription_id: {
      type: "bigint",
      references: "user_subscriptions",
      onDelete: "SET NULL",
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

  pgm.addConstraint("user_subscriptions", "user_subscriptions_status_check", {
    check: "status IN ('purchased', 'active', 'expired', 'cancelled', 'replaced')",
  });

  pgm.addConstraint("user_subscriptions", "user_subscriptions_timer_check", {
    check: `
      (started_at IS NULL AND expires_at IS NULL AND status = 'purchased')
      OR
      (started_at IS NOT NULL AND expires_at IS NOT NULL AND expires_at > started_at)
      OR
      status IN ('expired', 'cancelled', 'replaced')
    `,
  });

  // One current subscription per user.
  // Old subscriptions remain available as history.
  pgm.sql(`
    CREATE UNIQUE INDEX user_subscriptions_one_current_per_user
    ON user_subscriptions (user_id)
    WHERE status IN ('purchased', 'active');
  `);

  // 5. Separate Subscription Payment Orders
  pgm.createTable("subscription_payment_orders", {
    id: "id",

    subscription_id: {
      type: "bigint",
      notNull: true,
      references: "user_subscriptions",
      onDelete: "RESTRICT",
    },

    amount_paise: {
      type: "bigint",
      notNull: true,
    },

    currency: {
      type: "varchar(10)",
      notNull: true,
      default: "INR",
    },

    razorpay_order_id: {
      type: "varchar(255)",
      notNull: true,
      unique: true,
    },

    razorpay_payment_id: {
      type: "varchar(255)",
      unique: true,
    },

    status: {
      type: "varchar(20)",
      notNull: true,
      default: "created",
    },

    paid_at: {
      type: "timestamptz",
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

  pgm.addConstraint(
    "subscription_payment_orders",
    "subscription_payment_orders_amount_check",
    {
      check: "amount_paise > 0",
    }
  );

  pgm.addConstraint(
    "subscription_payment_orders",
    "subscription_payment_orders_status_check",
    {
      check: "status IN ('created', 'paid', 'failed')",
    }
  );

  // 6. Test Questions
  pgm.createTable("test_questions", {
    id: "id",

    test_series_id: {
      type: "bigint",
      notNull: true,
      references: "test_series",
      onDelete: "CASCADE",
    },

    question_text: {
      type: "text",
      notNull: true,
    },

    question_type: {
      type: "varchar(30)",
      notNull: true,
      default: "mcq",
    },

    options: {
      type: "jsonb",
    },

    correct_answer: {
      type: "jsonb",
      notNull: true,
    },

    explanation: {
      type: "text",
    },

    marks: {
      type: "numeric(8,2)",
      notNull: true,
      default: 1,
    },

    negative_marks: {
      type: "numeric(8,2)",
      notNull: true,
      default: 0,
    },

    position: {
      type: "integer",
      notNull: true,
      default: 1,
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

  pgm.addConstraint("test_questions", "test_questions_type_check", {
    check: "question_type IN ('mcq', 'multiple_select', 'text')",
  });

  pgm.addConstraint("test_questions", "test_questions_marks_check", {
    check: "marks >= 0 AND negative_marks >= 0",
  });

  pgm.createIndex("test_questions", ["test_series_id", "position"]);

  // 7. Test Attempts
  pgm.createTable("test_attempts", {
    id: "id",

    user_subscription_id: {
      type: "bigint",
      notNull: true,
      references: "user_subscriptions",
      onDelete: "RESTRICT",
    },

    test_series_id: {
      type: "bigint",
      notNull: true,
      references: "test_series",
      onDelete: "RESTRICT",
    },

    started_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },

    submitted_at: {
      type: "timestamptz",
    },

    status: {
      type: "varchar(30)",
      notNull: true,
      default: "in_progress",
    },

    total_marks: {
      type: "numeric(10,2)",
      notNull: true,
      default: 0,
    },

    score: {
      type: "numeric(10,2)",
      notNull: true,
      default: 0,
    },

    is_auto_submitted: {
      type: "boolean",
      notNull: true,
      default: false,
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

  pgm.addConstraint("test_attempts", "test_attempts_status_check", {
    check: "status IN ('in_progress', 'submitted', 'auto_submitted')",
  });

  pgm.addConstraint("test_attempts", "test_attempts_score_check", {
    check: "score >= 0 AND total_marks >= 0",
  });

  pgm.createIndex("test_attempts", ["user_subscription_id"]);
  pgm.createIndex("test_attempts", ["test_series_id"]);

  // 8. Saved Answers
  pgm.createTable("test_answers", {
    id: "id",

    attempt_id: {
      type: "bigint",
      notNull: true,
      references: "test_attempts",
      onDelete: "CASCADE",
    },

    question_id: {
      type: "bigint",
      notNull: true,
      references: "test_questions",
      onDelete: "RESTRICT",
    },

    selected_answer: {
      type: "jsonb",
    },

    is_correct: {
      type: "boolean",
    },

    marks_awarded: {
      type: "numeric(8,2)",
      notNull: true,
      default: 0,
    },

    answered_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },
  });

  pgm.addConstraint("test_answers", "test_answers_unique", {
    unique: ["attempt_id", "question_id"],
  });
};

exports.down = (pgm) => {
  pgm.dropTable("test_answers");
  pgm.dropTable("test_attempts");
  pgm.dropTable("test_questions");
  pgm.dropTable("subscription_payment_orders");
  pgm.dropTable("user_subscriptions");
  pgm.dropTable("plan_test_series");
  pgm.dropTable("test_series");
  pgm.dropTable("subscription_plans");
};
