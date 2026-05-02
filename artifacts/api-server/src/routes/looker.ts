import { Router } from "express";
import { requireSession } from "../middlewares/sessionAuth.js";
import { db } from "@workspace/db";
import { connectedAccounts } from "@workspace/db";
import { eq, and } from "drizzle-orm";

const router = Router();

const LOOKER_BASE = "https://lookerstudio.google.com/reporting/create";

const TEMPLATES: Record<string, Record<string, { reportId: string; name: string; description: string }>> = {
  google_ads: {
    performance: {
      reportId: process.env.LOOKER_GOOGLE_ADS_PERFORMANCE_REPORT_ID ?? "",
      name: "Google Ads Performance",
      description: "Spend, clicks, conversions, ROAS, CPA broken down by campaign, ad group, device & day.",
    },
    overview: {
      reportId: process.env.LOOKER_GOOGLE_ADS_OVERVIEW_REPORT_ID ?? "",
      name: "Google Ads Account Overview",
      description: "Executive summary: 30/60/90 day trends, top campaigns, wasted spend & quality score.",
    },
    keywords: {
      reportId: process.env.LOOKER_GOOGLE_ADS_KEYWORDS_REPORT_ID ?? "",
      name: "Keywords & Search Terms",
      description: "Keyword performance, search term mining, negative keyword candidates, quality scores.",
    },
  },
  ga4: {
    performance: {
      reportId: process.env.LOOKER_GA4_PERFORMANCE_REPORT_ID ?? "",
      name: "GA4 Performance Dashboard",
      description: "Sessions, users, engagement, conversions & revenue by source, medium and channel.",
    },
    acquisition: {
      reportId: process.env.LOOKER_GA4_ACQUISITION_REPORT_ID ?? "",
      name: "GA4 Acquisition Report",
      description: "Traffic acquisition by channel, campaign attribution and landing page performance.",
    },
    ecommerce: {
      reportId: process.env.LOOKER_GA4_ECOMMERCE_REPORT_ID ?? "",
      name: "GA4 Ecommerce",
      description: "Revenue, transactions, AOV, top products, checkout funnel & cart abandonment.",
    },
  },
};

interface BuildOpts {
  platform: "google_ads" | "ga4";
  template: string;
  accountId: string;
  accountName?: string;
}

function buildLookerUrl(opts: BuildOpts): { url: string; templateUsed: boolean; templateName: string } {
  const { platform, template, accountId, accountName } = opts;
  const tpl = TEMPLATES[platform]?.[template];
  const params = new URLSearchParams();

  if (tpl?.reportId) {
    params.set("c.reportId", tpl.reportId);
  }

  if (accountName) {
    params.set("r.reportName", `Digital Rubix — ${accountName}`);
  }

  const cleanId = accountId.replace(/-/g, "");
  if (platform === "google_ads") {
    params.set("ds.ds_google_ads.connector", "googleAds");
    params.set("ds.ds_google_ads.customerId", cleanId);
  } else {
    params.set("ds.ds_ga4.connector", "googleAnalytics");
    params.set("ds.ds_ga4.propertyId", cleanId);
  }

  return {
    url: `${LOOKER_BASE}?${params.toString()}`,
    templateUsed: !!tpl?.reportId,
    templateName: tpl?.name ?? `${platform === "google_ads" ? "Google Ads" : "GA4"} (blank report)`,
  };
}

interface CustomerAccountNode { id: string; name?: string; isManager?: boolean; children?: CustomerAccountNode[] }

export function flattenCustomerAccounts(accounts: CustomerAccountNode[] | undefined | null): Map<string, string> {
  const map = new Map<string, string>();
  if (!accounts) return map;
  function walk(arr: CustomerAccountNode[]) {
    for (const a of arr) {
      const id = String(a.id ?? "").replace(/-/g, "");
      if (id) map.set(id, a.name ?? id);
      if (a.children?.length) walk(a.children);
    }
  }
  walk(accounts);
  return map;
}

router.get("/templates", requireSession, (_req, res) => {
  const flat: Array<{ id: string; platform: string; template: string; name: string; description: string; configured: boolean }> = [];
  for (const [platform, set] of Object.entries(TEMPLATES)) {
    for (const [template, meta] of Object.entries(set)) {
      flat.push({
        id: `${platform}:${template}`,
        platform,
        template,
        name: meta.name,
        description: meta.description,
        configured: !!meta.reportId,
      });
    }
  }
  res.json({ templates: flat });
});

router.get("/link", requireSession, async (req, res) => {
  const platform = String(req.query.platform ?? "");
  const accountId = String(req.query.account_id ?? req.query.accountId ?? "").trim();
  const template = String(req.query.template ?? "performance");

  if (!["google_ads", "ga4"].includes(platform)) {
    res.status(400).json({ error: "platform must be 'google_ads' or 'ga4'" });
    return;
  }
  if (!accountId) {
    res.status(400).json({ error: "account_id is required" });
    return;
  }
  if (!TEMPLATES[platform][template]) {
    res.status(400).json({ error: `Unknown template '${template}' for ${platform}. Available: ${Object.keys(TEMPLATES[platform]).join(", ")}` });
    return;
  }

  const userId = req.session.userId!;
  const [conn] = await db
    .select()
    .from(connectedAccounts)
    .where(and(eq(connectedAccounts.userId, userId), eq(connectedAccounts.platform, "google_ads")))
    .limit(1);

  if (!conn) {
    res.status(404).json({
      error: platform === "ga4"
        ? "Connect your Google account first (under Connections → Google Ads). The same Google account is used to authenticate Looker Studio for GA4."
        : "Connect Google Ads first to build Looker Studio links.",
    });
    return;
  }

  const cleanAccountId = accountId.replace(/-/g, "");
  let accountName = conn.accountName ?? `Account ${accountId}`;

  if (platform === "google_ads") {
    const ownedAccounts = flattenCustomerAccounts(
      (conn.metadata as { customerAccounts?: CustomerAccountNode[] } | null)?.customerAccounts
    );
    const primaryId = (conn as { googleCustomerId?: string | null }).googleCustomerId?.replace(/-/g, "") ?? "";

    if (!ownedAccounts.has(cleanAccountId) && cleanAccountId !== primaryId) {
      res.status(403).json({
        error: `Account ${accountId} is not in your connected Google Ads account list. Refresh accounts on the Connections page or pass an account_id you own.`,
      });
      return;
    }
    accountName = ownedAccounts.get(cleanAccountId) ?? (cleanAccountId === primaryId ? conn.accountName ?? accountName : accountName);
  } else {
    if (!/^\d{6,}$/.test(cleanAccountId)) {
      res.status(400).json({
        error: "For GA4, account_id must be a numeric GA4 property ID (e.g. 312345678) — not a Google Ads customer ID. You can find it in GA4 under Admin → Property Settings.",
      });
      return;
    }
    accountName = `GA4 Property ${cleanAccountId}`;
  }

  const built = buildLookerUrl({ platform: platform as "google_ads" | "ga4", template, accountId, accountName });

  res.json({
    url: built.url,
    template: { id: `${platform}:${template}`, name: built.templateName, configured: built.templateUsed },
    note: built.templateUsed
      ? "Opens our pre-built Digital Rubix template with your account already wired in."
      : "Opens a blank Looker Studio report with your account pre-connected as a data source. Build charts however you like — we'll publish branded templates here soon.",
  });
});

export default router;
