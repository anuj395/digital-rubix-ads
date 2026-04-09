import { Router } from "express";
import { createHash, randomBytes } from "crypto";
import { db } from "@workspace/db";
import { apiKeys, users } from "@workspace/db";
import { eq, and } from "drizzle-orm";
import { logger } from "../lib/logger.js";

const router = Router();

function getBase() {
  return (process.env.PUBLIC_URL ?? "https://digitalrubix.co").replace(/\/$/, "");
}

// ── In-memory auth code store (expires in 10 minutes) ──────────────────────
interface AuthCode {
  userId: string;
  codeChallenge: string;
  codeChallengeMethod: string;
  redirectUri: string;
  clientId: string;
  expiresAt: Date;
}
const authCodeStore = new Map<string, AuthCode>();
setInterval(() => {
  const now = new Date();
  for (const [k, v] of authCodeStore) {
    if (v.expiresAt <= now) authCodeStore.delete(k);
  }
}, 5 * 60 * 1000);

// ── OAuth Authorization Server Metadata (RFC 8414) ─────────────────────────
router.get("/.well-known/oauth-authorization-server", (_req, res) => {
  const base = getBase();
  res.json({
    issuer: base,
    authorization_endpoint: `${base}/authorize`,
    token_endpoint: `${base}/token`,
    registration_endpoint: `${base}/register`,
    response_types_supported: ["code"],
    grant_types_supported: ["authorization_code"],
    code_challenge_methods_supported: ["S256", "plain"],
    token_endpoint_auth_methods_supported: ["none"],
    scopes_supported: ["mcp"],
  });
});

// ── Dynamic Client Registration (RFC 7591) ───────────────────────────────────
// Required by MCP spec 2025-03-26 — Claude registers itself before starting OAuth
router.post("/register", (req, res) => {
  const { client_name, redirect_uris, grant_types, response_types, token_endpoint_auth_method } = req.body ?? {};
  const client_id = randomBytes(16).toString("hex");
  logger.info({ client_name, redirect_uris }, "OAuth: dynamic client registration");
  res.status(201).json({
    client_id,
    client_name: client_name ?? "MCP Client",
    redirect_uris: redirect_uris ?? [],
    grant_types: grant_types ?? ["authorization_code"],
    response_types: response_types ?? ["code"],
    token_endpoint_auth_method: token_endpoint_auth_method ?? "none",
    client_id_issued_at: Math.floor(Date.now() / 1000),
    client_secret_expires_at: 0,
  });
});

// ── OAuth Protected Resource Metadata (RFC 9728) ────────────────────────────
// Required by MCP auth spec so clients discover the authorization server.
// Also handles path-specific URLs like /.well-known/oauth-protected-resource/mcp/sse
// which Claude constructs per RFC 9728 section 2.1 (appending the resource path).
function oauthProtectedResourceResponse(_req: any, res: any) {
  const base = getBase();
  res.json({
    resource: base,
    authorization_servers: [base],
    bearer_methods_supported: ["header"],
    resource_documentation: `${base}/setup`,
  });
}
router.get("/.well-known/oauth-protected-resource", oauthProtectedResourceResponse);
// Also handle path-specific URLs like /.well-known/oauth-protected-resource/mcp/sse
router.get(/^\/\.well-known\/oauth-protected-resource\//, oauthProtectedResourceResponse);

// ── GET /authorize ──────────────────────────────────────────────────────────
router.get("/authorize", async (req, res) => {
  const {
    response_type,
    client_id,
    redirect_uri,
    code_challenge,
    code_challenge_method,
    state,
  } = req.query as Record<string, string>;

  if (response_type !== "code") {
    res.status(400).send("unsupported_response_type");
    return;
  }
  if (!redirect_uri) {
    res.status(400).send("missing redirect_uri");
    return;
  }

  const userId = req.session?.userId;
  if (!userId) {
    const authorizeUrl = new URL(`${getBase()}/authorize`);
    Object.entries(req.query).forEach(([k, v]) => {
      if (typeof v === "string") authorizeUrl.searchParams.set(k, v);
    });
    const loginUrl = new URL(`${getBase()}/sign-in`);
    loginUrl.searchParams.set("redirect", authorizeUrl.toString());
    res.redirect(loginUrl.toString());
    return;
  }

  const [user] = await db.select({ id: users.id, plan: users.plan })
    .from(users).where(eq(users.id, userId)).limit(1);
  if (!user) {
    res.redirect(`${getBase()}/sign-in`);
    return;
  }

  const code = randomBytes(32).toString("hex");
  authCodeStore.set(code, {
    userId,
    codeChallenge: code_challenge ?? "",
    codeChallengeMethod: code_challenge_method ?? "S256",
    redirectUri: redirect_uri,
    clientId: client_id ?? "",
    expiresAt: new Date(Date.now() + 10 * 60 * 1000),
  });

  const callbackUrl = new URL(redirect_uri);
  callbackUrl.searchParams.set("code", code);
  if (state) callbackUrl.searchParams.set("state", state);

  logger.info({ userId, clientId: client_id }, "OAuth: issued authorization code");
  res.redirect(callbackUrl.toString());
});

// ── POST /token ─────────────────────────────────────────────────────────────
router.post("/token", async (req, res) => {
  const { grant_type, code, redirect_uri, code_verifier } = req.body as Record<string, string>;

  if (grant_type !== "authorization_code") {
    res.status(400).json({ error: "unsupported_grant_type" });
    return;
  }
  if (!code) {
    res.status(400).json({ error: "missing_code" });
    return;
  }

  const codeData = authCodeStore.get(code);
  if (!codeData || codeData.expiresAt <= new Date()) {
    authCodeStore.delete(code);
    res.status(400).json({ error: "invalid_grant", error_description: "Code expired or not found" });
    return;
  }

  if (redirect_uri && redirect_uri !== codeData.redirectUri) {
    res.status(400).json({ error: "invalid_grant", error_description: "redirect_uri mismatch" });
    return;
  }

  // Verify PKCE
  if (codeData.codeChallenge) {
    if (!code_verifier) {
      res.status(400).json({ error: "invalid_grant", error_description: "code_verifier required" });
      return;
    }
    if (codeData.codeChallengeMethod === "S256") {
      const expected = createHash("sha256").update(code_verifier).digest("base64url");
      if (expected !== codeData.codeChallenge) {
        res.status(400).json({ error: "invalid_grant", error_description: "code_verifier mismatch" });
        return;
      }
    } else {
      if (code_verifier !== codeData.codeChallenge) {
        res.status(400).json({ error: "invalid_grant", error_description: "code_verifier mismatch" });
        return;
      }
    }
  }

  authCodeStore.delete(code);

  // Get or create an API key for this user
  const [existingKey] = await db.select({ id: apiKeys.id, keyHash: apiKeys.keyHash, keyPrefix: apiKeys.keyPrefix })
    .from(apiKeys)
    .where(and(eq(apiKeys.userId, codeData.userId), eq(apiKeys.name, "Claude MCP")))
    .limit(1);

  let rawKey: string;
  if (existingKey) {
    // Regenerate key (we can't recover the old one from hash, so create new)
    rawKey = `drx_${randomBytes(24).toString("hex")}`;
    const keyHash = createHash("sha256").update(rawKey).digest("hex");
    const keyPrefix = rawKey.slice(0, 12);
    await db.update(apiKeys)
      .set({ keyHash, keyPrefix, lastUsedAt: new Date() })
      .where(eq(apiKeys.id, existingKey.id));
  } else {
    rawKey = `drx_${randomBytes(24).toString("hex")}`;
    const keyHash = createHash("sha256").update(rawKey).digest("hex");
    const keyPrefix = rawKey.slice(0, 12);
    await db.insert(apiKeys).values({
      userId: codeData.userId,
      keyHash,
      keyPrefix,
      name: "Claude MCP",
    });
  }

  logger.info({ userId: codeData.userId }, "OAuth: issued access token for Claude MCP");

  res.json({
    access_token: rawKey,
    token_type: "Bearer",
    scope: "mcp",
  });
});

export default router;
