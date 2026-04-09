import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { useAuth } from "@/context/auth";
import { CheckCircle2, Zap, ArrowRight, CreditCard } from "lucide-react";
import { cn } from "@/lib/utils";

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

export default function BillingPage() {
  const { user } = useAuth();
  const currentPlan = user?.plan ?? "free";

  const { data } = useQuery({
    queryKey: ["me"],
    queryFn: () => fetch("/api/user/me", { credentials: "include" }).then((r) => r.json()),
  });

  const usage = data?.usage ?? { used: 0, limit: 15, plan: currentPlan };
  const usagePercent = Math.min(100, (usage.used / usage.limit) * 100);
  const currentPlanInfo = PLANS.find((p) => p.key === currentPlan) ?? PLANS[0];

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      <div>
        <h1 className="text-2xl font-bold">Billing</h1>
        <p className="text-muted-foreground mt-1">Manage your subscription and view plan details.</p>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="w-4 h-4" />
            Current Plan
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Badge className={cn("capitalize text-sm px-3 py-1", PLAN_COLORS[currentPlan])}>
                {currentPlanInfo.label}
              </Badge>
              <span className="text-muted-foreground text-sm">
                {currentPlanInfo.price === 0 ? "Free forever" : `$${currentPlanInfo.price}/month`}
              </span>
            </div>
            {currentPlan !== "max" && (
              <Link href="/pricing">
                <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white gap-1.5">
                  <Zap className="w-3.5 h-3.5" />
                  Upgrade Plan
                </Button>
              </Link>
            )}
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
                Running low on calls.{" "}
                <Link href="/pricing" className="underline font-medium">Upgrade now</Link>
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
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {PLANS.map((plan) => {
            const isCurrent = plan.key === currentPlan;
            return (
              <Card key={plan.key} className={cn("relative border transition-all", plan.color, isCurrent ? "ring-2 ring-blue-600" : "")}>
                {plan.popular && !isCurrent && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-blue-600 text-white text-xs px-2">Most Popular</Badge>
                  </div>
                )}
                {isCurrent && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2">
                    <Badge className="bg-blue-600 text-white text-xs px-2">Current Plan</Badge>
                  </div>
                )}
                <CardContent className="pt-5 pb-4 space-y-3">
                  <div>
                    <p className="font-semibold">{plan.label}</p>
                    <p className="text-2xl font-bold mt-1">
                      {plan.price === 0 ? "Free" : `$${plan.price}`}
                      {plan.price > 0 && <span className="text-sm font-normal text-muted-foreground">/mo</span>}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">{plan.calls.toLocaleString()} tool calls/month</p>
                  </div>
                  <ul className="space-y-1.5">
                    {plan.features.map((f) => (
                      <li key={f} className="flex items-start gap-1.5 text-xs text-muted-foreground">
                        <CheckCircle2 className="w-3.5 h-3.5 text-green-500 shrink-0 mt-0.5" />
                        {f}
                      </li>
                    ))}
                  </ul>
                  {isCurrent ? (
                    <Button size="sm" variant="outline" className="w-full text-xs" disabled>Current Plan</Button>
                  ) : plan.price === 0 ? (
                    <Button size="sm" variant="outline" className="w-full text-xs" disabled>Free</Button>
                  ) : (
                    <Link href="/pricing">
                      <Button size="sm" className="w-full text-xs bg-blue-600 hover:bg-blue-700 text-white gap-1">
                        Upgrade <ArrowRight className="w-3 h-3" />
                      </Button>
                    </Link>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm text-muted-foreground uppercase tracking-wide">Payment & Invoices</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">
            Payment processing is handled securely via Stripe. Invoice history and payment method management will be available once you upgrade to a paid plan.
          </p>
          {currentPlan !== "free" && (
            <div className="mt-4 p-3 bg-muted/30 rounded-lg text-sm">
              <p className="font-medium">Need to update billing details?</p>
              <p className="text-muted-foreground text-xs mt-1">Contact support at billing@digitalrubix.com for invoice requests or payment changes.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
