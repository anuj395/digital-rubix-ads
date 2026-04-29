import { pool } from "@workspace/db";
import { logger } from "./logger.js";

const CRED_PREFIX = "cred.";

export async function loadCredentials(): Promise<void> {
  try {
    const result = await pool.query(
      "SELECT key, value FROM platform_settings WHERE key LIKE 'cred.%'"
    );
    let loaded = 0;
    for (const row of result.rows) {
      const envKey = (row.key as string).slice(CRED_PREFIX.length);
      process.env[envKey] = row.value as string;
      loaded++;
    }
    if (loaded > 0) {
      logger.info(`[credentials] Loaded ${loaded} credential(s) from database`);
    }
  } catch (err) {
    logger.warn({ err }, "[credentials] Could not load credentials from DB");
  }
}
