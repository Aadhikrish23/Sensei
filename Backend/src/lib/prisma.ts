// The one database client. Hina hands it a client built on the module's own
// pool; standalone, it is built from DATABASE_URL the first time it is used.
import { PrismaPg } from "@prisma/adapter-pg";
import pg from "pg";
import { PrismaClient } from "../generated/prisma/client.js";
import { WorkspacePool } from "./workspace.js";

let client: PrismaClient | undefined;

export const clientFor = (pool: pg.Pool, schema?: string) =>
  new PrismaClient({ adapter: new PrismaPg(pool, schema ? { schema } : undefined) });

export const setPrisma = (next: PrismaClient) => {
  client = next;
};

const standalone = () => {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set");
  const schema = new URL(url).searchParams.get("schema") ?? undefined;
  return clientFor(new WorkspacePool({ connectionString: url }), schema);
};

const prisma = new Proxy({} as PrismaClient, {
  get(_target, property) {
    client ??= standalone();
    const value = Reflect.get(client, property);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

export default prisma;
