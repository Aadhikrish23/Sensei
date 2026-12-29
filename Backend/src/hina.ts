// Sensei as a Hina module. Hina gives it the database, identity, settings,
// files and logger; app.ts and index.ts remain the standalone product.
import pg from "pg";
import type { Request } from "express";
import prisma, { clientFor, setPrisma } from "./lib/prisma.js";
import { prepareContent } from "./content/db.js";
import { setIdentity } from "./lib/identity.js";
import { useSettings } from "./lib/settings.js";
import { runInWorkspace } from "./lib/workspace.js";
import { useFileStore } from "./services/storage.services.js";
import { useLogger } from "./utils/logger/logger.js";
import type { AuthInfo, CreateModule, HinaModule, Logger } from "./hina/contract.js";
import { moduleRouter } from "./hina/router.js";
import { moduleTools } from "./hina/tools.js";

// Sensei logs pino-style: an object, or a message.
const logThrough = (logger: Logger) => {
  const write =
    (level: "info" | "warn" | "error") =>
    (first: unknown, message?: string) => {
      if (typeof first === "string") return logger[level](first);
      const fields = first as Record<string, unknown>;
      logger[level](message ?? String(fields.message ?? fields.event ?? level), fields);
    };
  return {
    info: write("info"),
    warn: write("warn"),
    error: write("error"),
    debug: () => {},
    child: (fields: Record<string, unknown>) => logThrough(logger.child(fields)),
  } as unknown as Parameters<typeof useLogger>[0];
};

export const createModule: CreateModule = async (ctx): Promise<HinaModule> => {
  useSettings({ NODE_ENV: "production", ...ctx.config });
  useLogger(logThrough(ctx.logger));
  useFileStore(ctx.files);
  if (!ctx.config.AI_SERVICES_URL) {
    ctx.logger.warn("AI_SERVICES_URL is not set, so AI features will not work");
  }
  setPrisma(clientFor(ctx.db.createPool(pg.Pool), ctx.db.schema));

  await prepareContent();

  // Someone's first visit makes their profile row, which everything hangs from.
  const known = new Set<string>();
  const prepare = async ({ userId, workspaceId }: AuthInfo) => {
    if (known.has(userId)) return;
    // Awaited inside, or the query would run after the workspace is left.
    await runInWorkspace(workspaceId, async () =>
      await prisma.user.createMany({
        data: [{ id: userId, workspaceId }],
        skipDuplicates: true,
      }),
    );
    known.add(userId);
  };

  setIdentity(async (req: Request) => {
    const who = ctx.auth.getAuth(req);
    await prepare(who);
    return who;
  });

  return {
    router: moduleRouter() as unknown as HinaModule["router"],
    tools: moduleTools(prepare),
    async health() {
      try {
        await prisma.$queryRaw`select 1`;
        return { ok: true };
      } catch {
        return { ok: false };
      }
    },
    async onShutdown() {
      await prisma.$disconnect();
    },
  };
};
