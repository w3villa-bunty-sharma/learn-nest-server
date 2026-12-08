exports.up = (pgm) => {
  pgm.sql(`
    ALTER TABLE test_attempts
    ALTER COLUMN user_id TYPE BIGINT
    USING user_id::BIGINT;
  `);
};

exports.down = (pgm) => {
  pgm.sql(`
    ALTER TABLE test_attempts
    ALTER COLUMN user_id TYPE INTEGER
    USING user_id::INTEGER;
  `);
};
