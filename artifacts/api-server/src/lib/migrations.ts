import { pool } from "@workspace/db";
import { logger } from "./logger.js";

export async function runMigrations(): Promise<void> {
  try {
    await pool.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS connected_accounts_user_platform_idx
      ON connected_accounts (user_id, platform);
    `);

    // OAuth authorization codes table (persisted to survive server restarts)
    await pool.query(`
      CREATE TABLE IF NOT EXISTS oauth_codes (
        id SERIAL PRIMARY KEY,
        code VARCHAR(255) NOT NULL UNIQUE,
        user_id VARCHAR(36) NOT NULL,
        client_id VARCHAR(255) NOT NULL DEFAULT '',
        redirect_uri TEXT NOT NULL DEFAULT '',
        code_challenge VARCHAR(255) NOT NULL DEFAULT '',
        code_challenge_method VARCHAR(10) NOT NULL DEFAULT 'S256',
        expires_at TIMESTAMP NOT NULL,
        created_at TIMESTAMP DEFAULT NOW() NOT NULL
      );
    `);

    logger.info("DB migrations applied");
  } catch (err) {
    logger.error({ err }, "DB migration failed");
    throw err;
  }
}
