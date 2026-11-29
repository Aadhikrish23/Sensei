-- Interviews finished before the activity log existed. Without a summary, a
-- second question shows that at least one was answered.
INSERT INTO "ActivityLog" ("id", "userId", "type", "referenceId", "courseId", "detail", "createdAt")
SELECT
    gen_random_uuid()::text,
    s."userId",
    'MOCK_COMPLETED',
    s."id",
    s."courseId",
    jsonb_strip_nulls(jsonb_build_object(
        'roleCategory', s."roleCategory",
        'difficulty', s."difficulty",
        'score', ROUND(m."overallScore"),
        'durationSeconds', CASE WHEN s."durationSeconds" IS NOT NULL THEN LEAST(s."durationSeconds", 7200) END
    )),
    COALESCE(s."endedAt", s."updatedAt")
FROM "InterviewSession" s
LEFT JOIN "SessionSummary" m ON m."sessionId" = s."id"
WHERE s."completed" AND (m."id" IS NOT NULL OR s."totalQuestions" > 1)
ON CONFLICT ("userId", "type", "referenceId") DO NOTHING;
