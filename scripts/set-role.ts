import "dotenv/config";
import { PrismaClient, Role } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

async function main() {
  const connectionUrl = process.env.DATABASE_URL || process.env.DIRECT_URL;
  if (!connectionUrl) {
    console.error("❌ Error: Neither DATABASE_URL nor DIRECT_URL is set in environment.");
    process.exit(1);
  }

  // Extract and print the database host before changing anything
  let dbHost = "unknown";
  try {
    const urlToParse = connectionUrl.startsWith("postgres://") || connectionUrl.startsWith("postgresql://")
      ? connectionUrl
      : connectionUrl.replace(/^[^:]+:\/\//, "https://");
    const parsed = new URL(urlToParse);
    dbHost = parsed.hostname;
  } catch {
    const match = connectionUrl.match(/@([^:/]+)/);
    if (match) dbHost = match[1];
  }

  console.log(`\n========================================`);
  console.log(`📡 Database Host: ${dbHost}`);
  console.log(`========================================\n`);

  const args = process.argv.slice(2);
  const rawEmail = args[0];
  const rawRole = args[1];

  if (!rawEmail || !rawRole) {
    console.error("❌ Error: Missing arguments.");
    console.error("👉 Usage: npm run set-role -- <email> <STUDENT|TEACHER|ADMIN>\n");
    process.exit(1);
  }

  const targetEmail = rawEmail.trim().toLowerCase();
  const targetRole = rawRole.trim().toUpperCase();

  const validRoles = ["STUDENT", "TEACHER", "ADMIN"];
  if (!validRoles.includes(targetRole)) {
    console.error(`❌ Error: Invalid role "${rawRole}".`);
    console.error(`👉 Must be one of: ${validRoles.join(", ")}\n`);
    process.exit(1);
  }

  const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL!,
    connectionTimeoutMillis: 15000,
  });
  const prisma = new PrismaClient({ adapter });

  try {
    const user = await prisma.user.findUnique({
      where: { email: targetEmail },
    });

    if (!user) {
      console.error(`❌ Error: User not found with email "${targetEmail}".`);
      process.exit(1);
    }

    const previousRole = user.role;
    const updated = await prisma.user.update({
      where: { email: targetEmail },
      data: { role: targetRole as Role },
    });

    console.log(`✅ Success: Updated user "${updated.name || updated.email}"`);
    console.log(`   Email: ${updated.email}`);
    console.log(`   Role:  ${previousRole} ➔ ${updated.role}\n`);
  } catch (err) {
    console.error("❌ Database operation failed:", err);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
