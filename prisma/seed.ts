import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL!,
  connectionTimeoutMillis: 15000,
});
const prisma = new PrismaClient({ adapter });

const departmentsData = [
  {
    name: "Computer Science and IT",
    slug: "computer-science-and-it",
  },
  {
    name: "Mechanical Engineering",
    slug: "mechanical-engineering",
  },
  {
    name: "Electrical and Electronics Engineering",
    slug: "electrical-and-electronics-engineering",
  },
];

async function main() {
  console.log("🌱 [PRODUCTION SEED] Seeding core departments...");

  for (const dept of departmentsData) {
    const result = await prisma.department.upsert({
      where: { slug: dept.slug },
      update: { name: dept.name },
      create: { name: dept.name, slug: dept.slug },
    });
    console.log(`✓ Department: ${result.name} (id: ${result.id})`);
  }

  console.log("✅ [PRODUCTION SEED] Core setup complete. Zero fake users or sample posts created.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
