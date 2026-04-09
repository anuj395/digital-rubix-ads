import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { db } from "@workspace/db";
import { connectedAccounts } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import type { AuthContext } from "../server.js";

async function getTikTokAccount(userId: string) {
  const [account] = await db.select().from(connectedAccounts)
    .where(and(eq(connectedAccounts.userId, userId), eq(connectedAccounts.platform, "tiktok_ads")))
    .limit(1);
  return account ?? null;
}

async function callTikTokApi(accessToken: string, path: string, method = "GET", body?: object) {
  const res = await fetch(`https://business-api.tiktok.com/open_api/v1.3/${path}`, {
    method,
    headers: { "Access-Token": accessToken, "Content-Type": "application/json" },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`TikTok API error ${res.status}: ${await res.text()}`);
  const data = await res.json() as any;
  if (data.code !== 0) throw new Error(`TikTok API: ${data.message}`);
  return data.data;
}

function noAccount() {
  return { content: [{ type: "text" as const, text: "No TikTok Ads account connected. Visit your Digital Rubix dashboard to connect TikTok Ads." }], isError: true };
}

export function registerTikTokAdsTools(server: McpServer, auth: AuthContext) {
  server.tool(
    "tiktok_list_campaigns",
    "List all TikTok Ads campaigns for an advertiser account",
    {
      advertiserId: z.string().describe("TikTok advertiser ID"),
      status: z.enum(["CAMPAIGN_STATUS_ENABLE", "CAMPAIGN_STATUS_DISABLE"]).optional(),
    },
    async ({ advertiserId, status }) => {
      const account = await getTikTokAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const filtering = status ? JSON.stringify({ primary_status: status }) : "{}";
        const qs = new URLSearchParams({ filtering, advertiser_id: advertiserId, page_size: "100" });
        const data = await callTikTokApi(account.accessToken, `campaign/get/?${qs.toString()}`);
        return { content: [{ type: "text" as const, text: JSON.stringify(data.list ?? [], null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "tiktok_get_reports",
    "Get performance reports for TikTok Ads campaigns",
    {
      advertiserId: z.string().describe("TikTok advertiser ID"),
      startDate: z.string().describe("Start date YYYY-MM-DD"),
      endDate: z.string().describe("End date YYYY-MM-DD"),
    },
    async ({ advertiserId, startDate, endDate }) => {
      const account = await getTikTokAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const body = {
          advertiser_id: advertiserId,
          report_type: "BASIC",
          dimensions: ["campaign_id", "stat_time_day"],
          metrics: ["campaign_name", "spend", "impressions", "clicks", "ctr", "cpc", "cpm", "conversions", "cost_per_conversion"],
          data_level: "AUCTION_CAMPAIGN",
          start_date: startDate,
          end_date: endDate,
          page_size: 100,
        };
        const data = await callTikTokApi(account.accessToken, "report/integrated/get/", "POST", body);
        return { content: [{ type: "text" as const, text: JSON.stringify(data.list ?? [], null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "tiktok_pause_campaign",
    "Pause a TikTok Ads campaign",
    {
      advertiserId: z.string().describe("TikTok advertiser ID"),
      campaignId: z.string().describe("Campaign ID to pause"),
    },
    async ({ advertiserId, campaignId }) => {
      const account = await getTikTokAccount(auth.userId);
      if (!account) return noAccount();
      try {
        await callTikTokApi(account.accessToken, "campaign/status/update/", "POST", {
          advertiser_id: advertiserId,
          campaign_ids: [campaignId],
          operation_status: "DISABLE",
        });
        return { content: [{ type: "text" as const, text: `Campaign ${campaignId} paused.` }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "tiktok_enable_campaign",
    "Enable (unpause) a TikTok Ads campaign",
    {
      advertiserId: z.string().describe("TikTok advertiser ID"),
      campaignId: z.string().describe("Campaign ID to enable"),
    },
    async ({ advertiserId, campaignId }) => {
      const account = await getTikTokAccount(auth.userId);
      if (!account) return noAccount();
      try {
        await callTikTokApi(account.accessToken, "campaign/status/update/", "POST", {
          advertiser_id: advertiserId,
          campaign_ids: [campaignId],
          operation_status: "ENABLE",
        });
        return { content: [{ type: "text" as const, text: `Campaign ${campaignId} enabled.` }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "tiktok_update_campaign",
    "Update a TikTok Ads campaign name or budget",
    {
      advertiserId: z.string().describe("TikTok advertiser ID"),
      campaignId: z.string().describe("Campaign ID"),
      name: z.string().optional(),
      budget: z.number().optional().describe("New budget in USD"),
    },
    async ({ advertiserId, campaignId, name, budget }) => {
      const account = await getTikTokAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const body: Record<string, any> = { advertiser_id: advertiserId, campaign_id: campaignId };
        if (name) body.campaign_name = name;
        if (budget) body.budget = budget;
        await callTikTokApi(account.accessToken, "campaign/update/", "POST", body);
        return { content: [{ type: "text" as const, text: `Campaign ${campaignId} updated.` }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "tiktok_list_ad_groups",
    "List ad groups for a TikTok Ads campaign",
    {
      advertiserId: z.string().describe("TikTok advertiser ID"),
      campaignId: z.string().optional().describe("Filter by campaign ID"),
    },
    async ({ advertiserId, campaignId }) => {
      const account = await getTikTokAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const qs = new URLSearchParams({ advertiser_id: advertiserId, page_size: "100" });
        if (campaignId) qs.set("filtering", JSON.stringify({ campaign_ids: [campaignId] }));
        const data = await callTikTokApi(account.accessToken, `adgroup/get/?${qs.toString()}`);
        return { content: [{ type: "text" as const, text: JSON.stringify(data.list ?? [], null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );
}
