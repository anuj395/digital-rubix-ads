import { Router } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { connectedAccounts, users } from "@workspace/db";
import { and, eq } from "drizzle-orm";

const router = Router();

const LINKEDIN_CLIENT_ID = process.env.LINKEDIN_CLIENT_ID ?? "";
const LINKEDIN_CLIENT_SECRET = process.env.LINKEDIN_CLIENT_SECRET ?? "";
const BASE_URL = process.env.PUBLIC_URL ?? "http://localhost:3000";
const REDIRECT_URI = `${BASE_URL}/api/oauth/linkedin/callback`;
const SCOPES = "r_ads,rw_ads,r_ads_reporting,r_basicprofile,r_emailaddress";

router.get("/connect", requireAuth(), (_req, res) => {
  if (!LINKEDIN_CLIENT_ID || !LINKEDIN_CLIENT_SECRET) {
    res.status(400).json({ error: "LinkedIn Ads OAuth credentials are not configured. Add LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET environment variables." });
    return;
  }
  const state = crypto.randomUUID();
  const url = new URL("https://www.linkedin.com/oauth/v2/authorization");
  url.searchParams.set("response_type", "code");
  url.searchParams.set("client_id", LINKEDIN_CLIENT_ID);
  url.searchParams.set("redirect_uri", REDIRECT_URI);
  url.searchParams.set("state", state);
  url.searchParams.set("scope", SCOPES);
  res.json({ url: url.toString() });
});

router.get("/callback", async (req, res) => {
  const { code, error } = req.query as Record<string, string>;
  if (error) { res.redirect("/dashboard?error=linkedin_oauth_denied"); return; }

  try {
    const tokenRes = await fetch("https://www.linkedin.com/oauth/v2/accessToken", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: REDIRECT_URI, client_id: LINKEDIN_CLIENT_ID, client_secret: LINKEDIN_CLIENT_SECRET }),
    });
    const tokens = await tokenRes.json() as any;
    if (!tokens.access_token) throw new Error("No access token");

    const profileRes = await fetch("https://api.linkedin.com/v2/me?projection=(id,firstName,lastName)", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const profile = await profileRes.json() as any;

    const emailRes = await fetch("https://api.linkedin.com/v2/emailAddress?q=members&projection=(elements*(handle~))", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const emailData = await emailRes.json() as any;
    const email = emailData?.elements?.[0]?.["handle~"]?.emailAddress ?? "";

    const { userId: clerkUserId } = getAuth(req);
    if (!clerkUserId) { res.redirect("/dashboard?error=not_authenticated"); return; }

    const [user] = await db.select().from(users).where(eq(users.clerkId, clerkUserId)).limit(1);
    if (!user) { res.redirect("/dashboard?error=user_not_found"); return; }

    const expiresAt = tokens.expires_in ? new Date(Date.now() + tokens.expires_in * 1000) : null;
    const firstName = profile.firstName?.localized?.en_US ?? "";
    const lastName = profile.lastName?.localized?.en_US ?? "";
    const name = `${firstName} ${lastName}`.trim() || "LinkedIn Account";

    await db.insert(connectedAccounts).values({
      userId: user.id, platform: "linkedin_ads", accountId: profile.id, accountName: name,
      accessToken: tokens.access_token, refreshToken: tokens.refresh_token ?? null,
      tokenExpiresAt: expiresAt, scopes: SCOPES,
      metadata: { email, linkedInId: profile.id },
    }).onConflictDoUpdate({
      target: [connectedAccounts.userId, connectedAccounts.platform],
      set: { accessToken: tokens.access_token, refreshToken: tokens.refresh_token ?? null, tokenExpiresAt: expiresAt, updatedAt: new Date() },
    });

    res.redirect("/dashboard?connected=linkedin_ads");
  } catch (e: any) {
    res.redirect("/dashboard?error=linkedin_oauth_failed");
  }
});

router.delete("/disconnect", requireAuth(), async (req, res) => {
  const { userId: clerkUserId } = getAuth(req);
  if (!clerkUserId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const [user] = await db.select().from(users).where(eq(users.clerkId, clerkUserId)).limit(1);
  if (!user) { res.status(404).json({ error: "User not found" }); return; }
  await db.delete(connectedAccounts).where(and(eq(connectedAccounts.userId, user.id), eq(connectedAccounts.platform, "linkedin_ads")));
  res.json({ success: true });
});

export default router;
