import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { CheckCircle2, Zap, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { PublicNav, PublicFooter } from "@/components/public-layout";
import { useAuth } from "@/context/auth";
import { useToast } from "@/hooks/use-toast";

const FAQ_ITEMS = [
  {
    q: "What is an MCP server and how does Digital Rubix work?",
    a: "MCP (Model Context Protocol) is an open standard that lets AI assistants like Claude and ChatGPT connect to external tools. Digital Rubix acts as a bridge — you connect your ad accounts once, and then any MCP-compatible AI can read data, create campaigns, and make changes by calling our tools. No more copying numbers between dashboards.",
  },
  {
    q: "Which AI assistants are supported?",
    a: "Any AI that supports MCP works out of the box — Claude (claude.ai), Claude Code, ChatGPT, Cursor, Gemini CLI, Windsurf, VS Code (Copilot), Cline, and Zed. That's 9 supported clients today, and any new MCP-compatible AI will work without changes. We provide ready-made config snippets for each on the Setup page.",
  },
  {
    q: "Which ad platforms can I connect?",
    a: "Google Ads, Meta Ads (Facebook & Instagram), LinkedIn Ads, and TikTok Ads. Each platform connects via OAuth — you never share your username or password with us. Tokens are encrypted and stored per-account.",
  },
  {
    q: "What counts as a tool call?",
    a: "One tool call = one action your AI takes on an ad platform. Examples: listing campaigns, pausing an ad set, creating a keyword, fetching a performance report. AI thinking/reasoning, failed requests due to disconnected accounts, and rate-limited retries do NOT count against your quota.",
  },
  {
    q: "What happens when I hit my monthly limit?",
    a: "Your AI will receive a clear error message explaining the limit has been reached, so it can inform you. Your existing campaigns and data are unaffected. You can upgrade your plan at any time mid-month — your quota resets to the new tier immediately.",
  },
  {
    q: "Can I upgrade or downgrade anytime?",
    a: "Yes. Upgrades take effect immediately and your quota jumps to the new tier. Downgrades take effect at the end of your current billing cycle — you keep your current quota until then.",
  },
  {
    q: "Is my advertising data safe?",
    a: "We store only OAuth tokens (never passwords), a log of tool calls (what action was taken, when, success/fail), and your account metadata. We do not store campaign creatives, audience lists, or billing data from your ad platforms. All data is encrypted at rest and in transit.",
  },
  {
    q: "Do I need technical skills to get started?",
    a: "No. If you can copy-paste a JSON config into Claude's settings, you're good. Our Setup page walks you through it step by step for each AI client. Most users are connected and running their first AI campaign in under 10 minutes.",
  },
  {
    q: "Can I manage multiple ad accounts on the same platform?",
    a: "Yes. You can connect one OAuth token per platform (which grants access to all accounts under that login). When asking the AI to work on a specific account, just mention the account name or ID — it will use the right one automatically.",
  },
  {
    q: "Do you offer refunds?",
    a: "If you're not satisfied within the first 7 days of a paid plan, reach out and we'll sort it out. After 7 days, plans are non-refundable but you can cancel anytime to stop future charges.",
  },
];


const PLANS = [
  {
    key: "free",
    name: "Free",
    price: "$0",
    period: "/month",
    calls: "15",
    desc: "Test the platform. No credit card needed.",
    features: ["15 tool calls/month", "All 4 ad platforms", "All 9 AI clients", "MCP SSE transport", "Community support"],
    cta: "Get started free",
    href: "/sign-up",
    highlight: false,
  },
  {
    key: "plus",
    name: "Plus",
    price: "$49",
    period: "/month",
    calls: "150",
    desc: "For individual advertisers and small accounts.",
    features: ["150 tool calls/month", "All 4 ad platforms", "All AI clients", "Priority support", "Usage analytics"],
    cta: "Start Plus",
    highlight: false,
  },
  {
    key: "pro",
    name: "Pro",
    price: "$99",
    period: "/month",
    calls: "600",
    desc: "For active marketers managing multiple campaigns.",
    features: ["600 tool calls/month", "All 4 ad platforms", "All AI clients", "Priority support", "Usage analytics", "Early access to features"],
    cta: "Start Pro",
    highlight: true,
  },
  {
    key: "max",
    name: "Max",
    price: "$199",
    period: "/month",
    calls: "3,000",
    desc: "For agencies and high-volume power users.",
    features: ["3,000 tool calls/month", "All 4 ad platforms", "All AI clients", "Dedicated support", "Usage analytics", "Early access to features", "Volume discounts available"],
    cta: "Start Max",
    highlight: false,
  },
];

export default function PricingPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [loading, setLoading] = useState<string | null>(null);

  const handleUpgrade = async (planKey: string) => {
    if (!user) {
      navigate("/sign-up");
      return;
    }
    if (planKey === "free") {
      navigate("/sign-up");
      return;
    }
    if (user.plan === planKey) {
      toast({ title: "Already on this plan", description: `You're already on the ${planKey} plan.` });
      return;
    }
    setLoading(planKey);
    try {
      const res = await fetch("/api/payments/checkout", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ plan: planKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Checkout error", description: data.error ?? "Could not start checkout.", variant: "destructive" });
        return;
      }
      if (data.url) {
        window.location.href = data.url;
      }
    } catch {
      toast({ title: "Network error", description: "Could not connect. Please try again.", variant: "destructive" });
    } finally {
      setLoading(null);
    }
  };

  return (
    <div className="min-h-screen bg-white">
      <PublicNav />

      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-12 sm:py-20">
        <div className="text-center mb-12 sm:mb-16">
          <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-full px-3 sm:px-4 py-1.5 text-xs sm:text-sm text-blue-600 mb-6 max-w-full">
            <Zap className="w-3.5 h-3.5 flex-shrink-0" />
            <span>Pricing is based on tool calls, not ad spend</span>
          </div>
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-4 text-gray-900 break-words">Simple, transparent pricing</h1>
          <p className="text-muted-foreground max-w-xl mx-auto text-base sm:text-lg">
            Every time your AI asks Digital Rubix for data or makes a change, that's one tool call. Pay only for what you use.
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 mb-12 sm:mb-16">
          {PLANS.map((plan) => {
            const isCurrent = user?.plan === plan.key;
            const isLoading = loading === plan.key;
            return (
              <div
                key={plan.name}
                className={cn(
                  "rounded-2xl p-6 border flex flex-col",
                  plan.highlight
                    ? "bg-blue-600 border-blue-600 text-white ring-2 ring-blue-600 ring-offset-2"
                    : "bg-white border-gray-200 shadow-sm"
                )}
              >
                {plan.highlight && (
                  <div className="text-xs font-semibold text-blue-200 uppercase tracking-widest mb-4">Most popular</div>
                )}
                {isCurrent && (
                  <div className={cn("text-xs font-semibold uppercase tracking-widest mb-4", plan.highlight ? "text-blue-200" : "text-green-600")}>
                    ✓ Current plan
                  </div>
                )}
                <h2 className={cn("text-xl font-bold mb-1", plan.highlight ? "text-white" : "text-gray-900")}>{plan.name}</h2>
                <div className="flex items-end gap-1 mb-2">
                  <span className={cn("text-3xl font-black", plan.highlight ? "text-white" : "text-gray-900")}>{plan.price}</span>
                  <span className={cn("text-sm mb-1", plan.highlight ? "text-blue-200" : "text-muted-foreground")}>{plan.period}</span>
                </div>
                <div className={cn("font-semibold text-sm mb-3", plan.highlight ? "text-blue-200" : "text-blue-600")}>{plan.calls} tool calls/mo</div>
                <p className={cn("text-sm mb-6", plan.highlight ? "text-blue-100" : "text-muted-foreground")}>{plan.desc}</p>
                <ul className="space-y-2 flex-1 mb-6">
                  {plan.features.map((f) => (
                    <li key={f} className={cn("flex items-center gap-2 text-sm", plan.highlight ? "text-blue-100" : "text-gray-600")}>
                      <CheckCircle2 className={cn("w-4 h-4 flex-shrink-0", plan.highlight ? "text-blue-200" : "text-blue-500")} />
                      {f}
                    </li>
                  ))}
                </ul>
                {plan.key === "free" ? (
                  <Link href={user ? "/dashboard" : "/sign-up"}>
                    <Button
                      className={cn("w-full", plan.highlight
                        ? "bg-white text-blue-600 hover:bg-blue-50"
                        : "bg-blue-600 hover:bg-blue-700 text-white"
                      )}
                    >
                      {user ? "Go to dashboard" : plan.cta}
                    </Button>
                  </Link>
                ) : (
                  <Button
                    className={cn("w-full", plan.highlight
                      ? "bg-white text-blue-600 hover:bg-blue-50"
                      : "bg-blue-600 hover:bg-blue-700 text-white"
                    )}
                    disabled={isCurrent || isLoading}
                    onClick={() => handleUpgrade(plan.key)}
                  >
                    {isLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : isCurrent ? "Current plan" : plan.cta}
                  </Button>
                )}
              </div>
            );
          })}
        </div>

        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-5 sm:p-8 mb-12 sm:mb-16">
          <h3 className="font-semibold text-lg mb-4 text-gray-900">What counts as a tool call?</h3>
          <div className="grid md:grid-cols-2 gap-4 text-sm text-muted-foreground">
            <div>
              <p className="font-medium text-gray-700 mb-2">✅ Counts as a tool call:</p>
              <ul className="space-y-1">
                <li>• Pulling campaign performance data</li>
                <li>• Pausing or enabling a campaign</li>
                <li>• Creating a new ad campaign</li>
                <li>• Updating a budget</li>
                <li>• Listing keywords or ad sets</li>
                <li>• Fetching analytics reports</li>
              </ul>
            </div>
            <div>
              <p className="font-medium text-gray-700 mb-2">❌ Does NOT count:</p>
              <ul className="space-y-1">
                <li>• AI reasoning and thinking (tokens)</li>
                <li>• Failed requests (due to disconnected accounts)</li>
                <li>• Rate-limited requests</li>
                <li>• Connecting or disconnecting accounts</li>
                <li>• Viewing your dashboard</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mb-16">
          <h2 className="text-2xl font-bold text-gray-900 text-center mb-2">Frequently Asked Questions</h2>
          <p className="text-muted-foreground text-center mb-8">Everything you need to know before getting started.</p>
          <Accordion type="single" collapsible className="w-full max-w-3xl mx-auto space-y-2">
            {FAQ_ITEMS.map((item, i) => (
              <AccordionItem
                key={i}
                value={`faq-${i}`}
                className="border border-gray-200 rounded-xl px-4 sm:px-6 bg-white shadow-sm"
              >
                <AccordionTrigger className="text-left text-gray-900 font-medium hover:no-underline py-5">
                  {item.q}
                </AccordionTrigger>
                <AccordionContent className="text-muted-foreground pb-5 leading-relaxed">
                  {item.a}
                </AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>

        <div className="text-center bg-blue-600 rounded-2xl p-6 sm:p-12">
          <h2 className="text-xl sm:text-2xl font-bold text-white mb-3">Still not sure which plan fits?</h2>
          <p className="text-blue-100 mb-6">Start with the Free plan — no credit card needed. Upgrade anytime as you grow.</p>
          <Link href={user ? "/dashboard" : "/sign-up"}>
            <Button className="bg-white text-blue-600 hover:bg-blue-50 px-8">
              {user ? "Go to dashboard" : "Start for free"}
            </Button>
          </Link>
        </div>
      </div>

      <PublicFooter />
    </div>
  );
}
