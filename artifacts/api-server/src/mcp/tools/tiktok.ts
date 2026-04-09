import { withRetry, formatApiError } from "../../utils/retry.js";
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
  return withRetry(async () => {
    const res = await fetch(`https://business-api.tiktok.com/open_api/v1.3/${path}`, {
      method,
      headers: { "Access-Token": accessToken, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) throw new Error(`TikTok API error ${res.status}: ${await res.text()}`);
    const data = await res.json() as any;
    if (data.code !== 0) throw new Error(`TikTok API: ${data.message}`);
    return data.data;
  }, { maxAttempts: 3, initialDelayMs: 1000 });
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
        return { content: [{ type: "text" as const, text: formatApiError("TikTok Ads", e) }], isError: true };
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
        return { content: [{ type: "text" as const, text: formatApiError("TikTok Ads", e) }], isError: true };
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
        return { content: [{ type: "text" as const, text: formatApiError("TikTok Ads", e) }], isError: true };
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
        return { content: [{ type: "text" as const, text: formatApiError("TikTok Ads", e) }], isError: true };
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
        return { content: [{ type: "text" as const, text: formatApiError("TikTok Ads", e) }], isError: true };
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
        return { content: [{ type: "text" as const, text: formatApiError("TikTok Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "tiktok_create_campaign",
    "Creates a new TikTok Ads campaign. Returns campaign_id to use in tiktok_create_ad_group.",
    {
      advertiserId: z.string().describe("TikTok advertiser ID"),
      campaignName: z.string().describe("Campaign name"),
      objectiveType: z.enum(["TRAFFIC", "CONVERSIONS", "LEAD_GENERATION", "REACH", "VIDEO_VIEWS", "APP_INSTALL"]),
      budgetMode: z.enum(["BUDGET_MODE_DAY", "BUDGET_MODE_TOTAL"]).default("BUDGET_MODE_DAY"),
      budget: z.number().describe("Budget amount in USD"),
      status: z.enum(["ENABLE", "DISABLE"]).default("DISABLE"),
    },
    async ({ advertiserId, campaignName, objectiveType, budgetMode, budget, status }) => {
      const account = await getTikTokAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const data = await callTikTokApi(account.accessToken, "campaign/create/", "POST", {
          advertiser_id: advertiserId,
          campaign_name: campaignName,
          objective_type: objectiveType,
          budget_mode: budgetMode,
          budget,
          operation_status: status,
        });
        return { content: [{ type: "text" as const, text: JSON.stringify({ campaign_id: data.campaign_id, message: `TikTok campaign "${campaignName}" created. Use tiktok_create_ad_group next.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("TikTok Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "tiktok_create_ad_group",
    "Creates a TikTok ad group with targeting. Returns ad_group_id to use in tiktok_create_ad.",
    {
      advertiserId: z.string().describe("TikTok advertiser ID"),
      campaignId: z.string().describe("Campaign ID"),
      adGroupName: z.string().describe("Ad group name"),
      placementType: z.enum(["PLACEMENT_TYPE_AUTOMATIC", "PLACEMENT_TYPE_NORMAL"]).default("PLACEMENT_TYPE_AUTOMATIC"),
      locationIds: z.array(z.string()).optional().describe("Location IDs — use tiktok_search_location to find IDs"),
      age: z.array(z.enum(["AGE_13_17", "AGE_18_24", "AGE_25_34", "AGE_35_44", "AGE_45_54", "AGE_55_100"])).optional(),
      gender: z.enum(["GENDER_UNLIMITED", "GENDER_MALE", "GENDER_FEMALE"]).default("GENDER_UNLIMITED"),
      budget: z.number().describe("Ad group budget in USD"),
      budgetMode: z.enum(["BUDGET_MODE_DAY", "BUDGET_MODE_TOTAL"]).default("BUDGET_MODE_DAY"),
      bidType: z.enum(["BID_TYPE_NO_BID", "BID_TYPE_CUSTOM_BID"]).default("BID_TYPE_NO_BID"),
      bidPrice: z.number().optional().describe("Bid price if bidType = BID_TYPE_CUSTOM_BID"),
      optimizationGoal: z.enum(["CLICK", "REACH", "SHOW", "CONVERT"]).default("CLICK"),
    },
    async ({ advertiserId, campaignId, adGroupName, placementType, locationIds, age, gender, budget, budgetMode, bidType, bidPrice, optimizationGoal }) => {
      const account = await getTikTokAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const body: Record<string, any> = {
          advertiser_id: advertiserId,
          campaign_id: campaignId,
          adgroup_name: adGroupName,
          placement_type: placementType,
          budget,
          budget_mode: budgetMode,
          bid_type: bidType,
          optimization_goal: optimizationGoal,
          operation_status: "DISABLE",
          targeting: {
            gender,
            ...(age?.length ? { age } : {}),
            ...(locationIds?.length ? { location_ids: locationIds } : {}),
          }
        };
        if (bidPrice) body.bid = bidPrice;
        const data = await callTikTokApi(account.accessToken, "adgroup/create/", "POST", body);
        return { content: [{ type: "text" as const, text: JSON.stringify({ ad_group_id: data.adgroup_id, message: `Ad group "${adGroupName}" created. Use tiktok_create_ad next.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("TikTok Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "tiktok_create_ad",
    "Creates a TikTok video ad in an ad group. Returns ad_id. Requires a video uploaded via tiktok_upload_asset.",
    {
      advertiserId: z.string().describe("TikTok advertiser ID"),
      adGroupId: z.string().describe("Ad group ID"),
      adName: z.string().describe("Ad name"),
      videoId: z.string().describe("Video ID from tiktok_upload_asset"),
      thumbnailId: z.string().optional().describe("Thumbnail/cover image ID"),
      adText: z.string().max(100).describe("Ad caption text (max 100 chars)"),
      callToAction: z.enum(["LEARN_MORE", "SIGN_UP", "CONTACT_US", "DOWNLOAD_NOW", "BOOK_NOW", "SHOP_NOW"]).default("LEARN_MORE"),
      landingPageUrl: z.string().describe("Click destination URL"),
      identityId: z.string().optional().describe("TikTok account identity ID for the ad"),
    },
    async ({ advertiserId, adGroupId, adName, videoId, thumbnailId, adText, callToAction, landingPageUrl, identityId }) => {
      const account = await getTikTokAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const body: Record<string, any> = {
          advertiser_id: advertiserId,
          adgroup_id: adGroupId,
          ad_name: adName,
          ad_format: "SINGLE_VIDEO",
          video_id: videoId,
          ad_text: adText,
          call_to_action: callToAction,
          landing_page_url: landingPageUrl,
          operation_status: "DISABLE",
        };
        if (thumbnailId) body.image_ids = [thumbnailId];
        if (identityId) body.identity_id = identityId;
        const data = await callTikTokApi(account.accessToken, "ad/create/", "POST", body);
        return { content: [{ type: "text" as const, text: JSON.stringify({ ad_id: data.ad_id, message: `TikTok ad "${adName}" created. Enable the ad group and campaign when ready to go live.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("TikTok Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "tiktok_upload_asset",
    "Upload a video or image to TikTok Ads. Returns video_id and thumbnail_id. TikTok requires video to be 9:16 ratio, 5–60 seconds, under 500MB.",
    {
      advertiserId: z.string().describe("TikTok advertiser ID"),
      assetUrl: z.string().describe("Public URL of the video (MP4) or image (JPG/PNG)"),
      type: z.enum(["VIDEO", "IMAGE"]),
      name: z.string().describe("Asset name"),
    },
    async ({ advertiserId, assetUrl, type, name }) => {
      const account = await getTikTokAccount(auth.userId);
      if (!account) return noAccount();
      try {
        if (type === "VIDEO") {
          const data = await callTikTokApi(account.accessToken, "file/video/ad/upload/", "POST", {
            advertiser_id: advertiserId,
            video_url: assetUrl,
            video_name: name,
          });
          return { content: [{ type: "text" as const, text: JSON.stringify({ video_id: data.video_id, cover_url: data.video_cover_url, duration: data.duration, message: `Video "${name}" uploaded. Use video_id in tiktok_create_ad.` }) }] };
        } else {
          const data = await callTikTokApi(account.accessToken, "file/image/ad/upload/", "POST", {
            advertiser_id: advertiserId,
            image_url: assetUrl,
            image_name: name,
          });
          return { content: [{ type: "text" as const, text: JSON.stringify({ image_id: data.image_id, image_url: data.image_url, message: `Image "${name}" uploaded. Use image_id in tiktok_create_ad.` }) }] };
        }
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("TikTok Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "tiktok_search_location",
    "Search TikTok location targeting IDs by country or region name. Use this before creating ad groups to translate 'India' into the correct TikTok location_id.",
    {
      keyword: z.string().describe("Location name to search e.g. 'India', 'Mumbai', 'United States'"),
      advertiserId: z.string().describe("TikTok advertiser ID"),
    },
    async ({ keyword, advertiserId }) => {
      const account = await getTikTokAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const qs = new URLSearchParams({ advertiser_id: advertiserId, keyword });
        const data = await callTikTokApi(account.accessToken, `tool/region/?${qs.toString()}`);
        const results = (data.regions ?? data.list ?? []).filter((r: any) =>
          r.local_name?.toLowerCase().includes(keyword.toLowerCase()) ||
          r.name?.toLowerCase().includes(keyword.toLowerCase())
        ).slice(0, 20).map((r: any) => ({
          location_id: r.region_code ?? r.id,
          name: r.local_name ?? r.name,
          type: r.level ?? "COUNTRY",
        }));
        return { content: [{ type: "text" as const, text: JSON.stringify(results, null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("TikTok Ads", e) }], isError: true };
      }
    }
  );
}
