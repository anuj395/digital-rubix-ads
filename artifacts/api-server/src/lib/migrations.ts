import { pool } from "@workspace/db";
import { logger } from "./logger.js";

export async function runMigrations(): Promise<void> {
  try {
    await pool.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS connected_accounts_user_platform_idx
      ON connected_accounts (user_id, platform);
    `);
    logger.info("DB migrations applied");
  } catch (err) {
    logger.error({ err }, "DB migration failed");
    throw err;
  }
}
