import { withRetry, formatApiError } from "../../utils/retry.js";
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

/**
 * Finds the login-customer-id (MCC manager account ID) for a given customer ID.
 * When accessing a client account managed by an MCC, the Google Ads API requires
 * the login-customer-id header set to the MCC ID, not the client account ID.
 */
function resolveLoginCustomerId(metadata: any, customerId: string): string | undefined {
  const accounts: any[] = metadata?.customerAccounts ?? [];
  const flatten = (list: any[]): any[] =>
    list.flatMap((a) => (a.children?.length ? [a, ...flatten(a.children)] : [a]));
  const all = flatten(accounts);
  const target = all.find((a) => a.id === customerId);
  if (!target) return undefined;
  // If the target itself is a manager, use it as login-customer-id
  if (target.isManager) return customerId;
  // If it has a parent MCC, use the top-level manager
  if (target.parentId) {
    // Walk up to find the root manager
    const parent = all.find((a) => a.id === target.parentId);
    return parent?.isManager ? parent.id : target.parentId;
  }
  return undefined;
}

async function callGoogleApi(
  accessToken: string,
  path: string,
  method = "GET",
  body?: object,
  loginCustomerId?: string,
) {
  return withRetry(async () => {
    const headers: Record<string, string> = {
      Authorization: `Bearer ${accessToken}`,
      "Content-Type": "application/json",
      "developer-token": process.env.GOOGLE_ADS_DEVELOPER_TOKEN ?? "",
    };
    if (loginCustomerId) {
      headers["login-customer-id"] = loginCustomerId;
    }
    const res = await fetch(`https://googleads.googleapis.com/v20/${path}`, {
      method,
      headers,
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const rawText = await res.text();
      let detail = rawText;
      try {
        const parsed = JSON.parse(rawText);
        const errors = parsed?.error?.details?.[0]?.errors ?? parsed?.error?.details ?? [];
        if (errors.length > 0) {
          const codes = errors.map((e: any) => {
            const errorCode = e.errorCode ? JSON.stringify(e.errorCode) : "";
            const msg = e.message ?? "";
            return `${errorCode}${msg ? ": " + msg : ""}`;
          }).join("; ");
          detail = `${parsed?.error?.message ?? ""} [${codes}]`;
        } else if (parsed?.error?.message) {
          detail = parsed.error.message;
        }
      } catch (_) {}
      throw new Error(`Google Ads API error ${res.status}: ${detail}`);
    }
    return res.json() as Promise<unknown>;
  }, { maxAttempts: 3, initialDelayMs: 1000 });
}

function noAccount() {
  return { content: [{ type: "text" as const, text: "No Google Ads account connected. Visit your Digital Rubix dashboard to connect Google Ads." }], isError: true };
}

export function registerGoogleAdsTools(server: McpServer, auth: AuthContext) {
  server.tool(
    "google_list_accounts",
    "List all Google Ads accounts (MCC and client accounts) connected to this user, and show which one is currently active. Use this when the user wants to see their accounts or switch between them.",
    {},
    async () => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      const meta = (account.metadata as any) ?? {};
      const accounts: any[] = meta.customerAccounts ?? [];
      const primaryId = account.googleCustomerId;

      const flatten = (list: any[]): any[] => list.flatMap(a =>
        a.isManager
          ? [{ ...a, children: undefined }, ...(a.children ?? []).map((c: any) => ({ ...c, parentName: a.name }))]
          : [a]
      );
      const flat = flatten(accounts);

      const lines = flat.map((a: any) => {
        const active = a.id === primaryId ? " ← ACTIVE (Claude uses this)" : "";
        const type = a.isManager ? "[MCC]" : "[Client]";
        const parent = a.parentName ? ` (under ${a.parentName})` : "";
        return `${type} ${a.name} | ID: ${a.id}${parent}${active}`;
      });

      return {
        content: [{
          type: "text" as const,
          text: accounts.length === 0
            ? "No accounts loaded. Ask the user to click Refresh on the Connections page first."
            : `Google Ads Accounts:\n\n${lines.join("\n")}\n\nCurrently active: ${primaryId ?? "none selected"}\nTo switch, use the google_switch_account tool with the client account ID.`,
        }],
      };
    }
  );

  server.tool(
    "google_switch_account",
    "Switch the active Google Ads account that Claude uses for all operations. Only client accounts (not MCC manager accounts) can be selected. After switching, all subsequent Google Ads operations will use the new account.",
    {
      customerId: z.string().describe("The Google Ads customer/account ID to switch to (digits only or formatted like 123-456-7890)"),
    },
    async ({ customerId }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();

      const activeId = customerId ?? account.googleCustomerId ?? "";
      const cleanId = activeId.replace(/-/g, "");
      if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
      const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);

      // Verify this account exists in the user's accessible accounts
      const meta = (account.metadata as any) ?? {};
      const allAccounts: any[] = meta.customerAccounts ?? [];
      const flatten = (list: any[]): any[] => list.flatMap(a =>
        a.isManager ? [a, ...(a.children ?? [])] : [a]
      );
      const flat = flatten(allAccounts);
      const found = flat.find((a: any) => a.id === cleanId);

      if (found?.isManager) {
        return {
          content: [{ type: "text" as const, text: `Cannot select MCC account "${found.name}" (${cleanId}) as active — MCCs are manager accounts and cannot run campaigns directly. Please select one of its client sub-accounts instead.` }],
          isError: true,
        };
      }

      await db.update(connectedAccounts)
        .set({ googleCustomerId: cleanId, updatedAt: new Date() })
        .where(and(eq(connectedAccounts.userId, auth.userId), eq(connectedAccounts.platform, "google_ads")));

      const name = found?.name ?? cleanId;
      return {
        content: [{ type: "text" as const, text: `Switched active Google Ads account to "${name}" (ID: ${cleanId}). All subsequent operations will now target this account.` }],
      };
    }
  );

  server.tool(
    "google_list_campaigns",
    "List all Google Ads campaigns for a customer account with performance metrics",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      status: z.enum(["ENABLED", "PAUSED", "REMOVED"]).optional().describe("Filter by status"),
    },
    async ({ customerId, status }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const whereClause = status ? `WHERE campaign.status = '${status}'` : "";
        const query = `SELECT campaign.id, campaign.name, campaign.status, campaign_budget.amount_micros, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions FROM campaign ${whereClause} ORDER BY metrics.cost_micros DESC LIMIT 50`;
        const data = await callGoogleApi(account.accessToken, `customers/${cleanId}/googleAds:searchStream`, "POST", { query }, loginCustomerId) as any[];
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
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_pause_campaign",
    "Pause a specific Google Ads campaign",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      campaignId: z.string().describe("Campaign ID to pause"),
    },
    async ({ customerId, campaignId }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        await callGoogleApi(account.accessToken, `customers/${cleanId}/campaigns:mutate`, "POST", {
          operations: [{ update: { resourceName: `customers/${cleanId}/campaigns/${campaignId}`, status: "PAUSED" }, updateMask: "status" }]
        }, loginCustomerId);
        return { content: [{ type: "text" as const, text: `Campaign ${campaignId} paused successfully.` }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_enable_campaign",
    "Enable (unpause) a specific Google Ads campaign",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      campaignId: z.string().describe("Campaign ID to enable"),
    },
    async ({ customerId, campaignId }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        await callGoogleApi(account.accessToken, `customers/${cleanId}/campaigns:mutate`, "POST", {
          operations: [{ update: { resourceName: `customers/${cleanId}/campaigns/${campaignId}`, status: "ENABLED" }, updateMask: "status" }]
        }, loginCustomerId);
        return { content: [{ type: "text" as const, text: `Campaign ${campaignId} enabled successfully.` }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_update_budget",
    "Update the daily budget for a Google Ads campaign budget",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      budgetId: z.string().describe("Campaign budget resource ID"),
      dailyBudgetUsd: z.number().describe("New daily budget in USD"),
    },
    async ({ customerId, budgetId, dailyBudgetUsd }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const micros = Math.round(dailyBudgetUsd * 1_000_000);
        await callGoogleApi(account.accessToken, `customers/${cleanId}/campaignBudgets:mutate`, "POST", {
          operations: [{ update: { resourceName: `customers/${cleanId}/campaignBudgets/${budgetId}`, amountMicros: micros }, updateMask: "amount_micros" }]
        }, loginCustomerId);
        return { content: [{ type: "text" as const, text: `Budget updated to $${dailyBudgetUsd}/day.` }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_get_performance",
    "Get performance metrics for Google Ads campaigns over a date range",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      startDate: z.string().describe("Start date YYYY-MM-DD"),
      endDate: z.string().describe("End date YYYY-MM-DD"),
    },
    async ({ customerId, startDate, endDate }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const query = `SELECT campaign.name, metrics.impressions, metrics.clicks, metrics.cost_micros, metrics.conversions, metrics.ctr, metrics.average_cpc FROM campaign WHERE segments.date BETWEEN '${startDate}' AND '${endDate}' ORDER BY metrics.cost_micros DESC`;
        const data = await callGoogleApi(account.accessToken, `customers/${cleanId}/googleAds:searchStream`, "POST", { query }, loginCustomerId) as any[];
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
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_list_keywords",
    "List keywords for a Google Ads ad group with performance metrics",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      adGroupId: z.string().describe("Ad group ID"),
    },
    async ({ customerId, adGroupId }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const query = `SELECT ad_group_criterion.keyword.text, ad_group_criterion.keyword.match_type, ad_group_criterion.status, ad_group_criterion.cpc_bid_micros, metrics.impressions, metrics.clicks, metrics.cost_micros FROM ad_group_criterion WHERE ad_group.id = ${adGroupId} AND ad_group_criterion.type = 'KEYWORD'`;
        const data = await callGoogleApi(account.accessToken, `customers/${cleanId}/googleAds:searchStream`, "POST", { query }, loginCustomerId) as any[];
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
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_create_search_campaign",
    "Creates a new Google Search campaign from scratch. Use this when the user wants to start running Google search ads for a product, service, or business. Requires account_id, campaign_name, daily_budget_micros, and bidding_strategy. Returns campaign_id to use in subsequent ad group and keyword creation.",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      campaignName: z.string().describe("Campaign name"),
      dailyBudgetMicros: z.number().describe("Daily budget in micros (e.g. 500000000 = $500)"),
      biddingStrategy: z.enum(["MAXIMIZE_CONVERSIONS", "TARGET_CPA", "MANUAL_CPC", "TARGET_ROAS", "MAXIMIZE_CLICKS"]).describe("Bidding strategy"),
      targetCpaMicros: z.number().optional().describe("Target CPA in micros — required if bidding_strategy = TARGET_CPA"),
      targetRoas: z.number().optional().describe("Target ROAS — required if bidding_strategy = TARGET_ROAS"),
      startDate: z.string().optional().describe("Start date YYYY-MM-DD — defaults to today"),
      endDate: z.string().optional().describe("End date YYYY-MM-DD — optional"),
    },
    async ({ customerId, campaignName, dailyBudgetMicros, biddingStrategy, targetCpaMicros, targetRoas, startDate, endDate }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const today = new Date().toISOString().slice(0, 10).replace(/-/g, "");
        const budgetOp = {
          create: {
            name: `${campaignName} Budget ${Date.now()}`,
            amountMicros: dailyBudgetMicros,
            deliveryMethod: "STANDARD",
          }
        };
        const budgetData = await callGoogleApi(account.accessToken, `customers/${cleanId}/campaignBudgets:mutate`, "POST", { operations: [budgetOp] }, loginCustomerId) as any;
        const budgetResourceName = budgetData.results?.[0]?.resourceName;

        const bidStrategy: Record<string, any> = {};
        if (biddingStrategy === "MAXIMIZE_CONVERSIONS") bidStrategy.maximizeConversions = {};
        else if (biddingStrategy === "MAXIMIZE_CLICKS") bidStrategy.targetSpend = {};
        else if (biddingStrategy === "MANUAL_CPC") bidStrategy.manualCpc = { enhancedCpcEnabled: false };
        else if (biddingStrategy === "TARGET_CPA") bidStrategy.targetCpa = { targetCpaMicros };
        else if (biddingStrategy === "TARGET_ROAS") bidStrategy.targetRoas = { targetRoas };

        const campaignOp = {
          create: {
            name: campaignName,
            advertisingChannelType: "SEARCH",
            status: "PAUSED",
            campaignBudget: budgetResourceName,
            networkSettings: { targetGoogleSearch: true, targetSearchNetwork: true, targetContentNetwork: false },
            startDate: (startDate ?? new Date().toISOString().slice(0, 10)).replace(/-/g, ""),
            ...(endDate ? { endDate: endDate.replace(/-/g, "") } : {}),
            ...bidStrategy,
          }
        };
        const campaignData = await callGoogleApi(account.accessToken, `customers/${cleanId}/campaigns:mutate`, "POST", { operations: [campaignOp] }, loginCustomerId) as any;
        const campaignResourceName = campaignData.results?.[0]?.resourceName;
        const campaignId = campaignResourceName?.split("/").pop();
        return { content: [{ type: "text" as const, text: JSON.stringify({ campaign_id: campaignId, resource_name: campaignResourceName, budget_resource_name: budgetResourceName, status: "PAUSED", message: `Search campaign "${campaignName}" created. Use google_create_ad_group next.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_create_display_campaign",
    "Creates a new Google Display Network campaign. Use for brand awareness or retargeting with image/banner ads. Returns campaign_id.",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      campaignName: z.string().describe("Campaign name"),
      dailyBudgetMicros: z.number().describe("Daily budget in micros"),
      biddingStrategy: z.enum(["MAXIMIZE_CONVERSIONS", "TARGET_CPA", "MANUAL_CPM", "MAXIMIZE_CLICKS"]).describe("Bidding strategy"),
      targetCpaMicros: z.number().optional().describe("Target CPA in micros — required if biddingStrategy = TARGET_CPA"),
    },
    async ({ customerId, campaignName, dailyBudgetMicros, biddingStrategy, targetCpaMicros }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const budgetData = await callGoogleApi(account.accessToken, `customers/${cleanId}/campaignBudgets:mutate`, "POST", {
          operations: [{ create: { name: `${campaignName} Budget ${Date.now()}`, amountMicros: dailyBudgetMicros, deliveryMethod: "STANDARD" } }]
        }, loginCustomerId) as any;
        const budgetResourceName = budgetData.results?.[0]?.resourceName;
        const bidStrategy: Record<string, any> = {};
        if (biddingStrategy === "MAXIMIZE_CONVERSIONS") bidStrategy.maximizeConversions = {};
        else if (biddingStrategy === "MAXIMIZE_CLICKS") bidStrategy.targetSpend = {};
        else if (biddingStrategy === "TARGET_CPA") bidStrategy.targetCpa = { targetCpaMicros };
        else bidStrategy.manualCpm = {};
        const campaignData = await callGoogleApi(account.accessToken, `customers/${cleanId}/campaigns:mutate`, "POST", {
          operations: [{ create: { name: campaignName, advertisingChannelType: "DISPLAY", status: "PAUSED", campaignBudget: budgetResourceName, startDate: new Date().toISOString().slice(0, 10).replace(/-/g, ""), ...bidStrategy } }]
        }, loginCustomerId) as any;
        const campaignId = campaignData.results?.[0]?.resourceName?.split("/").pop();
        return { content: [{ type: "text" as const, text: JSON.stringify({ campaign_id: campaignId, message: `Display campaign "${campaignName}" created successfully.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_create_pmax_campaign",
    "Create a Performance Max campaign with an asset group. PMax serves ads across all Google channels. Requires at least 3 image assets, 1 logo, 3 headlines, and 2 descriptions.",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      campaignName: z.string().describe("Campaign name"),
      dailyBudgetMicros: z.number().describe("Daily budget in micros"),
      targetCpaMicros: z.number().optional().describe("Optional target CPA in micros"),
      finalUrl: z.string().describe("Landing page URL"),
      headlines: z.array(z.string()).describe("3–5 headlines (max 30 chars each)"),
      descriptions: z.array(z.string()).describe("2–5 descriptions (max 90 chars each)"),
      imageAssetNames: z.array(z.string()).optional().describe("Asset resource names from google_upload_asset"),
      businessName: z.string().describe("Business name for the asset group"),
    },
    async ({ customerId, campaignName, dailyBudgetMicros, targetCpaMicros, finalUrl, headlines, descriptions, imageAssetNames, businessName }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const budgetData = await callGoogleApi(account.accessToken, `customers/${cleanId}/campaignBudgets:mutate`, "POST", {
          operations: [{ create: { name: `${campaignName} Budget ${Date.now()}`, amountMicros: dailyBudgetMicros, deliveryMethod: "STANDARD" } }]
        }, loginCustomerId) as any;
        const budgetRN = budgetData.results?.[0]?.resourceName;
        const bidStrategy: Record<string, any> = targetCpaMicros ? { targetCpa: { targetCpaMicros } } : { maximizeConversionValue: {} };
        const campaignData = await callGoogleApi(account.accessToken, `customers/${cleanId}/campaigns:mutate`, "POST", {
          operations: [{ create: { name: campaignName, advertisingChannelType: "PERFORMANCE_MAX", status: "PAUSED", campaignBudget: budgetRN, startDate: new Date().toISOString().slice(0, 10).replace(/-/g, ""), ...bidStrategy } }]
        }) as any;
        const campaignRN = campaignData.results?.[0]?.resourceName;
        const campaignId = campaignRN?.split("/").pop();
        const assetGroup = {
          create: {
            name: `${campaignName} Asset Group`,
            campaign: campaignRN,
            finalUrls: [finalUrl],
            status: "ENABLED",
            headlines: headlines.slice(0, 5).map((text: string) => ({ text })),
            descriptions: descriptions.slice(0, 5).map((text: string) => ({ text })),
            businessName,
          }
        };
        const assetGroupData = await callGoogleApi(account.accessToken, `customers/${cleanId}/assetGroups:mutate`, "POST", { operations: [assetGroup] }, loginCustomerId) as any;
        const assetGroupId = assetGroupData.results?.[0]?.resourceName?.split("/").pop();
        return { content: [{ type: "text" as const, text: JSON.stringify({ campaign_id: campaignId, asset_group_id: assetGroupId, message: `Performance Max campaign "${campaignName}" created. The campaign will start serving once approved.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_create_ad_group",
    "Create an ad group inside an existing Google Ads campaign. Returns ad_group_id to use with google_create_rsa and google_add_keywords.",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      campaignId: z.string().describe("Campaign ID"),
      adGroupName: z.string().describe("Ad group name"),
      cpcBidMicros: z.number().describe("Default max CPC bid in micros (e.g. 1000000 = $1)"),
      adGroupType: z.enum(["SEARCH_STANDARD", "DISPLAY_STANDARD"]).default("SEARCH_STANDARD"),
    },
    async ({ customerId, campaignId, adGroupName, cpcBidMicros, adGroupType }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const data = await callGoogleApi(account.accessToken, `customers/${cleanId}/adGroups:mutate`, "POST", {
          operations: [{ create: { name: adGroupName, campaign: `customers/${cleanId}/campaigns/${campaignId}`, status: "ENABLED", type: adGroupType, cpcBidMicros } }]
        }, loginCustomerId) as any;
        const adGroupId = data.results?.[0]?.resourceName?.split("/").pop();
        return { content: [{ type: "text" as const, text: JSON.stringify({ ad_group_id: adGroupId, resource_name: data.results?.[0]?.resourceName, message: `Ad group "${adGroupName}" created. Use google_add_keywords and google_create_rsa next.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_create_rsa",
    "Creates a Responsive Search Ad inside an ad group. Use AFTER creating a campaign and ad group. Requires 3–15 headlines and 2–4 descriptions. Claude should auto-generate these from the user's landing page URL and business description.",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      adGroupId: z.string().describe("Ad group ID"),
      finalUrl: z.string().describe("Landing page URL"),
      headlines: z.array(z.string()).min(3).max(15).describe("Array of 3–15 headlines (max 30 chars each)"),
      descriptions: z.array(z.string()).min(2).max(4).describe("Array of 2–4 description strings (max 90 chars each)"),
      path1: z.string().optional().describe("Display URL path 1 — max 15 chars"),
      path2: z.string().optional().describe("Display URL path 2 — max 15 chars"),
    },
    async ({ customerId, adGroupId, finalUrl, headlines, descriptions, path1, path2 }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const ad: Record<string, any> = {
          adGroup: `customers/${cleanId}/adGroups/${adGroupId}`,
          status: "ENABLED",
          ad: {
            finalUrls: [finalUrl],
            responsiveSearchAd: {
              headlines: headlines.map((text: string) => ({ text: text.slice(0, 30) })),
              descriptions: descriptions.map((text: string) => ({ text: text.slice(0, 90) })),
              ...(path1 ? { path1: path1.slice(0, 15) } : {}),
              ...(path2 ? { path2: path2.slice(0, 15) } : {}),
            }
          }
        };
        const data = await callGoogleApi(account.accessToken, `customers/${cleanId}/adGroupAds:mutate`, "POST", { operations: [{ create: ad }] }, loginCustomerId) as any;
        const adId = data.results?.[0]?.resourceName?.split("/").pop();
        return { content: [{ type: "text" as const, text: JSON.stringify({ ad_id: adId, message: `Responsive Search Ad created in ad group ${adGroupId}.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_add_keywords",
    "Add keywords to a Google Ads ad group. Supports bulk add in a single call. Match type defaults to BROAD if not specified.",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      adGroupId: z.string().describe("Ad group ID"),
      keywords: z.array(z.object({
        text: z.string().describe("Keyword text"),
        matchType: z.enum(["BROAD", "PHRASE", "EXACT"]).default("BROAD"),
      })).describe("Array of keywords with match types"),
      cpcBidMicros: z.number().optional().describe("Optional keyword-level CPC bid in micros"),
    },
    async ({ customerId, adGroupId, keywords, cpcBidMicros }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const operations = keywords.map((kw: any) => ({
          create: {
            adGroup: `customers/${cleanId}/adGroups/${adGroupId}`,
            status: "ENABLED",
            keyword: { text: kw.text, matchType: kw.matchType ?? "BROAD" },
            ...(cpcBidMicros ? { cpcBidMicros } : {}),
          }
        }));
        const data = await callGoogleApi(account.accessToken, `customers/${cleanId}/adGroupCriteria:mutate`, "POST", { operations }, loginCustomerId) as any;
        const criterionIds = (data.results ?? []).map((r: any) => r.resourceName?.split("~").pop());
        return { content: [{ type: "text" as const, text: JSON.stringify({ criterion_ids: criterionIds, count: criterionIds.length, message: `${criterionIds.length} keyword(s) added to ad group ${adGroupId}.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_upload_asset",
    "Upload an image asset to a Google Ads account for use in Display or Performance Max campaigns. Downloads image from URL and uploads it as an asset.",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      imageUrl: z.string().describe("Public URL of the image to upload"),
      assetName: z.string().describe("Internal name for the asset"),
      type: z.enum(["IMAGE", "LOGO"]).default("IMAGE"),
    },
    async ({ customerId, imageUrl, assetName, type }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const imgRes = await fetch(imageUrl);
        if (!imgRes.ok) throw new Error(`Failed to download image: ${imgRes.status}`);
        const buffer = await imgRes.arrayBuffer();
        const base64 = Buffer.from(buffer).toString("base64");
        const mimeType = imgRes.headers.get("content-type") ?? "image/jpeg";
        const assetType = type === "LOGO" ? "LOGO" : "IMAGE";
        const data = await callGoogleApi(account.accessToken, `customers/${cleanId}/assets:mutate`, "POST", {
          operations: [{ create: { name: assetName, type: assetType, imageAsset: { data: base64, mimeType } } }]
        }, loginCustomerId) as any;
        const assetResourceName = data.results?.[0]?.resourceName;
        return { content: [{ type: "text" as const, text: JSON.stringify({ asset_resource_name: assetResourceName, message: `Image asset "${assetName}" uploaded. Use this resource name in google_create_pmax_campaign.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_create_audience",
    "Create a remarketing audience (user list) in Google Ads for retargeting website visitors.",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      audienceName: z.string().describe("Audience name"),
      description: z.string().optional().describe("Audience description"),
      membershipLifeSpan: z.number().default(30).describe("Days to keep users in the list (1–540)"),
    },
    async ({ customerId, audienceName, description, membershipLifeSpan }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const data = await callGoogleApi(account.accessToken, `customers/${cleanId}/userLists:mutate`, "POST", {
          operations: [{ create: { name: audienceName, description: description ?? "", membershipLifeSpan, ruleBasedUserList: { prepopulationStatus: "REQUESTED", flexibleRuleUserList: { inclusiveRuleOperator: "AND", inclusiveOperands: [] } } } }]
        }, loginCustomerId) as any;
        const audienceId = data.results?.[0]?.resourceName?.split("/").pop();
        return { content: [{ type: "text" as const, text: JSON.stringify({ audience_id: audienceId, resource_name: data.results?.[0]?.resourceName }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_set_location_targeting",
    "Add geo targets to a Google Ads campaign. Common IDs: India=2356, US=2840, UAE=2784, Dubai=9075362, UK=2826.",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      campaignId: z.string().describe("Campaign ID"),
      locations: z.array(z.number()).describe("Array of location criterion IDs (India=2356, US=2840, UAE=2784)"),
      type: z.enum(["LOCATION", "LOCATION_EXCLUSION"]).default("LOCATION"),
    },
    async ({ customerId, campaignId, locations, type }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const operations = locations.map((locId: number) => ({
          create: {
            campaign: `customers/${cleanId}/campaigns/${campaignId}`,
            ...(type === "LOCATION_EXCLUSION" ? { negative: true } : {}),
            location: { geoTargetConstant: `geoTargetConstants/${locId}` },
          }
        }));
        const data = await callGoogleApi(account.accessToken, `customers/${cleanId}/campaignCriteria:mutate`, "POST", { operations }, loginCustomerId) as any;
        const criterionIds = (data.results ?? []).map((r: any) => r.resourceName);
        return { content: [{ type: "text" as const, text: JSON.stringify({ criterion_ids: criterionIds, message: `${locations.length} location target(s) set on campaign ${campaignId}.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_set_device_bids",
    "Set device bid adjustments for a Google Ads campaign. Positive values increase bids, negative decrease them.",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      campaignId: z.string().describe("Campaign ID"),
      mobileBidModifier: z.number().optional().describe("Mobile bid modifier e.g. 0.3 = +30%, -0.5 = -50%"),
      tabletBidModifier: z.number().optional().describe("Tablet bid modifier"),
      desktopBidModifier: z.number().optional().describe("Desktop bid modifier"),
    },
    async ({ customerId, campaignId, mobileBidModifier, tabletBidModifier, desktopBidModifier }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const deviceMap: Record<string, number | undefined> = {
          MOBILE: mobileBidModifier,
          TABLET: tabletBidModifier,
          DESKTOP: desktopBidModifier,
        };
        const operations = Object.entries(deviceMap)
          .filter(([, v]) => v !== undefined)
          .map(([device, modifier]) => ({
            create: {
              campaign: `customers/${cleanId}/campaigns/${campaignId}`,
              device: { type: device },
              bidModifier: modifier,
            }
          }));
        if (operations.length === 0) return { content: [{ type: "text" as const, text: "No bid modifiers provided." }] };
        await callGoogleApi(account.accessToken, `customers/${cleanId}/campaignCriteria:mutate`, "POST", { operations }, loginCustomerId);
        return { content: [{ type: "text" as const, text: `Device bid adjustments applied to campaign ${campaignId}.` }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_keyword_suggestions",
    "Gets keyword ideas from Google Keyword Planner based on a topic or URL. Always use this BEFORE creating a Search campaign to help the user choose the right keywords. Returns search volume and competition data.",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      seedKeywords: z.array(z.string()).optional().describe("Starting keywords to generate ideas from"),
      seedUrl: z.string().optional().describe("Website URL to generate keyword ideas from"),
      languageId: z.number().default(1000).describe("Language ID: 1000=English, 1017=Hindi"),
      geoTargetIds: z.array(z.number()).optional().describe("Location IDs to scope volume data (India=2356)"),
    },
    async ({ customerId, seedKeywords, seedUrl, languageId, geoTargetIds }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const body: Record<string, any> = {
          language: `languageConstants/${languageId}`,
          geoTargetConstants: (geoTargetIds ?? [2356]).map((id: number) => `geoTargetConstants/${id}`),
          keywordSeed: seedKeywords?.length ? { keywords: seedKeywords } : undefined,
          urlSeed: seedUrl ? { url: seedUrl } : undefined,
          keywordPlanNetwork: "GOOGLE_SEARCH",
        };
        const data = await callGoogleApi(account.accessToken, `customers/${cleanId}:generateKeywordIdeas`, "POST", body, loginCustomerId) as any;
        const ideas = (data.results ?? []).slice(0, 30).map((r: any) => ({
          keyword: r.text,
          avgMonthlySearches: r.keywordIdeaMetrics?.avgMonthlySearches ?? 0,
          competition: r.keywordIdeaMetrics?.competition ?? "UNKNOWN",
          suggestedBidMicros: r.keywordIdeaMetrics?.averageCpcMicros ?? 0,
        }));
        return { content: [{ type: "text" as const, text: JSON.stringify(ideas, null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_list_ad_groups",
    "List all ad groups under a Google Ads campaign. Needed so Claude can reference existing ad groups without the user having to remember IDs.",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      campaignId: z.string().optional().describe("Campaign ID to filter by — lists all if omitted"),
    },
    async ({ customerId, campaignId }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const whereClause = campaignId ? ` WHERE campaign.id = ${campaignId}` : "";
        const query = `SELECT ad_group.id, ad_group.name, ad_group.status, ad_group.cpc_bid_micros, campaign.id, campaign.name FROM ad_group${whereClause} ORDER BY ad_group.name LIMIT 100`;
        const data = await callGoogleApi(account.accessToken, `customers/${cleanId}/googleAds:searchStream`, "POST", { query }, loginCustomerId) as any[];
        const adGroups = (data[0]?.results ?? []).map((r: any) => ({
          ad_group_id: r.adGroup.id,
          name: r.adGroup.name,
          status: r.adGroup.status,
          cpc_bid_usd: ((r.adGroup.cpcBidMicros ?? 0) / 1_000_000).toFixed(2),
          campaign_id: r.campaign?.id,
          campaign_name: r.campaign?.name,
        }));
        return { content: [{ type: "text" as const, text: JSON.stringify(adGroups, null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_update_campaign",
    "Update a Google Ads campaign's name, status, budget, or bid strategy. Only provided fields are changed.",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      campaignId: z.string().describe("Campaign ID"),
      name: z.string().optional().describe("New campaign name"),
      status: z.enum(["ENABLED", "PAUSED"]).optional(),
      dailyBudgetMicros: z.number().optional().describe("New daily budget in micros"),
    },
    async ({ customerId, campaignId, name, status, dailyBudgetMicros }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const updates: Record<string, any> = { resourceName: `customers/${cleanId}/campaigns/${campaignId}` };
        const masks: string[] = [];
        if (name) { updates.name = name; masks.push("name"); }
        if (status) { updates.status = status; masks.push("status"); }
        if (masks.length === 0 && !dailyBudgetMicros) return { content: [{ type: "text" as const, text: "No updates provided." }] };
        if (masks.length > 0) {
          await callGoogleApi(account.accessToken, `customers/${cleanId}/campaigns:mutate`, "POST", {
            operations: [{ update: updates, updateMask: masks.join(",") }]
          }, loginCustomerId);
        }
        if (dailyBudgetMicros) {
          const query = `SELECT campaign.campaign_budget FROM campaign WHERE campaign.id = ${campaignId}`;
          const budgetData = await callGoogleApi(account.accessToken, `customers/${cleanId}/googleAds:searchStream`, "POST", { query }, loginCustomerId) as any[];
          const budgetRN = budgetData[0]?.results?.[0]?.campaign?.campaignBudget;
          if (budgetRN) {
            await callGoogleApi(account.accessToken, `customers/${cleanId}/campaignBudgets:mutate`, "POST", {
              operations: [{ update: { resourceName: budgetRN, amountMicros: dailyBudgetMicros }, updateMask: "amount_micros" }]
            }, loginCustomerId);
          }
        }
        return { content: [{ type: "text" as const, text: `Campaign ${campaignId} updated successfully.` }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "google_duplicate_campaign",
    "Duplicate an existing Google Ads campaign — copies the campaign structure with a new name. Reuses asset references.",
    {
      customerId: z.string().optional().describe("Google Ads customer ID — defaults to your currently active account"),
      sourceCampaignId: z.string().describe("Campaign ID to copy from"),
      newName: z.string().describe("Name for the duplicated campaign"),
      newBudgetMicros: z.number().optional().describe("Optional budget override for the copy in micros"),
    },
    async ({ customerId, sourceCampaignId, newName, newBudgetMicros }) => {
      const account = await getGoogleAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const activeId = customerId ?? account.googleCustomerId ?? "";
        const cleanId = activeId.replace(/-/g, "");
        if (!cleanId) return { content: [{ type: "text" as const, text: "No customer ID provided and no active account set. Use google_switch_account first, or pass a customer ID explicitly." }], isError: true };
        const loginCustomerId = resolveLoginCustomerId((account.metadata as any) ?? {}, cleanId);
        const query = `SELECT campaign.id, campaign.name, campaign.status, campaign.advertising_channel_type, campaign.bidding_strategy_type, campaign_budget.amount_micros FROM campaign WHERE campaign.id = ${sourceCampaignId}`;
        const data = await callGoogleApi(account.accessToken, `customers/${cleanId}/googleAds:searchStream`, "POST", { query }, loginCustomerId) as any[];
        const source = data[0]?.results?.[0];
        if (!source) throw new Error("Source campaign not found");
        const budgetMicros = newBudgetMicros ?? source.campaignBudget?.amountMicros;
        const budgetData = await callGoogleApi(account.accessToken, `customers/${cleanId}/campaignBudgets:mutate`, "POST", {
          operations: [{ create: { name: `${newName} Budget ${Date.now()}`, amountMicros: budgetMicros, deliveryMethod: "STANDARD" } }]
        }, loginCustomerId) as any;
        const budgetRN = budgetData.results?.[0]?.resourceName;
        const biddingStrategyType: string = source.campaign?.biddingStrategyType ?? "";
        const bidStrategy: Record<string, any> = {};
        if (biddingStrategyType === "MAXIMIZE_CONVERSIONS") bidStrategy.maximizeConversions = {};
        else if (biddingStrategyType === "TARGET_CPA") bidStrategy.targetCpa = {};
        else if (biddingStrategyType === "TARGET_ROAS") bidStrategy.targetRoas = {};
        else if (biddingStrategyType === "MANUAL_CPC") bidStrategy.manualCpc = { enhancedCpcEnabled: false };
        else bidStrategy.targetSpend = {};
        const newCampaignData = await callGoogleApi(account.accessToken, `customers/${cleanId}/campaigns:mutate`, "POST", {
          operations: [{ create: { name: newName, advertisingChannelType: source.campaign.advertisingChannelType, status: "PAUSED", campaignBudget: budgetRN, startDate: new Date().toISOString().slice(0, 10).replace(/-/g, ""), ...bidStrategy } }]
        }, loginCustomerId) as any;
        const newCampaignId = newCampaignData.results?.[0]?.resourceName?.split("/").pop();
        return { content: [{ type: "text" as const, text: JSON.stringify({ new_campaign_id: newCampaignId, message: `Campaign duplicated as "${newName}" (ID: ${newCampaignId}). Campaign is PAUSED — enable when ready.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Google Ads", e) }], isError: true };
      }
    }
  );
}
