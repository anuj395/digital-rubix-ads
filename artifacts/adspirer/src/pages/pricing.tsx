import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Zap, ArrowLeft } from "lucide-react";

const PLANS = [
  {
    name: "Free",
    price: "$0",
    period: "/month",
    calls: "15",
    desc: "Test the platform. No credit card needed.",
    features: ["15 tool calls/month", "All 4 ad platforms", "Claude, ChatGPT, Cursor", "MCP SSE transport", "Community support"],
    cta: "Get started",
    href: "/sign-up",
    highlight: false,
  },
  {
    name: "Plus",
    price: "$49",
    period: "/month",
    calls: "150",
    desc: "For individual advertisers and small accounts.",
    features: ["150 tool calls/month", "All 4 ad platforms", "All AI clients", "Priority support", "Usage analytics"],
    cta: "Start Plus",
    href: "/sign-up",
    highlight: false,
  },
  {
    name: "Pro",
    price: "$99",
    period: "/month",
    calls: "600",
    desc: "For individual marketers managing one main account.",
    features: ["600 tool calls/month", "All 4 ad platforms", "All AI clients", "Priority support", "Usage analytics", "Early access to new features"],
    cta: "Start Pro",
    href: "/sign-up",
    highlight: true,
  },
  {
    name: "Max",
    price: "$199",
    period: "/month",
    calls: "3,000",
    desc: "Multi-platform, multi-account power users.",
    features: ["3,000 tool calls/month", "All 4 ad platforms", "Unlimited AI clients", "Dedicated support", "Usage analytics", "Early access", "Custom integrations"],
    cta: "Start Max",
    href: "/sign-up",
    highlight: false,
  },
];

export default function PricingPage() {
  return (
    <div className="min-h-screen bg-[#0a0f1e] text-white py-16 px-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-10">
          <Link href="/" className="inline-flex items-center gap-2 text-white/50 hover:text-white text-sm transition-colors">
            <ArrowLeft className="w-4 h-4" />
            Back to home
          </Link>
        </div>

        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-blue-500/10 border border-blue-500/20 rounded-full px-4 py-1.5 text-sm text-blue-400 mb-6">
            <Zap className="w-3.5 h-3.5" />
            Pricing is based on tool calls, not ad spend
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4">Simple, transparent pricing</h1>
          <p className="text-white/50 max-w-xl mx-auto">
            Every time your AI asks Adspirer for data or makes a change, that's one tool call. Pay for what you use.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
          {PLANS.map((plan) => (
            <div
              key={plan.name}
              className={`rounded-2xl p-6 border flex flex-col ${
                plan.highlight
                  ? "bg-blue-600/20 border-blue-500/50 ring-1 ring-blue-500/30"
                  : "bg-white/5 border-white/10"
              }`}
            >
              {plan.highlight && (
                <div className="text-xs font-semibold text-blue-400 uppercase tracking-widest mb-4">Most popular</div>
              )}
              <h2 className="text-xl font-bold mb-1">{plan.name}</h2>
              <div className="flex items-end gap-1 mb-2">
                <span className="text-3xl font-black">{plan.price}</span>
                <span className="text-white/40 text-sm mb-1">{plan.period}</span>
              </div>
              <div className="text-blue-400 font-semibold text-sm mb-3">{plan.calls} tool calls/mo</div>
              <p className="text-white/50 text-sm mb-6">{plan.desc}</p>
              <ul className="space-y-2 flex-1 mb-6">
                {plan.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-sm text-white/70">
                    <CheckCircle2 className="w-4 h-4 text-blue-400 flex-shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
              <Link href={plan.href}>
                <Button
                  className={`w-full ${plan.highlight ? "bg-blue-600 hover:bg-blue-700" : "bg-white/10 hover:bg-white/20 text-white"}`}
                >
                  {plan.cta}
                </Button>
              </Link>
            </div>
          ))}
        </div>

        <div className="mt-16 bg-white/5 border border-white/10 rounded-2xl p-8">
          <h3 className="font-semibold text-lg mb-4">What counts as a tool call?</h3>
          <div className="grid md:grid-cols-2 gap-4 text-sm text-white/60">
            <div>
              <p className="font-medium text-white/80 mb-2">✅ Counts as a tool call:</p>
              <ul className="space-y-1">
                <li>• Pulling campaign performance data</li>
                <li>• Pausing or enabling a campaign</li>
                <li>• Creating a new ad campaign</li>
                <li>• Updating a budget</li>
                <li>• Listing keywords or ad sets</li>
              </ul>
            </div>
            <div>
              <p className="font-medium text-white/80 mb-2">❌ Does NOT count:</p>
              <ul className="space-y-1">
                <li>• AI reasoning and thinking</li>
                <li>• Failed requests (due to disconnected accounts)</li>
                <li>• Rate-limited requests</li>
                <li>• Connecting or disconnecting accounts</li>
                <li>• Viewing your dashboard</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
