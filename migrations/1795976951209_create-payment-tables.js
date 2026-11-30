exports.up = (pgm) => {
  pgm.createTable("payment_orders", {
    id: {
      type: "bigserial",
      primaryKey: true,
    },
    user_id: {
      type: "integer",
      notNull: true,
      references: "users",
      onDelete: "RESTRICT",
    },
    course_slug: {
      type: "varchar(255)",
      notNull: true,
    },
    course_title: {
      type: "varchar(255)",
      notNull: true,
    },
    amount_paise: {
      type: "integer",
      notNull: true,
      check: "amount_paise > 0",
    },
    currency: {
      type: "varchar(3)",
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
      type: "varchar(50)",
      notNull: true,
      default: "created",
      check: "status IN ('created', 'paid', 'failed')",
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

  pgm.sql(`
    ALTER TABLE public.payment_orders
    ADD CONSTRAINT payment_orders_course_slug_fkey
    FOREIGN KEY (course_slug)
    REFERENCES public.courses (slug)
    ON DELETE RESTRICT
  `);

  pgm.createTable("enrollments", {
    id: {
      type: "bigserial",
      primaryKey: true,
    },
    user_id: {
      type: "integer",
      notNull: true,
      references: "users",
      onDelete: "RESTRICT",
    },
    course_slug: {
      type: "varchar(255)",
      notNull: true,
    },
    course_title: {
      type: "varchar(255)",
      notNull: true,
    },
    payment_order_id: {
      type: "bigint",
      notNull: true,
      unique: true,
      references: "payment_orders",
      onDelete: "RESTRICT",
    },
    created_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },
  });

  pgm.sql(`
    ALTER TABLE public.enrollments
    ADD CONSTRAINT enrollments_user_id_course_slug_key
    UNIQUE (user_id, course_slug)
  `);

  pgm.sql(`
    ALTER TABLE public.enrollments
    ADD CONSTRAINT enrollments_course_slug_fkey
    FOREIGN KEY (course_slug)
    REFERENCES public.courses (slug)
    ON DELETE RESTRICT
  `);

  pgm.createTable("razorpay_webhook_events", {
    event_id: {
      type: "text",
      primaryKey: true,
    },
    event_type: {
      type: "text",
      notNull: true,
    },
    received_at: {
      type: "timestamptz",
      notNull: true,
      default: pgm.func("current_timestamp"),
    },
  });
};

exports.down = (pgm) => {
  pgm.dropTable("razorpay_webhook_events");
  pgm.dropTable("enrollments");
  pgm.dropTable("payment_orders");
};
