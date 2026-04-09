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
    developerToken: process.env.GOOGLE_ADS_DEVELOPER_TOKEN ?? "",
    redirectUri: `${base}/api/oauth/google/callback`,
  };
}

async function refreshAccessToken(refreshToken: string): Promise<string | null> {
  const { clientId, clientSecret } = getCreds();
  try {
    const res = await fetch("https://oauth2.googleapis.com/token", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "refresh_token",
        refresh_token: refreshToken,
        client_id: clientId,
        client_secret: clientSecret,
      }),
    });
    const data = await res.json() as any;
    return data.access_token ?? null;
  } catch {
    return null;
  }
}

async function getValidToken(account: any): Promise<string | null> {
  const isExpired = account.tokenExpiresAt && new Date(account.tokenExpiresAt) <= new Date(Date.now() + 60_000);
  if (!isExpired) return account.accessToken;
  if (!account.refreshToken) return account.accessToken;
  const newToken = await refreshAccessToken(account.refreshToken);
  if (newToken) {
    const expiresAt = new Date(Date.now() + 3600 * 1000);
    await db.update(connectedAccounts)
      .set({ accessToken: newToken, tokenExpiresAt: expiresAt, updatedAt: new Date() })
      .where(and(eq(connectedAccounts.userId, account.userId), eq(connectedAccounts.platform, "google_ads")));
    return newToken;
  }
  return account.accessToken;
}

async function fetchAccessibleCustomers(accessToken: string, developerToken: string): Promise<any[]> {
  const res = await fetch("https://googleads.googleapis.com/v20/customers:listAccessibleCustomers", {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "developer-token": developerToken,
    },
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`listAccessibleCustomers failed ${res.status}: ${err}`);
  }
  const data = await res.json() as any;
  const resourceNames: string[] = data.resourceNames ?? [];
  const customers = await Promise.all(
    resourceNames.slice(0, 20).map(async (rn) => {
      const id = rn.replace("customers/", "");
      try {
        const infoRes = await fetch(`https://googleads.googleapis.com/v20/${rn}?fieldMask=id,descriptiveName,currencyCode,timeZone,manager,testAccount`, {
          headers: {
            Authorization: `Bearer ${accessToken}`,
            "developer-token": developerToken,
            "login-customer-id": id,
          },
        });
        if (infoRes.ok) {
          const info = await infoRes.json() as any;
          return { id, name: info.descriptiveName ?? `Account ${id}`, currency: info.currencyCode, isManager: info.manager === true, isTest: info.testAccount === true };
        }
      } catch {}
      return { id, name: `Account ${id}`, currency: null, isManager: false, isTest: false };
    })
  );
  return customers;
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
  if (error) { res.redirect("/connections?error=google_oauth_denied"); return; }

  const { clientId, clientSecret, redirectUri, developerToken } = getCreds();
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
    if (!tokens.access_token) throw new Error(`No access token: ${JSON.stringify(tokens)}`);

    const expiresAt = new Date(Date.now() + (tokens.expires_in ?? 3600) * 1000);
    const profileRes = await fetch("https://www.googleapis.com/oauth2/v2/userinfo", {
      headers: { Authorization: `Bearer ${tokens.access_token}` },
    });
    const profile = await profileRes.json() as any;

    const userId = req.session?.userId;
    if (!userId) { res.redirect("/sign-in?error=not_authenticated"); return; }

    let customerAccounts: any[] = [];
    let primaryCustomerId: string | null = null;
    if (developerToken) {
      try {
        customerAccounts = await fetchAccessibleCustomers(tokens.access_token, developerToken);
        primaryCustomerId = customerAccounts.find(a => !a.isManager)?.id ?? customerAccounts[0]?.id ?? null;
      } catch (e: any) {
        logger.warn({ err: e }, "Could not fetch Google Ads customer accounts after OAuth");
      }
    }

    const metadata: Record<string, any> = {
      email: profile.email,
      picture: profile.picture,
    };
    if (customerAccounts.length > 0) {
      metadata.customerAccounts = customerAccounts;
    }

    await db.insert(connectedAccounts).values({
      userId, platform: "google_ads",
      accountId: profile.id ?? "google_user",
      accountName: profile.name ?? profile.email ?? "Google Ads Account",
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token ?? null,
      tokenExpiresAt: expiresAt,
      scopes: SCOPES,
      googleCustomerId: primaryCustomerId,
      metadata,
    }).onConflictDoUpdate({
      target: [connectedAccounts.userId, connectedAccounts.platform],
      set: {
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token ?? null,
        tokenExpiresAt: expiresAt,
        ...(primaryCustomerId ? { googleCustomerId: primaryCustomerId } : {}),
        metadata,
        updatedAt: new Date(),
      },
    });

    res.redirect("/connections?connected=google_ads");
  } catch (e: any) {
    logger.error({ err: e, msg: e?.message }, "Google OAuth callback failed");
    res.redirect("/connections?error=google_oauth_failed");
  }
});

router.get("/customer-accounts", requireSession, async (req, res) => {
  const userId = req.session?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { developerToken } = getCreds();
  if (!developerToken) {
    res.status(400).json({ error: "GOOGLE_ADS_DEVELOPER_TOKEN not configured. Add it in Admin → Integrations." });
    return;
  }

  const [account] = await db.select().from(connectedAccounts)
    .where(and(eq(connectedAccounts.userId, userId), eq(connectedAccounts.platform, "google_ads")))
    .limit(1);

  if (!account) {
    res.status(404).json({ error: "Google Ads not connected" });
    return;
  }

  try {
    const accessToken = await getValidToken(account);
    if (!accessToken) { res.status(401).json({ error: "Could not refresh access token" }); return; }

    const customers = await fetchAccessibleCustomers(accessToken, developerToken);

    const meta = (account.metadata as any) ?? {};
    meta.customerAccounts = customers;
    await db.update(connectedAccounts)
      .set({ metadata: meta, updatedAt: new Date() })
      .where(and(eq(connectedAccounts.userId, userId), eq(connectedAccounts.platform, "google_ads")));

    res.json({
      accounts: customers,
      primaryCustomerId: account.googleCustomerId,
    });
  } catch (e: any) {
    logger.error({ err: e }, "Failed to fetch Google Ads customer accounts");
    res.status(500).json({ error: e.message ?? "Failed to fetch accounts" });
  }
});

router.post("/customer-accounts/select", requireSession, async (req, res) => {
  const userId = req.session?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }

  const { customerId } = req.body as { customerId: string };
  if (!customerId) { res.status(400).json({ error: "customerId required" }); return; }

  await db.update(connectedAccounts)
    .set({ googleCustomerId: customerId.replace(/-/g, ""), updatedAt: new Date() })
    .where(and(eq(connectedAccounts.userId, userId), eq(connectedAccounts.platform, "google_ads")));

  res.json({ success: true, customerId });
});

router.delete("/disconnect", requireSession, async (req, res) => {
  const userId = req.session?.userId;
  if (!userId) { res.status(401).json({ error: "Unauthorized" }); return; }
  await db.delete(connectedAccounts).where(and(eq(connectedAccounts.userId, userId), eq(connectedAccounts.platform, "google_ads")));
  res.json({ success: true });
});

export default router;
