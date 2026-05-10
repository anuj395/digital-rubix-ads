import { useState, useMemo, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel,
  AlertDialogContent, AlertDialogDescription, AlertDialogFooter,
  AlertDialogHeader, AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Plus, CheckCircle2, Link2, RefreshCw, Star, ChevronDown, ChevronUp,
  Building2, Search, X, Sparkles, Wrench, MessageSquare, BarChart3, ExternalLink,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { GoogleAdsIcon, MetaAdsIcon, LinkedInAdsIcon, TikTokAdsIcon } from "@/components/platform-icons";

type ToolCategory = { label: string; tools: string[] };
type Platform = {
  id: string;
  name: string;
  Icon: React.ComponentType<{ className?: string }>;
  color: string;
  badgeColor: string;
  connectPath: string;
  disconnectPath: string;
  description: string;
  toolCount: number;
  toolCategories: ToolCategory[];
  samplePrompts: string[];
};

const PLATFORMS: Platform[] = [
  {
    id: "google_ads",
    name: "Google Ads",
    Icon: GoogleAdsIcon,
    color: "bg-yellow-500/10 border-yellow-500/20",
    badgeColor: "bg-yellow-100 text-yellow-700",
    connectPath: "/api/oauth/google/connect",
    disconnectPath: "/api/oauth/google/disconnect",
    description: "Search, Display, Performance Max, Demand Gen, and YouTube advertising.",
    toolCount: 81,
    toolCategories: [
      { label: "Campaigns", tools: ["List all campaigns", "Create search campaign", "Create display campaign", "Create Smart Display campaign", "Create Performance Max", "Create Demand Gen", "Create YouTube campaign", "Create Shopping campaign", "Pause / enable", "Update budget & bid strategy", "Duplicate campaign", "Get change history"] },
      { label: "Ad Groups & Ads", tools: ["List ad groups", "Create ad group", "Update ad group (name/bid/status)", "Pause / enable ad groups", "List all ads", "Pause / enable individual ads", "Create RSA (responsive search ad)", "Update RSA headlines & descriptions", "Create Responsive Display Ad (RDA)", "Create Call Ad (call-only)", "Suggest headlines & descriptions"] },
      { label: "Keywords & Quality", tools: ["List keywords", "Add keywords (broad/phrase/exact)", "Remove keywords", "Add negative keywords", "Update keyword bids", "Keyword suggestions", "Analyze search terms", "Get keyword quality scores (QS 1–10, expected CTR, ad relevance, landing page)"] },
      { label: "Extensions", tools: ["Add sitelinks", "Add callout extensions", "Add structured snippets", "Add price extensions (3–8 items)", "List campaign extensions"] },
      { label: "Performance Max", tools: ["Add search themes", "Get/remove search themes", "Add audience signals", "List asset groups", "Create asset groups"] },
      { label: "Analytics & Insights", tools: ["Account performance summary (total spend, ROAS, CTR, conv rate)", "Get performance (clicks/cost/conv/ROAS)", "Impression share + lost IS (budget & rank) per campaign", "Find wasted spend", "Get campaign structure", "Auction insights (competitive data)", "Landing page performance", "Audience performance breakdown", "Shopping performance by product", "Bid simulation (impressions/clicks at different bid levels)"] },
      { label: "Targeting", tools: ["Set location targeting", "Set device bid adjustments", "Search geo targets", "Add geo exclusions", "Set ad schedule (dayparting)", "Create remarketing audience", "Create customer match audience", "Search audiences", "List ad group criteria (all targeting types)"] },
      { label: "Assets", tools: ["Upload image asset from URL (JPEG/PNG for Display & PMax)", "Upload creative asset"] },
      { label: "Conversions & Labels", tools: ["List conversions", "Create conversion action", "List labels", "Create label", "Apply labels to campaigns/ad groups"] },
      { label: "Budgets", tools: ["Create shared budget pool (shared across campaigns)", "List all shared budgets"] },
      { label: "App & Other Campaigns", tools: ["Create App Install campaign (UAC — Search, Display, YouTube, Play Store)"] },
      { label: "Optimization", tools: ["Get optimization recommendations", "Apply recommendations", "Get account info", "Switch Google Ads account"] },
    ],
    samplePrompts: [
      "Show me all campaigns and their performance for the last 30 days",
      "Which keywords are wasting money? High spend, zero conversions",
      "Create a search campaign for 'running shoes' with $50/day budget targeting the US",
      "Add negative keywords to my brand campaign for irrelevant terms",
      "What search themes are in my Performance Max campaign and how are they performing?",
      "Pause all campaigns where ROAS is below 2x this month",
      "Suggest headlines and descriptions for my RSA about cloud accounting software",
      "Show me the top 10 search terms by conversions last month",
    ],
  },
  {
    id: "meta_ads",
    name: "Meta Ads",
    Icon: MetaAdsIcon,
    color: "bg-blue-500/10 border-blue-500/20",
    badgeColor: "bg-blue-100 text-blue-700",
    connectPath: "/api/oauth/meta/connect",
    disconnectPath: "/api/oauth/meta/disconnect",
    description: "Facebook, Instagram, Audience Network, and Messenger advertising.",
    toolCount: 45,
    toolCategories: [
      { label: "Campaigns", tools: ["List all campaigns", "Create campaign", "Update campaign", "Pause / enable", "Duplicate campaign (deep copy with all ad sets + ads)", "Get performance insights"] },
      { label: "Ad Sets", tools: ["List ad sets", "Create ad set", "Update ad set", "Pause / enable ad sets", "Update ad set targeting (age, gender, geo, interests, audiences, devices)"] },
      { label: "Ads & Creatives", tools: ["List all ads", "Create ad creative (image/video/carousel)", "Create Dynamic Product Ad (DPA from catalog)", "Create ad", "Update ad", "Pause / enable individual ads", "Get creative details", "Upload creative asset"] },
      { label: "Image & Video Library", tools: ["List all uploaded images", "List all uploaded videos", "Get video performance metrics (completion rate, watch time)"] },
      { label: "Targeting & Audiences", tools: ["Search targeting options", "List saved audiences", "Create custom audience", "Get audience reach estimate (size before creating)", "List Meta Pixels", "List Instagram accounts", "List all ad accounts", "List connected Facebook Pages"] },
      { label: "Analytics & Insights", tools: ["Audience demographic breakdown", "Find wasted spend", "Creative fatigue detection", "Placement performance breakdown"] },
      { label: "Product Catalogs", tools: ["List product catalogs (for Dynamic Product Ads)"] },
      { label: "Lead Generation", tools: ["List lead gen forms", "Create complete lead ad campaign (OUTCOME_LEADS)"] },
      { label: "Conversions", tools: ["List custom conversions", "Create custom conversion"] },
      { label: "Account", tools: ["Get account info & spend", "Get audience insights (demographics)"] },
    ],
    samplePrompts: [
      "Show all campaigns with spend and ROAS for the last 7 days",
      "Which ad sets are spending money but getting zero conversions?",
      "Create a retargeting campaign for website visitors with $100/day budget",
      "Which creatives are showing signs of fatigue? High frequency, declining CTR",
      "Give me a demographic breakdown of who's converting in my top campaign",
      "Duplicate my best-performing campaign and set it to paused",
      "What placements are underperforming? I want to exclude them",
      "List all my active ads with their approval status and click-through rates",
    ],
  },
  {
    id: "linkedin_ads",
    name: "LinkedIn Ads",
    Icon: LinkedInAdsIcon,
    color: "bg-sky-500/10 border-sky-500/20",
    badgeColor: "bg-sky-100 text-sky-700",
    connectPath: "/api/oauth/linkedin/connect",
    disconnectPath: "/api/oauth/linkedin/disconnect",
    description: "B2B campaigns with professional audience targeting on LinkedIn.",
    toolCount: 50,
    toolCategories: [
      { label: "Campaigns", tools: ["List all campaigns", "Get single campaign details", "Create campaign", "Update campaign", "Pause / enable / resume", "Archive campaign", "Clone / duplicate campaign", "Update bid strategy", "Update budget", "Get analytics", "Bulk update status (pause/enable up to 20 campaigns at once)"] },
      { label: "Campaign Groups", tools: ["List campaign groups", "Create campaign group", "Update campaign group", "Pause campaign group", "Get campaign group analytics"] },
      { label: "Creatives", tools: ["List all creatives", "Create sponsored content creative", "Create Carousel Ad (2–10 swipeable cards)", "Create Document Ad (PDF/whitepaper)", "Create Message Ad (InMail)", "Create Conversation Ad (choose-your-path inbox ad)", "Update creative (status/text/CTA)", "Pause / enable creative", "Delete creative", "Duplicate creative", "Analyze creative performance", "Detect creative fatigue", "Get ad (creative)-level analytics", "List uploaded image assets"] },
      { label: "Targeting", tools: ["Search 14 LinkedIn targeting facets (job title, company, industry, seniority, function, company size, geography, skills)", "Set targeting on campaign", "Forecast audience reach & size", "List matched audiences (contact lists, retargeting)"] },
      { label: "Lead Gen & Conversions", tools: ["Create lead gen form", "Get lead form responses", "Create conversion tracking rule", "List conversion rules", "Get conversion insights by campaign"] },
      { label: "Analytics", tools: ["Get account spend summary (total spend, CTR, CPL, ROAS)", "Get demographic report (title, function, seniority, industry, company size, country)", "Audience demographic insights", "Find wasted spend", "Detect creative fatigue", "Company page analytics (follower growth, page views, visitor demographics)"] },
      { label: "Account", tools: ["List all ad accounts", "Get account info", "Get company page info"] },
    ],
    samplePrompts: [
      "Show all LinkedIn campaigns and their CPL for the last 30 days",
      "Which campaigns are spending over $500 with zero conversions?",
      "Create a sponsored content campaign targeting VP-level finance professionals in the US",
      "Which of my creatives are fatiguing? Compare CTR this week vs last week",
      "What's the demographic breakdown of people engaging with my top campaign?",
      "Clone my best campaign and point it at the APAC region",
      "List all my lead gen forms and how many leads each has captured",
      "Search for targeting options for 'Chief Marketing Officer' in the SaaS industry",
    ],
  },
  {
    id: "tiktok_ads",
    name: "TikTok Ads",
    Icon: TikTokAdsIcon,
    color: "bg-pink-500/10 border-pink-500/20",
    badgeColor: "bg-pink-100 text-pink-700",
    connectPath: "/api/oauth/tiktok/connect",
    disconnectPath: "/api/oauth/tiktok/disconnect",
    description: "Short-form video advertising on TikTok with audience insights.",
    toolCount: 38,
    toolCategories: [
      { label: "Campaigns", tools: ["List all campaigns", "Get single campaign details", "Create campaign", "Create App Promotion campaign (app install/retargeting)", "Update campaign", "Pause / enable", "Get campaign-level performance report", "List all ad accounts"] },
      { label: "Ad Groups", tools: ["List ad groups", "Create ad group", "Pause / enable ad groups", "Search geo location targets"] },
      { label: "Ads (Full Lifecycle)", tools: ["List all ads", "Create in-feed video ad", "Create Spark Ad (boost organic TikTok post)", "Create Carousel Ad (2–10 product image cards)", "Update ad (name, copy, CTA)", "Pause / enable individual ads", "Upload video/image asset", "Creative performance analysis (views, CTR, 6s holds)"] },
      { label: "Video Insights", tools: ["Get detailed video ad insights (play rate, 2s/6s view rate, completion rate 25/50/75/100%, avg watch time, likes/comments/shares)"] },
      { label: "Audiences", tools: ["List custom audiences", "Create custom audience (customer file upload)", "Get audience reach estimate (before launching)", "Get audience insights (age, gender, device breakdown)"] },
      { label: "Asset Library", tools: ["List all creative assets (images + videos with dimensions & size)"] },
      { label: "Pixels & Tracking", tools: ["List TikTok Pixels", "Get account info & balance"] },
      { label: "Analytics", tools: ["Get ad-level performance", "Find wasted spend", "Detect creative fatigue", "Geo performance analysis", "Anomaly detection", "Budget optimization suggestions"] },
    ],
    samplePrompts: [
      "Show all TikTok campaigns and ROAS for the last 14 days",
      "Which ad groups are spending money but getting no conversions?",
      "Create a new campaign for 'summer sale' with $200/day budget targeting 18-35 US users",
      "Detect any creatives with declining engagement — high spend but low CTR",
      "Give me a breakdown of performance by country / region for my top campaign",
      "Why did my CPM spike last Tuesday? Explain the anomaly",
      "Which demographics (age/gender/device) are converting best on my ads?",
      "Suggest how I should redistribute budget across my active campaigns to maximize ROAS",
    ],
  },
];

function formatCustomerId(id: string) {
  const clean = id.replace(/-/g, "");
  if (clean.length === 10) return `${clean.slice(0, 3)}-${clean.slice(3, 6)}-${clean.slice(6)}`;
  return id;
}

function ClientAccountRow({ acct, isPrimary, onSelect, isPending }: { acct: any; isPrimary: boolean; onSelect: () => void; isPending: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center justify-between rounded px-2 py-1.5 text-xs border transition-colors",
        isPrimary
          ? "bg-yellow-50 border-yellow-300"
          : "bg-background hover:bg-blue-50 hover:border-blue-200 border-border cursor-pointer"
      )}
      onClick={() => !isPrimary && onSelect()}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        {isPrimary && <Star className="w-3 h-3 text-yellow-600 fill-yellow-400 shrink-0" />}
        <span className={cn("font-medium truncate", isPrimary ? "text-yellow-800" : "text-foreground")}>
          {acct.name}
        </span>
        {acct.isTest && (
          <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 shrink-0 text-muted-foreground">test</Badge>
        )}
      </div>
      <div className="flex items-center gap-2 shrink-0 ml-2">
        <span className="text-muted-foreground font-mono text-[10px]">{formatCustomerId(acct.id)}</span>
        {isPrimary
          ? <span className="text-[10px] text-yellow-600 font-semibold">Active</span>
          : (
            <Button size="sm" variant="ghost" className="h-5 px-2 text-[10px] text-blue-600 hover:text-blue-700 hover:bg-blue-50"
              disabled={isPending} onClick={(e) => { e.stopPropagation(); onSelect(); }}>
              Select
            </Button>
          )
        }
      </div>
    </div>
  );
}

function MccGroup({ mcc, primaryId, onSelect, isPending, searchQuery }: {
  mcc: any; primaryId: string | null; onSelect: (id: string) => void; isPending: boolean; searchQuery: string;
}) {
  const children: any[] = mcc.children ?? [];
  const filteredChildren = searchQuery
    ? children.filter((c: any) =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.id.includes(searchQuery.replace(/-/g, ""))
      )
    : children;

  const [open, setOpen] = useState(false);
  const clientCount = children.filter((c: any) => !c.isManager).length;
  const hasActiveChild = children.some((c: any) => c.id === primaryId);
  const isOpen = searchQuery ? filteredChildren.length > 0 : open;

  return (
    <div className="rounded border border-gray-200 overflow-hidden">
      <button
        className={cn(
          "w-full flex items-center gap-2 px-3 py-2 text-xs font-medium transition-colors text-left",
          hasActiveChild ? "bg-yellow-50" : "bg-gray-50 hover:bg-gray-100"
        )}
        onClick={() => !searchQuery && setOpen(!isOpen)}
      >
        {isOpen ? <ChevronUp className="w-3 h-3 text-gray-400 shrink-0" /> : <ChevronDown className="w-3 h-3 text-gray-400 shrink-0" />}
        <Building2 className="w-3 h-3 text-gray-400 shrink-0" />
        <span className={cn("truncate flex-1", hasActiveChild ? "text-yellow-800" : "text-gray-600")}>{mcc.name}</span>
        <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 shrink-0 text-gray-400 border-gray-300">MCC</Badge>
        <span className="text-[10px] text-gray-400 shrink-0 font-normal">{clientCount} account{clientCount !== 1 ? "s" : ""}</span>
      </button>
      {(isOpen || (searchQuery && filteredChildren.length > 0)) && (
        <div className="divide-y divide-gray-100 border-t border-gray-100">
          {filteredChildren.length === 0 ? (
            <p className="px-4 py-2 text-[10px] text-muted-foreground">No matching accounts</p>
          ) : (
            filteredChildren.map((child: any) => (
              <div key={child.id} className="px-1 py-0.5">
                <div className="flex items-center gap-1">
                  <div className="flex-1 min-w-0">
                    <ClientAccountRow
                      acct={child}
                      isPrimary={child.id === primaryId}
                      onSelect={() => !child.isManager && onSelect(child.id)}
                      isPending={isPending}
                    />
                  </div>
                  {!child.isManager && (
                    <LookerStudioButton platform="google_ads" accountId={child.id} accountName={child.name} size="xs" />
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function GoogleAdsAccountPicker({ account }: { account: any }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [panelOpen, setPanelOpen] = useState(false);
  const [search, setSearch] = useState("");

  const { data: accountsData, isFetching, refetch } = useQuery({
    queryKey: ["google-customer-accounts"],
    queryFn: async () => {
      const res = await fetch("/api/oauth/google/customer-accounts", { credentials: "include" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to fetch accounts");
      return json as { accounts: any[]; primaryCustomerId: string | null };
    },
    enabled: false,
    retry: false,
  });

  const selectMutation = useMutation({
    mutationFn: (customerId: string) =>
      fetch("/api/oauth/google/customer-accounts/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ customerId }),
      }).then((r) => r.json()),
    onSuccess: (_, customerId) => {
      const found = allFlat.find((a: any) => a.id === customerId);
      toast({ title: "Active account set", description: `Now using "${found?.name ?? formatCustomerId(customerId)}"` });
      queryClient.invalidateQueries({ queryKey: ["me"] });
      queryClient.invalidateQueries({ queryKey: ["google-customer-accounts"] });
      refetch();
    },
  });

  const handleFetch = async () => {
    setPanelOpen(true);
    try { await refetch(); } catch (e: any) {
      toast({ title: "Could not fetch accounts", description: e.message, variant: "destructive" });
    }
  };

  const primaryId = accountsData?.primaryCustomerId ?? account?.googleCustomerId;
  const topAccounts: any[] = accountsData?.accounts ?? (account?.metadata?.customerAccounts ?? []);
  const allFlat: any[] = useMemo(() => topAccounts.flatMap(a =>
    a.isManager ? [a, ...(a.children ?? [])] : [a]
  ), [topAccounts]);
  const activeName = useMemo(() => {
    if (!primaryId) return null;
    return allFlat.find(a => a.id === primaryId)?.name ?? null;
  }, [primaryId, allFlat]);
  const mccGroups = topAccounts.filter(a => a.isManager);
  const standaloneClients = topAccounts.filter(a => !a.isManager);
  const filteredStandalone = search
    ? standaloneClients.filter(a =>
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        a.id.includes(search.replace(/-/g, ""))
      )
    : standaloneClients;
  const totalAccounts = allFlat.filter(a => !a.isManager).length;

  return (
    <div className="border-t pt-3 mt-1 space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-foreground flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5" />
          Google Ads Accounts
        </p>
        <Button size="sm" variant="ghost" className="h-6 px-2 text-xs gap-1" onClick={handleFetch} disabled={isFetching}>
          <RefreshCw className={cn("w-3 h-3", isFetching && "animate-spin")} />
          {isFetching ? "Loading…" : "Refresh"}
        </Button>
      </div>
      {primaryId && (
        <div className="flex items-center gap-1.5 text-xs bg-yellow-50 border border-yellow-200 rounded px-2 py-1.5">
          <Star className="w-3 h-3 text-yellow-600 fill-yellow-400 shrink-0" />
          <div className="min-w-0 flex-1">
            <span className="font-medium text-yellow-800">{activeName ?? formatCustomerId(primaryId)}</span>
            <span className="text-yellow-600 ml-1.5 font-mono text-[10px]">{formatCustomerId(primaryId)}</span>
          </div>
          <span className="text-yellow-600 text-[10px] shrink-0">active for all AI tools</span>
        </div>
      )}
      {!primaryId && topAccounts.length === 0 && (
        <p className="text-xs text-muted-foreground">
          {account?.metadata?.customerAccounts === undefined
            ? "Click Refresh to load your Google Ads accounts."
            : "No Google Ads accounts found."}
        </p>
      )}
      {topAccounts.length > 0 && (
        <div>
          <button
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground w-full mb-2"
            onClick={() => setPanelOpen(!panelOpen)}
          >
            {panelOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            <span>{panelOpen ? "Hide" : "Show"} all accounts</span>
            <span className="ml-1 text-[10px] text-muted-foreground">({totalAccounts} client account{totalAccounts !== 1 ? "s" : ""})</span>
            {!primaryId && <span className="ml-auto text-[10px] text-blue-600 font-medium">Select one to use with Claude →</span>}
          </button>
          {panelOpen && (
            <div className="space-y-2">
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground pointer-events-none" />
                <Input
                  className="h-7 pl-6 pr-6 text-xs"
                  placeholder="Search by name or account ID…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button className="absolute right-2 top-1/2 -translate-y-1/2" onClick={() => setSearch("")}>
                    <X className="w-3 h-3 text-muted-foreground hover:text-foreground" />
                  </button>
                )}
              </div>
              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
                {mccGroups.map((mcc: any) => (
                  <MccGroup
                    key={mcc.id}
                    mcc={mcc}
                    primaryId={primaryId}
                    onSelect={(id) => selectMutation.mutate(id)}
                    isPending={selectMutation.isPending}
                    searchQuery={search}
                  />
                ))}
                {filteredStandalone.length > 0 && (
                  <div className="space-y-1">
                    {mccGroups.length > 0 && (
                      <p className="text-[10px] text-muted-foreground px-1 pt-1">Standalone accounts</p>
                    )}
                    {filteredStandalone.map((acct: any) => (
                      <div key={acct.id} className="flex items-center gap-1">
                        <div className="flex-1 min-w-0">
                          <ClientAccountRow
                            acct={acct}
                            isPrimary={acct.id === primaryId}
                            onSelect={() => selectMutation.mutate(acct.id)}
                            isPending={selectMutation.isPending}
                          />
                        </div>
                        <LookerStudioButton platform="google_ads" accountId={acct.id} accountName={acct.name} size="xs" />
                      </div>
                    ))}
                  </div>
                )}
                {mccGroups.length === 0 && filteredStandalone.length === 0 && search && (
                  <p className="text-xs text-muted-foreground text-center py-3">No accounts match "{search}"</p>
                )}
              </div>
              <p className="text-[10px] text-muted-foreground pt-0.5">
                MCC accounts are manager accounts — select a client account underneath. You can also tell Claude to "switch to [account name]".
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function GA4PropertiesPicker({ account }: { account: any }) {
  const { toast } = useToast();
  const [search, setSearch] = useState("");
  const [open, setOpen] = useState(false);

  const cached: Array<{ propertyId: string; displayName: string; accountName?: string }> =
    account?.metadata?.ga4Properties ?? [];

  const { data, isFetching, refetch } = useQuery({
    queryKey: ["ga4-properties"],
    queryFn: async () => {
      const res = await fetch("/api/oauth/google/ga4-properties?refresh=true", { credentials: "include" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to fetch GA4 properties");
      return json as { properties: typeof cached };
    },
    enabled: false,
    retry: false,
  });

  const properties = data?.properties ?? cached;
  const filtered = search
    ? properties.filter((p) =>
        p.displayName.toLowerCase().includes(search.toLowerCase()) ||
        p.propertyId.includes(search) ||
        (p.accountName ?? "").toLowerCase().includes(search.toLowerCase())
      )
    : properties;

  const handleRefresh = async () => {
    setOpen(true);
    try { await refetch(); }
    catch (e: any) { toast({ title: "Could not refresh GA4 properties", description: e.message, variant: "destructive" }); }
  };

  return (
    <div className="border-t pt-3 mt-1 space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-foreground flex items-center gap-1.5">
          <BarChart3 className="w-3.5 h-3.5" />
          GA4 Properties
          {properties.length > 0 && (
            <Badge variant="outline" className="text-[10px] px-1.5 py-0 h-4 font-normal">
              {properties.length}
            </Badge>
          )}
        </p>
        <Button size="sm" variant="ghost" className="h-6 px-2 text-xs gap-1" onClick={handleRefresh} disabled={isFetching}>
          <RefreshCw className={cn("w-3 h-3", isFetching && "animate-spin")} />
          {isFetching ? "Loading…" : "Refresh"}
        </Button>
      </div>

      {properties.length === 0 ? (
        <p className="text-xs text-muted-foreground">
          No GA4 properties found. Click Refresh, or grant Google Analytics access to your Google account and reconnect.
        </p>
      ) : (
        <div>
          <button
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground w-full mb-2"
            onClick={() => setOpen(!open)}
          >
            {open ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            <span>{open ? "Hide" : "Show"} GA4 properties</span>
          </button>
          {open && (
            <div className="space-y-2">
              {properties.length > 5 && (
                <div className="relative">
                  <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground pointer-events-none" />
                  <Input
                    className="h-7 pl-6 pr-6 text-xs"
                    placeholder="Search properties…"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              )}
              <div className="space-y-1 max-h-72 overflow-y-auto pr-0.5">
                {filtered.length === 0 ? (
                  <p className="px-2 py-1 text-[10px] text-muted-foreground">No matching properties</p>
                ) : filtered.map((p) => (
                  <div key={p.propertyId} className="flex items-center gap-1 px-2 py-1.5 rounded bg-gray-50 hover:bg-gray-100">
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-medium truncate">{p.displayName}</div>
                      <div className="text-[10px] text-muted-foreground font-mono">
                        {p.propertyId}{p.accountName ? <span className="ml-1.5 font-sans">· {p.accountName}</span> : null}
                      </div>
                    </div>
                    <LookerStudioButton platform="ga4" accountId={p.propertyId} accountName={p.displayName} size="xs" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function LookerStudioButton({ platform, accountId, accountName, label = "Open in Looker Studio", size = "sm" }: {
  platform: "google_ads" | "ga4";
  accountId: string;
  accountName?: string;
  label?: string;
  size?: "sm" | "xs";
}) {
  const { toast } = useToast();
  const [loading, setLoading] = useState(false);

  const handleClick = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams({ platform, account_id: accountId, template: "performance" });
      const res = await fetch(`/api/looker/link?${params.toString()}`, { credentials: "include" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to build Looker link");
      window.open(json.url, "_blank", "noopener,noreferrer");
      toast({
        title: "Opening Looker Studio",
        description: json.template?.configured
          ? `${json.template.name}${accountName ? ` · ${accountName}` : ""}`
          : `Blank report — ${accountName ?? "your account"} pre-connected`,
      });
    } catch (e: any) {
      toast({ title: "Couldn't open Looker Studio", description: e.message, variant: "destructive" });
    } finally {
      setLoading(false);
    }
  };

  if (size === "xs") {
    return (
      <Button
        size="sm"
        variant="ghost"
        className="h-5 px-2 text-[10px] text-emerald-700 hover:text-emerald-800 hover:bg-emerald-50 gap-1"
        disabled={loading}
        onClick={(e) => { e.stopPropagation(); handleClick(); }}
      >
        <BarChart3 className="w-3 h-3" />
        {loading ? "..." : "Looker"}
      </Button>
    );
  }

  return (
    <Button
      size="sm"
      variant="outline"
      className="text-xs gap-1.5 border-emerald-300 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
      disabled={loading}
      onClick={handleClick}
    >
      <BarChart3 className="w-3.5 h-3.5" />
      {loading ? "Building link…" : label}
      <ExternalLink className="w-3 h-3 opacity-60" />
    </Button>
  );
}

function PlatformCard({ platform, isConnected, account, onConnect, onDisconnect, isDisconnecting }: {
  platform: Platform;
  isConnected: boolean;
  account: any;
  onConnect: () => void;
  onDisconnect: () => void;
  isDisconnecting: boolean;
}) {
  const [showTools, setShowTools] = useState(false);
  const [showPrompts, setShowPrompts] = useState(false);

  return (
    <Card className={cn("border transition-all", isConnected ? platform.color : "hover:border-muted-foreground/20")}>
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between">
          <div className="flex items-center gap-3">
            <platform.Icon className="w-10 h-10 shrink-0" />
            <div>
              <CardTitle className="text-base">{platform.name}</CardTitle>
              <p className="text-xs text-muted-foreground mt-0.5">{platform.description}</p>
            </div>
          </div>
          {isConnected && (
            <Badge className={cn("text-xs shrink-0", platform.badgeColor)}>
              <CheckCircle2 className="w-3 h-3 mr-1" />
              Connected
            </Badge>
          )}
        </div>
      </CardHeader>

      <CardContent className="pt-0 space-y-3">
        {isConnected && account && (
          <p className="text-xs text-muted-foreground">
            Account: <span className="font-medium text-foreground">{account.accountName}</span>
            {account.metadata?.email && account.metadata.email !== account.accountName && (
              <span className="ml-1 text-muted-foreground">({account.metadata.email})</span>
            )}
          </p>
        )}

        {/* Tool count badge */}
        <div className="flex items-center gap-2">
          <Badge variant="outline" className="text-xs gap-1">
            <Wrench className="w-3 h-3" />
            {platform.toolCount} tools
          </Badge>
          <button
            className="text-xs text-blue-600 hover:text-blue-700 flex items-center gap-0.5"
            onClick={() => setShowTools(!showTools)}
          >
            {showTools ? "Hide" : "Show"} capabilities
            {showTools ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
        </div>

        {/* Tools by category — collapsible */}
        {showTools && (
          <div className="rounded-md border bg-muted/30 p-3 space-y-2.5">
            {platform.toolCategories.map((cat) => (
              <div key={cat.label}>
                <p className="text-[11px] font-semibold text-foreground mb-1">{cat.label}</p>
                <div className="flex flex-wrap gap-1">
                  {cat.tools.map((t) => (
                    <span key={t} className="text-[10px] bg-background border rounded-full px-2 py-0.5 text-muted-foreground">{t}</span>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Sample prompts — collapsible */}
        <div>
          <button
            className="text-xs text-purple-600 hover:text-purple-700 flex items-center gap-1"
            onClick={() => setShowPrompts(!showPrompts)}
          >
            <MessageSquare className="w-3 h-3" />
            {showPrompts ? "Hide" : "Show"} sample prompts
            {showPrompts ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
          </button>
          {showPrompts && (
            <div className="mt-2 rounded-md border border-purple-200 bg-purple-50/50 p-3 space-y-1.5">
              <p className="text-[10px] font-semibold text-purple-700 flex items-center gap-1 mb-2">
                <Sparkles className="w-3 h-3" />
                Try these prompts in Claude / ChatGPT / Cursor
              </p>
              {platform.samplePrompts.map((prompt, i) => (
                <p key={i} className="text-[11px] text-purple-900 bg-white border border-purple-100 rounded px-2 py-1.5 leading-snug">
                  "{prompt}"
                </p>
              ))}
            </div>
          )}
        </div>

        {/* Google account picker */}
        {isConnected && platform.id === "google_ads" && account && (
          <GoogleAdsAccountPicker account={account} />
        )}

        {/* GA4 properties (auto-detected via Google OAuth) */}
        {isConnected && platform.id === "google_ads" && account && (
          <GA4PropertiesPicker account={account} />
        )}

        <div className="pt-1 flex items-center gap-2 flex-wrap">
          {isConnected ? (
            <>
              {platform.id === "google_ads" && (account?.googleCustomerId || account?.metadata?.customerAccounts?.[0]?.id) && (
                <LookerStudioButton
                  platform="google_ads"
                  accountId={account.googleCustomerId ?? account.metadata.customerAccounts[0].id}
                  accountName={account.accountName}
                  label="Open Google Ads in Looker"
                />
              )}
              <Button
                size="sm"
                variant="outline"
                className="text-destructive border-destructive/30 hover:bg-destructive/10 text-xs ml-auto"
                onClick={onDisconnect}
                disabled={isDisconnecting}
              >
                Disconnect
              </Button>
            </>
          ) : (
            <Button
              size="sm"
              className="bg-blue-600 hover:bg-blue-700 text-white text-xs"
              onClick={onConnect}
            >
              <Plus className="w-3 h-3 mr-1" />
              Connect {platform.name}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

export default function ConnectionsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [confirmDisconnect, setConfirmDisconnect] = useState<{ id: string; name: string } | null>(null);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const error = params.get("error");
    const detail = params.get("detail");
    const connected = params.get("connected");

    if (connected) {
      const names: Record<string, string> = {
        google_ads: "Google Ads", meta_ads: "Meta Ads",
        linkedin_ads: "LinkedIn Ads", tiktok_ads: "TikTok Ads",
      };
      toast({ title: `${names[connected] ?? connected} connected`, description: "Your account is now linked." });
      window.history.replaceState({}, "", "/connections");
    } else if (error) {
      const messages: Record<string, string> = {
        meta_oauth_failed: "Meta Ads connection failed",
        meta_oauth_denied: "Meta Ads access was denied",
        google_oauth_failed: "Google Ads connection failed",
        linkedin_oauth_failed: "LinkedIn Ads connection failed",
        tiktok_oauth_failed: "TikTok Ads connection failed",
        not_authenticated: "You were logged out — please sign in again",
      };
      toast({
        title: messages[error] ?? "Connection failed",
        description: detail ? decodeURIComponent(detail) : "Please try again or contact support.",
        variant: "destructive",
        duration: 15000,
      });
      window.history.replaceState({}, "", "/connections");
    }
  }, []);

  const { data, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => fetch("/api/user/me", { credentials: "include" }).then((r) => r.json()),
  });

  const disconnectMutation = useMutation({
    mutationFn: (platform: string) => fetch(`/api/oauth/${platform.replace("_ads", "")}/disconnect`, {
      method: "DELETE", credentials: "include",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["me"] });
      toast({ title: "Platform disconnected" });
    },
  });

  const connectedPlatformIds = new Set(data?.connectedAccounts?.map((a: any) => a.platform) ?? []);
  const connectedCount = connectedPlatformIds.size;

  const handleConnect = async (connectPath: string, platformName: string) => {
    try {
      const res = await fetch(connectPath, { credentials: "include" });
      const json = await res.json();
      if (!res.ok || json.error) {
        toast({
          title: `${platformName} not configured`,
          description: json.error ?? "OAuth credentials are missing. Add them in the Secrets panel.",
          variant: "destructive",
        });
        return;
      }
      window.location.href = json.url;
    } catch {
      toast({ title: "Connection error", description: "Could not reach the server.", variant: "destructive" });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 min-w-0">
      <div className="rounded-lg border border-emerald-200 bg-gradient-to-r from-emerald-50 to-teal-50 p-4 flex items-start gap-3">
        <BarChart3 className="w-5 h-5 text-emerald-700 shrink-0 mt-0.5" />
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-emerald-900">Looker Studio dashboards — one-click, per account</p>
          <p className="text-xs text-emerald-800 mt-0.5">
            Once Google Ads is connected, you'll get an <strong>"Open in Looker Studio"</strong> button on every customer account. Click it and a Looker dashboard opens with that account already wired in. GA4 dashboards are also available — just ask your AI assistant <em>"open GA4 property 312345678 in Looker"</em>.
          </p>
        </div>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold">Connections</h1>
          <p className="text-sm text-muted-foreground mt-1">
            Connect your ad platforms to manage them with AI — 234 tools across 4 platforms, plus one-click Looker Studio dashboards.
          </p>
        </div>
        <div className="flex items-center gap-2 flex-shrink-0 flex-wrap">
          <div className="flex gap-1">
            {PLATFORMS.map((p) => (
              <p.Icon key={p.id} className={cn("w-6 h-6", connectedPlatformIds.has(p.id) ? "" : "opacity-20 grayscale")} />
            ))}
          </div>
          <Badge variant="outline" className="font-medium whitespace-nowrap">{connectedCount}/4 connected</Badge>
        </div>
      </div>

      {connectedCount === 0 && (
        <div className="rounded-lg border border-dashed p-6 text-center">
          <Link2 className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
          <p className="font-medium">No platforms connected yet</p>
          <p className="text-sm text-muted-foreground mt-1">Connect at least one ad platform to start using AI agents.</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="animate-pulse"><CardContent className="pt-6 h-32 bg-muted/30 rounded" /></Card>
          ))
        ) : PLATFORMS.map((platform) => {
          const isConnected = connectedPlatformIds.has(platform.id);
          const account = data?.connectedAccounts?.find((a: any) => a.platform === platform.id);
          return (
            <PlatformCard
              key={platform.id}
              platform={platform}
              isConnected={isConnected}
              account={account}
              onConnect={() => handleConnect(platform.connectPath, platform.name)}
              onDisconnect={() => setConfirmDisconnect({ id: platform.id, name: platform.name })}
              isDisconnecting={disconnectMutation.isPending && disconnectMutation.variables === platform.id}
            />
          );
        })}
      </div>

      <AlertDialog open={!!confirmDisconnect} onOpenChange={(open) => { if (!open) setConfirmDisconnect(null); }}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Disconnect {confirmDisconnect?.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              This will remove your {confirmDisconnect?.name} connection. Your ad data won't be deleted, but AI tools for this platform will stop working until you reconnect.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => { if (confirmDisconnect) { disconnectMutation.mutate(confirmDisconnect.id); setConfirmDisconnect(null); } }}
            >
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
