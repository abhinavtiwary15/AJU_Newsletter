import "dotenv/config";
import { PrismaClient, Role, PostType, PostStatus } from "@prisma/client";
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
  console.log("🌱 [DEV SEED] Seeding departments...");

  const createdDepts: Record<string, number> = {};

  for (const dept of departmentsData) {
    const result = await prisma.department.upsert({
      where: { slug: dept.slug },
      update: { name: dept.name },
      create: { name: dept.name, slug: dept.slug },
    });
    createdDepts[dept.slug] = result.id;
    console.log(`✓ Department: ${result.name}`);
  }

  console.log("🌱 [DEV SEED] Seeding sample users (Dr. Elias Vance & Marcus Chen)...");

  const drVance = await prisma.user.upsert({
    where: { email: "dr.vance@arkajainuniversity.ac.in" },
    update: {
      name: "Dr. Elias Vance",
      role: Role.TEACHER,
      designation: "Head of Artificial Intelligence Lab",
      departmentId: createdDepts["computer-science-and-it"],
      emailVerified: new Date(),
    },
    create: {
      email: "dr.vance@arkajainuniversity.ac.in",
      name: "Dr. Elias Vance",
      role: Role.TEACHER,
      designation: "Head of Artificial Intelligence Lab",
      departmentId: createdDepts["computer-science-and-it"],
      emailVerified: new Date(),
    },
  });
  console.log(`✓ Dev User: ${drVance.name} (${drVance.role})`);

  const marcus = await prisma.user.upsert({
    where: { email: "marcus.chen@arkajainuniversity.ac.in" },
    update: {
      name: "Marcus Chen",
      role: Role.STUDENT,
      designation: "B.S. Electrical Engineering '24",
      departmentId: createdDepts["electrical-and-electronics-engineering"],
      emailVerified: new Date(),
    },
    create: {
      email: "marcus.chen@arkajainuniversity.ac.in",
      name: "Marcus Chen",
      role: Role.STUDENT,
      designation: "B.S. Electrical Engineering '24",
      departmentId: createdDepts["electrical-and-electronics-engineering"],
      emailVerified: new Date(),
    },
  });
  console.log(`✓ Dev User: ${marcus.name} (${marcus.role})`);

  console.log("🌱 [DEV SEED] Seeding sample posts...");

  // Post 1: APPROVED Achievement by Teacher
  const post1 = await prisma.post.upsert({
    where: { id: 1 },
    update: {
      type: PostType.ACHIEVEMENT,
      title: "Neural Network Optimization Paper Accepted",
      description:
        "I am pleased to announce that our department's latest longitudinal study on neural network optimization algorithms has been officially accepted into the IEEE Transactions on Pattern Analysis and Machine Intelligence. This achievement is a direct result of the relentless dedication shown by our graduate researchers.",
      status: PostStatus.APPROVED,
      authorId: drVance.id,
      departmentId: createdDepts["computer-science-and-it"],
    },
    create: {
      id: 1,
      type: PostType.ACHIEVEMENT,
      title: "Neural Network Optimization Paper Accepted",
      description:
        "I am pleased to announce that our department's latest longitudinal study on neural network optimization algorithms has been officially accepted into the IEEE Transactions on Pattern Analysis and Machine Intelligence. This achievement is a direct result of the relentless dedication shown by our graduate researchers.",
      status: PostStatus.APPROVED,
      authorId: drVance.id,
      departmentId: createdDepts["computer-science-and-it"],
    },
  });
  console.log(`✓ Dev Post: ${post1.title} (${post1.status})`);

  // Post 2: APPROVED Event by Teacher
  const post2 = await prisma.post.upsert({
    where: { id: 2 },
    update: {
      type: PostType.EVENT,
      title: "Annual Tech Symposium 2026",
      description:
        "Join us for the Annual Engineering & IT Tech Symposium featuring student project showcases, guest lectures on cloud architecture, and robotics demonstrations.",
      status: PostStatus.APPROVED,
      authorId: drVance.id,
      departmentId: createdDepts["computer-science-and-it"],
    },
    create: {
      id: 2,
      type: PostType.EVENT,
      title: "Annual Tech Symposium 2026",
      description:
        "Join us for the Annual Engineering & IT Tech Symposium featuring student project showcases, guest lectures on cloud architecture, and robotics demonstrations.",
      status: PostStatus.APPROVED,
      authorId: drVance.id,
      departmentId: createdDepts["computer-science-and-it"],
    },
  });

  // Event relation for Post 2
  await prisma.event.upsert({
    where: { postId: post2.id },
    update: {
      eventDate: new Date("2026-10-14T09:00:00Z"),
      venue: "Main Auditorium",
    },
    create: {
      postId: post2.id,
      eventDate: new Date("2026-10-14T09:00:00Z"),
      venue: "Main Auditorium",
    },
  });
  console.log(`✓ Dev Event Post: ${post2.title} (${post2.status})`);

  // Post 3: APPROVED Achievement with isAnnouncement flag
  const post3 = await prisma.post.upsert({
    where: { id: 3 },
    update: {
      type: PostType.ACHIEVEMENT,
      title: "1st Place at Regional Robotics Challenge!",
      description:
        "Incredibly proud of my team for securing 1st place at the Regional Robotics Intercollegiate Challenge! Our autonomous navigation system performed flawlessly through the stress tests. Huge thanks to Prof. Vance for the guidance.",
      status: PostStatus.APPROVED,
      isAnnouncement: true,
      announcedAt: new Date(),
      authorId: marcus.id,
      departmentId: createdDepts["electrical-and-electronics-engineering"],
    },
    create: {
      id: 3,
      type: PostType.ACHIEVEMENT,
      title: "1st Place at Regional Robotics Challenge!",
      description:
        "Incredibly proud of my team for securing 1st place at the Regional Robotics Intercollegiate Challenge! Our autonomous navigation system performed flawlessly through the stress tests. Huge thanks to Prof. Vance for the guidance.",
      status: PostStatus.APPROVED,
      isAnnouncement: true,
      announcedAt: new Date(),
      authorId: marcus.id,
      departmentId: createdDepts["electrical-and-electronics-engineering"],
    },
  });
  console.log(`✓ Dev Post: ${post3.title} (${post3.status})`);

  console.log("✅ [DEV SEED] Sample data seed complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
