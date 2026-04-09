import { Router } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { connectedAccounts, users } from "@workspace/db";
import { and, eq } from "drizzle-orm";

const router = Router();

const TIKTOK_APP_ID = process.env.TIKTOK_APP_ID ?? "";
const TIKTOK_APP_SECRET = process.env.TIKTOK_APP_SECRET ?? "";
const BASE_URL = process.env.PUBLIC_URL ?? "http://localhost:3000";
const REDIRECT_URI = `${BASE_URL}/api/oauth/tiktok/callback`;

router.get("/connect", requireAuth(), (_req, res) => {
  if (!TIKTOK_APP_ID || !TIKTOK_APP_SECRET) {
    res.status(400).json({ error: "TikTok Ads OAuth credentials are not configured. Add TIKTOK_APP_ID and TIKTOK_APP_SECRET environment variables." });
    return;
  }
  const state = crypto.randomUUID();
  const url = new URL("https://business-api.tiktok.com/portal/auth");
  url.searchParams.set("app_id", TIKTOK_APP_ID);
  url.searchParams.set("redirect_uri", REDIRECT_URI);
  url.searchParams.set("state", state);
  res.json({ url: url.toString() });
});

router.get("/callback", async (req, res) => {
  const { auth_code, error } = req.query as Record<string, string>;
  if (error) { res.redirect("/dashboard?error=tiktok_oauth_denied"); return; }

  try {
    const tokenRes = await fetch("https://business-api.tiktok.com/open_api/v1.3/oauth2/access_token/", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ app_id: TIKTOK_APP_ID, auth_code, secret: TIKTOK_APP_SECRET, grant_type: "authorization_code" }),
    });
    const tokenData = await tokenRes.json() as any;
    if (tokenData.code !== 0) throw new Error(tokenData.message);

    const { access_token, advertiser_id, expires_in, scope } = tokenData.data;

    const { userId: clerkUserId } = getAuth(req);
    if (!clerkUserId) { res.redirect("/dashboard?error=not_authenticated"); return; }

    const [user] = await db.select().from(users).where(eq(users.clerkId, clerkUserId)).limit(1);
    if (!user) { res.redirect("/dashboard?error=user_not_found"); return; }

    const expiresAt = expires_in ? new Date(Date.now() + expires_in * 1000) : null;

    await db.insert(connectedAccounts).values({
      userId: user.id, platform: "tiktok_ads",
      accountId: advertiser_id ?? "tiktok_user",
      accountName: `TikTok Advertiser ${advertiser_id}`,
      accessToken: access_token, refreshToken: null,
      tokenExpiresAt: expiresAt, scopes: scope ?? "",
      metadata: { advertiserId: advertiser_id },
    }).onConflictDoUpdate({
      target: [connectedAccounts.userId, connectedAccounts.platform],
      set: { accessToken: access_token, tokenExpiresAt: expiresAt, updatedAt: new Date() },
    });

    res.redirect("/dashboard?connected=tiktok_ads");
  } catch (e: any) {
    res.redirect("/dashboard?error=tiktok_oauth_failed");
  }
});

router.delete("/disconnect", requireAuth(), async (req, res) => {
  const { userId: clerkUserId } = getAuth(req);
  if (!clerkUserId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const [user] = await db.select().from(users).where(eq(users.clerkId, clerkUserId)).limit(1);
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  await db.delete(connectedAccounts).where(and(eq(connectedAccounts.userId, user.id), eq(connectedAccounts.platform, "tiktok_ads")));
  res.json({ success: true });
});

export default router;
