import { hash } from "bcryptjs";
import { db, users } from "@workspace/db";
import { eq } from "drizzle-orm";
import { logger } from "./logger.js";

const ADMIN_EMAILS = (process.env.ADMIN_EMAILS ?? "").split(",").map(e => e.trim()).filter(Boolean);
const ADMIN_PASSWORD = process.env.ADMIN_SEED_PASSWORD ?? "Chopra2025";
const SALT_ROUNDS = 12;

export async function seedAdminUsers() {
  if (ADMIN_EMAILS.length === 0) return;

  for (const email of ADMIN_EMAILS) {
    const [existing] = await db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1);
    if (existing) {
      logger.info({ email }, "Admin user already exists, skipping seed");
      continue;
    }

    const passwordHash = await hash(ADMIN_PASSWORD, SALT_ROUNDS);
    const id = crypto.randomUUID();
    await db.insert(users).values({
      id,
      email,
      name: email.split("@")[0],
      passwordHash,
      plan: "max",
    });
    logger.info({ email }, "Seeded admin user into database");
  }
}
