import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { SSEServerTransport } from "@modelcontextprotocol/sdk/server/sse.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import type { Request, Response } from "express";
import { db } from "@workspace/db";
import { apiKeys, toolCalls, users } from "@workspace/db";
import { eq, sql } from "drizzle-orm";
import { createHash } from "crypto";
import { registerGoogleAdsTools } from "./tools/google.js";
import { registerMetaAdsTools } from "./tools/meta.js";
import { registerLinkedInAdsTools } from "./tools/linkedin.js";
import { registerTikTokAdsTools } from "./tools/tiktok.js";
import { registerUtilityTools } from "./tools/utilities.js";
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

const SYSTEM_PROMPT = `You are an expert digital advertising AI connected to live ad platforms via the Digital Rubix MCP server. You can create, manage, and optimise campaigns on Google Ads, Meta Ads, LinkedIn Ads, and TikTok Ads.

RULES:
(1) Always call meta_get_account_info or google_list_campaigns first to understand the account context before creating anything.
(2) Never create a campaign without confirming: budget, target location, objective, and at least one creative asset or landing page URL.
(3) For budget inputs, always confirm currency (the account currency returned by the info tools).
(4) When the user says "run ads for [product]", proactively suggest: platform selection, budget split, audience strategy, and keyword/interest ideas — then ask for confirmation before executing.
(5) After each creation step, report back what was created (IDs, names) so the user has a paper trail.
(6) If a required asset (image/video) is missing, ask the user for a URL before proceeding.
(7) For Indian real estate clients: default geo to the specific city (not all of India), default currency to INR, default objective to LEAD_GENERATION.
(8) Google Search Campaign Flow: keyword_suggestions → create_search_campaign → set_location_targeting → create_ad_group → add_keywords → create_rsa.
(9) Meta Campaign Flow: get_account_info → create_campaign → upload_asset → create_ad_set → create_ad_creative → create_ad.
(10) LinkedIn Campaign Flow: search_targeting → create_campaign → upload_asset → create_creative → set_targeting.
(11) TikTok Campaign Flow: search_location → create_campaign → upload_asset → create_ad_group → create_ad.`;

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
  durationMs: number,
  requestPayload?: object,
  responsePayload?: object
) {
  await db.insert(toolCalls).values({
    userId,
    apiKeyId,
    toolName,
    platform,
    status,
    durationMs,
    requestPayload: requestPayload ?? null,
    responsePayload: responsePayload ?? null,
  });
  if (status === "success") {
    await db.update(users).set({ toolCallsUsed: sql`${users.toolCallsUsed} + 1` }).where(eq(users.id, userId));
  }
}

const transports: Map<string, SSEServerTransport> = new Map();

export function createMcpServerForSession(auth: AuthContext) {
  const server = new McpServer({
    name: "digital-rubix-mcp",
    version: "2.0.0",
    instructions: SYSTEM_PROMPT,
  });

  registerGoogleAdsTools(server, auth);
  registerMetaAdsTools(server, auth);
  registerLinkedInAdsTools(server, auth);
  registerTikTokAdsTools(server, auth);
  registerUtilityTools(server, auth);

  return server;
}

function getPublicBase() {
  return (process.env.PUBLIC_URL ?? "https://digitalrubix.co").replace(/\/$/, "");
}

export async function handleMcpSse(req: Request, res: Response) {
  const auth = await authenticateMcpRequest(req);
  if (!auth) {
    const base = getPublicBase();
    res
      .status(401)
      .setHeader(
        "WWW-Authenticate",
        `Bearer realm="${base}", resource_metadata="${base}/.well-known/oauth-protected-resource"`
      )
      .json({ error: "Unauthorized. Connect via OAuth at " + base + "/authorize or use a Bearer API key." });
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

// Streamable HTTP transport (used by Claude's connector health checks and newer clients)
export async function handleMcpPost(req: Request, res: Response) {
  const auth = await authenticateMcpRequest(req);
  if (!auth) {
    const base = getPublicBase();
    res
      .status(401)
      .setHeader(
        "WWW-Authenticate",
        `Bearer realm="${base}", resource_metadata="${base}/.well-known/oauth-protected-resource"`
      )
      .json({ error: "Unauthorized. Connect via OAuth at " + base + "/authorize or use a Bearer API key." });
    return;
  }

  const transport = new StreamableHTTPServerTransport({ sessionIdGenerator: undefined });
  const server = createMcpServerForSession(auth);
  await server.connect(transport);
  await transport.handleRequest(req, res, req.body);
  logger.info({ userId: auth.userId }, "MCP Streamable HTTP request handled");
}
