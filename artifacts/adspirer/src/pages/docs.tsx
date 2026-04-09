import { useState } from "react";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Zap, ChevronRight, ArrowLeft, BookOpen, Search } from "lucide-react";
import { cn } from "@/lib/utils";

const SECTIONS = [
  {
    id: "introduction",
    title: "Introduction",
    subsections: ["What is Digital Rubix?", "How MCP works", "Quick start"],
  },
  {
    id: "ad-platforms",
    title: "Ad Platforms",
    subsections: ["Google Ads", "Meta Ads", "LinkedIn Ads", "TikTok Ads"],
  },
  {
    id: "ai-clients",
    title: "AI Clients",
    subsections: ["Claude", "ChatGPT", "Cursor", "Gemini", "Claude Code", "Windsurf"],
  },
  {
    id: "api-reference",
    title: "API Reference",
    subsections: ["Authentication", "Tool calls", "Rate limits"],
  },
  {
    id: "faq",
    title: "FAQ",
    subsections: ["Billing", "Security", "Troubleshooting"],
  },
];

const PLATFORM_DOCS = [
  {
    id: "google-ads",
    name: "Google Ads",
    icon: (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="none">
        <path d="M12 2L2 7l10 5 10-5-10-5z" fill="#4285F4"/>
        <path d="M2 17l10 5 10-5M2 12l10 5 10-5" stroke="#34A853" strokeWidth="1.5" fill="none"/>
      </svg>
    ),
    color: "border-blue-200 bg-blue-50",
    iconBg: "bg-white",
    steps: [
      {
        title: "Create a Google Ads Developer Account",
        desc: "To use the Google Ads API, you need a Google Ads Manager Account (MCC) and developer token. Go to Google Ads → Tools → API Center to apply for access.",
        note: "Developer token approval takes 1–3 business days for a basic (test) access token.",
      },
      {
        title: "Set up OAuth 2.0 Credentials",
        desc: "Go to Google Cloud Console → APIs & Services → Credentials → Create OAuth 2.0 Client ID. Choose 'Web application'. Add your Digital Rubix callback URL as an authorized redirect URI.",
        note: "Authorized redirect URI format: https://yourdomain.com/api/oauth/google/callback",
      },
      {
        title: "Add credentials to Digital Rubix",
        desc: "In your Replit Secrets panel, add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET from the OAuth credentials you just created. Also add GOOGLE_ADS_DEVELOPER_TOKEN.",
      },
      {
        title: "Connect your account",
        desc: "Go to your Dashboard → Ad Platforms → Google Ads → Connect. Authorize Digital Rubix to access your Google Ads data. You can connect multiple accounts.",
      },
      {
        title: "Test with your AI",
        desc: "Ask Claude or ChatGPT: \"List my Google Ads campaigns\" to verify the connection is working.",
      },
    ],
    tools: [
      { name: "list_google_campaigns", desc: "List all campaigns with status, budget, and performance metrics" },
      { name: "get_google_campaign", desc: "Get detailed info about a specific campaign" },
      { name: "pause_google_campaign", desc: "Pause a running campaign" },
      { name: "enable_google_campaign", desc: "Enable a paused campaign" },
      { name: "update_google_budget", desc: "Update the daily budget for a campaign" },
      { name: "get_google_performance", desc: "Get performance report (clicks, impressions, cost, conversions)" },
      { name: "list_google_keywords", desc: "List keywords for a campaign or ad group" },
      { name: "get_google_accounts", desc: "List all connected Google Ads accounts" },
    ],
    permissions: ["Google Ads Read access", "Google Ads Write access (for campaign management)", "Google Analytics (optional)"],
    scopes: ["https://www.googleapis.com/auth/adwords", "openid", "email", "profile"],
  },
  {
    id: "meta-ads",
    name: "Meta Ads",
    icon: (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="#1877F2">
        <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z"/>
      </svg>
    ),
    color: "border-blue-200 bg-blue-50",
    iconBg: "bg-white",
    steps: [
      {
        title: "Create a Meta Developer App",
        desc: "Go to developers.facebook.com → My Apps → Create App. Choose 'Business' as the app type. This is required to access the Meta Ads API.",
      },
      {
        title: "Add Marketing API product",
        desc: "In your app dashboard, click 'Add Product' and add the Marketing API. This gives your app access to create and manage ads.",
        note: "You'll need a verified Meta Business account to add the Marketing API.",
      },
      {
        title: "Configure OAuth settings",
        desc: "In your app settings, go to Facebook Login → Settings. Add your Digital Rubix callback URL to 'Valid OAuth Redirect URIs'.",
        note: "Callback URL: https://yourdomain.com/api/oauth/meta/callback",
      },
      {
        title: "Get App ID and Secret",
        desc: "From the app dashboard, copy your App ID and App Secret. Add them to Replit Secrets as META_APP_ID and META_APP_SECRET.",
      },
      {
        title: "Connect your account",
        desc: "Go to Dashboard → Ad Platforms → Meta Ads → Connect. Authorize access to your Facebook Pages and ad accounts.",
      },
    ],
    tools: [
      { name: "list_meta_campaigns", desc: "List all Meta ad campaigns across accounts" },
      { name: "get_meta_campaign", desc: "Get campaign details including objective and budget" },
      { name: "pause_meta_campaign", desc: "Pause an active campaign" },
      { name: "enable_meta_campaign", desc: "Reactivate a paused campaign" },
      { name: "list_meta_adsets", desc: "List ad sets within a campaign" },
      { name: "get_meta_insights", desc: "Fetch performance insights (reach, impressions, spend, ROAS)" },
      { name: "create_meta_campaign", desc: "Create a new ad campaign with specified objective" },
      { name: "update_meta_budget", desc: "Update campaign or ad set budget" },
    ],
    permissions: ["ads_management", "ads_read", "business_management", "read_insights"],
    scopes: ["ads_management", "ads_read", "business_management", "read_insights"],
  },
  {
    id: "linkedin-ads",
    name: "LinkedIn Ads",
    icon: (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="#0A66C2">
        <path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433c-1.144 0-2.063-.926-2.063-2.065 0-1.138.92-2.063 2.063-2.063 1.14 0 2.064.925 2.064 2.063 0 1.139-.925 2.065-2.064 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/>
      </svg>
    ),
    color: "border-sky-200 bg-sky-50",
    iconBg: "bg-white",
    steps: [
      {
        title: "Create a LinkedIn Developer App",
        desc: "Go to developer.linkedin.com → My Apps → Create App. Associate it with a LinkedIn Company Page (required for ad management).",
      },
      {
        title: "Request Marketing API access",
        desc: "Under Products in your app, request access to 'Marketing Developer Platform'. LinkedIn reviews these requests manually.",
        note: "This can take 1–5 business days. Make sure your app description clearly explains ad management use.",
      },
      {
        title: "Add OAuth redirect URL",
        desc: "In Auth settings, add your callback URL: https://yourdomain.com/api/oauth/linkedin/callback",
      },
      {
        title: "Get Client ID and Secret",
        desc: "Copy Client ID and Client Secret from the Auth tab. Add to Replit Secrets as LINKEDIN_CLIENT_ID and LINKEDIN_CLIENT_SECRET.",
      },
      {
        title: "Connect your account",
        desc: "Go to Dashboard → Ad Platforms → LinkedIn Ads → Connect. Authorize Digital Rubix to access your LinkedIn Campaign Manager.",
      },
    ],
    tools: [
      { name: "list_linkedin_campaigns", desc: "List LinkedIn ad campaigns" },
      { name: "get_linkedin_campaign", desc: "Get campaign details" },
      { name: "pause_linkedin_campaign", desc: "Pause a campaign" },
      { name: "enable_linkedin_campaign", desc: "Enable a paused campaign" },
      { name: "get_linkedin_analytics", desc: "Get campaign analytics (impressions, clicks, spend)" },
      { name: "list_linkedin_accounts", desc: "List all accessible ad accounts" },
      { name: "update_linkedin_budget", desc: "Update campaign budget" },
    ],
    permissions: ["r_ads", "rw_ads", "r_ads_reporting", "r_basicprofile", "r_emailaddress"],
    scopes: ["r_ads", "rw_ads", "r_ads_reporting"],
  },
  {
    id: "tiktok-ads",
    name: "TikTok Ads",
    icon: (
      <svg viewBox="0 0 24 24" className="w-6 h-6" fill="currentColor">
        <path d="M19.59 6.69a4.83 4.83 0 01-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 01-2.88 2.5 2.89 2.89 0 01-2.89-2.89 2.89 2.89 0 012.89-2.89c.28 0 .54.04.79.1V9.01a6.35 6.35 0 00-.79-.05 6.34 6.34 0 00-6.34 6.34 6.34 6.34 0 006.34 6.34 6.34 6.34 0 006.33-6.34V8.75a8.27 8.27 0 004.84 1.56V6.85a4.85 4.85 0 01-1.07-.16z"/>
      </svg>
    ),
    color: "border-pink-200 bg-pink-50",
    iconBg: "bg-white",
    steps: [
      {
        title: "Create a TikTok for Business Developer Account",
        desc: "Go to ads.tiktok.com → Tools → TikTok for Developers. Create a developer account and then create a new app.",
      },
      {
        title: "Apply for Marketing API access",
        desc: "In your app settings, apply for the Marketing API. Fill in your business information and use case description.",
        note: "TikTok reviews Marketing API applications. It can take 3–7 days.",
      },
      {
        title: "Configure redirect URL",
        desc: "Add your callback URL in the app settings: https://yourdomain.com/api/oauth/tiktok/callback",
      },
      {
        title: "Get App ID and Secret",
        desc: "Copy App ID and App Secret from your developer app. Add to Replit Secrets as TIKTOK_APP_ID and TIKTOK_APP_SECRET.",
      },
      {
        title: "Connect your account",
        desc: "Go to Dashboard → Ad Platforms → TikTok Ads → Connect. Authorize Digital Rubix to access your TikTok Ads Manager.",
      },
    ],
    tools: [
      { name: "list_tiktok_campaigns", desc: "List TikTok ad campaigns" },
      { name: "get_tiktok_campaign", desc: "Get campaign details" },
      { name: "pause_tiktok_campaign", desc: "Pause an active campaign" },
      { name: "enable_tiktok_campaign", desc: "Enable a paused campaign" },
      { name: "get_tiktok_reports", desc: "Fetch performance reports" },
      { name: "list_tiktok_adgroups", desc: "List ad groups within a campaign" },
      { name: "update_tiktok_budget", desc: "Update campaign budget" },
    ],
    permissions: ["Ad account read", "Ad account write", "Campaign management", "Analytics read"],
    scopes: ["advertiser_read", "advertiser_write", "report_read"],
  },
];

const AI_CLIENT_DOCS = [
  {
    id: "claude",
    name: "Claude (Claude.ai)",
    icon: "🟠",
    steps: [
      { title: "Open Claude.ai", desc: "Go to claude.ai and sign in to your account." },
      { title: "Navigate to Settings", desc: "Click your profile picture → Settings → Integrations." },
      { title: "Add MCP Server", desc: "Click 'Add MCP server'. Enter a name like 'Digital Rubix Ads'." },
      { title: "Enter your MCP URL", desc: "Paste your MCP server URL from your Dashboard → MCP Setup page." },
      { title: "Add authentication", desc: "In the Authentication section, add a header: Key = Authorization, Value = Bearer YOUR_API_KEY" },
      { title: "Save and test", desc: "Click Save. Ask Claude: \"List my Google Ads campaigns\" to test the connection." },
    ],
    note: "Claude supports SSE (Server-Sent Events) MCP transport, which Digital Rubix uses.",
    example: "\"Show me all my Google Ads campaigns with their current status and daily budget\"",
  },
  {
    id: "claude-code",
    name: "Claude Code (Terminal)",
    icon: "🖥️",
    steps: [
      { title: "Install Claude Code", desc: "Install Claude CLI from claude.ai/code or run: npm install -g @anthropic-ai/claude-code" },
      { title: "Add Digital Rubix as MCP server", desc: "Run the following command in your terminal:", codeSnippet: 'claude mcp add digital-rubix --transport sse https://yourdomain.com/mcp/sse --header "Authorization: Bearer YOUR_API_KEY"' },
      { title: "Verify installation", desc: "Run: claude mcp list — you should see 'digital-rubix' in the list." },
      { title: "Start using", desc: "In any Claude Code session, ask: \"Show me my Meta Ads performance for last week\"" },
    ],
    note: "Replace YOUR_API_KEY with the API key from your Dashboard.",
    example: "claude -p 'Pause all Google Ads campaigns with ROAS below 1.5x and show me the list'",
  },
  {
    id: "chatgpt",
    name: "ChatGPT",
    icon: "🟢",
    steps: [
      { title: "Go to ChatGPT Settings", desc: "Open chatgpt.com → click your profile → Settings." },
      { title: "Open Connectors", desc: "Navigate to the Connectors section and click 'Add custom connector'." },
      { title: "Add your MCP URL", desc: "Enter your Digital Rubix MCP URL. Name it 'Digital Rubix Ads'." },
      { title: "Set authentication", desc: "Select 'Bearer token' authentication and paste your Digital Rubix API key." },
      { title: "Save and test", desc: "Save the connector. Start a new chat and ask: \"List my TikTok ad campaigns\"" },
    ],
    note: "ChatGPT supports MCP through custom connectors (available to Plus/Pro users).",
    example: "\"Compare my Google Ads and Meta Ads performance this month and suggest where to shift budget\"",
  },
  {
    id: "cursor",
    name: "Cursor",
    icon: "⚡",
    steps: [
      { title: "Open MCP Settings", desc: "In Cursor, press Cmd+Shift+J (Mac) or Ctrl+Shift+J (Windows) → Select the 'MCP' tab." },
      { title: "Add New MCP Server", desc: "Click 'Add new MCP server'." },
      { title: "Configure the connection", desc: "Enter: Name = Digital Rubix, Type = SSE, URL = your MCP URL from the dashboard." },
      { title: "Add authentication header", desc: "Click 'Add header': Key = Authorization, Value = Bearer YOUR_API_KEY" },
      { title: "Use in Cursor chat", desc: "Open Cursor chat (Cmd+L) and ask about your ad campaigns." },
    ],
    configSnippet: `{
  "mcpServers": {
    "digital-rubix": {
      "url": "https://yourdomain.com/mcp/sse",
      "transport": "sse",
      "headers": {
        "Authorization": "Bearer YOUR_API_KEY"
      }
    }
  }
}`,
    note: "You can also add this JSON directly to your ~/.cursor/mcp.json file.",
    example: "\"What are my top 5 Meta ad sets by conversion rate this week?\"",
  },
  {
    id: "gemini",
    name: "Gemini CLI",
    icon: "🔷",
    steps: [
      { title: "Install Gemini CLI", desc: "Run: npm install -g @google-ai/gemini-cli (requires Node.js 18+)" },
      { title: "Add Digital Rubix as MCP server", desc: "Run:", codeSnippet: 'gemini mcp add digital-rubix --url https://yourdomain.com/mcp/sse --header "Authorization: Bearer YOUR_API_KEY"' },
      { title: "Start chatting", desc: "Run 'gemini' and ask about your ad campaigns." },
    ],
    note: "Gemini CLI MCP support requires Gemini CLI version 0.3.0 or later.",
    example: "\"Give me a weekly performance summary across all my ad platforms\"",
  },
];

export default function DocsPage() {
  const [activeSection, setActiveSection] = useState("introduction");
  const [activePlatform, setActivePlatform] = useState("google-ads");
  const [activeAI, setActiveAI] = useState("claude");

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <nav className="border-b px-6 py-4 flex items-center justify-between sticky top-0 bg-white/95 backdrop-blur z-40">
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 bg-blue-600 rounded-lg flex items-center justify-center">
            <Zap className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="font-bold text-sm leading-tight block">Digital Rubix</span>
            <span className="text-xs text-muted-foreground">Ads Campaigns</span>
          </div>
        </Link>
        <div className="flex items-center gap-4">
          <Link href="/" className="text-sm text-muted-foreground hover:text-foreground flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" /> Back to home
          </Link>
          <Link href="/sign-up">
            <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white">Start Free Trial</Button>
          </Link>
        </div>
      </nav>

      <div className="flex max-w-7xl mx-auto">
        {/* Sidebar */}
        <aside className="hidden md:block w-64 border-r min-h-screen sticky top-16 h-[calc(100vh-64px)] overflow-y-auto">
          <div className="p-4 border-b">
            <div className="flex items-center gap-2 bg-gray-100 rounded-lg px-3 py-2 text-sm text-muted-foreground">
              <Search className="w-3.5 h-3.5" />
              <span>Search docs...</span>
            </div>
          </div>
          <nav className="p-4 space-y-1">
            {SECTIONS.map((section) => (
              <div key={section.id}>
                <button
                  onClick={() => setActiveSection(section.id)}
                  className={cn(
                    "w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition-colors",
                    activeSection === section.id
                      ? "bg-blue-50 text-blue-600"
                      : "text-gray-600 hover:text-gray-900 hover:bg-gray-50"
                  )}
                >
                  {section.title}
                </button>
              </div>
            ))}
          </nav>
        </aside>

        {/* Main content */}
        <main className="flex-1 max-w-4xl px-8 py-10">

          {/* Introduction */}
          <section id="introduction" className="mb-16">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-10 h-10 bg-blue-50 rounded-xl flex items-center justify-center">
                <BookOpen className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h1 className="text-3xl font-bold text-gray-900">Documentation</h1>
                <p className="text-muted-foreground">Complete guide to Digital Rubix — Ads Campaigns</p>
              </div>
            </div>

            <div className="prose prose-gray max-w-none">
              <div className="bg-blue-50 border border-blue-100 rounded-xl p-6 mb-8">
                <h2 className="text-xl font-bold text-gray-900 mt-0 mb-3">What is Digital Rubix — Ads Campaigns?</h2>
                <p className="text-gray-700 mb-0">
                  Digital Rubix is a hosted <strong>MCP (Model Context Protocol) server</strong> that connects your advertising accounts (Google Ads, Meta Ads, LinkedIn Ads, TikTok Ads) to AI assistants like Claude, ChatGPT, Cursor, and Gemini. Once connected, you can manage all your campaigns through natural language — no dashboards, no manual exports.
                </p>
              </div>

              <h2 className="text-xl font-bold text-gray-900 mb-4">How MCP works</h2>
              <div className="grid md:grid-cols-3 gap-4 mb-8">
                {[
                  { step: "1", title: "Connect ad accounts", desc: "You authorize Digital Rubix via OAuth to read and manage your ad accounts. We store only the tokens, never your credentials." },
                  { step: "2", title: "AI calls MCP tools", desc: "When you ask Claude or ChatGPT a question, it calls Digital Rubix's MCP tools to fetch or update data on your behalf." },
                  { step: "3", title: "Results returned to AI", desc: "Digital Rubix fetches real-time data from the ad platforms and returns it to your AI, which presents the answer in natural language." },
                ].map(({ step, title, desc }) => (
                  <div key={step} className="bg-white border border-gray-200 rounded-xl p-5">
                    <div className="w-7 h-7 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold mb-3">{step}</div>
                    <h3 className="font-semibold text-gray-900 mb-2">{title}</h3>
                    <p className="text-sm text-muted-foreground">{desc}</p>
                  </div>
                ))}
              </div>

              <h2 className="text-xl font-bold text-gray-900 mb-4">Quick start (5 minutes)</h2>
              <div className="space-y-3 mb-8">
                {[
                  { num: "1", text: "Sign up at digitalrubix.com and create your account" },
                  { num: "2", text: "Go to Dashboard → Ad Platforms and connect at least one ad account via OAuth" },
                  { num: "3", text: "Go to Dashboard → API Keys and create an API key" },
                  { num: "4", text: "Go to Dashboard → MCP Setup and follow the guide for your AI client (Claude, ChatGPT, Cursor, etc.)" },
                  { num: "5", text: "Ask your AI: \"List my Google Ads campaigns\" to confirm everything is working" },
                ].map(({ num, text }) => (
                  <div key={num} className="flex items-start gap-3">
                    <div className="w-6 h-6 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center text-xs font-bold flex-shrink-0 mt-0.5">{num}</div>
                    <p className="text-sm text-gray-700">{text}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Ad Platforms */}
          <section id="ad-platforms" className="mb-16">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Ad Platform Setup</h2>
            <p className="text-muted-foreground mb-8">Complete setup guides for each ad platform. Each platform requires its own OAuth app — follow the steps below carefully.</p>

            {/* Platform Tabs */}
            <div className="flex flex-wrap gap-2 mb-8">
              {PLATFORM_DOCS.map((p) => (
                <button
                  key={p.id}
                  onClick={() => setActivePlatform(p.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors",
                    activePlatform === p.id
                      ? "bg-blue-600 border-blue-600 text-white"
                      : "bg-white border-gray-200 text-gray-700 hover:border-blue-300"
                  )}
                >
                  <span className="w-4 h-4 flex items-center justify-center">{p.icon}</span>
                  {p.name}
                </button>
              ))}
            </div>

            {PLATFORM_DOCS.filter((p) => p.id === activePlatform).map((platform) => (
              <div key={platform.id}>
                <div className={cn("border rounded-2xl p-6 mb-6", platform.color)}>
                  <div className="flex items-center gap-3 mb-4">
                    <div className="w-10 h-10 bg-white rounded-xl flex items-center justify-center border">
                      {platform.icon}
                    </div>
                    <h3 className="text-xl font-bold text-gray-900">{platform.name} Setup</h3>
                  </div>

                  <div className="space-y-6">
                    {platform.steps.map((step, i) => (
                      <div key={i} className="flex gap-4">
                        <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">{i + 1}</div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900 mb-1">{step.title}</h4>
                          <p className="text-sm text-gray-700 mb-2">{step.desc}</p>
                          {step.note && (
                            <div className="bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-800">
                              ⚠️ {step.note}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div className="bg-white border border-gray-200 rounded-xl p-5">
                    <h4 className="font-semibold text-gray-900 mb-3">Required OAuth Scopes</h4>
                    <ul className="space-y-1">
                      {platform.scopes.map((s) => (
                        <li key={s} className="flex items-center gap-2 text-sm text-gray-700">
                          <ChevronRight className="w-3.5 h-3.5 text-blue-500" />
                          <code className="bg-gray-100 px-1.5 py-0.5 rounded text-xs">{s}</code>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="bg-white border border-gray-200 rounded-xl p-5">
                    <h4 className="font-semibold text-gray-900 mb-3">Available MCP Tools</h4>
                    <ul className="space-y-2">
                      {platform.tools.slice(0, 5).map((t) => (
                        <li key={t.name}>
                          <code className="text-xs bg-gray-100 px-1.5 py-0.5 rounded text-blue-700">{t.name}</code>
                          <span className="text-xs text-muted-foreground ml-2">{t.desc}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            ))}
          </section>

          {/* AI Clients */}
          <section id="ai-clients" className="mb-16">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">AI Client Integration</h2>
            <p className="text-muted-foreground mb-8">Connect Digital Rubix to your preferred AI assistant. You'll need your MCP Server URL and API key from the dashboard.</p>

            <div className="flex flex-wrap gap-2 mb-8">
              {AI_CLIENT_DOCS.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setActiveAI(c.id)}
                  className={cn(
                    "flex items-center gap-2 px-4 py-2 rounded-lg border text-sm font-medium transition-colors",
                    activeAI === c.id
                      ? "bg-blue-600 border-blue-600 text-white"
                      : "bg-white border-gray-200 text-gray-700 hover:border-blue-300"
                  )}
                >
                  <span>{c.icon}</span>
                  {c.name}
                </button>
              ))}
            </div>

            {AI_CLIENT_DOCS.filter((c) => c.id === activeAI).map((client) => (
              <div key={client.id}>
                <div className="bg-white border border-gray-200 rounded-2xl p-6 mb-6">
                  <h3 className="text-xl font-bold text-gray-900 mb-6">{client.icon} {client.name} Setup</h3>
                  <div className="space-y-5">
                    {client.steps.map((step, i) => (
                      <div key={i} className="flex gap-4">
                        <div className="w-7 h-7 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold flex-shrink-0">{i + 1}</div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900 mb-1">{step.title}</h4>
                          <p className="text-sm text-gray-700 mb-2">{step.desc}</p>
                          {step.codeSnippet && (
                            <div className="bg-gray-900 text-green-400 rounded-lg px-4 py-3 font-mono text-xs overflow-x-auto">
                              {step.codeSnippet}
                            </div>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>

                  {client.configSnippet && (
                    <div className="mt-6">
                      <p className="text-sm font-medium text-gray-700 mb-2">Configuration file (mcp.json):</p>
                      <div className="bg-gray-900 text-green-400 rounded-lg px-4 py-3 font-mono text-xs overflow-x-auto">
                        <pre>{client.configSnippet}</pre>
                      </div>
                    </div>
                  )}

                  {client.note && (
                    <div className="mt-4 bg-blue-50 border border-blue-100 rounded-lg px-4 py-3 text-sm text-blue-800">
                      ℹ️ {client.note}
                    </div>
                  )}
                </div>

                <div className="bg-gray-50 border border-gray-200 rounded-xl p-5">
                  <h4 className="font-semibold text-gray-800 mb-2">Example prompt to try:</h4>
                  <p className="text-sm text-muted-foreground italic">{client.example}</p>
                </div>
              </div>
            ))}
          </section>

          {/* API Reference */}
          <section id="api-reference" className="mb-16">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">API Reference</h2>
            <p className="text-muted-foreground mb-8">Technical details about authentication and rate limits.</p>

            <div className="space-y-6">
              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Authentication</h3>
                <p className="text-sm text-gray-700 mb-4">All API requests are authenticated using Bearer tokens. Your API key is generated from the Dashboard.</p>
                <div className="bg-gray-900 text-green-400 rounded-lg px-4 py-3 font-mono text-xs mb-4">
                  Authorization: Bearer dr_live_xxxxxxxxxxxxxxxxxxxx
                </div>
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="font-medium text-gray-700 mb-2">MCP Server URL</p>
                    <code className="text-xs bg-gray-200 px-2 py-1 rounded">https://yourdomain.com/mcp/sse</code>
                  </div>
                  <div className="bg-gray-50 rounded-lg p-4">
                    <p className="font-medium text-gray-700 mb-2">Transport</p>
                    <code className="text-xs bg-gray-200 px-2 py-1 rounded">SSE (Server-Sent Events)</code>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Tool Call Limits by Plan</h3>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left py-2 text-gray-600">Plan</th>
                        <th className="text-left py-2 text-gray-600">Tool Calls/Month</th>
                        <th className="text-left py-2 text-gray-600">Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y">
                      {[
                        { plan: "Free", calls: "15", price: "$0" },
                        { plan: "Plus", calls: "150", price: "$49" },
                        { plan: "Pro", calls: "600", price: "$99" },
                        { plan: "Max", calls: "3,000", price: "$199" },
                      ].map((row) => (
                        <tr key={row.plan}>
                          <td className="py-2 font-medium">{row.plan}</td>
                          <td className="py-2 text-gray-700">{row.calls}</td>
                          <td className="py-2 text-gray-700">{row.price}/mo</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <p className="text-xs text-muted-foreground mt-3">Tool calls reset on the 1st of each month. Unused calls do not roll over.</p>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <h3 className="font-semibold text-gray-900 mb-4">What counts as a tool call?</h3>
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="font-medium text-gray-700 mb-2 text-green-700">✅ Counts as a tool call:</p>
                    <ul className="space-y-1 text-gray-600">
                      <li>• Pulling campaign performance data</li>
                      <li>• Pausing or enabling a campaign</li>
                      <li>• Creating a new ad campaign</li>
                      <li>• Updating a budget</li>
                      <li>• Listing keywords or ad sets</li>
                      <li>• Fetching analytics reports</li>
                    </ul>
                  </div>
                  <div>
                    <p className="font-medium text-gray-700 mb-2 text-red-600">❌ Does NOT count:</p>
                    <ul className="space-y-1 text-gray-600">
                      <li>• AI reasoning and thinking</li>
                      <li>• Failed/errored requests</li>
                      <li>• Rate-limited requests</li>
                      <li>• Connecting/disconnecting accounts</li>
                      <li>• Viewing your dashboard</li>
                      <li>• Generating API keys</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* FAQ */}
          <section id="faq" className="mb-16">
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Frequently Asked Questions</h2>
            <p className="text-muted-foreground mb-8">Common questions about Digital Rubix.</p>

            <div className="space-y-4">
              {[
                {
                  q: "Is my ad account data secure?",
                  a: "Yes. We use OAuth 2.0 to connect to your ad platforms — we never see or store your passwords. Your access tokens are encrypted at rest. We only access the data you explicitly authorize.",
                },
                {
                  q: "Can I connect multiple ad accounts?",
                  a: "Yes. You can connect multiple accounts per platform. For example, if you manage multiple Google Ads accounts, you can connect all of them and your AI can query any of them.",
                },
                {
                  q: "What happens when I hit my tool call limit?",
                  a: "The MCP server will return an error message when you've exceeded your plan's monthly tool call limit. Your AI will inform you. You can upgrade your plan at any time to get more calls.",
                },
                {
                  q: "Does the AI have write access to my ad accounts?",
                  a: "Write access (creating, pausing, modifying campaigns) depends on which OAuth scopes you authorize. You can grant read-only access if you prefer. Write operations also consume tool calls.",
                },
                {
                  q: "Can I revoke access at any time?",
                  a: "Yes. Go to Dashboard → Ad Platforms and click 'Disconnect' next to any platform. You can also revoke access directly from the ad platform's settings page.",
                },
                {
                  q: "Which AI models support MCP?",
                  a: "Any AI that supports the Model Context Protocol can use Digital Rubix. This includes Claude (claude.ai), Claude Code, ChatGPT (via connectors), Cursor, Gemini CLI, Windsurf, and Codex.",
                },
                {
                  q: "Do tool calls reset monthly?",
                  a: "Yes. Your tool call count resets on the 1st of each calendar month. Unused calls do not roll over to the next month.",
                },
                {
                  q: "Can I cancel my subscription?",
                  a: "Yes, you can cancel at any time from Dashboard → Settings → Subscription. You'll continue to have access until the end of your billing period.",
                },
              ].map((item, i) => (
                <div key={i} className="bg-white border border-gray-200 rounded-xl p-6">
                  <h3 className="font-semibold text-gray-900 mb-2">{item.q}</h3>
                  <p className="text-sm text-gray-700">{item.a}</p>
                </div>
              ))}
            </div>
          </section>

          {/* CTA */}
          <div className="bg-blue-600 rounded-2xl p-8 text-center">
            <h3 className="text-xl font-bold text-white mb-2">Ready to get started?</h3>
            <p className="text-blue-100 mb-6">Create your account and connect your first ad platform in minutes.</p>
            <Link href="/sign-up">
              <Button className="bg-white text-blue-600 hover:bg-blue-50">
                Start for free <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
          </div>
        </main>
      </div>
    </div>
  );
}
