// Copies one existing standalone account into the module (hina module import).
// The source is only read. Everything is written in one transaction, and a
// workspace that already has Sensei data is refused.
import pg from "pg";

type Table = { name: string; rows: string };

// Parents before children. `rows` selects the account's rows; $1 is its user id.
const own = (name: string): Table => ({ name, rows: `"userId" = $1` });
const under = (name: string, column: string, parent: string): Table => ({
  name,
  rows: `"${column}" in (select "id" from "${parent}" where "userId" = $1)`,
});

// Sign-ins and the AI counters stay behind: Hina has its own.
const TABLES: Table[] = [
  own("Course"),
  own("Resume"),
  own("JobDescription"),
  own("InterviewSession"),
  under("SessionSummary", "sessionId", "InterviewSession"),
  under("InterviewQuestion", "sessionId", "InterviewSession"),
  under("InterviewAnswer", "sessionId", "InterviewSession"),
  under("InterviewEvaluation", "sessionId", "InterviewSession"),
  own("ResumeJDMatch"),
  under("CourseModule", "courseId", "Course"),
  {
    name: "Item",
    rows: `"moduleId" in (select m."id" from "CourseModule" m join "Course" c on c."id" = m."courseId" where c."userId" = $1)`,
  },
  own("BacklogEntry"),
  own("ActivityLog"),
  own("Attempt"),
  own("ProblemState"),
  own("Flashcard"),
  under("StudyTime", "courseId", "Course"),
];

type Args = {
  source: string;
  account?: string;
  targetUrl: string;
  userId: string;
  workspaceId: string;
  dryRun: boolean;
  onProgress(progress: unknown): void;
};

type Result = { ok: boolean; message: string; tables?: { name: string; rows: number }[] };

const refused = (message: string): Result => ({ ok: false, message });

export async function importData(a: Args): Promise<Result> {
  const source = new pg.Client({ connectionString: a.source });
  const target = new pg.Client({ connectionString: a.targetUrl });
  await source.connect();
  try {
    await target.connect();
    // One unchanging view of the source, which cannot be written to.
    await source.query("begin isolation level repeatable read read only");

    const accounts = await source.query<{ id: string; email: string }>(
      a.account
        ? { text: `select "id", "email" from "User" where lower("email") = lower($1)`, values: [a.account] }
        : `select "id", "email" from "User" where "password" is not null limit 2`,
    );
    if (accounts.rows.length !== 1) {
      return refused(
        a.account
          ? "There is no account with that email."
          : "Say which account to import, by its email.",
      );
    }
    const from = accounts.rows[0].id;

    await target.query("begin");
    for (const { name } of TABLES) {
      const found = await target.query(`select 1 from "${name}" where "workspace_id" = $1 limit 1`, [a.workspaceId]);
      if (found.rowCount) {
        return refused("This workspace already has Sensei data, so nothing was imported.");
      }
    }
    // The profile the rows hang from; Hina may have made it on a first visit.
    await target.query(
      `insert into "User" ("id", "workspace_id", "updatedAt") values ($1, $2, now()) on conflict ("id") do nothing`,
      [a.userId, a.workspaceId],
    );

    const tables: NonNullable<Result["tables"]> = [];
    for (const { name, rows } of TABLES) {
      const found = await source.query<{ row: Record<string, unknown> }>(
        `select to_jsonb(t) as row from "${name}" t where ${rows}`,
        [from],
      );
      for (const { row } of found.rows) {
        if (a.dryRun) break;
        await target.query(
          `insert into "${name}" select * from jsonb_populate_record(null::"${name}", $1::jsonb)`,
          [
            JSON.stringify({
              ...row,
              ...("userId" in row && { userId: a.userId }),
              workspace_id: a.workspaceId,
            }),
          ],
        );
      }
      tables.push({ name, rows: found.rows.length });
      a.onProgress({ table: name, rows: found.rows.length });
    }

    const total = tables.reduce((sum, t) => sum + t.rows, 0);
    if (a.dryRun) {
      return { ok: true, message: `Would import ${total} rows. Nothing was written.`, tables };
    }
    for (const { name, rows } of tables) {
      const count = await target.query(`select count(*)::int as n from "${name}" where "workspace_id" = $1`, [a.workspaceId]);
      if (count.rows[0].n !== rows) {
        return refused(`${name} did not copy completely, so nothing was imported.`);
      }
    }
    await target.query("commit");
    return {
      ok: true,
      message: `Imported ${total} rows. Uploaded resume files are not copied.`,
      tables,
    };
  } finally {
    // Ending a connection rolls back whatever was not committed.
    await Promise.all([source.end(), target.end()]);
  }
}
