exports.up = (pgm) => {
  pgm.sql(`
    DO $$
    DECLARE
      course_id_type text;
      course_id_nullable text;
      course_id_default text;
      enrolled_at_type text;
      enrolled_at_nullable text;
      enrolled_at_default text;
    BEGIN
      SELECT data_type, is_nullable, column_default
      INTO course_id_type, course_id_nullable, course_id_default
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'courses'
        AND column_name = 'id';

      IF course_id_type IS DISTINCT FROM 'bigint'
         OR course_id_nullable IS DISTINCT FROM 'NO'
         OR course_id_default IS NULL THEN
        RAISE EXCEPTION 'Production courses.id schema verification failed';
      END IF;

      SELECT data_type, is_nullable, column_default
      INTO enrolled_at_type, enrolled_at_nullable, enrolled_at_default
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'enrollments'
        AND column_name = 'enrolled_at';

      IF enrolled_at_type IS DISTINCT FROM 'timestamp with time zone'
         OR enrolled_at_nullable IS DISTINCT FROM 'NO'
         OR enrolled_at_default IS NULL THEN
        RAISE EXCEPTION 'Production enrollments.enrolled_at schema verification failed';
      END IF;

      RAISE NOTICE 'Production migration 7 schema verification passed';
    END $$;
  `);
};

exports.down = () => {
  throw new Error('Production migration 7 is verification-only and cannot be rolled back automatically.');
};
