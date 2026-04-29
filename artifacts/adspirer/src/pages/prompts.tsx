import { useState, useMemo } from "react";
import { Layout } from "@/components/layout";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { GoogleAdsIcon, MetaAdsIcon, LinkedInAdsIcon, TikTokAdsIcon } from "@/components/platform-icons";
import { Search, Copy, Check, Sparkles } from "lucide-react";

interface Prompt {
  text: string;
  category: string;
  tags?: string[];
}

interface Platform {
  id: string;
  name: string;
  Icon: React.ComponentType<{ className?: string }>;
  color: string;
  badgeColor: string;
  activeColor: string;
  prompts: Prompt[];
}

const PLATFORMS: Platform[] = [
  {
    id: "google",
    name: "Google Ads",
    Icon: GoogleAdsIcon,
    color: "bg-yellow-500/10 border-yellow-500/20 text-yellow-700",
    badgeColor: "bg-yellow-100 text-yellow-700",
    activeColor: "border-yellow-400 bg-yellow-50",
    prompts: [
      { category: "Performance Overview", text: "Give me an account performance summary for the last 30 days — total spend, ROAS, CTR, and conversion rate" },
      { category: "Performance Overview", text: "Show all campaigns with impressions, clicks, cost, conversions, and ROAS for the last 14 days" },
      { category: "Performance Overview", text: "Which campaigns had the highest cost-per-conversion this month?" },
      { category: "Performance Overview", text: "Compare this month's spend vs last month across all campaigns" },
      { category: "Performance Overview", text: "Show me my impression share for all search campaigns — where am I losing to budget vs rank?" },
      { category: "Keyword Research", text: "Which keywords are wasting money? High spend, zero conversions in the last 30 days" },
      { category: "Keyword Research", text: "Show me the top 20 search terms by conversion volume last month" },
      { category: "Keyword Research", text: "What search terms are triggering my ads that aren't in my keyword list? I want to add the good ones" },
      { category: "Keyword Research", text: "Suggest 20 keywords for a campaign about 'B2B project management software'" },
      { category: "Keyword Research", text: "What are the quality scores for all keywords in my 'Brand' ad group?" },
      { category: "Keyword Research", text: "Which keywords have a quality score below 5? I want to fix their landing pages" },
      { category: "Campaign Management", text: "Create a search campaign for 'running shoes' with $50/day budget targeting the US" },
      { category: "Campaign Management", text: "Create a Performance Max campaign for an e-commerce store selling sportswear" },
      { category: "Campaign Management", text: "Duplicate my best-performing campaign and rename it for Q4 testing" },
      { category: "Campaign Management", text: "Pause all campaigns where spend this month exceeds $500 but conversions are zero" },
      { category: "Campaign Management", text: "Create a Shopping campaign for my Google Merchant Center feed" },
      { category: "Campaign Management", text: "Create an app install campaign for my iOS fitness app with a $2 target CPI" },
      { category: "Campaign Management", text: "Set up a shared budget pool of $200/day across my three brand campaigns" },
      { category: "Ad Groups & Ads", text: "Show me the full structure of my 'Branded' campaign — ad groups, keywords, and ads" },
      { category: "Ad Groups & Ads", text: "Create a responsive search ad for my cloud accounting software — suggest headlines and descriptions" },
      { category: "Ad Groups & Ads", text: "Update the RSA in my 'Core Keywords' ad group — add 3 new price-focused headlines" },
      { category: "Ad Groups & Ads", text: "Create a call-only ad for my plumbing service targeting mobile users in New York" },
      { category: "Ad Groups & Ads", text: "Create a Responsive Display Ad for my summer sale using these product images" },
      { category: "Ad Groups & Ads", text: "List all paused ads across all campaigns — I want to review them" },
      { category: "Bidding & Budget", text: "Show me bid simulation data for my 'Shoes - Broad' ad group — what happens if I increase CPC by $0.50?" },
      { category: "Bidding & Budget", text: "Switch my 'Brand' campaign from Manual CPC to Target CPA at $15" },
      { category: "Bidding & Budget", text: "Which campaigns are limited by budget? Show me average daily spend vs budget" },
      { category: "Bidding & Budget", text: "What are my shared budgets and how many campaigns are using each?" },
      { category: "Targeting", text: "Set location targeting for my 'US + Canada' campaign to only the top 10 US metro areas" },
      { category: "Targeting", text: "Add a -30% mobile bid adjustment to my 'Display Prospecting' campaign" },
      { category: "Targeting", text: "Set up dayparting for my 'Lead Gen' campaign — only run ads Monday–Friday 8am–6pm" },
      { category: "Targeting", text: "Add geo exclusions for Alaska and Hawaii from my US national campaign" },
      { category: "Targeting", text: "List all targeting criteria (audiences, placements, demographics) in my Display ad group" },
      { category: "Targeting", text: "Create a remarketing audience for people who visited my pricing page but didn't convert" },
      { category: "Targeting", text: "Upload a customer match list from my CRM to target existing customers" },
      { category: "Extensions & Assets", text: "Add 4 sitelinks to my homepage campaign — about, pricing, demo, and contact pages" },
      { category: "Extensions & Assets", text: "Add callout extensions highlighting Free Trial, No Credit Card, 24/7 Support" },
      { category: "Extensions & Assets", text: "Add a price extension showing 3 product tiers: Starter $9/mo, Pro $29/mo, Enterprise $99/mo" },
      { category: "Extensions & Assets", text: "Upload this image URL as a Google Ads image asset for my Display campaigns" },
      { category: "Performance Max", text: "What search themes are in my Performance Max campaign and how are they performing?" },
      { category: "Performance Max", text: "Add 5 new search themes to my PMax campaign about enterprise software" },
      { category: "Performance Max", text: "Show me all asset groups in my PMax campaign with their performance metrics" },
      { category: "Performance Max", text: "Add an audience signal to my PMax campaign using my website visitors list" },
      { category: "Competitive & Insights", text: "Show me auction insights — who am I competing with and what's my overlap rate?" },
      { category: "Competitive & Insights", text: "Which landing pages have the highest bounce rate or lowest conversion rate?" },
      { category: "Competitive & Insights", text: "Show me performance by audience segment for my search campaigns" },
      { category: "Competitive & Insights", text: "What changed in my account in the last 7 days? Show me the change history" },
      { category: "Optimization", text: "What recommendations does Google have for my account right now?" },
      { category: "Optimization", text: "Apply the 'Raise bids' recommendation for my branded keywords" },
      { category: "Conversions & Labels", text: "List all conversion actions in my account with their conversion counts" },
      { category: "Conversions & Labels", text: "Create a new conversion action for phone calls from ads, minimum 60 seconds" },
      { category: "Conversions & Labels", text: "Create a label called 'Q4-Test' and apply it to all campaigns created this month" },
      { category: "Shopping", text: "Show me shopping performance by product — which items have the best ROAS?" },
      { category: "Shopping", text: "Which products in my Shopping campaign have zero impressions in the last 30 days?" },
    ],
  },
  {
    id: "meta",
    name: "Meta Ads",
    Icon: MetaAdsIcon,
    color: "bg-blue-500/10 border-blue-500/20 text-blue-700",
    badgeColor: "bg-blue-100 text-blue-700",
    activeColor: "border-blue-400 bg-blue-50",
    prompts: [
      { category: "Performance Overview", text: "Show all campaigns with spend, ROAS, CPM, and CTR for the last 7 days" },
      { category: "Performance Overview", text: "Which ad sets are spending the most but generating zero conversions?" },
      { category: "Performance Overview", text: "Give me a breakdown of spend and results by campaign objective" },
      { category: "Performance Overview", text: "Which placements are underperforming? Compare Feed vs Stories vs Reels" },
      { category: "Performance Overview", text: "What's my overall account CPM trend over the last 90 days?" },
      { category: "Campaign Management", text: "Create a retargeting campaign for website visitors in the last 30 days with $100/day budget" },
      { category: "Campaign Management", text: "Create a lead generation campaign targeting CMOs at B2B SaaS companies in the US" },
      { category: "Campaign Management", text: "Duplicate my best-performing campaign and set it to paused for A/B testing" },
      { category: "Campaign Management", text: "Pause all campaigns with CPA above $50 this week" },
      { category: "Campaign Management", text: "Create a full lead ad campaign with OUTCOME_LEADS objective, including ad set and creative" },
      { category: "Ad Sets", text: "List all active ad sets with daily spend, CPM, and frequency" },
      { category: "Ad Sets", text: "Update the targeting on my 'US Retargeting' ad set — exclude people who already purchased" },
      { category: "Ad Sets", text: "Pause all ad sets with frequency above 4 in the last 7 days" },
      { category: "Ad Sets", text: "How large is my audience if I target 25-45 year-old women interested in yoga in the US?" },
      { category: "Ads & Creatives", text: "Which creatives are showing signs of fatigue? High frequency, declining CTR" },
      { category: "Ads & Creatives", text: "List all active ads with their creative type, spend, and CTR" },
      { category: "Ads & Creatives", text: "Create a Dynamic Product Ad showing personalized products from my catalog to past visitors" },
      { category: "Ads & Creatives", text: "Show me my top 5 performing video creatives by completion rate" },
      { category: "Ads & Creatives", text: "List all uploaded images in my asset library with their dimensions" },
      { category: "Audiences", text: "List all my saved custom audiences and their sizes" },
      { category: "Audiences", text: "Create a custom audience from my customer email list" },
      { category: "Audiences", text: "What's the estimated reach if I target interest in 'digital marketing' for 25-45 year-olds in the UK?" },
      { category: "Analytics", text: "Give me a demographic breakdown of who's converting — age, gender, and region" },
      { category: "Analytics", text: "Which campaigns are wasting money? High spend, zero link clicks" },
      { category: "Analytics", text: "Which ad sets have the highest frequency this week? I want to rotate creatives" },
      { category: "Analytics", text: "Show me video view rates by creative across all campaigns" },
      { category: "Lead Generation", text: "List all my lead gen forms and how many leads each has collected" },
      { category: "Lead Generation", text: "Create a complete lead gen funnel — campaign, ad set, and lead form — for a webinar signup" },
      { category: "Conversions", text: "List all my custom conversions and which campaigns are tracking them" },
      { category: "Conversions", text: "Create a custom conversion for purchase events with a 7-day click window" },
      { category: "Product Catalogs", text: "List all product catalogs in my Business Manager — show product counts" },
      { category: "Product Catalogs", text: "Create a Dynamic Product Ad from my furniture catalog targeting cart abandoners" },
      { category: "Account", text: "List all connected Facebook Pages and their follower counts" },
      { category: "Account", text: "List all ad accounts I have access to with their spending limits" },
    ],
  },
  {
    id: "linkedin",
    name: "LinkedIn Ads",
    Icon: LinkedInAdsIcon,
    color: "bg-sky-500/10 border-sky-500/20 text-sky-700",
    badgeColor: "bg-sky-100 text-sky-700",
    activeColor: "border-sky-400 bg-sky-50",
    prompts: [
      { category: "Performance Overview", text: "Show all LinkedIn campaigns with spend, CPL, and conversion rate for the last 30 days" },
      { category: "Performance Overview", text: "Give me an account spend summary — total cost, impressions, clicks, leads, and CPL" },
      { category: "Performance Overview", text: "Which campaigns are spending over $500 with zero conversions?" },
      { category: "Performance Overview", text: "What's my average CPL by campaign objective this quarter?" },
      { category: "Campaign Management", text: "Create a sponsored content campaign targeting VP-level finance professionals in the US" },
      { category: "Campaign Management", text: "Clone my best campaign and update the targeting to focus on APAC" },
      { category: "Campaign Management", text: "Pause all campaigns where CPL is above $200 this month" },
      { category: "Campaign Management", text: "Bulk-pause all campaigns in the 'Q3 Test' campaign group" },
      { category: "Campaign Management", text: "Archive all campaigns that have been paused for more than 60 days" },
      { category: "Campaign Management", text: "Update the bid strategy on my 'Enterprise' campaign to Maximum Delivery" },
      { category: "Campaign Groups", text: "List all campaign groups with their total spend and conversion counts" },
      { category: "Campaign Groups", text: "Create a campaign group called 'Q4 2025 Enterprise' with a $5,000 monthly budget" },
      { category: "Campaign Groups", text: "Show me analytics for my 'Product Launch' campaign group" },
      { category: "Creatives", text: "Which of my creatives are fatiguing? CTR declining week over week" },
      { category: "Creatives", text: "Get creative-level analytics for my 'Awareness' campaign — impressions, CTR, CPL per creative" },
      { category: "Creatives", text: "Create a carousel ad for my SaaS product with 4 feature cards, each linking to a feature page" },
      { category: "Creatives", text: "Create a document ad featuring our latest industry whitepaper" },
      { category: "Creatives", text: "Create a Message Ad (InMail) from our VP of Sales inviting prospects to a product demo" },
      { category: "Creatives", text: "Create a Conversation Ad with 3 CTA paths: Book Demo, Download Report, Watch Video" },
      { category: "Creatives", text: "Duplicate my top-performing creative and update the CTA to 'Get Started'" },
      { category: "Targeting", text: "Search for targeting options for 'Chief Marketing Officer' in the SaaS industry in North America" },
      { category: "Targeting", text: "What's the estimated audience size if I target Director+ at companies with 200-1000 employees in fintech?" },
      { category: "Targeting", text: "List my matched audiences — website retargeting lists and contact lists" },
      { category: "Targeting", text: "Set targeting on my campaign to Senior+ IT professionals at enterprise companies" },
      { category: "Lead Gen", text: "List all my lead gen forms and how many leads each has collected" },
      { category: "Lead Gen", text: "Get the last 50 lead form responses from my 'Demo Request' form" },
      { category: "Lead Gen", text: "Create a lead gen form for a product demo request with job title and company size fields" },
      { category: "Conversions", text: "List all conversion tracking rules in my account" },
      { category: "Conversions", text: "Create a conversion rule for 'Demo Booked' tracking page visits to /thank-you/demo" },
      { category: "Conversions", text: "Which campaigns drove the most conversions last month? Break it down by campaign" },
      { category: "Analytics", text: "What's the demographic breakdown of who's engaging with my top campaign? Show job title, seniority, industry" },
      { category: "Analytics", text: "Which ad creatives have the highest CPL? I want to pause the worst performers" },
      { category: "Analytics", text: "Compare CTR and CPL this week vs last week for all active creatives" },
      { category: "Company Page", text: "Show me company page analytics — follower growth and page views for the last 90 days" },
      { category: "Company Page", text: "How many organic vs paid followers does our LinkedIn page have?" },
      { category: "Account", text: "List all LinkedIn ad accounts I have access to" },
      { category: "Account", text: "Show me my account spending limit and current billing cycle spend" },
    ],
  },
  {
    id: "tiktok",
    name: "TikTok Ads",
    Icon: TikTokAdsIcon,
    color: "bg-pink-500/10 border-pink-500/20 text-pink-700",
    badgeColor: "bg-pink-100 text-pink-700",
    activeColor: "border-pink-400 bg-pink-50",
    prompts: [
      { category: "Performance Overview", text: "Show all TikTok campaigns with spend, ROAS, CTR, and conversions for the last 14 days" },
      { category: "Performance Overview", text: "Give me a campaign-level performance report comparing this week vs last week" },
      { category: "Performance Overview", text: "Which ad groups are spending the most with the lowest ROAS?" },
      { category: "Performance Overview", text: "What's my overall CPM trend for the last 30 days?" },
      { category: "Campaign Management", text: "Create a new traffic campaign for 'summer sale' with $200/day budget targeting 18-35 US users" },
      { category: "Campaign Management", text: "Create an app install campaign for my iOS gaming app with a $1.50 target CPI" },
      { category: "Campaign Management", text: "Pause all campaigns where CPA is above $30 this week" },
      { category: "Campaign Management", text: "Show me all ad accounts I have access to with their spending limits" },
      { category: "Ads & Creatives", text: "List all active ads with views, CTR, and spend for the last 7 days" },
      { category: "Ads & Creatives", text: "Which video ads have the highest 6-second view rate? Those are my hooks" },
      { category: "Ads & Creatives", text: "Create a Spark Ad by boosting this organic TikTok post as a paid ad" },
      { category: "Ads & Creatives", text: "Create a carousel ad for my product line — 5 products with individual landing page links" },
      { category: "Ads & Creatives", text: "Update the CTA on my top ad from 'Learn More' to 'Shop Now'" },
      { category: "Ads & Creatives", text: "Pause the bottom 3 performing ads by ROAS this week" },
      { category: "Video Insights", text: "Show me detailed video insights for my top 5 ads — play rate, 2s/6s view rate, completion rate, watch time" },
      { category: "Video Insights", text: "Which videos have a completion rate above 50%? Those are my best creatives" },
      { category: "Video Insights", text: "Which ads have high impressions but low play rate? The thumbnail might be the issue" },
      { category: "Video Insights", text: "Compare engagement (likes, comments, shares) across all active video ads" },
      { category: "Video Insights", text: "Show me watch time by ad — I want to find where viewers are dropping off" },
      { category: "Audiences", text: "What's the estimated audience size for fitness enthusiasts aged 18-34 in the US on TikTok?" },
      { category: "Audiences", text: "List all my custom audiences with their sizes and creation dates" },
      { category: "Audiences", text: "Create a custom audience from my customer email list" },
      { category: "Audiences", text: "Who is my audience? Give me age, gender, and device breakdown for my top campaign" },
      { category: "Analytics", text: "Which ad groups are wasting money? High spend, zero conversions" },
      { category: "Analytics", text: "Which creatives are showing fatigue? Declining engagement over the last 2 weeks" },
      { category: "Analytics", text: "Which countries or regions are driving the most conversions at the lowest CPA?" },
      { category: "Analytics", text: "Anomaly detection — my spend spiked yesterday. What caused it?" },
      { category: "Analytics", text: "Budget optimization suggestions — how should I reallocate my $500/day budget across campaigns?" },
      { category: "Asset Library", text: "List all video assets in my creative library with dimensions and file sizes" },
      { category: "Asset Library", text: "List all image assets uploaded to my TikTok account" },
      { category: "Pixels & Tracking", text: "List all TikTok Pixels installed on my account and their event counts" },
      { category: "Account", text: "Show my account info — available balance, currency, and account status" },
    ],
  },
];

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const handleCopy = () => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
  return (
    <button
      onClick={handleCopy}
      className="flex-shrink-0 opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-muted"
      title="Copy to clipboard"
    >
      {copied ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5 text-muted-foreground" />}
    </button>
  );
}

export default function PromptsPage() {
  const [activeTab, setActiveTab] = useState("google");
  const [activeCategory, setActiveCategory] = useState("All");
  const [search, setSearch] = useState("");
  const [copiedAll, setCopiedAll] = useState(false);

  const platform = PLATFORMS.find((p) => p.id === activeTab)!;

  const categories = useMemo(() => {
    const cats = Array.from(new Set(platform.prompts.map((p) => p.category)));
    return ["All", ...cats];
  }, [platform]);

  const filtered = useMemo(() => {
    return platform.prompts.filter((p) => {
      const matchCat = activeCategory === "All" || p.category === activeCategory;
      const matchSearch = !search || p.text.toLowerCase().includes(search.toLowerCase()) || p.category.toLowerCase().includes(search.toLowerCase());
      return matchCat && matchSearch;
    });
  }, [platform, activeCategory, search]);

  const grouped = useMemo(() => {
    const map = new Map<string, typeof filtered>();
    filtered.forEach((p) => {
      if (!map.has(p.category)) map.set(p.category, []);
      map.get(p.category)!.push(p);
    });
    return map;
  }, [filtered]);

  const handleCopyAll = () => {
    const text = filtered.map((p) => `"${p.text}"`).join("\n");
    navigator.clipboard.writeText(text);
    setCopiedAll(true);
    setTimeout(() => setCopiedAll(false), 2000);
  };

  return (
    <Layout>
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">Prompt Library</h1>
            <p className="text-muted-foreground text-sm mt-1">
              Copy any prompt into Claude, ChatGPT, Cursor, or Gemini after connecting your ad accounts via MCP.
            </p>
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground bg-muted rounded-lg px-3 py-2 flex-shrink-0">
            <Sparkles className="w-3.5 h-3.5" />
            {PLATFORMS.reduce((a, p) => a + p.prompts.length, 0)} total prompts
          </div>
        </div>

        {/* Platform tabs */}
        <div className="flex gap-2 flex-wrap">
          {PLATFORMS.map((p) => {
            const active = activeTab === p.id;
            return (
              <button
                key={p.id}
                onClick={() => { setActiveTab(p.id); setActiveCategory("All"); setSearch(""); }}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-all ${
                  active ? p.activeColor + " shadow-sm" : "bg-card border-border text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <p.Icon className="w-4 h-4" />
                {p.name}
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold ${active ? p.badgeColor : "bg-muted text-muted-foreground"}`}>
                  {p.prompts.length}
                </span>
              </button>
            );
          })}
        </div>

        {/* Search + copy all */}
        <div className="flex gap-3 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <Input
              placeholder="Search prompts..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>
          <button
            onClick={handleCopyAll}
            className="flex items-center gap-2 text-xs px-3 py-2 rounded-lg border bg-card hover:bg-muted transition-colors text-muted-foreground hover:text-foreground whitespace-nowrap"
          >
            {copiedAll ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
            Copy all {filtered.length} prompts
          </button>
        </div>

        {/* Category filter pills */}
        <div className="flex gap-2 flex-wrap">
          {categories.map((cat) => {
            const count = cat === "All" ? platform.prompts.length : platform.prompts.filter((p) => p.category === cat).length;
            const active = activeCategory === cat;
            return (
              <button
                key={cat}
                onClick={() => setActiveCategory(cat)}
                className={`text-xs px-3 py-1.5 rounded-full border transition-colors font-medium ${
                  active
                    ? "bg-foreground text-background border-foreground"
                    : "bg-card border-border text-muted-foreground hover:text-foreground hover:border-foreground/30"
                }`}
              >
                {cat}
                <span className={`ml-1.5 ${active ? "opacity-70" : "opacity-50"}`}>{count}</span>
              </button>
            );
          })}
        </div>

        {/* Prompts grouped by category */}
        {filtered.length === 0 ? (
          <div className="text-center py-16 text-muted-foreground">
            <Search className="w-8 h-8 mx-auto mb-3 opacity-30" />
            <p className="text-sm">No prompts match your search</p>
          </div>
        ) : (
          <div className="space-y-6 pb-8">
            {Array.from(grouped.entries()).map(([category, prompts]) => (
              <div key={category}>
                <div className="flex items-center gap-2 mb-3">
                  <h3 className="text-sm font-semibold">{category}</h3>
                  <Badge variant="secondary" className="text-[10px] px-1.5 py-0">{prompts.length}</Badge>
                </div>
                <div className="grid gap-2">
                  {prompts.map((prompt, i) => (
                    <div
                      key={i}
                      className="group flex items-start gap-3 bg-card border rounded-lg px-4 py-3 hover:border-foreground/20 hover:shadow-sm transition-all"
                    >
                      <p className="flex-1 text-sm text-foreground/80 leading-relaxed">
                        "{prompt.text}"
                      </p>
                      <CopyButton text={prompt.text} />
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </Layout>
  );
}
