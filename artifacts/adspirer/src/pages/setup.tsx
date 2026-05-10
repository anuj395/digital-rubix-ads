import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Copy, Check, ExternalLink, BookOpen, Cpu, Download } from "lucide-react";
import { cn } from "@/lib/utils";

const CLAUDE_SKILL = `---
name: digital-rubix-ads
description: Manage ad campaigns across Google Ads, Meta Ads, LinkedIn Ads, and TikTok Ads using the Digital Rubix MCP server. Use when the user wants to analyze performance, research keywords, create campaigns, optimize budgets, manage audiences, or audit ad accounts.
---

Manage advertising campaigns across Google Ads, Meta Ads, LinkedIn Ads, and TikTok Ads using the Digital Rubix MCP server (234 tools — Google Ads 80, Meta Ads 44, LinkedIn Ads 50, TikTok Ads 38, Utilities 18 including a Looker Studio link generator. Covers Google Search/PMax/Display/Demand Gen/YouTube with full extension automation (sitelinks, callouts, call, message, structured snippets, device bids), Meta image/video/carousel/lead-gen, LinkedIn sponsored content with campaign groups, and TikTok in-feed/analytics/audience insights. Includes monitoring alerts, scheduled briefs, industry benchmarks, wasted spend analysis, creative fatigue detection, anomaly detection, and user-defined custom skills across all 4 platforms).

## When to Use This Skill

Activate when the user:
- Asks about ad campaign performance ("How are my Google Ads doing?")
- Wants to research keywords ("Find keywords for my SaaS product")
- Needs to create campaigns ("Launch a Google Search campaign for...")
- Wants budget optimization ("Where am I wasting ad spend?")
- Mentions advertising platforms (Google Ads, Meta, LinkedIn, TikTok)
- Asks about ad accounts or connections ("Which ad platforms are connected?")
- Wants to update targeting, bids, keywords, or creatives

## Required Workflow

**Follow these steps in order. Do not skip steps.**

### Step 1: Check Connected Platforms
Always start here before any ad operation:
- Call \`get_connections_status\`
- Returns connected platforms, connection health, and account names
- If the target platform is not connected, direct the user to https://digitalrubix.co/connections

### Step 2: Save Business Context (First Session)
If no business profile exists:
- Call \`get_business_profile\` — if no profile saved, call \`save_business_profile\`
- Params: businessName, industry, targetAudience, defaultCurrency, defaultLocation, brandVoice
- Once saved, use this context for all campaign creation without re-asking

### Step 3: Identify the Task

| User goal | Workflow | Key tools |
|-----------|----------|-----------|
| View campaign metrics | Performance Analysis | \`google_get_performance\`, \`meta_get_insights\`, \`linkedin_get_analytics\`, \`tiktok_get_reports\` |
| Cross-platform overview | Cross-Platform Dashboard | All performance tools + waste analysis tools |
| Find keywords | Keyword Research | \`google_keyword_suggestions\`, \`google_analyze_search_terms\` |
| Create a campaign | Campaign Creation | Campaign Research first, then platform-specific flow |
| Reduce wasted spend | Budget Optimization | \`google_analyze_wasted_spend\`, \`meta_analyze_wasted_spend\` |
| Switch accounts | Account Management | \`google_switch_account\`, \`google_list_accounts\` |
| Check ad fatigue | Creative Management | \`meta_detect_creative_fatigue\`, \`linkedin_analyze_creative_performance\` |
| Manage keywords | Keyword Management | \`google_add_keywords\`, \`google_remove_keywords\`, \`google_update_keyword\`, \`google_add_negative_keywords\` |
| Add extensions | Ad Extensions | \`google_add_sitelinks\`, \`google_add_callout_extensions\` |
| Change bidding strategy | Bidding | \`google_update_bid_strategy\` |
| Placement analysis | Meta Optimization | \`meta_optimize_placements\` |
| Check quota | Usage | \`get_usage_status\` |

### Step 4: Execute Tools
Always read first (performance, status), then act (create, optimize). Never create a campaign without first checking existing structure.

### Step 5: Summarize and Recommend
Present results in tables. Highlight top performers and underperformers. Propose 2–3 actionable next steps.

---

## Performance Analysis

- **Google Ads:** \`google_get_performance\` — params: lookbackDays (7/14/30/90, default 30), optional customerId
- **Meta Ads:** \`meta_get_insights\` — params: accountId, lookbackDays, optional campaignId (always call \`meta_get_account_info\` first to confirm currency)
- **LinkedIn Ads:** \`linkedin_get_analytics\` — params: accountId, startDate, endDate
- **TikTok Ads:** \`tiktok_get_reports\` — params: advertiserId, lookbackDays

Default to 30-day lookback. Present metrics ordered by spend descending.

---

## Cross-Platform Performance Dashboard

When the user asks for overall performance or cross-platform comparison:

1. Call \`get_connections_status\` to identify active platforms
2. For each connected platform, pull performance in parallel:
   - Google: \`google_get_performance\`
   - Meta: \`meta_get_insights\` (after \`meta_get_account_info\`)
   - LinkedIn: \`linkedin_get_analytics\`
   - TikTok: \`tiktok_get_reports\`
3. Pull waste analysis: \`google_analyze_wasted_spend\`, \`meta_analyze_wasted_spend\`
4. Present unified scorecard with platform, campaigns, spend, CTR, CPA, ROAS, waste, health (🟢🟡🔴)
5. Recommend top 3 actions across all platforms

---

## Campaign Research (run before ANY new campaign)

1. \`WebFetch\` brand website — extract value props, pricing, CTAs, trust signals
2. \`WebSearch\` competitive landscape — find top 3 competitors, pricing, positioning
3. \`WebFetch\` competitor sites — extract their messaging, differentiators
4. \`google_get_performance\` + \`google_analyze_search_terms\` — pull existing ad intelligence
5. Present research brief to user before proceeding

---

## Keyword Research (Google Ads)

1. \`google_keyword_suggestions\` — params: seedKeywords, language, optional customerId
2. \`google_analyze_search_terms\` — find proven converting queries from existing campaigns
3. Group by intent: high (branded, exact service), medium (category), low (informational)
4. Add zero-conversion queries as negatives: \`google_add_negative_keywords\`

---

## Bidding Strategy

Before creating ANY Google Ads campaign, discuss strategy with the user.

| Scenario | Recommended Strategy |
|----------|---------------------|
| New advertiser (no conversion data) | MAXIMIZE_CLICKS — build traffic data first |
| 30+ conversions/month | MAXIMIZE_CONVERSIONS |
| Known target CPA | TARGET_CPA — set at historical average |
| E-commerce with ROAS goals | TARGET_ROAS |
| Brand campaign | MANUAL_CPC |

Change strategy: \`google_update_bid_strategy\` — params: campaignId, biddingStrategy, optional targetCpaMicros/targetRoas

**Never silently pick a bidding strategy. Always explain trade-offs.**

---

## Campaign Creation

### Google Ads Search:
1. Campaign Research
2. \`google_keyword_suggestions\` — keyword research
3. Discuss bidding strategy with user
4. \`google_create_search_campaign\` → \`google_create_ad_group\` → \`google_add_keywords\` → \`google_create_rsa\`
5. Extensions: \`google_add_sitelinks\` (8+) + \`google_add_callout_extensions\` (6+)
6. \`google_list_campaign_extensions\` — verify extensions
7. \`google_get_campaign_structure\` — post-create verification

### Google Ads Performance Max:
1. Campaign Research → \`google_upload_asset\` (images, logos)
2. \`google_create_pmax_campaign\`
3. \`google_add_pmax_search_themes\` (10+ relevant themes)
4. \`google_search_audiences\` → \`google_create_audience\` (audience signals)
5. Add extensions

### Google Ads Demand Gen:
1. \`google_upload_asset\` — landscape (1.91:1) or square images + logo
2. \`google_search_audiences\` — in-market and affinity audiences
3. \`google_create_demandgen_campaign\` — params: campaignName, dailyBudgetMicros, optional targetCpaMicros
4. Runs on YouTube In-Feed, Gmail, Discover. Minimum $20/day recommended.

### Meta Ads:
1. **\`meta_get_account_info\` FIRST** — confirms currency (critical: Indian accounts use INR/paise)
2. Campaign Research
3. \`meta_search_targeting\` — interests, behaviors, demographics
4. \`meta_create_campaign\` → \`meta_create_ad_set\` → \`meta_create_ad_creative\` → \`meta_create_ad\`
5. For lead gen: \`meta_list_lead_forms\` to get form IDs

### LinkedIn Ads:
1. \`linkedin_get_organizations\` — get company pages
2. \`linkedin_list_campaign_groups\` — check existing groups
3. \`linkedin_search_targeting\` — job titles, industries, seniority, skills
4. \`linkedin_create_campaign\` → \`linkedin_create_creative\`

### TikTok Ads:
1. \`tiktok_search_location\` — find geo targets
2. \`tiktok_create_campaign\` → \`tiktok_create_ad_group\` → \`tiktok_upload_asset\` → \`tiktok_create_ad\`

---

## Ad Extensions (Google Ads)

Always add after creating a Google Ads campaign.

### Sitelinks (\`google_add_sitelinks\`):
1. \`WebFetch\` user's homepage — extract navigation links
2. Build list: Homepage, Pricing, About, Contact, Product pages, Blog, FAQ, Free Trial
3. Validate each URL (no 404s)
4. linkText max 25 chars, finalUrl, optional description1/description2 (35 chars each)
5. Target 8+ sitelinks

### Callouts (\`google_add_callout_extensions\`):
1. Extract value props from website
2. Examples: "Free 14-Day Trial", "24/7 Support", "No Setup Fees", "Cancel Anytime"
3. Max 25 chars each, no punctuation, no URLs
4. Target 6+ callouts

---

## Budget Optimization

### Google Wasted Spend:
1. \`google_analyze_wasted_spend\` — keywords spending with zero conversions
2. "Pause" keywords: \`google_update_keyword\` with status PAUSED
3. Irrelevant queries: \`google_add_negative_keywords\` as PHRASE match

### Meta Wasted Spend:
1. \`meta_analyze_wasted_spend\` — ad sets with high spend, zero conversions
2. \`meta_optimize_placements\` — identify worst placements (disable Audience Network if CTR < 0.3%)

### Creative Fatigue (Meta):
1. \`meta_detect_creative_fatigue\` — frequency vs CTR analysis
2. 🔴 HIGH FATIGUE (freq > 3, CTR declining): refresh creative immediately
3. \`meta_duplicate\` to clone winning ad set with new creative

---

## Tool Reference

### Google Ads (85 tools)
Account: \`google_list_accounts\`, \`google_switch_account\`
Campaigns: \`google_list_campaigns\`, \`google_get_performance\`, \`google_pause_campaign\`, \`google_enable_campaign\`, \`google_update_budget\`, \`google_update_campaign\`, \`google_duplicate_campaign\`
Ad Groups: \`google_list_ad_groups\`, \`google_create_ad_group\`, \`google_update_ad_group\`
Keywords: \`google_list_keywords\`, \`google_add_keywords\`, \`google_remove_keywords\`, \`google_update_keyword\`, \`google_add_negative_keywords\`, \`google_keyword_suggestions\`
Ads: \`google_list_ads\`, \`google_create_rsa\`, \`google_suggest_ad_content\`
Targeting: \`google_set_location_targeting\`, \`google_set_device_bids\`, \`google_search_audiences\`, \`google_create_audience\`
Creation: \`google_create_search_campaign\`, \`google_create_display_campaign\`, \`google_create_pmax_campaign\`, \`google_create_demandgen_campaign\`, \`google_create_youtube_campaign\`
Assets: \`google_upload_asset\`
Analysis: \`google_analyze_wasted_spend\`, \`google_analyze_search_terms\`, \`google_get_campaign_structure\`, \`google_update_bid_strategy\`
Extensions: \`google_add_sitelinks\`, \`google_add_callout_extensions\`, \`google_add_call_extension\`, \`google_add_message_extension\`, \`google_add_structured_snippets\`, \`google_list_campaign_extensions\`
PMax: \`google_add_pmax_search_themes\`, \`google_get_pmax_search_themes\`, \`google_remove_pmax_search_themes\`, \`google_add_pmax_audience_signal\`

### Meta Ads (44 tools)
Account: \`meta_get_account_info\` (call first — confirms currency)
Campaigns: \`meta_list_campaigns\`, \`meta_get_insights\`, \`meta_pause_campaign\`, \`meta_enable_campaign\`, \`meta_create_campaign\`, \`meta_update_campaign\`, \`meta_duplicate\`
Ad Sets: \`meta_list_ad_sets\`, \`meta_create_ad_set\`, \`meta_update_ad_set\`
Ads: \`meta_list_ads\`, \`meta_create_ad_creative\`, \`meta_create_ad\`, \`meta_update_ad\`, \`meta_upload_asset\`
Targeting: \`meta_search_targeting\`, \`meta_list_audiences\`, \`meta_create_custom_audience\`, \`meta_list_pixels\`, \`meta_list_instagram_accounts\`
Lead Forms: \`meta_list_lead_forms\`
Analysis: \`meta_analyze_wasted_spend\`, \`meta_detect_creative_fatigue\`, \`meta_optimize_placements\`, \`meta_get_audience_insights\`

### LinkedIn Ads (50 tools)
Campaigns: \`linkedin_list_campaigns\`, \`linkedin_get_analytics\`, \`linkedin_pause_campaign\`, \`linkedin_enable_campaign\`, \`linkedin_update_campaign\`, \`linkedin_create_campaign\`, \`linkedin_clone_campaign\`
Groups: \`linkedin_list_campaign_groups\`
Creatives: \`linkedin_list_creatives\`, \`linkedin_create_creative\`, \`linkedin_upload_asset\`
Targeting: \`linkedin_search_targeting\`, \`linkedin_set_targeting\`
Lead Forms: \`linkedin_create_lead_form\`
Org: \`linkedin_get_organizations\`
Insights: \`linkedin_list_conversions\`, \`linkedin_get_audience_insights\`, \`linkedin_analyze_creative_performance\`
Analysis: \`linkedin_enable_campaign\`, \`linkedin_analyze_wasted_spend\`, \`linkedin_detect_creative_fatigue\`

### TikTok Ads (38 tools)
Campaigns: \`tiktok_list_campaigns\`, \`tiktok_get_reports\`, \`tiktok_pause_campaign\`, \`tiktok_enable_campaign\`, \`tiktok_update_campaign\`, \`tiktok_create_campaign\`
Ad Groups: \`tiktok_list_ad_groups\`, \`tiktok_create_ad_group\`
Ads: \`tiktok_create_ad\`, \`tiktok_get_ad_performance\`
Assets: \`tiktok_upload_asset\`
Targeting: \`tiktok_search_location\`
Analytics: \`tiktok_analyze_wasted_spend\`, \`tiktok_detect_creative_fatigue\`, \`tiktok_get_audience_insights\`, \`tiktok_analyze_geo_performance\`, \`tiktok_explain_anomaly\`, \`tiktok_optimize_budget\`

### Account & Utility (17 tools)
Core: \`echo_test\`, \`get_connections_status\`, \`get_usage_status\`, \`get_business_profile\`, \`save_business_profile\`, \`generate_report_now\`
Benchmarks: \`get_benchmark_context\`, \`audit_conversion_tracking\`
Monitoring: \`create_monitor\`, \`list_monitors\`, \`delete_monitor\`
Scheduling: \`schedule_brief\`, \`list_scheduled_tasks\`, \`manage_scheduled_task\`
Skills: \`list_user_skills\`, \`save_user_skill\`, \`delete_user_skill\`

---

## Troubleshooting

### Nothing Works (MCP Not Responding)
1. Check tool permissions in your AI client — read tools should be "Always allow"
2. Reconnect Digital Rubix connector:
   - Claude web: Settings → Integrations → Disconnect → Reconnect
   - Claude Code: \`claude mcp remove digital-rubix\` → re-add with SSE URL and Bearer token
   - ChatGPT: Settings → Connectors → remove and re-add
   - Cursor: MCP settings → remove and re-add
3. Go to https://digitalrubix.co, log out, log back in, then retry

### One Platform Not Working (Others Work Fine)
- NOT a connectivity issue — the MCP server is reachable
- Reconnect just that platform at https://digitalrubix.co/connections
- OAuth token may have expired

### Other Issues
- **Wrong account:** \`google_switch_account\` to change active account
- **Meta currency confusion:** Always call \`meta_get_account_info\` first — Indian accounts use INR (paise)
- **LinkedIn analytics empty:** Requires minimum campaign spend before analytics available
- **Quota exhausted:** \`get_usage_status\` to check, upgrade at https://digitalrubix.co/pricing`;

const AI_CLIENTS = [
  {
    id: "claude",
    name: "Claude",
    icon: "🟠",
    transport: "SSE",
    steps: [
      { title: "Open Claude Integrations", desc: 'Go to Claude.ai → click your profile icon → "Settings" → "Integrations" → click "+ Add custom connector" (BETA).' },
      { title: "Enter name and URL", desc: 'Name: Digital Rubix — Ads Campaigns\nURL: paste your MCP SSE URL below.\nLeave OAuth Client ID and Secret empty — Claude handles login automatically.' },
      { title: "Click Add, then Connect", desc: 'Click "Add". Claude will show a "Connect" button next to Digital Rubix. Click it — you\'ll be taken to a Digital Rubix login page.' },
      { title: "Log in with your Digital Rubix account", desc: 'Sign in with your email and password. You\'ll be redirected back to Claude automatically — no API key needed.' },
      { title: "Start using it", desc: 'Claude is now connected. Try: "List my Google Ads campaigns" or "Show performance for the last 7 days".' },
    ],
    configSnippet: null,
    note: "Claude uses secure OAuth login — no API key or header setup required. Just enter the URL and log in.",
  },
  {
    id: "claude-code",
    name: "Claude Code",
    icon: "🖥️",
    transport: "SSE",
    steps: [
      { title: "Run the install command", desc: "In your terminal, run the command below to add Digital Rubix to Claude Code." },
      { title: "Verify installation", desc: 'Run `claude mcp list` to confirm "digital-rubix" appears.' },
      { title: "Start using it", desc: 'In any Claude Code session, ask: "Show me my Meta Ads performance for last week"' },
    ],
    configSnippet: (url: string, key: string) => `claude mcp add digital-rubix --transport sse ${url} --header "Authorization: Bearer ${key}"`,
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    icon: "🟢",
    transport: "SSE",
    steps: [
      { title: "Open ChatGPT settings", desc: 'Go to chatgpt.com → Settings → "Connectors" → "Add custom connector"' },
      { title: "Add your MCP URL", desc: 'Enter the Digital Rubix SSE URL and name it "Digital Rubix".' },
      { title: "Set authentication", desc: 'Select "Bearer token" authentication and paste your Digital Rubix API key.' },
      { title: "Save and start chatting", desc: 'Save the connector. Start a new chat and ask: "List my TikTok campaigns"' },
    ],
    configSnippet: null,
  },
  {
    id: "cursor",
    name: "Cursor",
    icon: "⚡",
    transport: "SSE",
    steps: [
      { title: "Open MCP settings", desc: 'In Cursor, press Cmd+Shift+J → Select "MCP" tab → Click "Add new MCP server"' },
      { title: "Configure the server", desc: 'Name: Digital Rubix, Type: SSE, URL: your Digital Rubix MCP URL' },
      { title: "Add authentication header", desc: 'Add header — Key: Authorization, Value: Bearer YOUR_API_KEY' },
      { title: "Use in Cursor chat", desc: 'Open Cursor chat (Cmd+L) and ask: "What are my top Google Ads campaigns this month?"' },
    ],
    configSnippet: (url: string, key: string) => JSON.stringify({
      mcpServers: {
        "digital-rubix": {
          url,
          transport: "sse",
          headers: { Authorization: `Bearer ${key}` }
        }
      }
    }, null, 2),
  },
  {
    id: "gemini",
    name: "Gemini CLI",
    icon: "🔷",
    transport: "SSE",
    steps: [
      { title: "Install Gemini CLI", desc: 'Run `npm install -g @google/gemini-cli` if you haven\'t already.' },
      { title: "Add Digital Rubix as MCP server", desc: 'Run the command below in your terminal to register Digital Rubix. Note: positional URL (no --url flag) and --transport sse are required.' },
      { title: "Verify it was added", desc: 'Run `gemini mcp list` — you should see "digital-rubix" listed.' },
      { title: "Start chatting", desc: 'Run `gemini` and ask: "Show me my LinkedIn Ads analytics"' },
    ],
    configSnippet: (url: string, key: string) => `gemini mcp add digital-rubix ${url} --transport sse --header "Authorization: Bearer ${key}"`,
    note: "If `gemini mcp add` is not recognized, you may have an older version. Update with `npm update -g @google/gemini-cli` (requires Node.js 18+).",
  },
  {
    id: "windsurf",
    name: "Windsurf",
    icon: "🌊",
    transport: "SSE",
    steps: [
      { title: "Open Windsurf settings", desc: 'In Windsurf, click the hamburger menu → Settings → "Cascade" tab → scroll to "Model Context Protocol (MCP) Servers" → click "Add custom server".' },
      { title: "Paste this JSON config", desc: 'Windsurf opens `~/.codeium/windsurf/mcp_config.json` — paste the snippet below into the `mcpServers` block.' },
      { title: "Refresh Cascade", desc: 'Click the refresh icon next to "MCP Servers". Digital Rubix should show as connected with all 234 tools.' },
      { title: "Use in Cascade chat", desc: 'Open Cascade (Cmd+L) and ask: "List my Google Ads campaigns from last 7 days"' },
    ],
    configSnippet: (url: string, key: string) => JSON.stringify({
      mcpServers: {
        "digital-rubix": {
          serverUrl: url,
          headers: { Authorization: `Bearer ${key}` }
        }
      }
    }, null, 2),
  },
  {
    id: "vscode",
    name: "VS Code (Copilot)",
    icon: "🔵",
    transport: "SSE",
    steps: [
      { title: "Enable MCP in VS Code", desc: 'Update VS Code to v1.99 or later. Open Settings (Cmd+,) → search "chat.mcp.enabled" → enable it.' },
      { title: "Open MCP config", desc: 'Press Cmd+Shift+P → type "MCP: Add Server" → choose "HTTP" → paste your URL when prompted.' },
      { title: "Or paste JSON directly", desc: 'Open `.vscode/mcp.json` in your workspace (or the global one via Cmd+Shift+P → "MCP: Open User Configuration") and paste the snippet below.' },
      { title: "Use in Copilot Chat", desc: 'Open Copilot Chat → switch to "Agent" mode → click the tools icon to confirm Digital Rubix is enabled. Ask: "What are my top Meta Ads campaigns?"' },
    ],
    configSnippet: (url: string, key: string) => JSON.stringify({
      servers: {
        "digital-rubix": {
          type: "sse",
          url,
          headers: { Authorization: `Bearer ${key}` }
        }
      }
    }, null, 2),
  },
  {
    id: "cline",
    name: "Cline (VS Code)",
    icon: "🤖",
    transport: "SSE",
    steps: [
      { title: "Install Cline extension", desc: 'In VS Code, install "Cline" from the Marketplace (formerly Claude Dev).' },
      { title: "Open MCP servers", desc: 'Click the Cline icon in the sidebar → click the server icon (top-right) → "Configure MCP Servers".' },
      { title: "Paste JSON config", desc: 'Cline opens `cline_mcp_settings.json` — paste the snippet below into the `mcpServers` block.' },
      { title: "Use in Cline", desc: 'Save the file. Open Cline chat and ask: "Show me my TikTok Ads spend this month"' },
    ],
    configSnippet: (url: string, key: string) => JSON.stringify({
      mcpServers: {
        "digital-rubix": {
          url,
          transportType: "sse",
          headers: { Authorization: `Bearer ${key}` }
        }
      }
    }, null, 2),
  },
  {
    id: "zed",
    name: "Zed",
    icon: "⚡",
    transport: "SSE",
    steps: [
      { title: "Open Zed settings", desc: 'In Zed, press Cmd+, to open settings.json.' },
      { title: "Add the context server", desc: 'Paste the snippet below into your settings.json under the `context_servers` key.' },
      { title: "Restart Zed", desc: 'Quit and reopen Zed. Digital Rubix tools will be available in the assistant panel.' },
      { title: "Use in assistant", desc: 'Open the assistant panel (Cmd+R) and ask: "Run a wasted spend analysis on my Google Ads"' },
    ],
    configSnippet: (url: string, key: string) => JSON.stringify({
      context_servers: {
        "digital-rubix": {
          source: "custom",
          command: "npx",
          args: ["-y", "mcp-remote", url, "--header", `Authorization: Bearer ${key}`]
        }
      }
    }, null, 2),
    note: "Zed uses stdio transport — this config wraps the SSE URL with `mcp-remote` to make it stdio-compatible. No extra install needed (npx fetches it on demand).",
  },
];

export default function SetupPage() {
  const [selected, setSelected] = useState("claude");
  const [activeTab, setActiveTab] = useState<"setup" | "skill">("setup");
  const [copied, setCopied] = useState<string | null>(null);

  const { data } = useQuery({
    queryKey: ["me"],
    queryFn: () => fetch("/api/user/me", { credentials: "include" }).then((r) => r.json()),
  });

  const mcpUrl = `${window.location.protocol}//${window.location.host}/mcp/sse`;
  const apiKey = data?.apiKeys?.[0];
  const displayKey = apiKey ? `${apiKey.keyPrefix}••••••••••••••••` : "YOUR_API_KEY";
  const isKeyAvailable = !!apiKey;

  const copy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopied(id);
    setTimeout(() => setCopied(null), 2000);
  };

  const downloadSkill = () => {
    const blob = new Blob([CLAUDE_SKILL], { type: "text/markdown" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "digital-rubix-skill.md";
    a.click();
    URL.revokeObjectURL(url);
  };

  const client = AI_CLIENTS.find((c) => c.id === selected)!;
  const snippet = client.configSnippet ? client.configSnippet(mcpUrl, isKeyAvailable ? `${apiKey.keyPrefix}...` : "YOUR_API_KEY") : null;

  return (
    <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold">AI Client Setup</h1>
        <p className="text-sm text-muted-foreground mt-1">Connect your AI assistant to Digital Rubix's MCP server in minutes.</p>
      </div>

      {/* Tab switcher */}
      <div className="flex gap-2 border-b border-border overflow-x-auto">
        <button
          onClick={() => setActiveTab("setup")}
          className={cn(
            "flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0",
            activeTab === "setup"
              ? "border-primary text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <Cpu className="w-4 h-4" />
          Connect AI Client
        </button>
        <button
          onClick={() => setActiveTab("skill")}
          className={cn(
            "flex items-center gap-2 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0",
            activeTab === "skill"
              ? "border-primary text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          <BookOpen className="w-4 h-4" />
          Claude Skill
          <span className="ml-1 px-1.5 py-0.5 rounded text-xs bg-blue-100 text-blue-700 font-medium">NEW</span>
        </button>
      </div>

      {activeTab === "setup" && (
        <>
          {!isKeyAvailable && (
            <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4 flex items-start gap-3">
              <div className="text-amber-500 mt-0.5">⚠️</div>
              <div>
                <p className="text-sm font-medium text-amber-500">No API key yet</p>
                <p className="text-sm text-muted-foreground">
                  Go to your <a href="/dashboard" className="underline">dashboard</a> and create an API key first — you'll need it to authenticate with the MCP server.
                </p>
              </div>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-2">
            <Card className="md:col-span-1">
              <CardHeader className="pb-2"><CardTitle className="text-sm">Your credentials</CardTitle></CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground mb-1">MCP Server URL</p>
                  <div className="flex items-center gap-2 bg-muted rounded px-2 py-1.5 font-mono text-xs">
                    <span className="flex-1 truncate text-primary">{mcpUrl}</span>
                    <button onClick={() => copy(mcpUrl, "url")} className="flex-shrink-0">
                      {copied === "url" ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5 text-muted-foreground" />}
                    </button>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground mb-1">API Key</p>
                  <div className="flex items-center gap-2 bg-muted rounded px-2 py-1.5 font-mono text-xs">
                    <span className="flex-1 truncate">{displayKey}</span>
                    {!isKeyAvailable && (
                      <a href="/dashboard" className="text-blue-400 text-xs flex-shrink-0">Create →</a>
                    )}
                  </div>
                </div>
                <div className="pt-1">
                  <p className="text-xs text-muted-foreground mb-1">Auth header format</p>
                  <div className="bg-muted rounded px-2 py-1.5 font-mono text-xs">
                    <div className="text-muted-foreground">Key: <span className="text-foreground">Authorization</span></div>
                    <div className="text-muted-foreground">Value: <span className="text-foreground">Bearer YOUR_API_KEY</span></div>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="md:col-span-2">
              <CardHeader className="pb-2">
                <div className="flex flex-wrap gap-2">
                  {AI_CLIENTS.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => setSelected(c.id)}
                      className={cn(
                        "flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm border transition-colors",
                        selected === c.id
                          ? "bg-primary text-primary-foreground border-primary"
                          : "bg-muted/50 border-border hover:border-primary/50 text-muted-foreground hover:text-foreground"
                      )}
                    >
                      <span>{c.icon}</span>
                      {c.name}
                    </button>
                  ))}
                </div>
              </CardHeader>
              <CardContent className="space-y-4">
                {(client as any).note && (
                  <div className="flex items-start gap-2 bg-blue-50 border border-blue-200 rounded-lg px-3 py-2 text-xs text-blue-800">
                    <span className="text-blue-500 mt-0.5">ℹ️</span>
                    <span>{(client as any).note}</span>
                  </div>
                )}

                <div className="space-y-3">
                  {client.steps.map((step, i) => (
                    <div key={i} className="flex gap-3">
                      <div className="w-6 h-6 rounded-full bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0 text-xs font-semibold text-primary">
                        {i + 1}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{step.title}</p>
                        {step.desc.includes("\n") ? (
                          <div className="text-sm text-muted-foreground space-y-0.5">
                            {step.desc.split("\n").map((line: string, j: number) => (
                              <p key={j}>{line}</p>
                            ))}
                          </div>
                        ) : (
                          <p className="text-sm text-muted-foreground">{step.desc}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {snippet && (
                  <div>
                    <p className="text-xs text-muted-foreground mb-2 font-medium uppercase tracking-wider">Command / Config</p>
                    <div className="relative bg-muted rounded-lg p-3 font-mono text-xs">
                      <pre className="whitespace-pre-wrap break-all text-foreground">{snippet}</pre>
                      <button
                        onClick={() => copy(snippet, "snippet")}
                        className="absolute top-2 right-2 p-1.5 rounded bg-background border hover:bg-muted"
                      >
                        {copied === "snippet" ? <Check className="w-3.5 h-3.5 text-green-500" /> : <Copy className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader><CardTitle className="text-base">Example prompts to try</CardTitle></CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-2">
                {[
                  '"List my Google Ads campaigns sorted by spend"',
                  '"Pause all Meta campaigns with CTR below 0.5%"',
                  '"Show me TikTok performance for the last 30 days"',
                  '"What is my LinkedIn Ads total spend this month?"',
                  '"Create a Google Ads campaign named \'Summer Sale\'"',
                  '"Increase the budget on my top performing Meta campaigns by 20%"',
                ].map((prompt, i) => (
                  <div key={i} className="flex items-start gap-2 bg-muted/50 rounded-lg p-3">
                    <span className="text-blue-400 text-sm flex-shrink-0">→</span>
                    <p className="text-sm text-muted-foreground italic">{prompt}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </>
      )}

      {activeTab === "skill" && (
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-base flex items-center gap-2">
                <BookOpen className="w-4 h-4" />
                Digital Rubix Claude Skill
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-sm text-amber-900 space-y-1 mb-2">
                <p className="font-semibold">Important: Connector comes first</p>
                <p>A Claude Skill is an instruction prompt — it tells Claude <em>how</em> to use Digital Rubix, but it cannot run any tools on its own. You must first add the Digital Rubix <strong>Connector</strong> (MCP server) under the <strong>Connect AI Client</strong> tab above. The Skill only makes Claude smarter about using the tools you've already connected.</p>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-900 space-y-2">
                <p className="font-semibold">What is a Claude Skill?</p>
                <p>
                  A Skill is a set of instructions that tells Claude exactly which tools to call, in what order, and when — for every ad management scenario. Adding this skill makes Claude dramatically smarter: it automatically runs campaign research before creating campaigns, checks for wasted spend, saves your business profile, and delivers cross-platform dashboards in one request.
                </p>
                <p className="font-medium mt-2">How to add it in Claude:</p>
                <ol className="list-decimal list-inside space-y-1 text-blue-800">
                  <li>Go to Claude.ai → click your profile → <strong>Settings</strong></li>
                  <li>Click <strong>Skills</strong> → <strong>+ Create skill</strong> (or edit your existing Digital Rubix skill)</li>
                  <li>Copy the skill below and paste it into the skill editor</li>
                  <li>Name it <strong>"Digital Rubix Ads"</strong> and save</li>
                </ol>
                <p className="text-blue-700 text-xs mt-2">
                  Once added, Claude will automatically use Digital Rubix tools whenever you mention ads — no need to ask it to use the MCP server. This skill covers all 234 tools across Google Ads, Meta, LinkedIn, and TikTok plus Looker Studio dashboards.
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">
                    Skill content ({CLAUDE_SKILL.split("\n").length} lines · {(CLAUDE_SKILL.length / 1024).toFixed(1)} KB)
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={downloadSkill}
                      className="flex items-center gap-2 h-8"
                    >
                      <Download className="w-3.5 h-3.5" /> Download .md
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => copy(CLAUDE_SKILL, "skill")}
                      className="flex items-center gap-2 h-8"
                    >
                      {copied === "skill" ? (
                        <><Check className="w-3.5 h-3.5 text-green-500" /> Copied!</>
                      ) : (
                        <><Copy className="w-3.5 h-3.5" /> Copy Skill</>
                      )}
                    </Button>
                  </div>
                </div>
                <div className="relative rounded-lg border bg-muted/30 overflow-hidden">
                  <textarea
                    readOnly
                    value={CLAUDE_SKILL}
                    className="w-full h-96 p-4 font-mono text-xs bg-transparent resize-none focus:outline-none text-foreground/80 leading-relaxed"
                    onClick={(e) => (e.target as HTMLTextAreaElement).select()}
                  />
                  <div className="absolute bottom-0 left-0 right-0 h-8 bg-gradient-to-t from-muted/80 to-transparent pointer-events-none" />
                </div>
                <p className="text-xs text-muted-foreground mt-2">Click inside the box to select all, or use the Copy button above.</p>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">What the skill enables</CardTitle></CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-3">
                {[
                  { icon: "📊", title: "Performance Analysis", desc: "Claude automatically pulls metrics from all connected platforms when you ask for performance data." },
                  { icon: "🎯", title: "Campaign Creation", desc: "Step-by-step campaign creation with competitive research, keyword research, and bidding strategy discussions baked in." },
                  { icon: "💸", title: "Wasted Spend Detection", desc: "Claude knows to call waste analysis tools and surface keywords/ad sets burning budget with zero results." },
                  { icon: "🔍", title: "Search Term Analysis", desc: "Automatic identification of converting terms to add as keywords and irrelevant queries to negate." },
                  { icon: "📱", title: "Creative Fatigue Detection", desc: "Claude will detect fatigued Meta creatives by comparing frequency vs CTR across your ads." },
                  { icon: "⚡", title: "Cross-Platform Dashboard", desc: "One request like 'how are my ads doing?' triggers a full cross-platform comparison across all connected accounts." },
                ].map((item, i) => (
                  <div key={i} className="flex gap-3 bg-muted/40 rounded-lg p-3">
                    <span className="text-xl flex-shrink-0">{item.icon}</span>
                    <div>
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle className="text-base">Example prompts after adding the skill</CardTitle></CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-2 gap-2">
                {[
                  '"How are all my ads doing this month?"',
                  '"Where am I wasting money across Google and Meta?"',
                  '"Create a Google Search campaign for my SaaS product"',
                  '"My Meta ad frequency is high — what should I do?"',
                  '"Add negative keywords based on my search terms report"',
                  '"Build a Performance Max campaign with my website assets"',
                ].map((prompt, i) => (
                  <div key={i} className="flex items-start gap-2 bg-muted/50 rounded-lg p-3">
                    <span className="text-blue-400 text-sm flex-shrink-0">→</span>
                    <p className="text-sm text-muted-foreground italic">{prompt}</p>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
