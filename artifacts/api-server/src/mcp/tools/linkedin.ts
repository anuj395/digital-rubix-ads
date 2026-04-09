import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import { db } from "@workspace/db";
import { connectedAccounts } from "@workspace/db";
import { and, eq } from "drizzle-orm";
import type { AuthContext } from "../server.js";

async function getLinkedInAccount(userId: string) {
  const [account] = await db.select().from(connectedAccounts)
    .where(and(eq(connectedAccounts.userId, userId), eq(connectedAccounts.platform, "linkedin_ads")))
    .limit(1);
  return account ?? null;
}

async function callLinkedInApi(accessToken: string, path: string, method = "GET", body?: object) {
  const res = await fetch(`https://api.linkedin.com/v2/${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "X-Restli-Protocol-Version": "2.0.0",
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) throw new Error(`LinkedIn API error ${res.status}: ${await res.text()}`);
  return res.json() as Promise<any>;
}

function noAccount() {
  return { content: [{ type: "text" as const, text: "No LinkedIn Ads account connected. Visit your Digital Rubix dashboard to connect LinkedIn Ads." }], isError: true };
}

export function registerLinkedInAdsTools(server: McpServer, auth: AuthContext) {
  server.tool(
    "linkedin_list_campaigns",
    "List all LinkedIn Ads campaigns for an account",
    {
      accountId: z.string().describe("LinkedIn Ads account ID (numeric)"),
      status: z.enum(["ACTIVE", "PAUSED", "ARCHIVED", "COMPLETED", "CANCELED"]).optional(),
    },
    async ({ accountId, status }) => {
      const account = await getLinkedInAccount(auth.userId);
      if (!account) return noAccount();
      try {
        let url = `adCampaigns?q=search&search.account.values[0]=urn:li:sponsoredAccount:${accountId}&count=50`;
        if (status) url += `&search.status.values[0]=${status}`;
        const data = await callLinkedInApi(account.accessToken, url);
        return { content: [{ type: "text" as const, text: JSON.stringify(data.elements ?? [], null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "linkedin_get_analytics",
    "Get performance analytics for LinkedIn Ads",
    {
      accountId: z.string().describe("LinkedIn Ads account ID"),
      startDate: z.string().describe("Start date YYYY-MM-DD"),
      endDate: z.string().describe("End date YYYY-MM-DD"),
      granularity: z.enum(["DAILY", "MONTHLY", "ALL"]).default("ALL"),
    },
    async ({ accountId, startDate, endDate, granularity }) => {
      const account = await getLinkedInAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const [sy, sm, sd] = startDate.split("-").map(Number);
        const [ey, em, ed] = endDate.split("-").map(Number);
        const url = `adAnalytics?q=analytics&pivot=CAMPAIGN&dateRange.start.year=${sy}&dateRange.start.month=${sm}&dateRange.start.day=${sd}&dateRange.end.year=${ey}&dateRange.end.month=${em}&dateRange.end.day=${ed}&timeGranularity=${granularity}&accounts[0]=urn:li:sponsoredAccount:${accountId}&fields=impressions,clicks,costInUsd,conversions,totalEngagements`;
        const data = await callLinkedInApi(account.accessToken, url);
        return { content: [{ type: "text" as const, text: JSON.stringify(data.elements ?? [], null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "linkedin_pause_campaign",
    "Pause a LinkedIn Ads campaign",
    {
      campaignId: z.string().describe("LinkedIn campaign ID"),
    },
    async ({ campaignId }) => {
      const account = await getLinkedInAccount(auth.userId);
      if (!account) return noAccount();
      try {
        await callLinkedInApi(account.accessToken, `adCampaigns/${campaignId}`, "POST", {
          patch: { $set: { status: "PAUSED" } }
        });
        return { content: [{ type: "text" as const, text: `Campaign ${campaignId} paused.` }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );

  server.tool(
    "linkedin_update_campaign",
    "Update a LinkedIn Ads campaign budget or name",
    {
      campaignId: z.string().describe("LinkedIn campaign ID"),
      name: z.string().optional(),
      dailyBudgetUsd: z.number().optional(),
      totalBudgetUsd: z.number().optional(),
    },
    async ({ campaignId, name, dailyBudgetUsd, totalBudgetUsd }) => {
      const account = await getLinkedInAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const updates: Record<string, any> = {};
        if (name) updates.name = name;
        if (dailyBudgetUsd) updates.dailyBudget = { amount: String(dailyBudgetUsd), currencyCode: "USD" };
        if (totalBudgetUsd) updates.totalBudget = { amount: String(totalBudgetUsd), currencyCode: "USD" };
        await callLinkedInApi(account.accessToken, `adCampaigns/${campaignId}`, "POST", { patch: { $set: updates } });
        return { content: [{ type: "text" as const, text: `Campaign ${campaignId} updated.` }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: `Error: ${e.message}` }], isError: true };
      }
    }
  );
}
