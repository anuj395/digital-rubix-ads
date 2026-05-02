import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useLocation } from "wouter";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/auth";
import { CheckCircle2, Zap, CreditCard, ExternalLink, Loader2, CheckCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import { useToast } from "@/hooks/use-toast";

const PLANS = [
  {
    key: "free",
    label: "Free",
    price: 0,
    calls: 15,
    color: "border-muted",
    badge: "bg-slate-100 text-slate-600",
    features: ["15 tool calls/month", "All 4 ad platforms", "MCP server access", "Community support"],
  },
  {
    key: "plus",
    label: "Plus",
    price: 49,
    calls: 150,
    color: "border-blue-200 bg-blue-50/30",
    badge: "bg-blue-100 text-blue-700",
    popular: true,
    features: ["150 tool calls/month", "All 4 ad platforms", "Priority support", "Advanced analytics"],
  },
  {
    key: "pro",
    label: "Pro",
    price: 99,
    calls: 600,
    color: "border-purple-200 bg-purple-50/30",
    badge: "bg-purple-100 text-purple-700",
    features: ["600 tool calls/month", "All 4 ad platforms", "Priority support", "Team collaboration"],
  },
  {
    key: "max",
    label: "Max",
    price: 199,
    calls: 3000,
    color: "border-amber-200 bg-amber-50/30",
    badge: "bg-amber-100 text-amber-700",
    features: ["3,000 tool calls/month", "All 4 ad platforms", "Dedicated support", "Custom limits available"],
  },
];

const PLAN_COLORS: Record<string, string> = {
  free: "bg-slate-100 text-slate-600",
  plus: "bg-blue-100 text-blue-700",
  pro: "bg-purple-100 text-purple-700",
  max: "bg-amber-100 text-amber-700",
};

function apiFetch(path: string, opts?: RequestInit) {
  return fetch(path, { credentials: "include", headers: { "Content-Type": "application/json", ...(opts?.headers ?? {}) }, ...opts });
}

export default function BillingPage() {
  const { user } = useAuth();
  const { toast } = useToast();
  const [, navigate] = useLocation();
  const [loadingPlan, setLoadingPlan] = useState<string | null>(null);
  const [loadingPortal, setLoadingPortal] = useState(false);

  const params = new URLSearchParams(window.location.search);
  const justUpgraded = params.get("upgraded") === "1";
  const upgradedPlan = params.get("plan");

  const currentPlan = user?.plan ?? "free";

  const { data } = useQuery({
    queryKey: ["me"],
    queryFn: () => apiFetch("/api/user/me").then((r) => r.json()),
  });

  const usage = data?.usage ?? { used: 0, limit: 15, plan: currentPlan };
  const usagePercent = Math.min(100, (usage.used / usage.limit) * 100);
  const currentPlanInfo = PLANS.find((p) => p.key === currentPlan) ?? PLANS[0];

  const handleCheckout = async (planKey: string) => {
    setLoadingPlan(planKey);
    try {
      const res = await apiFetch("/api/payments/checkout", {
        method: "POST",
        body: JSON.stringify({ plan: planKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Checkout error", description: data.error ?? "Could not start checkout.", variant: "destructive" });
        return;
      }
      if (data.url) window.location.href = data.url;
    } catch {
      toast({ title: "Network error", description: "Could not connect. Please try again.", variant: "destructive" });
    } finally {
      setLoadingPlan(null);
    }
  };

  const handlePortal = async () => {
    setLoadingPortal(true);
    try {
      const res = await apiFetch("/api/payments/portal");
      const data = await res.json();
      if (!res.ok) {
        toast({ title: "Portal error", description: data.error ?? "Could not open billing portal.", variant: "destructive" });
        return;
      }
      if (data.url) window.location.href = data.url;
    } catch {
      toast({ title: "Network error", description: "Could not connect. Please try again.", variant: "destructive" });
    } finally {
      setLoadingPortal(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6 sm:space-y-8">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold">Billing</h1>
        <p className="text-sm text-muted-foreground mt-1">Manage your subscription and view plan details.</p>
      </div>

      {justUpgraded && (
        <div className="flex items-center gap-3 p-4 bg-green-50 border border-green-200 rounded-xl text-green-800">
          <CheckCircle className="w-5 h-5 text-green-600 shrink-0" />
          <div>
            <p className="font-medium">Upgrade successful!</p>
            <p className="text-sm text-green-700">
              Welcome to {upgradedPlan ? PLANS.find((p) => p.key === upgradedPlan)?.label ?? upgradedPlan : "your new plan"}.
              Your tool call limit has been updated.
            </p>
          </div>
        </div>
      )}

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="w-4 h-4" />
            Current Plan
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between flex-wrap gap-3">
            <div className="flex items-center gap-3 flex-wrap">
              <Badge className={cn("capitalize text-sm px-3 py-1", PLAN_COLORS[currentPlan])}>
                {currentPlanInfo.label}
              </Badge>
              <span className="text-muted-foreground text-sm">
                {currentPlanInfo.price === 0 ? "Free forever" : `$${currentPlanInfo.price}/month`}
              </span>
            </div>
            <div className="flex gap-2 flex-wrap">
              {currentPlan !== "free" && (
                <Button size="sm" variant="outline" onClick={handlePortal} disabled={loadingPortal} className="gap-1.5">
                  {loadingPortal ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ExternalLink className="w-3.5 h-3.5" />}
                  Manage subscription
                </Button>
              )}
              {currentPlan !== "max" && (
                <Button
                  size="sm"
                  className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5"
                  onClick={() => {
                    const next = currentPlan === "free" ? "plus" : currentPlan === "plus" ? "pro" : "max";
                    handleCheckout(next);
                  }}
                  disabled={!!loadingPlan}
                >
                  {loadingPlan ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Zap className="w-3.5 h-3.5" />}
                  Upgrade Plan
                </Button>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground">Tool calls used this month</span>
              <span className="font-medium">{usage.used} / {usage.limit}</span>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className={cn("h-full rounded-full transition-all", usagePercent > 80 ? "bg-amber-500" : "bg-blue-600")}
                style={{ width: `${usagePercent}%` }}
              />
            </div>
            {usagePercent > 80 && (
              <p className="text-amber-600 text-xs flex items-center gap-1">
                Running low on calls. Consider upgrading.
              </p>
            )}
          </div>

          <div className="flex flex-wrap gap-2 pt-2">
            {currentPlanInfo.features.map((f) => (
              <div key={f} className="flex items-center gap-1.5 text-sm text-muted-foreground">
                <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0" />
                {f}
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      <div>
        <h2 className="text-lg font-semibold mb-4">All Plans</h2>
        <div className="grid sm:grid-cols-2 gap-4">
          {PLANS.map((plan) => {
            const isCurrent = currentPlan === plan.key;
            const isLoading = loadingPlan === plan.key;
            const isDowngrade = PLANS.indexOf(plan) < PLANS.findIndex((p) => p.key === currentPlan);
            return (
              <Card key={plan.key} className={cn("border transition-all", isCurrent ? "border-blue-300 bg-blue-50/20" : plan.color)}>
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Badge className={cn("capitalize text-xs", plan.badge)}>{plan.label}</Badge>
                      {plan.popular && <span className="text-[10px] font-medium text-blue-600 uppercase tracking-wider">Popular</span>}
                      {isCurrent && <span className="text-[10px] font-medium text-green-600 uppercase tracking-wider">✓ Current</span>}
                    </div>
                    <span className="text-lg font-bold">{plan.price === 0 ? "Free" : `$${plan.price}/mo`}</span>
                  </div>
                  <p className="text-xs text-blue-600 font-medium mb-2">{plan.calls.toLocaleString()} tool calls/month</p>
                  <ul className="space-y-1 mb-4">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <CheckCircle2 className="w-3 h-3 text-green-500 shrink-0" />{f}
                      </li>
                    ))}
                  </ul>
                  {isCurrent ? (
                    <Button size="sm" variant="outline" className="w-full" disabled>Current plan</Button>
                  ) : plan.key === "free" ? (
                    <Button size="sm" variant="outline" className="w-full" disabled={isDowngrade}>
                      {isDowngrade ? "Cancel subscription to downgrade" : "Get started free"}
                    </Button>
                  ) : (
                    <Button
                      size="sm"
                      className={cn("w-full", isDowngrade ? "bg-muted text-muted-foreground" : "bg-blue-600 hover:bg-blue-700 text-white")}
                      disabled={isLoading || isDowngrade}
                      onClick={() => handleCheckout(plan.key)}
                    >
                      {isLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : isDowngrade ? "Downgrade via portal" : `Upgrade to ${plan.label}`}
                    </Button>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      <Card>
        <CardContent className="pt-4 pb-4">
          <p className="text-sm text-muted-foreground">
            Need to cancel or manage payment methods?{" "}
            <button className="text-blue-600 hover:underline font-medium" onClick={handlePortal} disabled={loadingPortal}>
              {loadingPortal ? "Opening portal…" : "Open billing portal"}
            </button>
            {" "}— powered by Stripe.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
