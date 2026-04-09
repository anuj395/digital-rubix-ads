import { pool } from "@workspace/db";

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
      console.log(`[credentials] Loaded ${loaded} credential(s) from database`);
    }
  } catch (err) {
    console.warn("[credentials] Could not load credentials from DB:", err);
  }
}
