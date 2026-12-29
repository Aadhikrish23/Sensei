// Copies the interview logs that used to live in MongoDB into Postgres. It only
// reads MongoDB. A dry run unless --apply is given, and safe to run again.
//   npx tsx scripts/copyMongoInterviews.ts            what would be copied
//   npx tsx scripts/copyMongoInterviews.ts --apply    copy it
// Needs LOCAL_URL_Mongo and DATABASE_URL, with the migrations already applied.
import "dotenv/config";
import { pathToFileURL } from "node:url";
import { MongoClient } from "mongodb";
import prisma from "../src/lib/prisma.js";
import { clean, textList } from "../src/repositories/interviewLog.repo.js";

type Doc = Record<string, unknown>;
type Row = Doc & { sessionId: string; questionNumber: number };
export type Report = {
  table: string;
  found: number;
  copied: number;
  existing: number;
  orphaned: number;
  invalid: number;
};

// Thrown for a document that lacks something the table requires.
const invalid = new Error("invalid");

const text = (value: unknown) => {
  if (typeof value !== "string") throw invalid;
  return clean(value);
};
const number = (value: unknown) => {
  if (typeof value !== "number" || !Number.isFinite(value)) throw invalid;
  return value;
};
const optional = (value: unknown) => (typeof value === "number" ? value : null);
// Left out when absent, so the database's default applies.
const date = (value: unknown) => (value instanceof Date ? value : undefined);
const key = (row: { sessionId: unknown; questionNumber: unknown }) =>
  `${row.sessionId}:${row.questionNumber}`;

const TABLES = [
  {
    table: "InterviewQuestion",
    collection: "questionlogs",
    model: prisma.interviewQuestion,
    fields: (d: Doc) => ({
      questionText: text(d.questionText),
      questionType: text(d.questionType),
      difficulty: text(d.difficulty),
      skillTags: textList(d.skillTags),
      roleCategory: text(d.roleCategory),
      createdAt: date(d.createdAt),
    }),
  },
  {
    table: "InterviewAnswer",
    collection: "answerlogs",
    model: prisma.interviewAnswer,
    fields: (d: Doc) => {
      const answerText = text(d.answerText);
      return {
        answerText,
        answerLength: answerText.length,
        questionType: text(d.questionType),
        editedCount: optional(d.editedCount) ?? 0,
        responseTimeSeconds: Math.round(optional(d.responseTimeSeconds) ?? 0),
        submittedAt: date(d.submittedAt),
        createdAt: date(d.createdAt),
        updatedAt: date(d.updatedAt),
      };
    },
  },
  {
    table: "InterviewEvaluation",
    collection: "evaluationlogs",
    model: prisma.interviewEvaluation,
    fields: (d: Doc) => ({
      technical: number(d.technical),
      depth: number(d.depth),
      communication: number(d.communication),
      relevance: number(d.relevance),
      codeCorrectness: optional(d.codeCorrectness),
      timeComplexityScore: optional(d.timeComplexityScore),
      structureScore: optional(d.structureScore),
      edgeCaseHandling: optional(d.edgeCaseHandling),
      strengths: textList(d.strengths),
      weaknesses: textList(d.weaknesses),
      improvements: textList(d.improvements),
      skillTags: textList(d.skillTags),
      evaluatedAt: date(d.evaluatedAt),
      createdAt: date(d.createdAt),
      updatedAt: date(d.updatedAt),
    }),
  },
];

export async function copyInterviews(
  read: (collection: string) => Promise<Doc[]>,
  apply: boolean,
): Promise<Report[]> {
  const sessions = new Map(
    (
      await prisma.interviewSession.findMany({
        select: { id: true, workspaceId: true },
      })
    ).map((s) => [s.id, s.workspaceId]),
  );
  const reports: Report[] = [];

  for (const { table, collection, model, fields } of TABLES) {
    // The three models differ only in their fields, which `fields` supplies.
    const target = model as unknown as {
      findMany(args: object): Promise<Row[]>;
      createMany(args: object): Promise<{ count: number }>;
    };
    const taken = new Set(
      (
        await target.findMany({
          select: { sessionId: true, questionNumber: true },
        })
      ).map(key),
    );
    const docs = await read(collection);
    const report = { table, found: docs.length, copied: 0, existing: 0, orphaned: 0, invalid: 0 };
    const rows: Row[] = [];

    for (const doc of docs) {
      let row: Row;
      try {
        row = {
          sessionId: text(doc.sessionId),
          questionNumber: number(doc.questionNumber),
          ...fields(doc),
        };
      } catch (error) {
        if (error !== invalid) throw error;
        report.invalid++;
        continue;
      }
      if (!sessions.has(row.sessionId)) report.orphaned++;
      else if (taken.has(key(row))) report.existing++;
      else {
        taken.add(key(row));
        rows.push({ ...row, workspaceId: sessions.get(row.sessionId)! });
      }
    }

    report.copied = rows.length;
    if (apply) {
      report.copied = 0;
      for (let at = 0; at < rows.length; at += 500) {
        const batch = rows.slice(at, at + 500);
        report.copied += (
          await target.createMany({ data: batch, skipDuplicates: true })
        ).count;
      }
    }
    reports.push(report);
  }

  return reports;
}

const main = async () => {
  const url = process.env.LOCAL_URL_Mongo;
  if (!url) throw new Error("Set LOCAL_URL_Mongo to the database to copy from");
  const apply = process.argv.includes("--apply");
  const mongo = new MongoClient(url);

  try {
    await mongo.connect();
    const db = mongo.db();
    const reports = await copyInterviews(
      (collection) => db.collection(collection).find().toArray(),
      apply,
    );
    console.log(`From MongoDB database "${db.databaseName}"`);
    console.table(reports);
    if (!apply) console.log("Dry run: nothing was written. Add --apply to copy.");

    const short = reports.filter(
      (r) => r.found !== r.copied + r.existing + r.orphaned + r.invalid,
    );
    if (short.length) {
      console.error(`Counts do not add up: ${short.map((r) => r.table).join(", ")}`);
      process.exitCode = 1;
    }
  } finally {
    await mongo.close();
    await prisma.$disconnect();
  }
};

if (import.meta.url === pathToFileURL(process.argv[1] ?? "").href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exitCode = 1;
  });
}
