import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { db } from "@workspace/db";
import { connectedAccounts, users, toolCalls } from "@workspace/db";
import { eq, desc, gte } from "drizzle-orm";
import type { AuthContext } from "../server.js";

const PLAN_LIMITS: Record<string, number> = { free: 15, plus: 150, pro: 600, max: 3000 };

export function registerUtilityTools(server: McpServer, auth: AuthContext) {
  server.tool(
    "get_connections_status",
    "Check which ad platforms are currently connected to your Digital Rubix account. Returns connection status for Google Ads, Meta Ads, LinkedIn Ads, and TikTok Ads.",
    {},
    async () => {
      try {
        const accounts = await db.select({
          platform: connectedAccounts.platform,
          accountName: connectedAccounts.accountName,
          updatedAt: connectedAccounts.updatedAt,
          tokenExpiresAt: connectedAccounts.tokenExpiresAt,
        }).from(connectedAccounts).where(eq(connectedAccounts.userId, auth.userId));

        const platforms = ["google_ads", "meta_ads", "linkedin_ads", "tiktok_ads"];
        const status = platforms.map(p => {
          const conn = accounts.find(a => a.platform === p);
          const expired = conn?.tokenExpiresAt ? new Date(conn.tokenExpiresAt) < new Date() : false;
          return {
            platform: p,
            connected: !!conn,
            accountName: conn?.accountName ?? null,
            tokenExpired: expired,
            lastUpdated: conn?.updatedAt ?? null,
            status: !conn ? "❌ Not connected" : expired ? "⚠️ Token expired — reconnect" : "✅ Connected",
          };
        });

        const connectedCount = status.filter(s => s.connected && !s.tokenExpired).length;
        return { content: [{ type: "text" as const, text: JSON.stringify({ connected_platforms: connectedCount, platforms: status }, null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error checking connections: ${e?.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "get_usage_status",
    "Check your current tool call usage and remaining quota for the month. Shows plan, calls used, calls remaining, and reset date.",
    {},
    async () => {
      try {
        const [user] = await db.select({
          plan: users.plan,
          toolCallsUsed: users.toolCallsUsed,
          toolCallsResetAt: users.toolCallsResetAt,
        }).from(users).where(eq(users.id, auth.userId)).limit(1);

        if (!user) return { content: [{ type: "text" as const, text: "User not found." }], isError: true };

        const limit = PLAN_LIMITS[user.plan] ?? 15;
        const used = user.toolCallsUsed ?? 0;
        const remaining = Math.max(0, limit - used);
        const pct = Math.round((used / limit) * 100);

        const recentCalls = await db.select({
          toolName: toolCalls.toolName,
          platform: toolCalls.platform,
          status: toolCalls.status,
          createdAt: toolCalls.createdAt,
        }).from(toolCalls)
          .where(eq(toolCalls.userId, auth.userId))
          .orderBy(desc(toolCalls.createdAt))
          .limit(5);

        return {
          content: [{
            type: "text" as const, text: JSON.stringify({
              plan: user.plan,
              limit,
              used,
              remaining,
              usage_percent: pct + "%",
              reset_date: user.toolCallsResetAt,
              status: remaining === 0 ? "🔴 Quota exhausted — upgrade your plan" : pct >= 80 ? "🟡 Running low — consider upgrading" : "🟢 Good",
              recent_calls: recentCalls,
            }, null, 2)
          }]
        };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error checking usage: ${e?.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "get_business_profile",
    "Retrieve the saved business profile for this account — brand name, website, industry, target audience, and ad preferences used as defaults across campaigns.",
    {},
    async () => {
      try {
        const [user] = await db.select({ metadata: users.metadata }).from(users).where(eq(users.id, auth.userId)).limit(1);
        const profile = (user?.metadata as any)?.businessProfile ?? null;
        if (!profile) {
          return { content: [{ type: "text" as const, text: JSON.stringify({ message: "No business profile saved yet. Use save_business_profile to set one.", profile: null }) }] };
        }
        return { content: [{ type: "text" as const, text: JSON.stringify(profile, null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error fetching profile: ${e?.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "save_business_profile",
    "Save a business profile for this account. Once saved, Claude will use these defaults (industry, target audience, brand voice, currency preference) automatically when creating campaigns.",
    {
      businessName: z.string().describe("Business or brand name"),
      website: z.string().optional().describe("Website URL"),
      industry: z.string().describe("Industry e.g. 'Real Estate', 'E-commerce', 'SaaS'"),
      targetAudience: z.string().describe("Description of ideal customer"),
      defaultCurrency: z.string().optional().describe("Preferred currency e.g. INR, USD"),
      defaultLocation: z.string().optional().describe("Default geo targeting e.g. 'Mumbai, India'"),
      brandVoice: z.string().optional().describe("Brand tone e.g. 'Professional', 'Friendly', 'Urgent'"),
      monthlyAdBudget: z.number().optional().describe("Approximate monthly ad budget"),
      notes: z.string().optional().describe("Any other context Claude should know"),
    },
    async ({ businessName, website, industry, targetAudience, defaultCurrency, defaultLocation, brandVoice, monthlyAdBudget, notes }) => {
      try {
        const [user] = await db.select({ metadata: users.metadata }).from(users).where(eq(users.id, auth.userId)).limit(1);
        const existingMeta = (user?.metadata as any) ?? {};
        const profile = { businessName, website, industry, targetAudience, defaultCurrency, defaultLocation, brandVoice, monthlyAdBudget, notes, savedAt: new Date().toISOString() };
        await db.update(users).set({ metadata: { ...existingMeta, businessProfile: profile } }).where(eq(users.id, auth.userId));
        return { content: [{ type: "text" as const, text: JSON.stringify({ message: `Business profile saved for "${businessName}". I'll use these defaults in future campaign creation.`, profile }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error saving profile: ${e?.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "generate_report_now",
    "Generate a summary performance report across all connected ad platforms for a given date range.",
    {
      startDate: z.string().describe("Start date YYYY-MM-DD"),
      endDate: z.string().describe("End date YYYY-MM-DD"),
      includeRecommendations: z.boolean().optional().describe("Include AI recommendations (default true)"),
    },
    async ({ startDate, endDate, includeRecommendations = true }) => {
      try {
        const accounts = await db.select({
          platform: connectedAccounts.platform,
          accountName: connectedAccounts.accountName,
        }).from(connectedAccounts).where(eq(connectedAccounts.userId, auth.userId));

        const connectedPlatforms = accounts.map(a => a.platform);
        const report = {
          report_period: { start: startDate, end: endDate },
          generated_at: new Date().toISOString(),
          connected_platforms: connectedPlatforms,
          instructions: connectedPlatforms.length === 0
            ? "No platforms connected. Visit digitalrubix.co/connections to connect Google Ads, Meta, LinkedIn, or TikTok."
            : `To get performance data for this period, call the platform-specific analytics tools:\n${connectedPlatforms.map(p => {
              if (p === "google_ads") return "• google_get_performance — get Google Ads metrics";
              if (p === "meta_ads") return "• meta_get_insights — get Meta Ads metrics";
              if (p === "linkedin_ads") return "• linkedin_get_analytics — get LinkedIn metrics";
              if (p === "tiktok_ads") return "• tiktok_get_report — get TikTok metrics";
              return `• ${p}`;
            }).join("\n")}`,
          ...(includeRecommendations ? { recommendations: ["Compare CPA across platforms", "Identify highest ROI platform", "Check for creative fatigue with meta_detect_creative_fatigue", "Run google_analyze_wasted_spend to find budget leaks"] } : {}),
        };
        return { content: [{ type: "text" as const, text: JSON.stringify(report, null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error generating report: ${e?.message}` }], isError: true };
      }
    }
  );
}
