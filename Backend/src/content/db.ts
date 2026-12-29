// The seeder: makes the Content table match the files, and loads it back.
// Only built-in content lives there; nothing a person has done is touched.
import type { Prisma } from "../generated/prisma/client.js";
import prisma from "../lib/prisma.js";
import { checkContent, readContentFiles, useContent, type Content } from "./index.js";

const KINDS = { course: "courses", problem: "problems", task: "tasks", language: "languages" } as const;
const idOf = (entry: { id?: string; code?: string }) => entry.id ?? entry.code!;

export async function seedContent(content: Content = readContentFiles()) {
  const rows = Object.entries(KINDS).flatMap(([kind, list]) =>
    content[list].map((data, position) => ({
      kind,
      id: idOf(data as { id?: string; code?: string }),
      position,
      data: data as unknown as Prisma.InputJsonObject,
    })),
  );
  // Replaced whole, in one transaction: readers see the old set or the new one.
  await prisma.$transaction(
    async (tx) => {
      // Two servers starting together take turns.
      await tx.$executeRaw`select pg_advisory_xact_lock(hashtext('sensei:content'))`;
      await tx.content.deleteMany();
      await tx.content.createMany({ data: rows });
    },
    { timeout: 30000 },
  );
  return rows.length;
}

export async function loadContent() {
  const rows = await prisma.content.findMany({ orderBy: { position: "asc" } });
  const of = (kind: keyof typeof KINDS) => rows.filter((r) => r.kind === kind).map((r) => r.data);
  useContent(
    checkContent({
      courses: of("course"),
      problems: of("problem"),
      tasks: of("task"),
      languages: of("language"),
    } as unknown as Content),
  );
}

export async function prepareContent() {
  await seedContent();
  await loadContent();
}
