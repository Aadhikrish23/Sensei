-- Every row that belongs to somebody says which workspace it is in, which is how
-- Hina keeps people apart. Existing users get one personal workspace each.
-- One block, so a failure part way leaves nothing behind (Prisma does not wrap
-- a migration in a transaction; Hina does, which a COMMIT here would end early).

DO $migration$
BEGIN
PERFORM set_config('lock_timeout', '30s', true);

ALTER TABLE "User" ADD COLUMN "workspace_id" UUID NOT NULL DEFAULT gen_random_uuid();
CREATE INDEX "User_workspace_id_idx" ON "User"("workspace_id");

ALTER TABLE "Session" ADD COLUMN "workspace_id" UUID;
UPDATE "Session" AS child SET "workspace_id" = parent."workspace_id" FROM "User" AS parent WHERE parent."id" = child."userId";
ALTER TABLE "Session" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "Session_workspace_id_idx" ON "Session"("workspace_id");

ALTER TABLE "Resume" ADD COLUMN "workspace_id" UUID;
UPDATE "Resume" AS child SET "workspace_id" = parent."workspace_id" FROM "User" AS parent WHERE parent."id" = child."userId";
ALTER TABLE "Resume" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "Resume_workspace_id_idx" ON "Resume"("workspace_id");

ALTER TABLE "JobDescription" ADD COLUMN "workspace_id" UUID;
UPDATE "JobDescription" AS child SET "workspace_id" = parent."workspace_id" FROM "User" AS parent WHERE parent."id" = child."userId";
ALTER TABLE "JobDescription" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "JobDescription_workspace_id_idx" ON "JobDescription"("workspace_id");

ALTER TABLE "InterviewSession" ADD COLUMN "workspace_id" UUID;
UPDATE "InterviewSession" AS child SET "workspace_id" = parent."workspace_id" FROM "User" AS parent WHERE parent."id" = child."userId";
ALTER TABLE "InterviewSession" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "InterviewSession_workspace_id_idx" ON "InterviewSession"("workspace_id");

ALTER TABLE "ResumeJDMatch" ADD COLUMN "workspace_id" UUID;
UPDATE "ResumeJDMatch" AS child SET "workspace_id" = parent."workspace_id" FROM "User" AS parent WHERE parent."id" = child."userId";
ALTER TABLE "ResumeJDMatch" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "ResumeJDMatch_workspace_id_idx" ON "ResumeJDMatch"("workspace_id");

ALTER TABLE "Course" ADD COLUMN "workspace_id" UUID;
UPDATE "Course" AS child SET "workspace_id" = parent."workspace_id" FROM "User" AS parent WHERE parent."id" = child."userId";
ALTER TABLE "Course" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "Course_workspace_id_idx" ON "Course"("workspace_id");

ALTER TABLE "BacklogEntry" ADD COLUMN "workspace_id" UUID;
UPDATE "BacklogEntry" AS child SET "workspace_id" = parent."workspace_id" FROM "User" AS parent WHERE parent."id" = child."userId";
ALTER TABLE "BacklogEntry" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "BacklogEntry_workspace_id_idx" ON "BacklogEntry"("workspace_id");

ALTER TABLE "ActivityLog" ADD COLUMN "workspace_id" UUID;
UPDATE "ActivityLog" AS child SET "workspace_id" = parent."workspace_id" FROM "User" AS parent WHERE parent."id" = child."userId";
ALTER TABLE "ActivityLog" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "ActivityLog_workspace_id_idx" ON "ActivityLog"("workspace_id");

ALTER TABLE "Attempt" ADD COLUMN "workspace_id" UUID;
UPDATE "Attempt" AS child SET "workspace_id" = parent."workspace_id" FROM "User" AS parent WHERE parent."id" = child."userId";
ALTER TABLE "Attempt" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "Attempt_workspace_id_idx" ON "Attempt"("workspace_id");

ALTER TABLE "ProblemState" ADD COLUMN "workspace_id" UUID;
UPDATE "ProblemState" AS child SET "workspace_id" = parent."workspace_id" FROM "User" AS parent WHERE parent."id" = child."userId";
ALTER TABLE "ProblemState" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "ProblemState_workspace_id_idx" ON "ProblemState"("workspace_id");

ALTER TABLE "Flashcard" ADD COLUMN "workspace_id" UUID;
UPDATE "Flashcard" AS child SET "workspace_id" = parent."workspace_id" FROM "User" AS parent WHERE parent."id" = child."userId";
ALTER TABLE "Flashcard" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "Flashcard_workspace_id_idx" ON "Flashcard"("workspace_id");

ALTER TABLE "SessionSummary" ADD COLUMN "workspace_id" UUID;
UPDATE "SessionSummary" AS child SET "workspace_id" = parent."workspace_id" FROM "InterviewSession" AS parent WHERE parent."id" = child."sessionId";
ALTER TABLE "SessionSummary" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "SessionSummary_workspace_id_idx" ON "SessionSummary"("workspace_id");

ALTER TABLE "InterviewQuestion" ADD COLUMN "workspace_id" UUID;
UPDATE "InterviewQuestion" AS child SET "workspace_id" = parent."workspace_id" FROM "InterviewSession" AS parent WHERE parent."id" = child."sessionId";
ALTER TABLE "InterviewQuestion" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "InterviewQuestion_workspace_id_idx" ON "InterviewQuestion"("workspace_id");

ALTER TABLE "InterviewAnswer" ADD COLUMN "workspace_id" UUID;
UPDATE "InterviewAnswer" AS child SET "workspace_id" = parent."workspace_id" FROM "InterviewSession" AS parent WHERE parent."id" = child."sessionId";
ALTER TABLE "InterviewAnswer" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "InterviewAnswer_workspace_id_idx" ON "InterviewAnswer"("workspace_id");

ALTER TABLE "InterviewEvaluation" ADD COLUMN "workspace_id" UUID;
UPDATE "InterviewEvaluation" AS child SET "workspace_id" = parent."workspace_id" FROM "InterviewSession" AS parent WHERE parent."id" = child."sessionId";
ALTER TABLE "InterviewEvaluation" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "InterviewEvaluation_workspace_id_idx" ON "InterviewEvaluation"("workspace_id");

ALTER TABLE "CourseModule" ADD COLUMN "workspace_id" UUID;
UPDATE "CourseModule" AS child SET "workspace_id" = parent."workspace_id" FROM "Course" AS parent WHERE parent."id" = child."courseId";
ALTER TABLE "CourseModule" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "CourseModule_workspace_id_idx" ON "CourseModule"("workspace_id");

ALTER TABLE "Item" ADD COLUMN "workspace_id" UUID;
UPDATE "Item" AS child SET "workspace_id" = parent."workspace_id" FROM "CourseModule" AS parent WHERE parent."id" = child."moduleId";
ALTER TABLE "Item" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "Item_workspace_id_idx" ON "Item"("workspace_id");

ALTER TABLE "StudyTime" ADD COLUMN "workspace_id" UUID;
UPDATE "StudyTime" AS child SET "workspace_id" = parent."workspace_id" FROM "Course" AS parent WHERE parent."id" = child."courseId";
ALTER TABLE "StudyTime" ALTER COLUMN "workspace_id" SET NOT NULL, ALTER COLUMN "workspace_id" SET DEFAULT COALESCE(NULLIF(current_setting('app.workspace_id', true), '')::uuid, '00000000-0000-0000-0000-000000000000'::uuid);
CREATE INDEX "StudyTime_workspace_id_idx" ON "StudyTime"("workspace_id");
END
$migration$;
