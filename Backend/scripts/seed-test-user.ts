// Local-only login for manual and browser testing: npx tsx scripts/seed-test-user.ts
import bcrypt from "bcryptjs";
import prisma from "../src/lib/prisma.js";

export const TEST_USER = {
  email: "e2e@sensei.test",
  password: "local-e2e-password",
};

const host = new URL(process.env.DATABASE_URL!).hostname;
if (!["localhost", "127.0.0.1"].includes(host)) {
  throw new Error("Refusing to seed a test user into a non-local database");
}

const password = await bcrypt.hash(TEST_USER.password, 10);

await prisma.user.upsert({
  where: { email: TEST_USER.email },
  create: { email: TEST_USER.email, password, isEmailVerified: true },
  update: { password, isEmailVerified: true },
});

console.log(`Seeded ${TEST_USER.email}`);
await prisma.$disconnect();
