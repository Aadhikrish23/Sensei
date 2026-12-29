// npm run seed: loads the built-in content into the database.
import "dotenv/config";
import { seedContent } from "./content/db.js";
import prisma from "./lib/prisma.js";

try {
  console.log(`Seeded ${await seedContent()} pieces of content.`);
} finally {
  await prisma.$disconnect();
}
