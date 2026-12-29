import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Empty is enough for "generate", which connects to nothing.
  datasource: { url: process.env.DATABASE_URL ?? "" },
});
