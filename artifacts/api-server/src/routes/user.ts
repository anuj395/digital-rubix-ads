import { Router } from "express";
import { db } from "@workspace/db";
import { users, toolCalls, apiKeys, systemAnnouncements } from "@workspace/db";
import { eq, desc, and, gte, count } from "drizzle-orm";
import { createHash, randomBytes } from "crypto";
import { requireSession, getSessionUser } from "../middlewares/sessionAuth.js";

const router = Router();

const PLAN_LIMITS: Record<string, number> = {
  free: 15, plus: 150, pro: 600, max: 3000,
};

router.get("/me", requireSession, async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) { res.status(401).json({ error: "Unauthorized" }); return; }

  const limit = PLAN_LIMITS[user.plan] ?? 15;
  const now = new Date();
  const isNewPeriod = !user.toolCallsResetAt || now > user.toolCallsResetAt;
  const used = isNewPeriod ? 0 : (user.toolCallsUsed ?? 0);

  const { connectedAccounts } = await import("@workspace/db");

  const accounts = await db.select({
    id: connectedAccounts.id,
    platform: connectedAccounts.platform,
    accountName: connectedAccounts.accountName,
    accountId: connectedAccounts.accountId,
    createdAt: connectedAccounts.createdAt,
  }).from(connectedAccounts).where(eq(connectedAccounts.userId, user.id));

  const keys = await db.select({
    id: apiKeys.id,
    keyPrefix: apiKeys.keyPrefix,
    name: apiKeys.name,
    lastUsedAt: apiKeys.lastUsedAt,
    createdAt: apiKeys.createdAt,
  }).from(apiKeys).where(eq(apiKeys.userId, user.id));

  const { passwordHash, googleId, facebookId, linkedinId, clerkId, ...safeUser } = user;
  res.json({
    user: { ...safeUser, toolCallsUsed: used },
    usage: { used, limit, plan: user.plan },
    connectedAccounts: accounts,
    apiKeys: keys,
  });
});

router.patch("/profile", requireSession, async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) { res.status(401).json({ error: "Unauthorized" }); return; }
  const { name } = req.body;
  if (!name || typeof name !== "string" || name.trim().length === 0) {
    res.status(400).json({ error: "Name is required" }); return;
  }
  await db.update(users).set({ name: name.trim() }).where(eq(users.id, user.id));
  res.json({ success: true, name: name.trim() });
});

router.post("/api-keys", requireSession, async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) { res.status(401).json({ error: "Unauthorized" }); return; }
  const { name } = req.body;

  const rawKey = `dr_${randomBytes(32).toString("hex")}`;
  const keyHash = createHash("sha256").update(rawKey).digest("hex");
  const keyPrefix = rawKey.slice(0, 10);

  await db.insert(apiKeys).values({ userId: user.id, keyHash, keyPrefix, name: name ?? "Default Key" });
  res.json({ key: rawKey, prefix: keyPrefix, name: name ?? "Default Key" });
});

router.delete("/api-keys/:id", requireSession, async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) { res.status(401).json({ error: "Unauthorized" }); return; }
  await db.delete(apiKeys).where(and(eq(apiKeys.id, Number(req.params.id)), eq(apiKeys.userId, user.id)));
  res.json({ success: true });
});

router.get("/usage", requireSession, async (req, res) => {
  const user = await getSessionUser(req);
  if (!user) { res.status(401).json({ error: "Unauthorized" }); return; }

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

  const calls = await db.select({
    toolName: toolCalls.toolName,
    platform: toolCalls.platform,
    status: toolCalls.status,
    createdAt: toolCalls.createdAt,
  }).from(toolCalls)
    .where(and(eq(toolCalls.userId, user.id), gte(toolCalls.createdAt, monthStart)))
    .orderBy(desc(toolCalls.createdAt))
    .limit(100);

  const totalThisMonth = await db.select({ count: count() }).from(toolCalls)
    .where(and(eq(toolCalls.userId, user.id), gte(toolCalls.createdAt, monthStart)));

  res.json({
    total: totalThisMonth[0]?.count ?? 0,
    recentCalls: calls,
    limit: PLAN_LIMITS[user.plan] ?? 15,
    plan: user.plan,
  });
});

router.get("/announcements", requireSession, async (_req, res) => {
  const list = await db.select().from(systemAnnouncements)
    .where(eq(systemAnnouncements.active, true))
    .orderBy(desc(systemAnnouncements.createdAt))
    .limit(5);
  res.json({ announcements: list });
});

export default router;
