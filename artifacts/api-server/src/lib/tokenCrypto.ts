import { createCipheriv, createDecipheriv, randomBytes, createHash } from "crypto";
import { logger } from "./logger.js";

const ALGO = "aes-256-gcm";
const PREFIX = "enc:v1:";

function getKey(): Buffer {
  const raw = process.env.TOKEN_ENCRYPTION_KEY;
  if (raw && raw.length >= 32) {
    return createHash("sha256").update(raw).digest();
  }
  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "TOKEN_ENCRYPTION_KEY is required in production (>= 32 chars). Generate with: openssl rand -hex 32",
    );
  }
  const fallback = process.env.SESSION_SECRET ?? "dev-only-token-encryption-key";
  if (!getKey._warned) {
    logger.warn("TOKEN_ENCRYPTION_KEY not set — deriving dev key from SESSION_SECRET. Do NOT use in production.");
    getKey._warned = true;
  }
  return createHash("sha256").update(fallback).digest();
}
namespace getKey {
  export let _warned = false;
}

export function encryptToken(plain: string | null | undefined): string | null {
  if (plain == null || plain === "") return plain ?? null;
  if (typeof plain === "string" && plain.startsWith(PREFIX)) return plain;
  const iv = randomBytes(12);
  const cipher = createCipheriv(ALGO, getKey(), iv);
  const enc = Buffer.concat([cipher.update(String(plain), "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();
  return `${PREFIX}${iv.toString("base64url")}:${tag.toString("base64url")}:${enc.toString("base64url")}`;
}

export function decryptToken(stored: string | null | undefined): string | null {
  if (stored == null || stored === "") return stored ?? null;
  if (!stored.startsWith(PREFIX)) return stored;
  try {
    const [, , ivB64, tagB64, dataB64] = stored.split(":");
    const iv = Buffer.from(ivB64, "base64url");
    const tag = Buffer.from(tagB64, "base64url");
    const data = Buffer.from(dataB64, "base64url");
    const decipher = createDecipheriv(ALGO, getKey(), iv);
    decipher.setAuthTag(tag);
    const dec = Buffer.concat([decipher.update(data), decipher.final()]);
    return dec.toString("utf8");
  } catch (err) {
    logger.error({ err }, "Failed to decrypt stored token — returning null");
    return null;
  }
}

export function decryptAccountTokens<T extends { accessToken?: string | null; refreshToken?: string | null }>(account: T): T {
  if (!account) return account;
  return {
    ...account,
    accessToken: decryptToken(account.accessToken ?? null) ?? "",
    refreshToken: decryptToken(account.refreshToken ?? null),
  };
}
