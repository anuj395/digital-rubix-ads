import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { ArrowRight, Zap, MessageSquare, BarChart3, Shield, CheckCircle2, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";
import { PublicNav, PublicFooter } from "@/components/public-layout";

const AI_CLIENTS = [
  { name: "Claude",       color: "bg-orange-500",  letter: "C" },
  { name: "Claude Code",  color: "bg-amber-600",   letter: "CC" },
  { name: "ChatGPT",      color: "bg-emerald-500", letter: "G" },
  { name: "Cursor",       color: "bg-blue-500",    letter: "Cu" },
  { name: "Gemini CLI",   color: "bg-purple-500",  letter: "Ge" },
  { name: "Windsurf",     color: "bg-teal-500",    letter: "W" },
  { name: "VS Code",      color: "bg-sky-600",     letter: "VS" },
  { name: "Cline",        color: "bg-indigo-500",  letter: "Cl" },
  { name: "Zed",          color: "bg-rose-500",    letter: "Z" },
];

const AD_PLATFORMS = [
  { name: "Google Ads",   icon: "🟡" },
  { name: "Meta Ads",     icon: "🔵" },
  { name: "LinkedIn Ads", icon: "🔷" },
  { name: "TikTok Ads",   icon: "⬛" },
];

const FEATURES = [
  { icon: MessageSquare, title: "Natural language control",   desc: "Tell your AI \"pause all campaigns with ROAS below 2x\" and watch it execute instantly across every platform." },
  { icon: BarChart3,     title: "Cross-platform analytics",  desc: "Ask Claude to compare your Google Ads and Meta performance side-by-side without touching a single dashboard." },
  { icon: Zap,           title: "One-click MCP setup",       desc: "Connect in 30 seconds. Add your API key to Claude or ChatGPT and start managing ads immediately." },
  { icon: Shield,        title: "Secure OAuth connections",  desc: "Your ad accounts connect via official OAuth. We never store your ad platform passwords." },
];

const EXAMPLE_PROMPTS = [
  '"Show me my top 5 Google campaigns by ROAS this month"',
  '"Pause all Meta ad sets spending more than $50/day with under 1% CTR"',
  '"Create a LinkedIn awareness campaign for our new product launch"',
  '"Increase the budget on my TikTok campaigns that are converting well"',
  '"Give me a full performance summary across all platforms for last week"',
];

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-white text-foreground">
      <PublicNav />

      {/* Hero */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-12 sm:pt-24 pb-16 sm:pb-20 text-center">
        <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-full px-3 sm:px-4 py-1.5 text-xs sm:text-sm text-blue-600 mb-8 max-w-full">
          <Zap className="w-3.5 h-3.5 flex-shrink-0" />
          <span className="truncate">MCP Server for Advertising — works with Claude, ChatGPT &amp; more</span>
        </div>

        <h1 className="text-4xl sm:text-5xl md:text-7xl font-extrabold tracking-tight mb-6 text-gray-900 break-words">
          Manage ads with<br />
          <span className="bg-gradient-to-r from-blue-600 to-cyan-500 bg-clip-text text-transparent">
            AI agents.
          </span>
        </h1>

        <p className="text-base sm:text-lg md:text-xl text-muted-foreground max-w-2xl mx-auto mb-10">
          Connect your Google Ads, Meta Ads, LinkedIn Ads, and TikTok Ads to Claude, ChatGPT, or any AI assistant. Create campaigns, pause spend, and pull reports — all through natural language.
        </p>

        <div className="flex flex-col sm:flex-row gap-4 justify-center mb-16">
          <Link href="/sign-up">
            <Button size="lg" className="bg-blue-600 hover:bg-blue-700 text-white px-8">
              Start for free <ArrowRight className="w-4 h-4 ml-2" />
            </Button>
          </Link>
          <Link href="/pricing">
            <Button size="lg" variant="outline" className="px-8">View pricing</Button>
          </Link>
        </div>

        <div className="flex flex-wrap justify-center gap-4 mb-4">
          {AD_PLATFORMS.map((p) => (
            <div key={p.name} className="flex items-center gap-2 bg-gray-50 border border-gray-200 rounded-full px-4 py-2 text-sm text-gray-700">
              <span>{p.icon}</span><span>{p.name}</span>
            </div>
          ))}
        </div>
        <p className="text-muted-foreground text-sm">All major ad platforms. One MCP connection.</p>
      </section>

      {/* AI Clients */}
      <section className="border-y bg-gray-50 py-16">
        <div className="max-w-7xl mx-auto px-6">
          <p className="text-center text-muted-foreground text-sm uppercase tracking-widest mb-10">Works with every major AI assistant</p>
          <div className="flex flex-wrap justify-center gap-6">
            {AI_CLIENTS.map((client) => (
              <div key={client.name} className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-5 py-3 shadow-sm">
                <div className={cn("w-8 h-8 rounded-lg flex items-center justify-center text-white text-xs font-bold", client.color)}>
                  {client.letter}
                </div>
                <span className="text-gray-700 font-medium">{client.name}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section id="how-it-works" className="max-w-7xl mx-auto px-4 sm:px-6 py-16 sm:py-24">
        <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4 text-gray-900">How it works</h2>
        <p className="text-muted-foreground text-center mb-16 max-w-xl mx-auto">Set up in 3 steps. No code required.</p>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { step: "01", title: "Connect your ad accounts", desc: "OAuth into Google Ads, Meta Ads, LinkedIn, and TikTok in one click each. Your tokens are stored securely and never shared." },
            { step: "02", title: "Copy your API key",        desc: "After connecting, grab your unique API key from the dashboard. This authenticates your AI client with our MCP server." },
            { step: "03", title: "Add to your AI client",   desc: "Paste the MCP server URL and your API key into Claude, ChatGPT, or any MCP-compatible AI. Start talking to your ads immediately." },
          ].map((item) => (
            <div key={item.step} className="relative">
              <div className="text-6xl font-black text-gray-100 absolute -top-4 -left-2 select-none">{item.step}</div>
              <div className="bg-white border border-gray-200 rounded-2xl p-6 relative shadow-sm">
                <h3 className="font-semibold text-lg mb-2 text-gray-900">{item.title}</h3>
                <p className="text-muted-foreground text-sm leading-relaxed">{item.desc}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Example prompts */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 sm:p-8">
          <h3 className="text-lg font-semibold mb-6 text-gray-800">Things you can say to your AI:</h3>
          <div className="space-y-3">
            {EXAMPLE_PROMPTS.map((prompt, i) => (
              <div key={i} className="flex items-start gap-3">
                <ChevronRight className="w-4 h-4 text-blue-500 flex-shrink-0 mt-0.5" />
                <p className="text-muted-foreground text-sm italic">{prompt}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section id="features" className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24">
        <h2 className="text-2xl sm:text-3xl font-bold text-center mb-4 text-gray-900">Everything you need</h2>
        <p className="text-muted-foreground text-center mb-16">No dashboards. No learning curves. Just results.</p>
        <div className="grid md:grid-cols-2 gap-6">
          {FEATURES.map((f) => (
            <div key={f.title} className="bg-white border border-gray-200 rounded-2xl p-6 shadow-sm">
              <div className="w-10 h-10 bg-blue-50 border border-blue-100 rounded-xl flex items-center justify-center mb-4">
                <f.icon className="w-5 h-5 text-blue-600" />
              </div>
              <h3 className="font-semibold text-lg mb-2 text-gray-900">{f.title}</h3>
              <p className="text-muted-foreground text-sm leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-16 sm:pb-24 text-center">
        <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-3xl p-8 sm:p-12 lg:p-16">
          <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold mb-4 text-white">Ready to automate your ads?</h2>
          <p className="text-blue-100 mb-8 max-w-lg mx-auto">Start managing Google, Meta, LinkedIn, and TikTok campaigns with AI today. 15 tool calls per month — no credit card required.</p>
          <div className="flex flex-col sm:flex-row gap-4 justify-center mb-8">
            <Link href="/sign-up">
              <Button size="lg" className="bg-white text-blue-600 hover:bg-blue-50 px-8">
                Start Free Trial <ArrowRight className="w-4 h-4 ml-2" />
              </Button>
            </Link>
            <Link href="/pricing">
              <Button size="lg" variant="outline" className="border-blue-400 text-white hover:bg-blue-500/50 px-8">
                See all plans
              </Button>
            </Link>
          </div>
          <div className="flex flex-wrap justify-center gap-6 text-sm text-blue-200">
            {["15 free tool calls/month", "No credit card required", "Cancel anytime"].map((item) => (
              <div key={item} className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" />{item}
              </div>
            ))}
          </div>
        </div>
      </section>

      <PublicFooter />
    </div>
  );
}
