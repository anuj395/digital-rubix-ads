import { Router } from "express";
import { requireAuth, getAuth } from "@clerk/express";
import { db } from "@workspace/db";
import { users, toolCalls, apiKeys } from "@workspace/db";
import { eq, desc, and, gte, count, sql } from "drizzle-orm";
import { createId } from "../lib/id.js";
import { createHash, randomBytes } from "crypto";

const router = Router();

const PLAN_LIMITS: Record<string, number> = {
  free: 15, plus: 150, pro: 600, max: 3000,
};

export async function ensureUser(clerkUserId: string, email?: string, name?: string) {
  let [user] = await db.select().from(users).where(eq(users.clerkId, clerkUserId)).limit(1);
  if (!user) {
    const id = createId();
    const inserted = await db.insert(users).values({
      id, clerkId: clerkUserId, email: email ?? "", name: name ?? null,
    }).returning();
    user = inserted[0];
  }
  return user;
}

router.post("/sync", requireAuth(), async (req, res) => {
  const { userId: clerkUserId } = getAuth(req);
  if (!clerkUserId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const { email, name } = req.body;
  const user = await ensureUser(clerkUserId, email, name);
  res.json({ user });
});

router.get("/me", requireAuth(), async (req, res) => {
  const { userId: clerkUserId } = getAuth(req);
  if (!clerkUserId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const user = await ensureUser(clerkUserId);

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

  res.json({
    user: { ...user, toolCallsUsed: used },
    usage: { used, limit, plan: user.plan },
    connectedAccounts: accounts,
    apiKeys: keys,
  });
});

router.post("/api-keys", requireAuth(), async (req, res) => {
  const { userId: clerkUserId } = getAuth(req);
  if (!clerkUserId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const user = await ensureUser(clerkUserId);
  const { name } = req.body;

  const rawKey = `asp_${randomBytes(32).toString("hex")}`;
  const keyHash = createHash("sha256").update(rawKey).digest("hex");
  const keyPrefix = rawKey.slice(0, 10);

  await db.insert(apiKeys).values({ userId: user.id, keyHash, keyPrefix, name: name ?? "Default Key" });
  res.json({ key: rawKey, prefix: keyPrefix, name: name ?? "Default Key" });
});

router.delete("/api-keys/:id", requireAuth(), async (req, res) => {
  const { userId: clerkUserId } = getAuth(req);
  if (!clerkUserId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const user = await ensureUser(clerkUserId);
  await db.delete(apiKeys).where(and(eq(apiKeys.id, Number(req.params.id)), eq(apiKeys.userId, user.id)));
  res.json({ success: true });
});

router.get("/usage", requireAuth(), async (req, res) => {
  const { userId: clerkUserId } = getAuth(req);
  if (!clerkUserId) { res.status(401).json({ error: "Unauthorized" }); return; }
  const user = await ensureUser(clerkUserId);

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

export default router;
