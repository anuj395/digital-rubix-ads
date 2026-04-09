import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { db } from "@workspace/db";
import { connectedAccounts } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import type { AuthContext } from "../server.js";

async function getMetaAccount(userId: string) {
  const [account] = await db.select().from(connectedAccounts)
    .where(and(eq(connectedAccounts.userId, userId), eq(connectedAccounts.platform, "meta_ads")))
    .limit(1);
  return account ?? null;
}

async function callMetaApi(accessToken: string, path: string, params?: Record<string, string>) {
  const url = new URL(`https://graph.facebook.com/v21.0/${path}`);
  url.searchParams.set("access_token", accessToken);
  if (params) Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
  const res = await fetch(url.toString());
  if (!res.ok) throw new Error(`Meta API error ${res.status}: ${await res.text()}`);
  return res.json() as Promise<any>;
}

function noAccount() {
  return { content: [{ type: "text" as const, text: "No Meta Ads account connected. Visit your Digital Rubix dashboard to connect Meta Ads." }], isError: true };
}

export function registerMetaAdsTools(server: McpServer, auth: AuthContext) {
  server.tool(
    "meta_list_campaigns",
    "List all Meta (Facebook/Instagram) Ads campaigns with performance data",
    {
      accountId: z.string().describe("Meta Ads account ID (act_XXXXXXXXX format)"),
      status: z.enum(["ACTIVE", "PAUSED", "ARCHIVED"]).optional(),
    },
    async ({ accountId, status }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const fields = "id,name,status,objective,daily_budget,lifetime_budget,insights{impressions,clicks,spend,cpc,ctr}";
        const params: Record<string, string> = { fields };
        if (status) params.effective_status = JSON.stringify([status]);
        const data = await callMetaApi(account.accessToken, `${accountId}/campaigns`, params);
        return { content: [{ type: "text" as const, text: JSON.stringify(data.data ?? [], null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "meta_get_insights",
    "Get performance insights for a Meta Ads account or campaign",
    {
      objectId: z.string().describe("Account ID (act_XXX) or campaign ID"),
      datePreset: z.enum(["today", "yesterday", "last_7d", "last_14d", "last_30d", "this_month", "last_month"]).optional(),
      startDate: z.string().optional().describe("Custom start date YYYY-MM-DD"),
      endDate: z.string().optional().describe("Custom end date YYYY-MM-DD"),
    },
    async ({ objectId, datePreset, startDate, endDate }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const params: Record<string, string> = {
          fields: "campaign_name,impressions,clicks,spend,cpc,ctr,cpm,reach,actions",
          level: "campaign",
        };
        if (datePreset) params.date_preset = datePreset;
        else if (startDate && endDate) params.time_range = JSON.stringify({ since: startDate, until: endDate });
        else params.date_preset = "last_30d";
        const data = await callMetaApi(account.accessToken, `${objectId}/insights`, params);
        return { content: [{ type: "text" as const, text: JSON.stringify(data.data ?? [], null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "meta_pause_campaign",
    "Pause a Meta Ads campaign",
    {
      campaignId: z.string().describe("Meta campaign ID"),
    },
    async ({ campaignId }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const res = await fetch(`https://graph.facebook.com/v21.0/${campaignId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "PAUSED", access_token: account.accessToken }),
        });
        const data: any = await res.json();
        return { content: [{ type: "text" as const, text: data.success ? `Campaign ${campaignId} paused.` : JSON.stringify(data) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "meta_enable_campaign",
    "Enable (unpause) a Meta Ads campaign",
    {
      campaignId: z.string().describe("Meta campaign ID"),
    },
    async ({ campaignId }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const res = await fetch(`https://graph.facebook.com/v21.0/${campaignId}`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ status: "ACTIVE", access_token: account.accessToken }),
        });
        const data: any = await res.json();
        return { content: [{ type: "text" as const, text: data.success ? `Campaign ${campaignId} enabled.` : JSON.stringify(data) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "meta_create_campaign",
    "Create a new Meta Ads campaign",
    {
      accountId: z.string().describe("Meta Ads account ID (act_XXXXXXXXX)"),
      name: z.string().describe("Campaign name"),
      objective: z.enum(["OUTCOME_TRAFFIC", "OUTCOME_ENGAGEMENT", "OUTCOME_LEADS", "OUTCOME_SALES", "OUTCOME_APP_PROMOTION", "OUTCOME_AWARENESS"]),
      status: z.enum(["ACTIVE", "PAUSED"]).default("PAUSED"),
      dailyBudgetCents: z.number().optional().describe("Daily budget in cents (1000 = $10)"),
    },
    async ({ accountId, name, objective, status, dailyBudgetCents }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const body: Record<string, any> = { name, objective, status, access_token: account.accessToken, special_ad_categories: [] };
        if (dailyBudgetCents) body.daily_budget = dailyBudgetCents;
        const res = await fetch(`https://graph.facebook.com/v21.0/${accountId}/campaigns`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
        const data: any = await res.json();
        return { content: [{ type: "text" as const, text: data.id ? `Campaign created with ID: ${data.id}` : JSON.stringify(data) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "meta_list_ad_sets",
    "List ad sets for a Meta Ads campaign or account",
    {
      accountId: z.string().describe("Meta Ads account ID (act_XXXXXXXXX)"),
      campaignId: z.string().optional().describe("Filter by campaign ID"),
    },
    async ({ accountId, campaignId }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const endpoint = campaignId ? `${campaignId}/adsets` : `${accountId}/adsets`;
        const data = await callMetaApi(account.accessToken, endpoint, {
          fields: "id,name,status,daily_budget,targeting,insights{impressions,clicks,spend}"
        });
        return { content: [{ type: "text" as const, text: JSON.stringify(data.data ?? [], null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );
}
