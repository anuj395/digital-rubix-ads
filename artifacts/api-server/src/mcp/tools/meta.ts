import { withRetry, formatApiError } from "../../utils/retry.js";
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
  return withRetry(async () => {
    const url = new URL(`https://graph.facebook.com/v21.0/${path}`);
    url.searchParams.set("access_token", accessToken);
    if (params) Object.entries(params).forEach(([k, v]) => url.searchParams.set(k, v));
    const res = await fetch(url.toString());
    if (!res.ok) throw new Error(`Meta API error ${res.status}: ${await res.text()}`);
    return res.json() as Promise<any>;
  }, { maxAttempts: 3, initialDelayMs: 1000 });
}

async function postMetaApi(accessToken: string, path: string, body: Record<string, any>) {
  return withRetry(async () => {
    const res = await fetch(`https://graph.facebook.com/v21.0/${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, access_token: accessToken }),
    });
    const data: any = await res.json();
    if (data.error) throw new Error(`Meta API error: ${data.error.message}`);
    return data;
  }, { maxAttempts: 3, initialDelayMs: 1000 });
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
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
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
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "meta_pause_campaign",
    "Pause a Meta Ads campaign",
    { campaignId: z.string().describe("Meta campaign ID") },
    async ({ campaignId }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const data = await postMetaApi(account.accessToken, campaignId, { status: "PAUSED" });
        return { content: [{ type: "text" as const, text: data.success ? `Campaign ${campaignId} paused.` : JSON.stringify(data) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "meta_enable_campaign",
    "Enable (unpause) a Meta Ads campaign",
    { campaignId: z.string().describe("Meta campaign ID") },
    async ({ campaignId }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const data = await postMetaApi(account.accessToken, campaignId, { status: "ACTIVE" });
        return { content: [{ type: "text" as const, text: data.success ? `Campaign ${campaignId} enabled.` : JSON.stringify(data) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "meta_create_campaign",
    "Create a new Meta Ads campaign. This is step 1 of the Meta campaign creation flow. Follow with meta_create_ad_set, meta_upload_asset, meta_create_ad_creative, then meta_create_ad.",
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
        const body: Record<string, any> = { name, objective, status, special_ad_categories: [] };
        if (dailyBudgetCents) body.daily_budget = dailyBudgetCents;
        const data = await postMetaApi(account.accessToken, `${accountId}/campaigns`, body);
        return { content: [{ type: "text" as const, text: data.id ? JSON.stringify({ campaign_id: data.id, message: `Campaign "${name}" created. Next: use meta_create_ad_set to define audience and budget.` }) : JSON.stringify(data) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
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
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "meta_create_ad_set",
    "Creates a Meta (Facebook/Instagram) ad set with audience targeting inside an existing campaign. Use this AFTER meta_create_campaign. This is where you define who sees the ads (age, location, interests) and how much to spend per day.",
    {
      campaignId: z.string().describe("Meta campaign ID"),
      name: z.string().describe("Ad set name"),
      dailyBudget: z.number().describe("Daily budget in account currency minor units (e.g. 1000 = INR 1000 or USD 10)"),
      optimizationGoal: z.enum(["LINK_CLICKS", "LEAD_GENERATION", "CONVERSIONS", "REACH", "VIDEO_VIEWS", "OFFSITE_CONVERSIONS"]),
      billingEvent: z.enum(["IMPRESSIONS", "LINK_CLICKS"]).default("IMPRESSIONS"),
      bidAmount: z.number().optional().describe("Manual bid in minor currency units"),
      startTime: z.string().optional().describe("ISO 8601 datetime — defaults to now"),
      endTime: z.string().optional().describe("ISO 8601 datetime — optional"),
      targeting: z.object({
        countries: z.array(z.string()).describe("Country codes e.g. ['IN','US']"),
        ageMin: z.number().default(18),
        ageMax: z.number().default(65),
        genders: z.array(z.number()).optional().describe("1=male, 2=female, omit for all"),
        interests: z.array(z.object({ id: z.string(), name: z.string() })).optional(),
      }).describe("Audience targeting"),
      pixelId: z.string().optional().describe("Meta Pixel ID — required for CONVERSIONS objective"),
      conversionEvent: z.string().optional().describe("e.g. LEAD, PURCHASE — required if objective = CONVERSIONS"),
    },
    async ({ campaignId, name, dailyBudget, optimizationGoal, billingEvent, bidAmount, startTime, endTime, targeting, pixelId, conversionEvent }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const targetingSpec: Record<string, any> = {
          geo_locations: { countries: targeting.countries },
          age_min: targeting.ageMin,
          age_max: targeting.ageMax,
        };
        if (targeting.genders?.length) targetingSpec.genders = targeting.genders;
        if (targeting.interests?.length) targetingSpec.flexible_spec = [{ interests: targeting.interests }];
        const body: Record<string, any> = {
          name,
          campaign_id: campaignId,
          daily_budget: dailyBudget,
          optimization_goal: optimizationGoal,
          billing_event: billingEvent,
          targeting: targetingSpec,
          status: "PAUSED",
        };
        if (bidAmount) body.bid_amount = bidAmount;
        if (startTime) body.start_time = startTime;
        if (endTime) body.end_time = endTime;
        if (pixelId && conversionEvent) {
          body.promoted_object = { pixel_id: pixelId, custom_event_type: conversionEvent };
        }
        const campaignData = await callMetaApi(account.accessToken, campaignId, { fields: "account_id" });
        const accountId = campaignData.account_id ? `act_${campaignData.account_id}` : null;
        if (!accountId) throw new Error("Could not determine account ID from campaign");
        const data = await postMetaApi(account.accessToken, `${accountId}/adsets`, body);
        return { content: [{ type: "text" as const, text: JSON.stringify({ ad_set_id: data.id, message: `Ad set "${name}" created. Next: use meta_create_ad_creative to build the visual.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "meta_create_ad_creative",
    "Builds the visual and copy for a Meta ad. Use this AFTER uploading assets with meta_upload_asset. This defines the image/video, headline, body text, and call-to-action button. Does NOT launch the ad — use meta_create_ad after this.",
    {
      accountId: z.string().describe("Meta ad account ID (act_XXXXXXX)"),
      name: z.string().describe("Creative name (internal)"),
      format: z.enum(["SINGLE_IMAGE", "SINGLE_VIDEO", "CAROUSEL"]),
      imageHash: z.string().optional().describe("Required for SINGLE_IMAGE — hash from meta_upload_asset"),
      videoId: z.string().optional().describe("Required for SINGLE_VIDEO — ID from meta_upload_asset"),
      headline: z.string().max(40).describe("Ad headline"),
      primaryText: z.string().max(600).describe("Main body text"),
      description: z.string().optional().describe("Link description below headline"),
      callToAction: z.enum(["LEARN_MORE", "SIGN_UP", "GET_QUOTE", "CONTACT_US", "DOWNLOAD"]),
      linkUrl: z.string().describe("Destination URL"),
      pageId: z.string().describe("Facebook Page ID to run the ad from"),
    },
    async ({ accountId, name, format, imageHash, videoId, headline, primaryText, description, callToAction, linkUrl, pageId }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const objectStorySpec: Record<string, any> = {
          page_id: pageId,
        };
        if (format === "SINGLE_IMAGE" && imageHash) {
          objectStorySpec.link_data = {
            image_hash: imageHash,
            link: linkUrl,
            message: primaryText,
            name: headline,
            description: description ?? "",
            call_to_action: { type: callToAction },
          };
        } else if (format === "SINGLE_VIDEO" && videoId) {
          objectStorySpec.video_data = {
            video_id: videoId,
            message: primaryText,
            title: headline,
            call_to_action: { type: callToAction, value: { link: linkUrl } },
          };
        }
        const data = await postMetaApi(account.accessToken, `${accountId}/adcreatives`, { name, object_story_spec: objectStorySpec });
        return { content: [{ type: "text" as const, text: JSON.stringify({ creative_id: data.id, message: `Creative "${name}" created. Next: use meta_create_ad to pair this with an ad set.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "meta_create_ad",
    "The final step in Meta campaign creation. Pairs an ad set (targeting + budget) with a creative (visuals + copy) to create a runnable ad. The ad enters Facebook review after creation.",
    {
      accountId: z.string().describe("Meta ad account ID"),
      adSetId: z.string().describe("Ad set ID"),
      creativeId: z.string().describe("Creative ID from meta_create_ad_creative"),
      name: z.string().describe("Ad name"),
      status: z.enum(["ACTIVE", "PAUSED"]).default("PAUSED"),
    },
    async ({ accountId, adSetId, creativeId, name, status }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const data = await postMetaApi(account.accessToken, `${accountId}/ads`, {
          name,
          adset_id: adSetId,
          creative: { creative_id: creativeId },
          status,
        });
        return { content: [{ type: "text" as const, text: JSON.stringify({ ad_id: data.id, message: `Ad "${name}" created and is now in Facebook review. Campaign ID will go live after approval (usually within 24 hours).` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "meta_upload_asset",
    "Upload an image or video to the Meta ad account asset library. Downloads the file from the provided URL and re-uploads to Meta. Returns image_hash for images or video_id for videos.",
    {
      accountId: z.string().describe("Meta ad account ID (act_XXXXXXX)"),
      assetUrl: z.string().describe("Public URL of image (JPG/PNG) or video (MP4)"),
      type: z.enum(["IMAGE", "VIDEO"]),
      name: z.string().describe("Internal name for the asset"),
    },
    async ({ accountId, assetUrl, type, name }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        if (type === "IMAGE") {
          const imgRes = await fetch(assetUrl);
          if (!imgRes.ok) throw new Error(`Failed to download image: ${imgRes.status}`);
          const buffer = await imgRes.arrayBuffer();
          const base64 = Buffer.from(buffer).toString("base64");
          const contentType = imgRes.headers.get("content-type") ?? "image/jpeg";
          const boundary = "----FormBoundary" + Math.random().toString(36).slice(2);
          const body = `--${boundary}\r\nContent-Disposition: form-data; name="access_token"\r\n\r\n${account.accessToken}\r\n--${boundary}\r\nContent-Disposition: form-data; name="bytes"; filename="${name}.jpg"\r\nContent-Type: ${contentType}\r\nContent-Transfer-Encoding: base64\r\n\r\n${base64}\r\n--${boundary}--`;
          const res = await fetch(`https://graph.facebook.com/v21.0/${accountId}/adimages`, {
            method: "POST",
            headers: { "Content-Type": `multipart/form-data; boundary=${boundary}` },
            body,
          });
          const data: any = await res.json();
          if (data.error) throw new Error(data.error.message);
          const images = data.images ?? {};
          const hash = Object.values(images)[0] as any;
          return { content: [{ type: "text" as const, text: JSON.stringify({ image_hash: hash?.hash, message: `Image "${name}" uploaded. Use this hash in meta_create_ad_creative.` }) }] };
        } else {
          const data = await postMetaApi(account.accessToken, `${accountId}/advideos`, {
            file_url: assetUrl,
            name,
          });
          return { content: [{ type: "text" as const, text: JSON.stringify({ video_id: data.id, message: `Video "${name}" upload initiated. Use this video_id in meta_create_ad_creative.` }) }] };
        }
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "meta_list_audiences",
    "List saved, custom, and lookalike audiences for a Meta ad account. Claude can reference these IDs when building ad sets.",
    {
      accountId: z.string().describe("Meta ad account ID (act_XXXXXXX)"),
      type: z.enum(["ALL", "CUSTOM", "LOOKALIKE", "SAVED"]).default("ALL"),
    },
    async ({ accountId, type }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const params: Record<string, string> = {
          fields: "id,name,subtype,approximate_count,delivery_status",
        };
        if (type !== "ALL") params.subtype = type;
        const data = await callMetaApi(account.accessToken, `${accountId}/customaudiences`, params);
        return { content: [{ type: "text" as const, text: JSON.stringify(data.data ?? [], null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "meta_create_custom_audience",
    "Create a website custom audience using a Meta Pixel. For a simple 'all website visitors in 30 days' audience, Claude should auto-generate the rule object.",
    {
      accountId: z.string().describe("Meta ad account ID"),
      name: z.string().describe("Audience name"),
      pixelId: z.string().describe("Meta Pixel ID"),
      retentionDays: z.number().min(1).max(180).default(30).describe("Lookback window in days (1–180)"),
      eventName: z.string().default("PageView").describe("Pixel event to include e.g. PageView, Lead, Purchase"),
    },
    async ({ accountId, name, pixelId, retentionDays, eventName }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const rule = {
          inclusions: {
            operator: "OR",
            rules: [{
              event_sources: [{ id: pixelId, type: "PIXEL" }],
              retention_seconds: retentionDays * 86400,
              filter: {
                operator: "AND",
                filters: [{ field: "event", operator: "I_CONTAINS", value: eventName }]
              }
            }]
          }
        };
        const data = await postMetaApi(account.accessToken, `${accountId}/customaudiences`, {
          name,
          subtype: "WEBSITE",
          retention_days: retentionDays,
          rule: JSON.stringify(rule),
          pixel_id: pixelId,
        });
        return { content: [{ type: "text" as const, text: JSON.stringify({ audience_id: data.id, message: `Custom audience "${name}" created. It will start populating within 24 hours.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "meta_update_ad_set",
    "Update an existing Meta ad set's budget, schedule, or targeting. Only fields provided are updated. Useful for scaling budgets, changing audiences, or toggling ad sets.",
    {
      adSetId: z.string().describe("Ad set ID"),
      dailyBudget: z.number().optional().describe("New daily budget in minor currency units"),
      status: z.enum(["ACTIVE", "PAUSED"]).optional(),
      startTime: z.string().optional().describe("New start time ISO 8601"),
      endTime: z.string().optional().describe("New end time ISO 8601"),
      bidAmount: z.number().optional().describe("New manual bid"),
    },
    async ({ adSetId, dailyBudget, status, startTime, endTime, bidAmount }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const updates: Record<string, any> = {};
        if (dailyBudget !== undefined) updates.daily_budget = dailyBudget;
        if (status) updates.status = status;
        if (startTime) updates.start_time = startTime;
        if (endTime) updates.end_time = endTime;
        if (bidAmount !== undefined) updates.bid_amount = bidAmount;
        if (Object.keys(updates).length === 0) return { content: [{ type: "text" as const, text: "No updates provided." }] };
        const data = await postMetaApi(account.accessToken, adSetId, updates);
        return { content: [{ type: "text" as const, text: JSON.stringify({ success: data.success, message: `Ad set ${adSetId} updated.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "meta_list_ads",
    "List all ads under a Meta ad account, ad set, or campaign. Claude needs this to give users a full picture of what is running before making changes.",
    {
      accountId: z.string().describe("Meta ad account ID"),
      adSetId: z.string().optional().describe("Filter by ad set ID"),
      campaignId: z.string().optional().describe("Filter by campaign ID"),
      statusFilter: z.enum(["ALL", "ACTIVE", "PAUSED"]).default("ALL"),
    },
    async ({ accountId, adSetId, campaignId, statusFilter }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const endpoint = adSetId ? `${adSetId}/ads` : campaignId ? `${campaignId}/ads` : `${accountId}/ads`;
        const params: Record<string, string> = { fields: "id,name,status,creative{id},adset_id,campaign_id,delivery_status" };
        if (statusFilter !== "ALL") params.effective_status = JSON.stringify([statusFilter]);
        const data = await callMetaApi(account.accessToken, endpoint, params);
        return { content: [{ type: "text" as const, text: JSON.stringify(data.data ?? [], null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "meta_duplicate",
    "Duplicate a Meta campaign, ad set, or ad. Preserves all settings. For campaigns, also duplicates all child ad sets and ads.",
    {
      objectType: z.enum(["CAMPAIGN", "AD_SET", "AD"]),
      objectId: z.string().describe("ID of the object to duplicate"),
      newName: z.string().describe("Name for the duplicate"),
      status: z.enum(["ACTIVE", "PAUSED"]).default("PAUSED"),
    },
    async ({ objectType, objectId, newName, status }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const endpoint = objectType === "CAMPAIGN" ? `${objectId}/copies`
          : objectType === "AD_SET" ? `${objectId}/copies`
          : `${objectId}/copies`;
        const data = await postMetaApi(account.accessToken, endpoint, {
          status_option: status === "PAUSED" ? "PAUSED" : "ACTIVE",
          rename_options: { rename_suffix: ` - Copy` },
        });
        const newId = data.copied_campaign_id ?? data.copied_adset_id ?? data.copied_ad_id;
        return { content: [{ type: "text" as const, text: JSON.stringify({ new_object_id: newId, message: `${objectType} duplicated successfully. New ID: ${newId}` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "meta_get_account_info",
    "Get Meta ad account details including timezone, currency, pixels, and Facebook Pages. Claude must call this first to know the currency (INR vs USD) before showing budget values to the user.",
    {
      accountId: z.string().describe("Meta ad account ID (act_XXXXXXX)"),
    },
    async ({ accountId }) => {
      const account = await getMetaAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const data = await callMetaApi(account.accessToken, accountId, {
          fields: "id,name,currency,timezone_name,account_status,funding_source_details"
        });
        const pixels = await callMetaApi(account.accessToken, `${accountId}/adspixels`, { fields: "id,name" });
        const pages = await callMetaApi(account.accessToken, "me/accounts", { fields: "id,name" });
        return { content: [{ type: "text" as const, text: JSON.stringify({ account_id: data.id, name: data.name, currency: data.currency, timezone: data.timezone_name, account_status: data.account_status, pixels: pixels.data ?? [], pages: pages.data ?? [], funding_source: data.funding_source_details }, null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("Meta Ads", e) }], isError: true };
      }
    }
  );
}
