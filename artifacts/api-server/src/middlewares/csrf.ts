import type { RequestHandler } from "express";
import { logger } from "../lib/logger.js";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const EXEMPT_PREFIXES = [
  "/api/payments/webhook",
  "/api/auth/social/",
  "/api/oauth/google/callback",
  "/api/oauth/meta/callback",
  "/api/oauth/linkedin/callback",
  "/api/oauth/tiktok/callback",
];

function getAllowedOrigins(): string[] {
  const fromEnv = (process.env.ALLOWED_ORIGINS ?? "")
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  if (fromEnv.length > 0) return fromEnv;
  return [
    "https://digitalrubix.co",
    "https://www.digitalrubix.co",
  ];
}

export const csrfOriginCheck: RequestHandler = (req, res, next) => {
  if (SAFE_METHODS.has(req.method)) {
    next();
    return;
  }
  if (EXEMPT_PREFIXES.some((p) => req.path.startsWith(p))) {
    next();
    return;
  }

  const origin = req.headers.origin;
  const referer = req.headers.referer;
  const source = origin ?? (referer ? new URL(referer).origin : null);

  if (!source) {
    next();
    return;
  }

  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    next();
    return;
  }

  const allowed = getAllowedOrigins();
  if (!allowed.includes(source)) {
    logger.warn({ origin, referer, path: req.path, method: req.method }, "CSRF: rejected request from unrecognised origin");
    res.status(403).json({ error: "Forbidden — origin not allowed" });
    return;
  }
  next();
};
