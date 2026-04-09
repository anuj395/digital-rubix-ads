import { useState } from "react";
import { Link, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { CheckCircle2, Zap, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { PublicNav, PublicFooter } from "@/components/public-layout";
import { useAuth } from "@/context/auth";
import { useToast } from "@/hooks/use-toast";

const PLANS = [
  {
    key: "free",
    name: "Free",
    price: "$0",
    period: "/month",
    calls: "15",
    desc: "Test the platform. No credit card needed.",
    features: ["15 tool calls/month", "All 4 ad platforms", "Claude, ChatGPT, Cursor", "MCP SSE transport", "Community support"],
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

      <div className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 bg-blue-50 border border-blue-100 rounded-full px-4 py-1.5 text-sm text-blue-600 mb-6">
            <Zap className="w-3.5 h-3.5" />
            Pricing is based on tool calls, not ad spend
          </div>
          <h1 className="text-4xl md:text-5xl font-bold mb-4 text-gray-900">Simple, transparent pricing</h1>
          <p className="text-muted-foreground max-w-xl mx-auto text-lg">
            Every time your AI asks Digital Rubix for data or makes a change, that's one tool call. Pay only for what you use.
          </p>
        </div>

        <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-16">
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

        <div className="bg-gray-50 border border-gray-200 rounded-2xl p-8 mb-16">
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

        <div className="text-center bg-blue-600 rounded-2xl p-12">
          <h2 className="text-2xl font-bold text-white mb-3">Still not sure which plan fits?</h2>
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
