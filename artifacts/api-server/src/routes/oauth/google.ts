import { Router } from "express";
import { db } from "@workspace/db";
import { connectedAccounts } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import { requireSession } from "../../middlewares/sessionAuth.js";
import { logger } from "../../lib/logger.js";

const router = Router();

const SCOPES = [
  "https://www.googleapis.com/auth/adwords",
  "openid",
  "email",
  "profile",
].join(" ");

function getCreds() {
  const base = (process.env.PUBLIC_URL ?? "https://digitalrubix.co").replace(/\/$/, "");
  return {
    clientId: process.env.GOOGLE_CLIENT_ID ?? "",
    clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    redirectUri: `${base}/api/oauth/google/callback`,
  };
}

router.get("/connect", requireSession, (_req, res) => {
  const { clientId, clientSecret } = getCreds();
  if (!clientId || !clientSecret) {
    res.status(400).json({ error: "Google Ads OAuth credentials are not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET in Admin → Integrations." });
    return;
  }
  const { redirectUri } = getCreds();
  const state = crypto.randomUUID();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", clientId);
  url.searchParams.set("redirect_uri", redirectUri);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("scope", SCOPES);
  url.searchParams.set("access_type", "offline");
  url.searchParams.set("prompt", "consent");
  url.searchParams.set("state", state);
  res.json({ url: url.toString() });
});

router.get("/callback", async (req, res) => {
  const { code, error } = req.query as Record<string, string>;
  if (error) { res.redirect("/dashboard?error=google_oauth_denied"); return; }

  const { clientId, clientSecret, redirectUri } = getCreds();
  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code, client_id: clientId, client_secret: clientSecret,
        redirect_uri: redirectUri, grant_type: "authorization_code",
      }),
    });
    const tokens = await tokenRes.json() as any;
    if (!tokens.access_token) throw new Error("No access token");

    const expiresAt = new Date(Date.now() + (tokens.expires_in ?? 3600) * 1000);
    const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const profile = await profileRes.json() as any;

    const userId = req.session?.userId;
    if (!userId) { res.redirect("/dashboard?error=not_authenticated"); return; }

    await db.insert(connectedAccounts).values({
      userId, platform: "google_ads",
      accountId: profile.id ?? "google_user",
      accountName: profile.name ?? profile.email ?? "Google Ads Account",
      accessToken: tokens.access_token, refreshToken: tokens.refresh_token ?? null,
      tokenExpiresAt: expiresAt, scopes: SCOPES,
      metadata: { email: profile.email, picture: profile.picture },
    }).onConflictDoUpdate({
      target: [connectedAccounts.userId, connectedAccounts.platform],
      set: { accessToken: tokens.access_token, refreshToken: tokens.refresh_token ?? null, tokenExpiresAt: expiresAt, updatedAt: new Date() },
    });

    res.redirect("/connections?connected=google_ads");
  } catch (e: any) {
    logger.error({ err: e, msg: e?.message }, "Google OAuth callback failed");
    res.redirect("/connections?error=google_oauth_failed");
  }
});

router.delete("/disconnect", requireSession, async (req, res) => {
  const userId = req.session?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await db.delete(connectedAccounts).where(and(eq(connectedAccounts.userId, userId), eq(connectedAccounts.platform, "google_ads")));
  res.json({ success: true });
});

export default router;
