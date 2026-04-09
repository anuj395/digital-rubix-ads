import { Router } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { connectedAccounts, users } from "@workspace/db";
import { and, eq } from "drizzle-orm";

const router = Router();

const META_APP_ID = process.env.META_APP_ID ?? "";
const META_APP_SECRET = process.env.META_APP_SECRET ?? "";
const BASE_URL = process.env.PUBLIC_URL ?? "http://localhost:3000";
const REDIRECT_URI = `${BASE_URL}/api/oauth/meta/callback`;
const SCOPES = "ads_management,ads_read,business_management,read_insights";

router.get("/connect", requireAuth(), (_req, res) => {
  if (!META_APP_ID || !META_APP_SECRET) {
    res.status(400).json({ error: "Meta Ads OAuth credentials are not configured. Add META_APP_ID and META_APP_SECRET environment variables." });
    return;
  }
  const state = crypto.randomUUID();
  const url = new URL("https://www.facebook.com/v21.0/dialog/oauth");
  url.searchParams.set("client_id", META_APP_ID);
  url.searchParams.set("redirect_uri", REDIRECT_URI);
  url.searchParams.set("scope", SCOPES);
  url.searchParams.set("state", state);
  url.searchParams.set("response_type", "code");
  res.json({ url: url.toString() });
});

router.get("/callback", async (req, res) => {
  const { code, error } = req.query as Record<string, string>;
  if (error) { res.redirect("/dashboard?error=meta_oauth_denied"); return; }

  try {
    const tokenRes = await fetch(
      `https://graph.facebook.com/v21.0/oauth/access_token?client_id=${META_APP_ID}&redirect_uri=${encodeURIComponent(REDIRECT_URI)}&client_secret=${META_APP_SECRET}&code=${code}`
    );
    const tokens = await tokenRes.json() as any;
    if (!tokens.access_token) throw new Error("No access token");

    const longLivedRes = await fetch(
      `https://graph.facebook.com/v21.0/oauth/access_token?grant_type=fb_exchange_token&client_id=${META_APP_ID}&client_secret=${META_APP_SECRET}&fb_exchange_token=${tokens.access_token}`
    );
    const longLived = await longLivedRes.json() as any;
    const accessToken = longLived.access_token ?? tokens.access_token;

    const profileRes = await fetch(`https://graph.facebook.com/v21.0/me?fields=id,name,email&access_token=${accessToken}`);
    const profile = await profileRes.json() as any;

    const { userId: clerkUserId } = getAuth(req);
    if (!clerkUserId) { res.redirect("/dashboard?error=not_authenticated"); return; }

    const [user] = await db.select().from(users).where(eq(users.clerkId, clerkUserId)).limit(1);
    if (!user) { res.redirect("/dashboard?error=user_not_found"); return; }

    const expiresAt = longLived.expires_in ? new Date(Date.now() + longLived.expires_in * 1000) : null;

    await db.insert(connectedAccounts).values({
      userId: user.id, platform: "meta_ads", accountId: profile.id,
      accountName: profile.name ?? "Meta Ads Account",
      accessToken, refreshToken: null, tokenExpiresAt: expiresAt, scopes: SCOPES,
      metadata: { email: profile.email, facebookId: profile.id },
    }).onConflictDoUpdate({
      target: [connectedAccounts.userId, connectedAccounts.platform],
      set: { accessToken, tokenExpiresAt: expiresAt, updatedAt: new Date() },
    });

    res.redirect("/dashboard?connected=meta_ads");
  } catch (e: any) {
    res.redirect("/dashboard?error=meta_oauth_failed");
  }
});

router.delete("/disconnect", requireAuth(), async (req, res) => {
  const { userId: clerkUserId } = getAuth(req);
  if (!clerkUserId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const [user] = await db.select().from(users).where(eq(users.clerkId, clerkUserId)).limit(1);
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  await db.delete(connectedAccounts).where(and(eq(connectedAccounts.userId, user.id), eq(connectedAccounts.platform, "meta_ads")));
  res.json({ success: true });
});

export default router;
