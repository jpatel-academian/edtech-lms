-- Read models.

-- An enrollment with its computed progress (single source of truth for the dashboard).
CREATE VIEW v_enrollment_progress AS
SELECT
  e.id,
  e.student_id,
  e.course_id,
  e.status,
  e.enrolled_at,
  COALESCE(t.total, 0)                                   AS total_lessons,
  COALESCE(d.done, 0)                                    AS completed_count,
  CASE WHEN COALESCE(t.total, 0) = 0 THEN 0
       ELSE round(100.0 * COALESCE(d.done, 0) / t.total)::int END AS progress,
  COALESCE(d.lesson_ids, '{}'::uuid[])                   AS completed_lessons
FROM enrollments e
LEFT JOIN (
  SELECT course_id, count(*)::int AS total FROM lessons GROUP BY course_id
) t ON t.course_id = e.course_id
LEFT JOIN (
  SELECT lp.student_id, l.course_id, count(*)::int AS done, array_agg(l.id ORDER BY l.position, l.created_at) AS lesson_ids
  FROM lesson_progress lp JOIN lessons l ON l.id = lp.lesson_id
  GROUP BY lp.student_id, l.course_id
) d ON d.student_id = e.student_id AND d.course_id = e.course_id;
