import { Router } from "express";
import { db } from "@workspace/db";
import { users, connectedAccounts, apiKeys, toolCalls, systemAnnouncements, platformSettings, campaignDrafts, assets } from "@workspace/db";
import { eq, desc, count, gte, and, like, sql, lte } from "drizzle-orm";
import { adminOnly, isAdminUser } from "../middlewares/adminOnly.js";
import { requireSession } from "../middlewares/sessionAuth.js";
import { randomUUID } from "crypto";

const router = Router();

const DEFAULT_PLAN_PRICES: Record<string, number> = { free: 0, plus: 49, pro: 99, max: 199 };
const DEFAULT_PLAN_LIMITS: Record<string, number> = { free: 15, plus: 150, pro: 600, max: 3000 };

async function getPlanPrices(): Promise<Record<string, number>> {
  try {
    const [row] = await db.select().from(platformSettings).where(eq(platformSettings.key, "plan_prices")).limit(1);
    return row ? JSON.parse(row.value) : DEFAULT_PLAN_PRICES;
  } catch { return DEFAULT_PLAN_PRICES; }
}

async function getPlanLimits(): Promise<Record<string, number>> {
  try {
    const [row] = await db.select().from(platformSettings).where(eq(platformSettings.key, "plan_limits")).limit(1);
    return row ? JSON.parse(row.value) : DEFAULT_PLAN_LIMITS;
  } catch { return DEFAULT_PLAN_LIMITS; }
}

const PLAN_LIMITS = DEFAULT_PLAN_LIMITS;
const PLAN_PRICES = DEFAULT_PLAN_PRICES;

router.get("/check", requireSession, async (req, res) => {
  const userId = req.session?.userId ?? null;
  const admin = await isAdminUser(userId);
  res.json({ isAdmin: admin });
});

router.get("/my-user-id", requireSession, (req, res) => {
  res.json({ userId: req.session?.userId ?? null });
});

router.get("/stats", ...adminOnly, async (_req, res) => {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const [totalUsers] = await db.select({ count: count() }).from(users);
  const [newUsersThisMonth] = await db.select({ count: count() }).from(users).where(gte(users.createdAt, monthStart));
  const [newUsersLastMonth] = await db.select({ count: count() }).from(users).where(and(gte(users.createdAt, lastMonthStart), sql`${users.createdAt} < ${monthStart}`));
  const [toolCallsThisMonth] = await db.select({ count: count() }).from(toolCalls).where(gte(toolCalls.createdAt, monthStart));
  const [toolCallsToday] = await db.select({ count: count() }).from(toolCalls).where(gte(toolCalls.createdAt, todayStart));
  const [totalConnections] = await db.select({ count: count() }).from(connectedAccounts);

  const planBreakdown = await db.select({ plan: users.plan, count: count() }).from(users).groupBy(users.plan);
  const platformBreakdown = await db.select({ platform: connectedAccounts.platform, count: count() }).from(connectedAccounts).groupBy(connectedAccounts.platform);

  const toolCallsByPlatform = await db.select({ platform: toolCalls.platform, count: count() })
    .from(toolCalls).where(gte(toolCalls.createdAt, monthStart)).groupBy(toolCalls.platform);

  const toolCallsByStatus = await db.select({ status: toolCalls.status, count: count() })
    .from(toolCalls).where(gte(toolCalls.createdAt, monthStart)).groupBy(toolCalls.status);

  const mrr = planBreakdown.reduce((sum, row) => sum + (PLAN_PRICES[row.plan] ?? 0) * Number(row.count), 0);

  res.json({
    overview: {
      totalUsers: Number(totalUsers.count),
      newUsersThisMonth: Number(newUsersThisMonth.count),
      newUsersLastMonth: Number(newUsersLastMonth.count),
      toolCallsThisMonth: Number(toolCallsThisMonth.count),
      toolCallsToday: Number(toolCallsToday.count),
      totalConnections: Number(totalConnections.count),
      estimatedMrr: mrr,
    },
    planBreakdown: planBreakdown.map((r) => ({ plan: r.plan, count: Number(r.count), limit: PLAN_LIMITS[r.plan] })),
    platformBreakdown: platformBreakdown.map((r) => ({ platform: r.platform, count: Number(r.count) })),
    toolCallsByPlatform: toolCallsByPlatform.map((r) => ({ platform: r.platform ?? "unknown", count: Number(r.count) })),
    toolCallsByStatus: toolCallsByStatus.map((r) => ({ status: r.status, count: Number(r.count) })),
  });
});

router.get("/users", ...adminOnly, async (req, res) => {
  const search = (req.query.search as string) ?? "";
  const limit = Math.min(Number(req.query.limit ?? 50), 100);
  const offset = Number(req.query.offset ?? 0);

  const userList = await db.select().from(users)
    .where(search ? like(users.email, `%${search}%`) : undefined)
    .orderBy(desc(users.createdAt))
    .limit(limit).offset(offset);

  const userIds = userList.map((u) => u.id);

  const connections = await db.select({ userId: connectedAccounts.userId, platform: connectedAccounts.platform })
    .from(connectedAccounts)
    .where(userIds.length ? sql`${connectedAccounts.userId} IN ${userIds}` : sql`false`);

  const keys = await db.select({ userId: apiKeys.userId, count: count() })
    .from(apiKeys)
    .where(userIds.length ? sql`${apiKeys.userId} IN ${userIds}` : sql`false`)
    .groupBy(apiKeys.userId);

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const calls = await db.select({ userId: toolCalls.userId, count: count() })
    .from(toolCalls)
    .where(and(
      userIds.length ? sql`${toolCalls.userId} IN ${userIds}` : sql`false`,
      gte(toolCalls.createdAt, monthStart)
    ))
    .groupBy(toolCalls.userId);

  const connectionsByUser: Record<string, string[]> = {};
  for (const c of connections) { (connectionsByUser[c.userId] ??= []).push(c.platform); }

  const keysByUser: Record<string, number> = {};
  for (const k of keys) { keysByUser[k.userId] = Number(k.count); }

  const callsByUser: Record<string, number> = {};
  for (const c of calls) { callsByUser[c.userId] = Number(c.count); }

  const [total] = await db.select({ count: count() }).from(users)
    .where(search ? like(users.email, `%${search}%`) : undefined);

  res.json({
    users: userList.map((u) => ({
      ...u,
      passwordHash: undefined,
      connectedPlatforms: connectionsByUser[u.id] ?? [],
      apiKeyCount: keysByUser[u.id] ?? 0,
      toolCallsThisMonth: callsByUser[u.id] ?? 0,
      limit: PLAN_LIMITS[u.plan],
    })),
    total: Number(total.count),
    limit,
    offset,
  });
});

router.patch("/users/:id/plan", ...adminOnly, async (req, res) => {
  const { plan } = req.body;
  if (!["free", "plus", "pro", "max"].includes(plan)) {
    res.status(400).json({ error: "Invalid plan" }); return;
  }
  const userId = String(req.params.id);
  await db.update(users).set({ plan, updatedAt: new Date() }).where(eq(users.id, userId));
  res.json({ success: true, plan });
});

router.patch("/users/:id/reset-calls", ...adminOnly, async (req, res) => {
  const userId = String(req.params.id);
  await db.update(users).set({ toolCallsUsed: 0, toolCallsResetAt: new Date(), updatedAt: new Date() }).where(eq(users.id, userId));
  res.json({ success: true });
});

router.patch("/users/:id/password", ...adminOnly, async (req, res) => {
  const { newPassword } = req.body;
  if (!newPassword || newPassword.length < 8) {
    res.status(400).json({ error: "Password must be at least 8 characters" }); return;
  }
  const userId = String(req.params.id);
  const { hash } = await import("bcryptjs");
  const passwordHash = await hash(newPassword, 12);
  await db.update(users).set({ passwordHash, updatedAt: new Date() }).where(eq(users.id, userId));
  res.json({ success: true });
});

router.delete("/users/:id", ...adminOnly, async (req, res) => {
  const userId = String(req.params.id);
  await db.delete(toolCalls).where(eq(toolCalls.userId, userId));
  await db.delete(apiKeys).where(eq(apiKeys.userId, userId));
  await db.delete(connectedAccounts).where(eq(connectedAccounts.userId, userId));
  await db.delete(users).where(eq(users.id, userId));
  res.json({ success: true });
});

router.get("/tool-calls", ...adminOnly, async (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 100), 200);
  const offset = Number(req.query.offset ?? 0);
  const platform = req.query.platform as string | undefined;
  const status = req.query.status as string | undefined;

  const where = and(
    platform ? eq(toolCalls.platform, platform) : undefined,
    status ? eq(toolCalls.status, status as any) : undefined,
  );

  const calls = await db.select({
    id: toolCalls.id, userId: toolCalls.userId, toolName: toolCalls.toolName,
    platform: toolCalls.platform, status: toolCalls.status,
    durationMs: toolCalls.durationMs, createdAt: toolCalls.createdAt,
    requestPayload: toolCalls.requestPayload, responsePayload: toolCalls.responsePayload,
    userEmail: users.email, userPlan: users.plan,
  }).from(toolCalls)
    .leftJoin(users, eq(toolCalls.userId, users.id))
    .where(where)
    .orderBy(desc(toolCalls.createdAt))
    .limit(limit).offset(offset);

  const [total] = await db.select({ count: count() }).from(toolCalls).where(where);

  res.json({ toolCalls: calls, total: Number(total.count), limit, offset });
});

router.get("/payments", ...adminOnly, async (_req, res) => {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1);

  const planBreakdown = await db.select({ plan: users.plan, count: count() }).from(users).groupBy(users.plan);

  const lastMonthBreakdown = await db.select({ plan: users.plan, count: count() })
    .from(users)
    .where(sql`${users.createdAt} < ${monthStart}`)
    .groupBy(users.plan);

  const paidUsers = await db.select({
    id: users.id, email: users.email, name: users.name,
    plan: users.plan, toolCallsUsed: users.toolCallsUsed, createdAt: users.createdAt,
  }).from(users)
    .where(sql`${users.plan} != 'free'`)
    .orderBy(desc(users.createdAt));

  const recentSignups = await db.select({
    id: users.id, email: users.email, name: users.name,
    plan: users.plan, createdAt: users.createdAt,
  }).from(users)
    .where(gte(users.createdAt, monthStart))
    .orderBy(desc(users.createdAt))
    .limit(20);

  const mrr = planBreakdown.reduce((sum, r) => sum + (PLAN_PRICES[r.plan] ?? 0) * Number(r.count), 0);
  const lastMrr = lastMonthBreakdown.reduce((sum, r) => sum + (PLAN_PRICES[r.plan] ?? 0) * Number(r.count), 0);

  const planPrices = PLAN_PRICES;
  const planLimits = PLAN_LIMITS;

  res.json({
    mrr, lastMrr, arr: mrr * 12,
    planBreakdown: planBreakdown.map((r) => ({
      plan: r.plan, count: Number(r.count),
      revenue: (PLAN_PRICES[r.plan] ?? 0) * Number(r.count),
      price: PLAN_PRICES[r.plan] ?? 0,
    })),
    paidUsers,
    recentSignups,
    planPrices,
    planLimits,
  });
});

router.get("/payment-settings", ...adminOnly, async (_req, res) => {
  const prices = await getPlanPrices();
  const limits = await getPlanLimits();
  res.json({
    stripe: {
      configured: !!(process.env.STRIPE_SECRET_KEY),
      webhookConfigured: !!(process.env.STRIPE_WEBHOOK_SECRET),
      priceIds: {
        plus: process.env.STRIPE_PLUS_PRICE_ID ?? null,
        pro: process.env.STRIPE_PRO_PRICE_ID ?? null,
        max: process.env.STRIPE_MAX_PRICE_ID ?? null,
      },
    },
    pricing: {
      free: { price: prices.free ?? 0, calls: limits.free ?? 15, label: "Free" },
      plus: { price: prices.plus ?? 49, calls: limits.plus ?? 150, label: "Plus" },
      pro: { price: prices.pro ?? 99, calls: limits.pro ?? 600, label: "Pro" },
      max: { price: prices.max ?? 199, calls: limits.max ?? 3000, label: "Max" },
    },
    emailService: {
      configured: !!(process.env.SMTP_HOST || process.env.SENDGRID_API_KEY || process.env.RESEND_API_KEY),
      provider: process.env.SMTP_HOST ? "SMTP" : process.env.SENDGRID_API_KEY ? "SendGrid" : process.env.RESEND_API_KEY ? "Resend" : null,
    },
  });
});

router.patch("/pricing", ...adminOnly, async (req, res) => {
  const { prices, limits } = req.body;

  if (prices) {
    const cleanPrices: Record<string, number> = {};
    for (const plan of ["free", "plus", "pro", "max"]) {
      if (prices[plan] !== undefined) cleanPrices[plan] = Number(prices[plan]);
    }
    const existing = await db.select().from(platformSettings).where(eq(platformSettings.key, "plan_prices")).limit(1);
    if (existing.length) {
      await db.update(platformSettings).set({ value: JSON.stringify(cleanPrices), updatedAt: new Date() }).where(eq(platformSettings.key, "plan_prices"));
    } else {
      await db.insert(platformSettings).values({ key: "plan_prices", value: JSON.stringify(cleanPrices) });
    }
  }

  if (limits) {
    const cleanLimits: Record<string, number> = {};
    for (const plan of ["free", "plus", "pro", "max"]) {
      if (limits[plan] !== undefined) cleanLimits[plan] = Number(limits[plan]);
    }
    const existing = await db.select().from(platformSettings).where(eq(platformSettings.key, "plan_limits")).limit(1);
    if (existing.length) {
      await db.update(platformSettings).set({ value: JSON.stringify(cleanLimits), updatedAt: new Date() }).where(eq(platformSettings.key, "plan_limits"));
    } else {
      await db.insert(platformSettings).values({ key: "plan_limits", value: JSON.stringify(cleanLimits) });
    }
  }

  const updatedPrices = await getPlanPrices();
  const updatedLimits = await getPlanLimits();
  res.json({ success: true, prices: updatedPrices, limits: updatedLimits });
});

router.get("/announcements", ...adminOnly, async (_req, res) => {
  const list = await db.select().from(systemAnnouncements).orderBy(desc(systemAnnouncements.createdAt)).limit(50);
  res.json({ announcements: list });
});

router.post("/announcements", ...adminOnly, async (req, res) => {
  const { title, message, type } = req.body;
  if (!title || !message) { res.status(400).json({ error: "title and message are required" }); return; }
  const validTypes = ["info", "warning", "success", "error"];
  const announcementType = validTypes.includes(type) ? type : "info";

  const [created] = await db.insert(systemAnnouncements).values({
    id: randomUUID(),
    title: String(title),
    message: String(message),
    type: announcementType,
    active: true,
  }).returning();

  res.json({ announcement: created });
});

router.patch("/announcements/:id", ...adminOnly, async (req, res) => {
  const id = String(req.params.id);
  const { active, title, message, type } = req.body;
  const updates: Record<string, any> = {};
  if (active !== undefined) updates.active = Boolean(active);
  if (title !== undefined) updates.title = String(title);
  if (message !== undefined) updates.message = String(message);
  if (type !== undefined) updates.type = type;
  await db.update(systemAnnouncements).set(updates).where(eq(systemAnnouncements.id, id));
  res.json({ success: true });
});

router.delete("/announcements/:id", ...adminOnly, async (req, res) => {
  const id = String(req.params.id);
  await db.delete(systemAnnouncements).where(eq(systemAnnouncements.id, id));
  res.json({ success: true });
});

router.get("/integrations", ...adminOnly, (_req, res) => {
  const BASE = (process.env.PUBLIC_URL ?? "https://your-domain.com").replace(/\/$/, "");
  const bool = (k: string) => !!(process.env[k]);
  res.json({
    baseUrl: BASE,
    socialLogin: {
      google: {
        name: "Google",
        configured: bool("GOOGLE_CLIENT_ID") && bool("GOOGLE_CLIENT_SECRET"),
        envVars: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET"],
        callbackUrl: `${BASE}/api/auth/social/google/callback`,
        consoleUrl: "https://console.cloud.google.com/apis/credentials",
        scopes: "openid email profile",
        note: "Create an OAuth 2.0 Client ID (Web application type). Add the callback URL to Authorized redirect URIs.",
      },
      facebook: {
        name: "Facebook / Meta",
        configured: bool("META_APP_ID") && bool("META_APP_SECRET"),
        envVars: ["META_APP_ID", "META_APP_SECRET"],
        callbackUrl: `${BASE}/api/auth/social/facebook/callback`,
        consoleUrl: "https://developers.facebook.com/apps",
        scopes: "email, public_profile",
        note: "Create a Meta App (Consumer type). Add Facebook Login product. Set Valid OAuth Redirect URIs.",
      },
      linkedin: {
        name: "LinkedIn",
        configured: bool("LINKEDIN_CLIENT_ID") && bool("LINKEDIN_CLIENT_SECRET"),
        envVars: ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET"],
        callbackUrl: `${BASE}/api/auth/social/linkedin/callback`,
        consoleUrl: "https://www.linkedin.com/developers/apps",
        scopes: "openid email profile",
        note: "Create a LinkedIn App. Request access to Sign In with LinkedIn using OpenID Connect product.",
      },
    },
    adPlatforms: {
      google_ads: {
        name: "Google Ads",
        configured: bool("GOOGLE_CLIENT_ID") && bool("GOOGLE_CLIENT_SECRET"),
        developerTokenConfigured: bool("GOOGLE_ADS_DEVELOPER_TOKEN"),
        envVars: ["GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_ADS_DEVELOPER_TOKEN"],
        callbackUrl: `${BASE}/api/oauth/google/callback`,
        consoleUrl: "https://console.cloud.google.com/apis/credentials",
        sharedWithSocial: true,
        note: "Same OAuth credentials as Google Social Login. Enable Google Ads API in Cloud Console. Requires adwords scope (added automatically).",
        extraSteps: ["Enable 'Google Ads API' in API Library", "Set authorized redirect URI for ad platform callback too"],
      },
      meta_ads: {
        name: "Meta / Facebook Ads",
        configured: bool("META_APP_ID") && bool("META_APP_SECRET"),
        envVars: ["META_APP_ID", "META_APP_SECRET"],
        callbackUrl: `${BASE}/api/oauth/meta/callback`,
        consoleUrl: "https://developers.facebook.com/apps",
        sharedWithSocial: true,
        note: "Same app as Facebook Social Login. Add Marketing API product to your app. Requires ads_management, ads_read permissions.",
        extraSteps: ["Add 'Marketing API' product to your Facebook app", "Request ads_management and ads_read permissions"],
      },
      linkedin_ads: {
        name: "LinkedIn Ads",
        configured: bool("LINKEDIN_CLIENT_ID") && bool("LINKEDIN_CLIENT_SECRET"),
        envVars: ["LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET"],
        callbackUrl: `${BASE}/api/oauth/linkedin/callback`,
        consoleUrl: "https://www.linkedin.com/developers/apps",
        sharedWithSocial: true,
        note: "Same app as LinkedIn Social Login. Request access to Advertising API product. Add r_ads and rw_ads scopes.",
        extraSteps: ["Request 'Advertising API' access in LinkedIn app products", "Add r_ads and rw_ads to OAuth scopes"],
      },
      tiktok_ads: {
        name: "TikTok Ads",
        configured: bool("TIKTOK_APP_ID") && bool("TIKTOK_APP_SECRET"),
        envVars: ["TIKTOK_APP_ID", "TIKTOK_APP_SECRET"],
        callbackUrl: `${BASE}/api/oauth/tiktok/callback`,
        consoleUrl: "https://business.tiktok.com/",
        sharedWithSocial: false,
        note: "Register a TikTok for Business app. Apply for Marketing API access. Set redirect URL in App Settings.",
        extraSteps: ["Apply for TikTok Marketing API access (may take a few days)", "Add redirect URL in TikTok Business Center app settings"],
      },
    },
    payments: {
      stripe: {
        name: "Stripe",
        logo: "stripe",
        configured: bool("STRIPE_SECRET_KEY"),
        webhookConfigured: bool("STRIPE_WEBHOOK_SECRET"),
        priceIds: { plus: bool("STRIPE_PLUS_PRICE_ID"), pro: bool("STRIPE_PRO_PRICE_ID"), max: bool("STRIPE_MAX_PRICE_ID") },
        webhookUrl: `${BASE}/api/payments/stripe/webhook`,
        envVars: ["STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PLUS_PRICE_ID", "STRIPE_PRO_PRICE_ID", "STRIPE_MAX_PRICE_ID"],
        consoleUrl: "https://dashboard.stripe.com",
        note: "Get Secret Key from Stripe Dashboard → Developers → API Keys. Create recurring Products/Prices for Plus, Pro, Max plans and copy the price_xxx IDs. Set up a webhook endpoint pointing to the URL above.",
        modes: "Supports test mode (sk_test_) and live mode (sk_live_)",
      },
      razorpay: {
        name: "Razorpay",
        logo: "razorpay",
        configured: bool("RAZORPAY_KEY_ID") && bool("RAZORPAY_KEY_SECRET"),
        webhookConfigured: bool("RAZORPAY_WEBHOOK_SECRET"),
        webhookUrl: `${BASE}/api/payments/razorpay/webhook`,
        envVars: ["RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET"],
        consoleUrl: "https://dashboard.razorpay.com",
        note: "Recommended for Indian market (supports UPI, cards, net banking). Get credentials from Razorpay Dashboard → Settings → API Keys. Create a webhook pointing to the URL above with subscription events.",
        modes: "Use rzp_test_ keys for testing, rzp_live_ for production",
      },
      paypal: {
        name: "PayPal",
        logo: "paypal",
        configured: bool("PAYPAL_CLIENT_ID") && bool("PAYPAL_CLIENT_SECRET"),
        webhookConfigured: bool("PAYPAL_WEBHOOK_ID"),
        webhookUrl: `${BASE}/api/payments/paypal/webhook`,
        envVars: ["PAYPAL_CLIENT_ID", "PAYPAL_CLIENT_SECRET", "PAYPAL_WEBHOOK_ID"],
        consoleUrl: "https://developer.paypal.com/dashboard",
        note: "Create an app at PayPal Developer Console. Use Sandbox credentials for testing. Subscribe to PAYMENT.CAPTURE.COMPLETED and BILLING.SUBSCRIPTION events on the webhook.",
        modes: "Sandbox credentials for test, Live credentials for production",
      },
    },
  });
});

const CRED_PREFIX = "cred.";
const ALLOWED_CRED_KEYS = new Set([
  "GOOGLE_CLIENT_ID", "GOOGLE_CLIENT_SECRET", "GOOGLE_ADS_DEVELOPER_TOKEN",
  "META_APP_ID", "META_APP_SECRET",
  "LINKEDIN_CLIENT_ID", "LINKEDIN_CLIENT_SECRET",
  "TIKTOK_APP_ID", "TIKTOK_APP_SECRET",
  "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET",
  "STRIPE_PLUS_PRICE_ID", "STRIPE_PRO_PRICE_ID", "STRIPE_MAX_PRICE_ID",
  "RAZORPAY_KEY_ID", "RAZORPAY_KEY_SECRET", "RAZORPAY_WEBHOOK_SECRET",
  "PAYPAL_CLIENT_ID", "PAYPAL_CLIENT_SECRET", "PAYPAL_WEBHOOK_ID",
  "PUBLIC_URL",
]);

router.get("/credentials", ...adminOnly, async (_req, res) => {
  const rows = await db.select().from(platformSettings)
    .where(sql`${platformSettings.key} LIKE 'cred.%'`);
  const saved: Record<string, boolean> = {};
  for (const row of rows) {
    const envKey = row.key.slice(CRED_PREFIX.length);
    saved[envKey] = true;
  }
  const fromEnv: Record<string, boolean> = {};
  for (const k of ALLOWED_CRED_KEYS) {
    if (process.env[k]) fromEnv[k] = true;
  }
  res.json({ saved, fromEnv });
});

router.post("/credentials", ...adminOnly, async (req, res) => {
  const { key, value } = req.body;
  if (!key || typeof key !== "string" || !ALLOWED_CRED_KEYS.has(key)) {
    res.status(400).json({ error: "Invalid credential key" });
    return;
  }
  if (!value || typeof value !== "string") {
    res.status(400).json({ error: "Value is required" });
    return;
  }
  const dbKey = `${CRED_PREFIX}${key}`;
  await db.insert(platformSettings)
    .values({ key: dbKey, value: value.trim(), updatedAt: new Date() })
    .onConflictDoUpdate({ target: platformSettings.key, set: { value: value.trim(), updatedAt: new Date() } });
  process.env[key] = value.trim();
  res.json({ success: true });
});

router.delete("/credentials/:key", ...adminOnly, async (req, res) => {
  const key = req.params.key;
  if (!ALLOWED_CRED_KEYS.has(key)) {
    res.status(400).json({ error: "Invalid credential key" });
    return;
  }
  const dbKey = `${CRED_PREFIX}${key}`;
  await db.delete(platformSettings).where(eq(platformSettings.key, dbKey));
  delete process.env[key];
  res.json({ success: true });
});

router.get("/mcp-tools", ...adminOnly, async (_req, res) => {
  const toolsByPlatform = {
    "tiktok_ads": [
      { name: "tiktok_list_campaigns", desc: "List TikTok Ads campaigns" },
      { name: "tiktok_get_reports", desc: "Get performance reports" },
      { name: "tiktok_pause_campaign", desc: "Pause a campaign" },
      { name: "tiktok_enable_campaign", desc: "Enable a campaign" },
      { name: "tiktok_update_campaign", desc: "Update campaign name or budget" },
      { name: "tiktok_list_ad_groups", desc: "List ad groups" },
      { name: "tiktok_create_campaign", desc: "Create a new TikTok campaign" },
      { name: "tiktok_create_ad_group", desc: "Create an ad group with targeting" },
      { name: "tiktok_create_ad", desc: "Create a video ad in an ad group" },
      { name: "tiktok_upload_asset", desc: "Upload a video or image asset" },
      { name: "tiktok_search_location", desc: "Search location targeting IDs" },
    ],
    "google_ads": [
      { name: "google_list_campaigns", desc: "List campaigns with performance metrics" },
      { name: "google_pause_campaign", desc: "Pause a campaign" },
      { name: "google_enable_campaign", desc: "Enable a paused campaign" },
      { name: "google_update_budget", desc: "Update campaign daily budget" },
      { name: "google_get_performance", desc: "Get metrics by date range" },
      { name: "google_list_keywords", desc: "List ad group keywords with metrics" },
      { name: "google_create_search_campaign", desc: "Create a new Google Search campaign" },
      { name: "google_create_display_campaign", desc: "Create a Display Network campaign" },
      { name: "google_create_pmax_campaign", desc: "Create a Performance Max campaign" },
      { name: "google_create_ad_group", desc: "Create an ad group inside a campaign" },
      { name: "google_create_rsa", desc: "Create a Responsive Search Ad" },
      { name: "google_add_keywords", desc: "Add keywords to an ad group" },
      { name: "google_upload_asset", desc: "Upload an image asset" },
      { name: "google_create_audience", desc: "Create a remarketing audience" },
      { name: "google_set_location_targeting", desc: "Add geo targets to a campaign" },
      { name: "google_set_device_bids", desc: "Set device bid adjustments" },
      { name: "google_keyword_suggestions", desc: "Get keyword ideas from Keyword Planner" },
      { name: "google_list_ad_groups", desc: "List ad groups under a campaign" },
      { name: "google_update_campaign", desc: "Update campaign name, status, or budget" },
      { name: "google_duplicate_campaign", desc: "Duplicate a campaign structure" },
    ],
    "meta_ads": [
      { name: "meta_list_campaigns", desc: "List Meta campaigns with performance" },
      { name: "meta_get_insights", desc: "Get Meta Ads insights" },
      { name: "meta_pause_campaign", desc: "Pause a campaign" },
      { name: "meta_enable_campaign", desc: "Enable a campaign" },
      { name: "meta_create_campaign", desc: "Create a Meta campaign" },
      { name: "meta_list_ad_sets", desc: "List ad sets" },
      { name: "meta_create_ad_set", desc: "Create ad set with audience targeting" },
      { name: "meta_create_ad_creative", desc: "Create ad creative (image/video)" },
      { name: "meta_create_ad", desc: "Create an ad pairing ad set + creative" },
      { name: "meta_upload_asset", desc: "Upload image or video asset" },
      { name: "meta_list_audiences", desc: "List custom and lookalike audiences" },
      { name: "meta_create_custom_audience", desc: "Create a website custom audience" },
      { name: "meta_update_ad_set", desc: "Update ad set budget or targeting" },
      { name: "meta_list_ads", desc: "List ads under an ad set or campaign" },
      { name: "meta_duplicate", desc: "Duplicate a campaign, ad set, or ad" },
      { name: "meta_get_account_info", desc: "Get account currency, pixels, and pages" },
    ],
    "linkedin_ads": [
      { name: "linkedin_list_campaigns", desc: "List LinkedIn campaigns" },
      { name: "linkedin_get_analytics", desc: "Get analytics for an account" },
      { name: "linkedin_pause_campaign", desc: "Pause a campaign" },
      { name: "linkedin_update_campaign", desc: "Update campaign budget or name" },
      { name: "linkedin_create_campaign", desc: "Create a Sponsored Content campaign" },
      { name: "linkedin_create_creative", desc: "Create a Single Image Ad creative" },
      { name: "linkedin_upload_asset", desc: "Upload an image asset to LinkedIn" },
      { name: "linkedin_create_lead_form", desc: "Create a Lead Gen Form" },
      { name: "linkedin_list_creatives", desc: "List campaign creatives" },
      { name: "linkedin_set_targeting", desc: "Set audience targeting criteria" },
      { name: "linkedin_search_targeting", desc: "Search targeting facet URNs by keyword" },
    ],
  };

  const totalTools = Object.values(toolsByPlatform).reduce((s, t) => s + t.length, 0);
  res.json({ toolsByPlatform, totalTools, mcpEndpoint: "/mcp/sse", transport: "SSE", systemPromptEnabled: true });
});

router.get("/campaigns", ...adminOnly, async (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 50), 100);
  const offset = Number(req.query.offset ?? 0);
  const platform = req.query.platform as string | undefined;
  const userId = req.query.userId as string | undefined;

  const where = and(
    platform ? eq(campaignDrafts.platform, platform) : undefined,
    userId ? eq(campaignDrafts.userId, userId) : undefined,
  );

  const drafts = await db.select({
    id: campaignDrafts.id,
    userId: campaignDrafts.userId,
    platform: campaignDrafts.platform,
    stepCompleted: campaignDrafts.stepCompleted,
    status: campaignDrafts.status,
    draftData: campaignDrafts.draftData,
    createdAt: campaignDrafts.createdAt,
    updatedAt: campaignDrafts.updatedAt,
    userEmail: users.email,
  }).from(campaignDrafts)
    .leftJoin(users, eq(campaignDrafts.userId, users.id))
    .where(where)
    .orderBy(desc(campaignDrafts.createdAt))
    .limit(limit).offset(offset);

  const [total] = await db.select({ count: count() }).from(campaignDrafts).where(where);
  res.json({ campaigns: drafts, total: Number(total.count), limit, offset });
});

router.get("/assets", ...adminOnly, async (req, res) => {
  const limit = Math.min(Number(req.query.limit ?? 50), 100);
  const offset = Number(req.query.offset ?? 0);

  const assetList = await db.select({
    id: assets.id,
    userId: assets.userId,
    platform: assets.platform,
    assetType: assets.assetType,
    externalId: assets.externalId,
    publicUrl: assets.publicUrl,
    name: assets.name,
    createdAt: assets.createdAt,
    userEmail: users.email,
  }).from(assets)
    .leftJoin(users, eq(assets.userId, users.id))
    .orderBy(desc(assets.createdAt))
    .limit(limit).offset(offset);

  const [total] = await db.select({ count: count() }).from(assets);
  res.json({ assets: assetList, total: Number(total.count), limit, offset });
});

router.get("/api-health", ...adminOnly, async (_req, res) => {
  const platformApis = [
    { platform: "google_ads", name: "Google Ads", endpoint: "https://googleads.googleapis.com/v20/", requiredEnv: "GOOGLE_CLIENT_ID" },
    { platform: "meta_ads", name: "Meta Ads", endpoint: "https://graph.facebook.com/v25.0/", requiredEnv: "META_APP_ID" },
    { platform: "linkedin_ads", name: "LinkedIn Ads", endpoint: "https://api.linkedin.com/v2/", requiredEnv: "LINKEDIN_CLIENT_ID" },
    { platform: "tiktok_ads", name: "TikTok Ads", endpoint: "https://business-api.tiktok.com/open_api/v1.3/", requiredEnv: "TIKTOK_APP_ID" },
  ];

  const now = new Date();
  const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);

  const results = await Promise.all(platformApis.map(async (p) => {
    const configured = !!process.env[p.requiredEnv];
    const recentErrors = await db.select({ count: count() }).from(toolCalls)
      .where(and(
        eq(toolCalls.platform, p.platform),
        eq(toolCalls.status, "error"),
        gte(toolCalls.createdAt, oneHourAgo),
      ));
    const recentTotal = await db.select({ count: count() }).from(toolCalls)
      .where(and(
        eq(toolCalls.platform, p.platform),
        gte(toolCalls.createdAt, oneHourAgo),
      ));
    const errorCount = Number(recentErrors[0]?.count ?? 0);
    const totalCount = Number(recentTotal[0]?.count ?? 0);
    const errorRate = totalCount > 0 ? errorCount / totalCount : 0;
    return {
      platform: p.platform,
      name: p.name,
      configured,
      recentErrors: errorCount,
      recentTotal: totalCount,
      errorRate: Math.round(errorRate * 100),
      status: !configured ? "unconfigured" : errorRate > 0.5 ? "degraded" : "healthy",
    };
  }));

  res.json({ health: results, checkedAt: now.toISOString() });
});

router.get("/token-expiry", ...adminOnly, async (_req, res) => {
  const now = new Date();
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const allAccounts = await db.select({
    id: connectedAccounts.id,
    userId: connectedAccounts.userId,
    platform: connectedAccounts.platform,
    accountName: connectedAccounts.accountName,
    tokenExpiresAt: connectedAccounts.tokenExpiresAt,
    updatedAt: connectedAccounts.updatedAt,
    userEmail: users.email,
  }).from(connectedAccounts)
    .leftJoin(users, eq(connectedAccounts.userId, users.id))
    .orderBy(connectedAccounts.tokenExpiresAt);

  const expiringSoon = allAccounts.filter((a) =>
    a.tokenExpiresAt && a.tokenExpiresAt <= sevenDaysFromNow
  );
  const expired = allAccounts.filter((a) =>
    a.tokenExpiresAt && a.tokenExpiresAt < now
  );

  res.json({
    all: allAccounts,
    expiringSoon,
    expired,
    checkedAt: now.toISOString(),
  });
});

export default router;
