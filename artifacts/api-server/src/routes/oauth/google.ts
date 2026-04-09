import { Router } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { connectedAccounts, users } from "@workspace/db";
import { and, eq } from "drizzle-orm";

const router = Router();

const GOOGLE_CLIENT_ID = process.env.GOOGLE_CLIENT_ID ?? "";
const GOOGLE_CLIENT_SECRET = process.env.GOOGLE_CLIENT_SECRET ?? "";
const BASE_URL = process.env.PUBLIC_URL ?? "http://localhost:3000";
const REDIRECT_URI = `${BASE_URL}/api/oauth/google/callback`;

const SCOPES = [
  "https://www.googleapis.com/auth/adwords",
  "openid",
  "email",
  "profile",
].join(" ");

router.get("/connect", requireAuth(), (_req, res) => {
  if (!GOOGLE_CLIENT_ID || !GOOGLE_CLIENT_SECRET) {
    res.status(400).json({ error: "Google Ads OAuth credentials are not configured. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET environment variables." });
    return;
  }
  const state = crypto.randomUUID();
  const url = new URL("https://accounts.google.com/o/oauth2/v2/auth");
  url.searchParams.set("client_id", GOOGLE_CLIENT_ID);
  url.searchParams.set("redirect_uri", REDIRECT_URI);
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

  try {
    const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        code, client_id: GOOGLE_CLIENT_ID, client_secret: GOOGLE_CLIENT_SECRET,
        redirect_uri: REDIRECT_URI, grant_type: "authorization_code",
      }),
    });
    const tokens = await tokenRes.json() as any;
    if (!tokens.access_token) throw new Error("No access token");

    const expiresAt = new Date(Date.now() + (tokens.expires_in ?? 3600) * 1000);
    const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const profile = await profileRes.json() as any;

    const { userId: clerkUserId } = getAuth(req);
    if (!clerkUserId) { res.redirect("/dashboard?error=not_authenticated"); return; }

    const [user] = await db.select().from(users).where(eq(users.clerkId, clerkUserId)).limit(1);
    if (!user) { res.redirect("/dashboard?error=user_not_found"); return; }

    await db.insert(connectedAccounts).values({
      userId: user.id, platform: "google_ads",
      accountId: profile.id ?? "google_user",
      accountName: profile.name ?? profile.email ?? "Google Ads Account",
      accessToken: tokens.access_token, refreshToken: tokens.refresh_token ?? null,
      tokenExpiresAt: expiresAt, scopes: SCOPES,
      metadata: { email: profile.email, picture: profile.picture },
    }).onConflictDoUpdate({
      target: [connectedAccounts.userId, connectedAccounts.platform],
      set: { accessToken: tokens.access_token, refreshToken: tokens.refresh_token ?? null, tokenExpiresAt: expiresAt, updatedAt: new Date() },
    });

    res.redirect("/dashboard?connected=google_ads");
  } catch (e: any) {
    res.redirect("/dashboard?error=google_oauth_failed");
  }
});

router.delete("/disconnect", requireAuth(), async (req, res) => {
  const { userId: clerkUserId } = getAuth(req);
  if (!clerkUserId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const [user] = await db.select().from(users).where(eq(users.clerkId, clerkUserId)).limit(1);
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  await db.delete(connectedAccounts).where(and(eq(connectedAccounts.userId, user.id), eq(connectedAccounts.platform, "google_ads")));
  res.json({ success: true });
});

export default router;
