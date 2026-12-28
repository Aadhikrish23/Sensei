-- Gives rows written without a workspace their owner's one. Safe to run again.
-- Run once after deploying the workspaces migration:
--   npx prisma db execute --file prisma/repair-workspaces.sql
UPDATE "Session" c SET "workspace_id" = p."workspace_id" FROM "User" p WHERE p."id" = c."userId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "Resume" c SET "workspace_id" = p."workspace_id" FROM "User" p WHERE p."id" = c."userId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "JobDescription" c SET "workspace_id" = p."workspace_id" FROM "User" p WHERE p."id" = c."userId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "InterviewSession" c SET "workspace_id" = p."workspace_id" FROM "User" p WHERE p."id" = c."userId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "ResumeJDMatch" c SET "workspace_id" = p."workspace_id" FROM "User" p WHERE p."id" = c."userId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "Course" c SET "workspace_id" = p."workspace_id" FROM "User" p WHERE p."id" = c."userId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "BacklogEntry" c SET "workspace_id" = p."workspace_id" FROM "User" p WHERE p."id" = c."userId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "ActivityLog" c SET "workspace_id" = p."workspace_id" FROM "User" p WHERE p."id" = c."userId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "Attempt" c SET "workspace_id" = p."workspace_id" FROM "User" p WHERE p."id" = c."userId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "ProblemState" c SET "workspace_id" = p."workspace_id" FROM "User" p WHERE p."id" = c."userId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "Flashcard" c SET "workspace_id" = p."workspace_id" FROM "User" p WHERE p."id" = c."userId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "SessionSummary" c SET "workspace_id" = p."workspace_id" FROM "InterviewSession" p WHERE p."id" = c."sessionId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "InterviewQuestion" c SET "workspace_id" = p."workspace_id" FROM "InterviewSession" p WHERE p."id" = c."sessionId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "InterviewAnswer" c SET "workspace_id" = p."workspace_id" FROM "InterviewSession" p WHERE p."id" = c."sessionId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "InterviewEvaluation" c SET "workspace_id" = p."workspace_id" FROM "InterviewSession" p WHERE p."id" = c."sessionId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "CourseModule" c SET "workspace_id" = p."workspace_id" FROM "Course" p WHERE p."id" = c."courseId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "Item" c SET "workspace_id" = p."workspace_id" FROM "CourseModule" p WHERE p."id" = c."moduleId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
UPDATE "StudyTime" c SET "workspace_id" = p."workspace_id" FROM "Course" p WHERE p."id" = c."courseId" AND c."workspace_id" = '00000000-0000-0000-0000-000000000000';
