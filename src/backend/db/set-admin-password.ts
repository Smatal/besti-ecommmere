import { prisma } from "./client";
import { hashPassword } from "../lib/admin-auth";

async function setAdminPassword() {
  const email = (process.env.ADMIN_EMAIL || "admin@besticares.com").trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || process.argv[2];

  if (!password || password.length < 8) {
    console.error("Usage: ADMIN_PASSWORD='<strong-password>' npx tsx --env-file=.env src/backend/db/set-admin-password.ts");
    process.exit(1);
  }

  const passwordHash = hashPassword(password);

  await prisma.adminUser.upsert({
    where: { email },
    update: { password: passwordHash, isActive: true },
    create: {
      email,
      name: "Dr. Admin (Bestie Cares)",
      password: passwordHash,
      role: "SUPER_ADMIN",
      isActive: true,
    },
  });

  console.log(`✅ Password updated securely for ${email}`);
}

setAdminPassword()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });

