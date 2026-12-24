import { testDatabaseUrl } from "./testDatabase.js";

// Set before any app import: Prisma's .env loading never overrides these.
Object.assign(process.env, {
  NODE_ENV: "test",
  DATABASE_URL: testDatabaseUrl(),
  LOCAL_URL_Mongo:
    process.env.TEST_MONGO_URL || "mongodb://127.0.0.1:27017/sensei_test",
  ACCESS_TOKEN_SECRET: "test-access-secret",
  REFRESH_TOKEN_SECRET: "test-refresh-secret",
  ACCESS_TOKEN_EXPIRY: "15m",
  REFRESH_TOKEN_EXPIRY: "7d",
  RESEND_API_KEY: "re_test",
  R2_ENDPOINT: "http://localhost:9",
  R2_ACCESS_KEY: "test",
  R2_SECRET_KEY: "test",
  R2_BUCKET: "test",
});
