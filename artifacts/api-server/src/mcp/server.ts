import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import type { Request, Response } from "express";
import { db } from "@workspace/db";
import { apiKeys, toolCalls, users } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { createHash } from "crypto";
import { registerGoogleAdsTools } from "./tools/google.js";
import { registerMetaAdsTools } from "./tools/meta.js";
import { registerLinkedInAdsTools } from "./tools/linkedin.js";
import { registerTikTokAdsTools } from "./tools/tiktok.js";
import { logger } from "../lib/logger.js";

export interface AuthContext {
  userId: string;
  apiKeyId: number;
  plan: string;
}

const PLAN_LIMITS: Record<string, number> = {
  free: 15,
  plus: 150,
  pro: 600,
  max: 3000,
};

export async function authenticateMcpRequest(req: Request): Promise<AuthContext | null> {
  const authHeader = req.headers.authorization;
  if (!authHeader?.startsWith("Bearer ")) return null;

  const rawKey = authHeader.slice(7);
  const keyHash = createHash("sha256").update(rawKey).digest("hex");

  const [keyRow] = await db
    .select({ id: apiKeys.id, userId: apiKeys.userId })
    .from(apiKeys)
    .where(eq(apiKeys.keyHash, keyHash))
    .limit(1);

  if (!keyRow) return null;

  const [user] = await db
    .select({ plan: users.plan, toolCallsUsed: users.toolCallsUsed, toolCallsResetAt: users.toolCallsResetAt })
    .from(users)
    .where(eq(users.id, keyRow.userId))
    .limit(1);

  if (!user) return null;

  const limit = PLAN_LIMITS[user.plan] ?? 15;
  const now = new Date();
  const resetAt = user.toolCallsResetAt;
  const isNewPeriod = !resetAt || now > resetAt;

  let used = user.toolCallsUsed;
  if (isNewPeriod) {
    const nextReset = new Date(now);
    nextReset.setMonth(nextReset.getMonth() + 1);
    await db.update(users).set({ toolCallsUsed: 0, toolCallsResetAt: nextReset }).where(eq(users.id, keyRow.userId));
    used = 0;
  }

  if (used >= limit) return null;

  await db.update(apiKeys).set({ lastUsedAt: new Date() }).where(eq(apiKeys.id, keyRow.id));

  return { userId: keyRow.userId, apiKeyId: keyRow.id, plan: user.plan };
}

export async function recordToolCall(
  userId: string,
  apiKeyId: number,
  toolName: string,
  platform: string | null,
  status: "success" | "error" | "rate_limited",
  durationMs: number
) {
  await db.insert(toolCalls).values({ userId, apiKeyId, toolName, platform, status, durationMs });
  if (status === "success") {
    await db.update(users).set({ toolCallsUsed: sql`${users.toolCallsUsed} + 1` }).where(eq(users.id, userId));
  }
}

const transports: Map<string, SSEServerTransport> = new Map();

export function createMcpServerForSession(auth: AuthContext) {
  const server = new McpServer({
    name: "digital-rubix-mcp",
    version: "1.0.0",
  });

  registerGoogleAdsTools(server, auth);
  registerMetaAdsTools(server, auth);
  registerLinkedInAdsTools(server, auth);
  registerTikTokAdsTools(server, auth);

  return server;
}

export async function handleMcpSse(req: Request, res: Response) {
  const auth = await authenticateMcpRequest(req);
  if (!auth) {
    res.status(401).json({ error: "Invalid or missing API key. Pass 'Authorization: Bearer YOUR_API_KEY' header." });
    return;
  }

  const sessionId = crypto.randomUUID();
  const transport = new SSEServerTransport(`/mcp/message?sessionId=${sessionId}`, res);

  transports.set(sessionId, transport);
  res.on("close", () => transports.delete(sessionId));

  const server = createMcpServerForSession(auth);
  await server.connect(transport);
  logger.info({ sessionId, userId: auth.userId }, "MCP SSE session started");
}

export async function handleMcpMessage(req: Request, res: Response) {
  const sessionId = req.query.sessionId as string;
  const transport = transports.get(sessionId);

  if (!transport) {
    res.status(404).json({ error: "Session not found" });
    return;
  }

  await transport.handlePostMessage(req, res, req.body);
}
