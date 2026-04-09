import { withRetry, formatApiError } from "../../utils/retry.js";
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
  return withRetry(async () => {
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
  }, { maxAttempts: 3, initialDelayMs: 1000 });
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
        return { content: [{ type: "text" as const, text: formatApiError("LinkedIn Ads", e) }], isError: true };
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
        return { content: [{ type: "text" as const, text: formatApiError("LinkedIn Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "linkedin_pause_campaign",
    "Pause a LinkedIn Ads campaign",
    { campaignId: z.string().describe("LinkedIn campaign ID") },
    async ({ campaignId }) => {
      const account = await getLinkedInAccount(auth.userId);
      if (!account) return noAccount();
      try {
        await callLinkedInApi(account.accessToken, `adCampaigns/${campaignId}`, "POST", {
          patch: { $set: { status: "PAUSED" } }
        });
        return { content: [{ type: "text" as const, text: `Campaign ${campaignId} paused.` }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("LinkedIn Ads", e) }], isError: true };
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
        return { content: [{ type: "text" as const, text: formatApiError("LinkedIn Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "linkedin_create_campaign",
    "Creates a LinkedIn Sponsored Content campaign. Returns campaign_id to use in linkedin_create_creative.",
    {
      accountId: z.string().describe("LinkedIn Ads account ID"),
      campaignGroupId: z.string().describe("Campaign group ID (campaign group must exist)"),
      name: z.string().describe("Campaign name"),
      objectiveType: z.enum(["LEAD_GENERATION", "WEBSITE_VISITS", "BRAND_AWARENESS", "WEBSITE_CONVERSIONS", "ENGAGEMENT"]),
      dailyBudgetAmount: z.number().describe("Daily budget amount"),
      currencyCode: z.string().default("USD").describe("Currency code e.g. USD, INR"),
      bidType: z.enum(["CPM", "CPC", "ENHANCED_CPC", "TARGET_COST_PER_CLICK"]).default("CPC"),
      unitCostAmount: z.number().optional().describe("Bid amount for CPM/CPC"),
      startAt: z.number().optional().describe("Start timestamp in milliseconds — defaults to now"),
      endAt: z.number().optional().describe("End timestamp in milliseconds — optional"),
    },
    async ({ accountId, campaignGroupId, name, objectiveType, dailyBudgetAmount, currencyCode, bidType, unitCostAmount, startAt, endAt }) => {
      const account = await getLinkedInAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const body: Record<string, any> = {
          account: `urn:li:sponsoredAccount:${accountId}`,
          campaignGroup: `urn:li:sponsoredCampaignGroup:${campaignGroupId}`,
          name,
          type: "SPONSORED_UPDATES",
          objectiveType,
          status: "PAUSED",
          format: "STANDARD_UPDATE",
          dailyBudget: { amount: String(dailyBudgetAmount), currencyCode },
          costType: bidType,
          startAt: startAt ?? Date.now(),
          locale: { country: "US", language: "en" },
          targetingCriteria: { include: { and: [] } },
        };
        if (unitCostAmount) body.unitCost = { amount: String(unitCostAmount), currencyCode };
        if (endAt) body.endAt = endAt;
        const data = await callLinkedInApi(account.accessToken, "adCampaigns", "POST", body);
        const campaignId = data.id ?? data.headers?.["x-linkedin-id"];
        return { content: [{ type: "text" as const, text: JSON.stringify({ campaign_id: campaignId, message: `LinkedIn campaign "${name}" created. Use linkedin_create_creative and linkedin_set_targeting next.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("LinkedIn Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "linkedin_create_creative",
    "Creates a Single Image Ad creative on LinkedIn for a campaign. Returns creative_id.",
    {
      accountId: z.string().describe("LinkedIn Ads account ID"),
      campaignId: z.string().describe("LinkedIn campaign ID"),
      pageId: z.string().describe("LinkedIn Organization Page ID"),
      headline: z.string().max(200).describe("Ad headline"),
      introductoryText: z.string().max(600).describe("Introductory text (body copy)"),
      imageMediaAsset: z.string().describe("LinkedIn asset URN from linkedin_upload_asset"),
      destinationUrl: z.string().describe("Click destination URL"),
      callToAction: z.enum(["LEARN_MORE", "SIGN_UP", "CONTACT_US", "APPLY_NOW", "GET_QUOTE", "DOWNLOAD"]).default("LEARN_MORE"),
    },
    async ({ accountId, campaignId, pageId, headline, introductoryText, imageMediaAsset, destinationUrl, callToAction }) => {
      const account = await getLinkedInAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const body = {
          campaign: `urn:li:sponsoredCampaign:${campaignId}`,
          status: "PAUSED",
          variables: {
            data: {
              "com.linkedin.ads.SponsoredUpdateCreativeVariables": {
                activity: `urn:li:activity:${Date.now()}`,
              }
            }
          },
          type: "SPONSORED_UPDATE_V2",
          content: {
            contentLandingPage: destinationUrl,
            headLine: headline,
            description: introductoryText,
            callToActionLabel: callToAction,
            images: [{ mediaUrn: imageMediaAsset }],
          },
          reference: `urn:li:organization:${pageId}`,
        };
        const data = await callLinkedInApi(account.accessToken, "adCreatives", "POST", body);
        const creativeId = data.id;
        return { content: [{ type: "text" as const, text: JSON.stringify({ creative_id: creativeId, message: `LinkedIn creative created for campaign ${campaignId}.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("LinkedIn Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "linkedin_upload_asset",
    "Upload an image to LinkedIn for use in ad creatives. Returns a media_asset_urn to use in linkedin_create_creative.",
    {
      accountId: z.string().describe("LinkedIn Ads account ID"),
      imageUrl: z.string().describe("Public URL of the image to upload"),
    },
    async ({ accountId, imageUrl }) => {
      const account = await getLinkedInAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const registerRes = await callLinkedInApi(account.accessToken, "assets?action=registerUpload", "POST", {
          registerUploadRequest: {
            owner: `urn:li:organization:${accountId}`,
            recipes: ["urn:li:digitalmediaRecipe:ads-image"],
            serviceRelationships: [{ identifier: "urn:li:userGeneratedContent", relationshipType: "OWNER" }],
          }
        });
        const uploadUrl = registerRes.value?.uploadMechanism?.["com.linkedin.digitalmedia.uploading.MediaUploadHttpRequest"]?.uploadUrl;
        const assetUrn = registerRes.value?.asset;
        if (!uploadUrl || !assetUrn) throw new Error("Failed to get LinkedIn upload URL");
        const imgRes = await fetch(imageUrl);
        if (!imgRes.ok) throw new Error(`Failed to download image: ${imgRes.status}`);
        const buffer = await imgRes.arrayBuffer();
        const uploadRes = await fetch(uploadUrl, {
          method: "PUT",
          headers: {
            Authorization: `Bearer ${account.accessToken}`,
            "Content-Type": imgRes.headers.get("content-type") ?? "image/jpeg",
          },
          body: buffer,
        });
        if (!uploadRes.ok) throw new Error(`LinkedIn upload failed: ${uploadRes.status}`);
        return { content: [{ type: "text" as const, text: JSON.stringify({ media_asset_urn: assetUrn, message: `Image uploaded to LinkedIn. Use this URN in linkedin_create_creative.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("LinkedIn Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "linkedin_create_lead_form",
    "Creates a LinkedIn Lead Gen Form. Use as destination for lead gen creatives instead of a URL.",
    {
      accountId: z.string().describe("LinkedIn Ads account ID"),
      name: z.string().describe("Form name"),
      headline: z.string().describe("Form headline"),
      description: z.string().describe("Form description"),
      questions: z.array(z.object({
        questionType: z.enum(["FIRST_NAME", "LAST_NAME", "EMAIL_ADDRESS", "COMPANY", "JOB_TITLE", "PHONE"]),
      })).describe("Questions to include in the form"),
      privacyPolicyUrl: z.string().describe("Privacy policy URL"),
      thankYouMessage: z.string().describe("Message shown after form submission"),
    },
    async ({ accountId, name, headline, description, questions, privacyPolicyUrl, thankYouMessage }) => {
      const account = await getLinkedInAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const body = {
          owner: `urn:li:sponsoredAccount:${accountId}`,
          name,
          locale: { country: "US", language: "en" },
          headline,
          description,
          privacyPolicyUrl,
          thankYouPage: { message: thankYouMessage },
          formElements: questions.map((q: any, i: number) => ({
            fieldType: q.questionType,
            inputType: "TEXT",
            name: `question_${i}`,
          })),
        };
        const data = await callLinkedInApi(account.accessToken, "leadGenerationForms", "POST", body);
        return { content: [{ type: "text" as const, text: JSON.stringify({ form_id: data.id, message: `Lead gen form "${name}" created. Use form_id as destination in creatives.` }) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("LinkedIn Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "linkedin_list_creatives",
    "List all ad creatives for a LinkedIn campaign.",
    {
      campaignId: z.string().describe("LinkedIn campaign ID"),
    },
    async ({ campaignId }) => {
      const account = await getLinkedInAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const data = await callLinkedInApi(account.accessToken, `adCreatives?q=search&search.campaign.values[0]=urn:li:sponsoredCampaign:${campaignId}&count=50`);
        return { content: [{ type: "text" as const, text: JSON.stringify(data.elements ?? [], null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("LinkedIn Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "linkedin_set_targeting",
    "Update the audience targeting criteria for a LinkedIn Ads campaign. Use linkedin_search_targeting to find the correct URNs first.",
    {
      campaignId: z.string().describe("LinkedIn campaign ID"),
      locations: z.array(z.string()).optional().describe("Location URNs e.g. urn:li:geo:102713980 (India)"),
      titles: z.array(z.string()).optional().describe("Job title URNs"),
      seniorities: z.array(z.string()).optional().describe("Seniority URNs"),
      industries: z.array(z.string()).optional().describe("Industry URNs"),
      skills: z.array(z.string()).optional().describe("Skill URNs"),
    },
    async ({ campaignId, locations, titles, seniorities, industries, skills }) => {
      const account = await getLinkedInAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const includeAnd: any[] = [];
        if (locations?.length) includeAnd.push({ or: { "urn:li:adTargetingFacet:locations": locations } });
        if (titles?.length) includeAnd.push({ or: { "urn:li:adTargetingFacet:titles": titles } });
        if (seniorities?.length) includeAnd.push({ or: { "urn:li:adTargetingFacet:seniorities": seniorities } });
        if (industries?.length) includeAnd.push({ or: { "urn:li:adTargetingFacet:industries": industries } });
        if (skills?.length) includeAnd.push({ or: { "urn:li:adTargetingFacet:skills": skills } });
        await callLinkedInApi(account.accessToken, `adCampaigns/${campaignId}`, "POST", {
          patch: { $set: { targetingCriteria: { include: { and: includeAnd } } } }
        });
        return { content: [{ type: "text" as const, text: `Targeting updated for campaign ${campaignId}.` }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("LinkedIn Ads", e) }], isError: true };
      }
    }
  );

  server.tool(
    "linkedin_search_targeting",
    "Search LinkedIn targeting facet options by keyword. Returns URNs to use in linkedin_set_targeting. Call this to translate human input like 'CFOs in India' into proper LinkedIn targeting URNs.",
    {
      facetType: z.enum(["LOCATIONS", "TITLES", "INDUSTRIES", "SKILLS", "SENIORITIES"]),
      query: z.string().describe("Search keyword e.g. 'India', 'CEO', 'Technology'"),
    },
    async ({ facetType, query }) => {
      const account = await getLinkedInAccount(auth.userId);
      if (!account) return noAccount();
      try {
        const facetUrn = {
          LOCATIONS: "urn:li:adTargetingFacet:locations",
          TITLES: "urn:li:adTargetingFacet:titles",
          INDUSTRIES: "urn:li:adTargetingFacet:industries",
          SKILLS: "urn:li:adTargetingFacet:skills",
          SENIORITIES: "urn:li:adTargetingFacet:seniorities",
        }[facetType];
        const data = await callLinkedInApi(account.accessToken, `adTargetingEntities?q=typeahead&facet=${encodeURIComponent(facetUrn)}&query=${encodeURIComponent(query)}&count=20`);
        const results = (data.elements ?? []).map((e: any) => ({ urn: e.urn, name: e.name }));
        return { content: [{ type: "text" as const, text: JSON.stringify(results, null, 2) }] };
      } catch (e: any) {
        return { content: [{ type: "text" as const, text: formatApiError("LinkedIn Ads", e) }], isError: true };
      }
    }
  );
}
