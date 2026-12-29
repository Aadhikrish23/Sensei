import "dotenv/config";
// Local-only login for manual and browser testing: npx tsx scripts/seed-test-user.ts
import bcrypt from "bcryptjs";
import prisma from "../src/lib/prisma.js";

export const TEST_USER = {
  // SEED_EMAIL makes a throwaway account, for example to try deleting one.
  email: process.env.SEED_EMAIL || "e2e@sensei.test",
  password: "local-e2e-password",
};

const host = new URL(process.env.DATABASE_URL!).hostname;
if (!["localhost", "127.0.0.1"].includes(host)) {
  throw new Error("Refusing to seed a test user into a non-local database");
}

const password = await bcrypt.hash(TEST_USER.password, 10);

const user = await prisma.user.upsert({
  where: { email: TEST_USER.email },
  create: { email: TEST_USER.email, password, isEmailVerified: true },
  update: { password, isEmailVerified: true },
});

// A parsed resume and job description, so an interview can start without uploads.
const resumeSkills = ["JavaScript", "React", "Node.js", "PostgreSQL"];
const jdSkills = [...resumeSkills, "Docker", "AWS", "Redis", "TypeScript"];

if (!(await prisma.resume.findFirst({ where: { userId: user.id } }))) {
  await prisma.resume.create({
    data: {
      userId: user.id,
      title: "E2E resume",
      filePath: "seed/none",
      extractedText: `Full stack developer. Skills: ${resumeSkills.join(", ")}`,
      parsedData: { role: "Full stack developer", skills: resumeSkills },
    },
  });
  await prisma.jobDescription.create({
    data: {
      userId: user.id,
      title: "E2E job",
      rawText: `Full stack engineer. Skills: ${jdSkills.join(", ")}`,
      parsedData: { role: "Full stack engineer", skills: jdSkills },
    },
  });
}

console.log(`Seeded ${TEST_USER.email}`);
await prisma.$disconnect();
