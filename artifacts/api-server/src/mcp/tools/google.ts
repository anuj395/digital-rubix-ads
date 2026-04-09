import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { db } from "@workspace/db";
import { connectedAccounts } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import type { AuthContext } from "../server.js";

async function getGoogleAccount(userId: string) {
  const [account] = await db.select().from(connectedAccounts)
    .where(and(eq(connectedAccounts.userId, userId), eq(connectedAccounts.platform, "google_ads")))
    .limit(1);
  return account ?? null;
}

async function callGoogleApi(accessToken: string, path: string, method = "GET", body?: object) {
  const res = await fetch(`https://googleads.googleapis.com/v17/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "developer-token": process.env.GOOGLE_ADS_DEVELOPER_TOKEN ?? "",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`Google Ads API error ${res.status}: ${err}`);
  }
  return res.json() as Promise<unknown>;
}

function noAccount() {
  return { content: [{ type: "text" as const, text: "No Google Ads account connected. Visit your Digital Rubix dashboard to connect Google Ads." }], isError: true };
}

export function registerGoogleAdsTools(server: McpServer, auth: AuthContext) {
  server.tool(
    "google_list_campaigns",
    "List all Google Ads campaigns for a customer account with performance metrics",
    {
      customerId: z.string().describe("Google Ads customer ID (e.g. 123-456-7890)"),
      status: z.enum(["ENABLED", "PAUSED", "REMOVED"]).optional().describe("Filter by status"),
    },
    async ({ customerId, status }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const cleanId = customerId.replace(/-/g, "");
        const whereClause = status ? ` WHERE campaign.status = '${status}'` : "";
        const query = `SELECT campaign.id, campaign.name, campaign.status, campaign_budget.amount_micros, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions FROM campaign JOIN campaign_budget ON campaign.campaign_budget = campaign_budget.resource_name${whereClause} ORDER BY metrics.cost_micros DESC LIMIT 50`;
        const data = await callGoogleApi(account.accessToken, `customers/${cleanId}/googleAds:searchStream`, "POST", { query }) as any[];
        const campaigns = (data[0]?.results ?? []).map((r: any) => ({
          id: r.campaign.id,
          name: r.campaign.name,
          status: r.campaign.status,
          dailyBudgetUsd: ((r.campaignBudget?.amountMicros ?? 0) / 1_000_000).toFixed(2),
          impressions: r.metrics?.impressions ?? 0,
          clicks: r.metrics?.clicks ?? 0,
          spendUsd: ((r.metrics?.costMicros ?? 0) / 1_000_000).toFixed(2),
          conversions: r.metrics?.conversions ?? 0,
        }));
        return { content: [{ type: "text" as const, text: JSON.stringify(campaigns, null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "google_pause_campaign",
    "Pause a specific Google Ads campaign",
    {
      customerId: z.string().describe("Google Ads customer ID"),
      campaignId: z.string().describe("Campaign ID to pause"),
    },
    async ({ customerId, campaignId }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const cleanId = customerId.replace(/-/g, "");
        await callGoogleApi(account.accessToken, `customers/${cleanId}/campaigns:mutate`, "POST", {
          operations: [{ update: { resourceName: `customers/${cleanId}/campaigns/${campaignId}`, status: "PAUSED" }, updateMask: "status" }]
        });
        return { content: [{ type: "text" as const, text: `Campaign ${campaignId} paused successfully.` }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "google_enable_campaign",
    "Enable (unpause) a specific Google Ads campaign",
    {
      customerId: z.string().describe("Google Ads customer ID"),
      campaignId: z.string().describe("Campaign ID to enable"),
    },
    async ({ customerId, campaignId }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const cleanId = customerId.replace(/-/g, "");
        await callGoogleApi(account.accessToken, `customers/${cleanId}/campaigns:mutate`, "POST", {
          operations: [{ update: { resourceName: `customers/${cleanId}/campaigns/${campaignId}`, status: "ENABLED" }, updateMask: "status" }]
        });
        return { content: [{ type: "text" as const, text: `Campaign ${campaignId} enabled successfully.` }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "google_update_budget",
    "Update the daily budget for a Google Ads campaign budget",
    {
      customerId: z.string().describe("Google Ads customer ID"),
      budgetId: z.string().describe("Campaign budget resource ID"),
      dailyBudgetUsd: z.number().describe("New daily budget in USD"),
    },
    async ({ customerId, budgetId, dailyBudgetUsd }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const cleanId = customerId.replace(/-/g, "");
        const micros = Math.round(dailyBudgetUsd * 1_000_000);
        await callGoogleApi(account.accessToken, `customers/${cleanId}/campaignBudgets:mutate`, "POST", {
          operations: [{ update: { resourceName: `customers/${cleanId}/campaignBudgets/${budgetId}`, amountMicros: micros }, updateMask: "amount_micros" }]
        });
        return { content: [{ type: "text" as const, text: `Budget updated to $${dailyBudgetUsd}/day.` }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "google_get_performance",
    "Get performance metrics for Google Ads campaigns over a date range",
    {
      customerId: z.string().describe("Google Ads customer ID"),
      startDate: z.string().describe("Start date YYYY-MM-DD"),
      endDate: z.string().describe("End date YYYY-MM-DD"),
    },
    async ({ customerId, startDate, endDate }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const cleanId = customerId.replace(/-/g, "");
        const query = `SELECT campaign.name, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions, metrics.ctr, metrics.average_cpc FROM campaign WHERE segments.date BETWEEN '${startDate}' AND '${endDate}' ORDER BY metrics.cost_micros DESC`;
        const data = await callGoogleApi(account.accessToken, `customers/${cleanId}/googleAds:searchStream`, "POST", { query }) as any[];
        const results = (data[0]?.results ?? []).map((r: any) => ({
          campaign: r.campaign.name,
          impressions: r.metrics.impressions,
          clicks: r.metrics.clicks,
          spendUsd: ((r.metrics.costMicros ?? 0) / 1_000_000).toFixed(2),
          conversions: r.metrics.conversions,
          ctr: (r.metrics.ctr * 100).toFixed(2) + "%",
          avgCpcUsd: ((r.metrics.averageCpc ?? 0) / 1_000_000).toFixed(2),
        }));
        return { content: [{ type: "text" as const, text: JSON.stringify(results, null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "google_list_keywords",
    "List keywords for a Google Ads ad group with performance metrics",
    {
      customerId: z.string().describe("Google Ads customer ID"),
      adGroupId: z.string().describe("Ad group ID"),
    },
    async ({ customerId, adGroupId }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const cleanId = customerId.replace(/-/g, "");
        const query = `SELECT ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, ad_group_criterion.status, ad_group_criterion.cpc_bid_micros, metrics.impressions, metrics.clicks, metrics.cost_micros FROM ad_group_criterion WHERE ad_group.id = ${adGroupId} AND ad_group_criterion.type = 'KEYWORD'`;
        const data = await callGoogleApi(account.accessToken, `customers/${cleanId}/googleAds:searchStream`, "POST", { query }) as any[];
        const keywords = (data[0]?.results ?? []).map((r: any) => ({
          keyword: r.adGroupCriterion.keyword.text,
          matchType: r.adGroupCriterion.keyword.matchType,
          status: r.adGroupCriterion.status,
          bidUsd: ((r.adGroupCriterion.cpcBidMicros ?? 0) / 1_000_000).toFixed(2),
          impressions: r.metrics?.impressions ?? 0,
          clicks: r.metrics?.clicks ?? 0,
          spendUsd: ((r.metrics?.costMicros ?? 0) / 1_000_000).toFixed(2),
        }));
        return { content: [{ type: "text" as const, text: JSON.stringify(keywords, null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );
}
