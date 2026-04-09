import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  Users, Activity, Zap, DollarSign, Globe, TrendingUp,
  Trash2, Search, ChevronLeft, ChevronRight, Server, CheckCircle, XCircle, Clock,
  CreditCard, Bell, Settings, Mail, AlertTriangle, Info, CheckCircle2, Send, ToggleLeft, ToggleRight, RotateCcw,
  Key, ExternalLink, Copy, Link2, ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = ["Overview", "Users", "Payments", "Payment Settings", "Integrations", "Alerts", "Tool Calls", "MCP Tools"] as const;
type Tab = typeof TABS[number];

const PLATFORM_ICONS: Record<string, string> = {
  google_ads: "🟡", meta_ads: "🔵", linkedin_ads: "🔷", tiktok_ads: "⬛",
};
const PLAN_COLORS: Record<string, string> = {
  free: "bg-slate-500/20 text-slate-400",
  plus: "bg-blue-500/20 text-blue-400",
  pro: "bg-purple-500/20 text-purple-400",
  max: "bg-amber-500/20 text-amber-400",
};
const ALERT_STYLES: Record<string, { icon: any; color: string }> = {
  info: { icon: Info, color: "bg-blue-500/10 text-blue-600 border-blue-200" },
  warning: { icon: AlertTriangle, color: "bg-amber-500/10 text-amber-600 border-amber-200" },
  success: { icon: CheckCircle2, color: "bg-green-500/10 text-green-600 border-green-200" },
  error: { icon: XCircle, color: "bg-red-500/10 text-red-600 border-red-200" },
};
const STATUS_ICONS: Record<string, React.ReactNode> = {
  success: <CheckCircle className="w-3.5 h-3.5 text-green-500" />,
  error: <XCircle className="w-3.5 h-3.5 text-red-500" />,
  rate_limited: <Clock className="w-3.5 h-3.5 text-amber-500" />,
};

function apiFetch(path: string, opts?: RequestInit) {
  return fetch(path, { credentials: "include", headers: { "Content-Type": "application/json", ...(opts?.headers ?? {}) }, ...opts });
}

function KpiCard({ icon: Icon, label, value, sub, color }: { icon: any; label: string; value: string | number; sub?: string; color?: string }) {
  return (
    <Card>
      <CardContent className="pt-4 pb-4">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs text-muted-foreground">{label}</p>
            <p className="text-2xl font-bold mt-1">{value}</p>
            {sub && <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>}
          </div>
          <div className={cn("p-2 rounded-lg", color ?? "bg-primary/10")}>
            <Icon className="w-4 h-4 text-primary" />
          </div>
        </div>
      </CardContent>
    </Card>
  );
}

function OverviewTab() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "stats"],
    queryFn: () => apiFetch("/api/admin/stats").then((r) => r.json()),
    refetchInterval: 30000,
  });

  if (isLoading) return <div className="text-center py-12 text-muted-foreground">Loading stats…</div>;

  const o = data?.overview ?? {};

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard icon={Users} label="Total Users" value={o.totalUsers ?? 0} sub={`+${o.newUsersThisMonth ?? 0} this month`} color="bg-blue-500/10" />
        <KpiCard icon={Zap} label="Tool Calls Today" value={o.toolCallsToday ?? 0} sub={`${o.toolCallsThisMonth ?? 0} this month`} color="bg-purple-500/10" />
        <KpiCard icon={Globe} label="Connected Accounts" value={o.totalConnections ?? 0} sub="across all platforms" color="bg-green-500/10" />
        <KpiCard icon={DollarSign} label="Est. MRR" value={`$${o.estimatedMrr ?? 0}`} sub="based on current plans" color="bg-amber-500/10" />
      </div>

      <div className="grid md:grid-cols-3 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Users by Plan</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {(data?.planBreakdown ?? []).map((row: any) => (
              <div key={row.plan} className="flex items-center justify-between">
                <Badge className={cn("capitalize text-xs", PLAN_COLORS[row.plan])}>{row.plan}</Badge>
                <div className="flex items-center gap-3">
                  <div className="h-1.5 w-24 bg-muted rounded-full overflow-hidden">
                    <div className="h-full bg-primary rounded-full" style={{ width: `${Math.min(100, (row.count / (o.totalUsers || 1)) * 100)}%` }} />
                  </div>
                  <span className="text-sm font-medium w-8 text-right">{row.count}</span>
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Platform Connections</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {(data?.platformBreakdown ?? []).map((row: any) => (
              <div key={row.platform} className="flex items-center justify-between">
                <span className="text-sm flex items-center gap-2">
                  <span>{PLATFORM_ICONS[row.platform] ?? "📊"}</span>
                  <span className="capitalize text-muted-foreground">{row.platform.replace("_ads", "")}</span>
                </span>
                <span className="text-sm font-medium">{row.count}</span>
              </div>
            ))}
            {(data?.platformBreakdown ?? []).length === 0 && <p className="text-sm text-muted-foreground">No connections yet</p>}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Tool Calls This Month</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {(data?.toolCallsByStatus ?? []).map((row: any) => (
              <div key={row.status} className="flex items-center justify-between">
                <span className="text-sm flex items-center gap-2">{STATUS_ICONS[row.status]}<span className="capitalize text-muted-foreground">{row.status.replace("_", " ")}</span></span>
                <span className="text-sm font-medium">{row.count}</span>
              </div>
            ))}
            {(data?.toolCallsByStatus ?? []).length === 0 && <p className="text-sm text-muted-foreground">No tool calls yet</p>}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function UsersTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [search, setSearch] = useState("");
  const [offset, setOffset] = useState(0);
  const limit = 20;

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "users", search, offset],
    queryFn: () => apiFetch(`/api/admin/users?search=${encodeURIComponent(search)}&limit=${limit}&offset=${offset}`).then((r) => r.json()),
  });

  const planMutation = useMutation({
    mutationFn: ({ id, plan }: { id: string; plan: string }) =>
      apiFetch(`/api/admin/users/${id}/plan`, { method: "PATCH", body: JSON.stringify({ plan }) }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin"] }); toast({ title: "Plan updated" }); },
    onError: () => toast({ title: "Failed to update plan", variant: "destructive" }),
  });

  const resetMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/admin/users/${id}/reset-calls`, { method: "PATCH" }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin"] }); toast({ title: "Tool calls reset to 0" }); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/admin/users/${id}`, { method: "DELETE" }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin"] }); toast({ title: "User deleted" }); },
  });

  const total = data?.total ?? 0;
  const totalPages = Math.ceil(total / limit);
  const currentPage = Math.floor(offset / limit) + 1;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search by email…" className="pl-9" value={search} onChange={(e) => { setSearch(e.target.value); setOffset(0); }} />
        </div>
        <span className="text-sm text-muted-foreground">{total} users</span>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="px-4 py-3 font-medium text-muted-foreground">User</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Plan</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Connected</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Calls/mo</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Joined</th>
                <th className="px-4 py-3 font-medium text-muted-foreground w-20"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Loading…</td></tr>
              ) : (data?.users ?? []).map((u: any) => (
                <tr key={u.id} className="border-b last:border-0 hover:bg-muted/30 transition-colors">
                  <td className="px-4 py-3">
                    <p className="font-medium truncate max-w-[180px]">{u.name || "—"}</p>
                    <p className="text-xs text-muted-foreground truncate max-w-[180px]">{u.email}</p>
                  </td>
                  <td className="px-4 py-3">
                    <Select value={u.plan} onValueChange={(plan) => planMutation.mutate({ id: u.id, plan })}>
                      <SelectTrigger className="h-7 w-24 text-xs"><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {["free", "plus", "pro", "max"].map((p) => (
                          <SelectItem key={p} value={p} className="text-xs capitalize">{p}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-1 flex-wrap">
                      {(u.connectedPlatforms ?? []).map((p: string) => (
                        <span key={p} title={p}>{PLATFORM_ICONS[p] ?? "📊"}</span>
                      ))}
                      {(u.connectedPlatforms ?? []).length === 0 && <span className="text-muted-foreground">—</span>}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <span className={cn("text-sm", u.toolCallsThisMonth >= u.limit * 0.8 ? "text-amber-500 font-medium" : "")}>
                      {u.toolCallsThisMonth}
                    </span>
                    <span className="text-muted-foreground">/{u.limit}</span>
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">
                    {new Date(u.createdAt).toLocaleDateString()}
                  </td>
                  <td className="px-4 py-3 flex gap-1">
                    <Button
                      size="sm" variant="ghost"
                      className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                      title="Reset tool calls"
                      onClick={() => resetMutation.mutate(u.id)}
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </Button>
                    <Button
                      size="sm" variant="ghost"
                      className="h-7 w-7 p-0 text-destructive hover:text-destructive hover:bg-destructive/10"
                      onClick={() => { if (confirm(`Delete ${u.email}?`)) deleteMutation.mutate(u.id); }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {totalPages > 1 && (
        <div className="flex items-center justify-between text-sm text-muted-foreground">
          <span>Page {currentPage} of {totalPages}</span>
          <div className="flex gap-2">
            <Button size="sm" variant="outline" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - limit))}>
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button size="sm" variant="outline" disabled={offset + limit >= total} onClick={() => setOffset(offset + limit)}>
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

function PaymentsTab() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "payments"],
    queryFn: () => apiFetch("/api/admin/payments").then((r) => r.json()),
    refetchInterval: 60000,
  });

  if (isLoading) return <div className="text-center py-12 text-muted-foreground">Loading payment data…</div>;

  const mrrGrowth = data?.lastMrr > 0 ? (((data?.mrr - data?.lastMrr) / data?.lastMrr) * 100).toFixed(1) : null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <KpiCard icon={DollarSign} label="Monthly Revenue (MRR)" value={`$${data?.mrr ?? 0}`} sub={mrrGrowth ? `${mrrGrowth}% vs last month` : "first month"} color="bg-green-500/10" />
        <KpiCard icon={TrendingUp} label="Annual Run Rate (ARR)" value={`$${data?.arr ?? 0}`} sub="based on current MRR" color="bg-blue-500/10" />
        <KpiCard icon={Users} label="Paid Users" value={(data?.paidUsers ?? []).length} sub="plus / pro / max plans" color="bg-purple-500/10" />
        <KpiCard icon={CreditCard} label="Avg Revenue / User" value={`$${(data?.paidUsers ?? []).length > 0 ? ((data?.mrr ?? 0) / (data?.paidUsers ?? []).length).toFixed(0) : 0}`} sub="ARPU (paid)" color="bg-amber-500/10" />
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">Revenue by Plan</CardTitle></CardHeader>
          <CardContent className="space-y-3">
            {(data?.planBreakdown ?? []).map((row: any) => (
              <div key={row.plan} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Badge className={cn("capitalize text-xs", PLAN_COLORS[row.plan])}>{row.plan}</Badge>
                  <span className="text-xs text-muted-foreground">{row.count} users × ${row.price}/mo</span>
                </div>
                <span className="text-sm font-semibold">${row.revenue}/mo</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-2"><CardTitle className="text-sm">New Signups This Month</CardTitle></CardHeader>
          <CardContent>
            {(data?.recentSignups ?? []).length === 0 ? (
              <p className="text-sm text-muted-foreground">No new signups this month</p>
            ) : (
              <div className="space-y-2 max-h-48 overflow-y-auto">
                {(data?.recentSignups ?? []).map((u: any) => (
                  <div key={u.id} className="flex items-center justify-between text-sm">
                    <div>
                      <p className="font-medium truncate max-w-[180px]">{u.email}</p>
                      <p className="text-xs text-muted-foreground">{new Date(u.createdAt).toLocaleDateString()}</p>
                    </div>
                    <Badge className={cn("capitalize text-xs", PLAN_COLORS[u.plan])}>{u.plan}</Badge>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader className="pb-2"><CardTitle className="text-sm">Paid Users</CardTitle></CardHeader>
        <CardContent>
          {(data?.paidUsers ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No paid users yet</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left">
                    <th className="pb-2 font-medium text-muted-foreground">User</th>
                    <th className="pb-2 font-medium text-muted-foreground">Plan</th>
                    <th className="pb-2 font-medium text-muted-foreground">Revenue/mo</th>
                    <th className="pb-2 font-medium text-muted-foreground">Tool Calls</th>
                    <th className="pb-2 font-medium text-muted-foreground">Joined</th>
                  </tr>
                </thead>
                <tbody>
                  {(data?.paidUsers ?? []).map((u: any) => (
                    <tr key={u.id} className="border-b last:border-0">
                      <td className="py-2">
                        <p className="font-medium truncate max-w-[180px]">{u.name || u.email}</p>
                        <p className="text-xs text-muted-foreground">{u.email}</p>
                      </td>
                      <td className="py-2"><Badge className={cn("capitalize text-xs", PLAN_COLORS[u.plan])}>{u.plan}</Badge></td>
                      <td className="py-2 font-semibold">${data?.planPrices?.[u.plan] ?? 0}</td>
                      <td className="py-2 text-muted-foreground">{u.toolCallsUsed}</td>
                      <td className="py-2 text-xs text-muted-foreground">{new Date(u.createdAt).toLocaleDateString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function PaymentSettingsTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "payment-settings"],
    queryFn: () => apiFetch("/api/admin/payment-settings").then((r) => r.json()),
  });

  const [editPricing, setEditPricing] = useState(false);
  const [prices, setPrices] = useState<Record<string, string>>({});
  const [limits, setLimits] = useState<Record<string, string>>({});

  const savePricingMutation = useMutation({
    mutationFn: () => apiFetch("/api/admin/pricing", {
      method: "PATCH",
      body: JSON.stringify({
        prices: Object.fromEntries(Object.entries(prices).map(([k, v]) => [k, Number(v)])),
        limits: Object.fromEntries(Object.entries(limits).map(([k, v]) => [k, Number(v)])),
      }),
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "payment-settings"] });
      toast({ title: "Pricing updated successfully" });
      setEditPricing(false);
    },
    onError: () => toast({ title: "Failed to save pricing", variant: "destructive" }),
  });

  const startEdit = () => {
    const p = data?.pricing ?? {};
    setPrices({ free: String(p.free?.price ?? 0), plus: String(p.plus?.price ?? 49), pro: String(p.pro?.price ?? 99), max: String(p.max?.price ?? 199) });
    setLimits({ free: String(p.free?.calls ?? 15), plus: String(p.plus?.calls ?? 150), pro: String(p.pro?.calls ?? 600), max: String(p.max?.calls ?? 3000) });
    setEditPricing(true);
  };

  if (isLoading) return <div className="text-center py-12 text-muted-foreground">Loading settings…</div>;

  const stripe = data?.stripe ?? {};
  const pricing = data?.pricing ?? {};
  const email = data?.emailService ?? {};

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base flex items-center gap-2">
            <DollarSign className="w-4 h-4" /> Plan Pricing & Token Limits
          </CardTitle>
          {!editPricing ? (
            <Button size="sm" variant="outline" onClick={startEdit}>Edit Pricing</Button>
          ) : (
            <div className="flex gap-2">
              <Button size="sm" variant="ghost" onClick={() => setEditPricing(false)}>Cancel</Button>
              <Button size="sm" className="bg-blue-600 hover:bg-blue-700 text-white" onClick={() => savePricingMutation.mutate()} disabled={savePricingMutation.isPending}>
                {savePricingMutation.isPending ? "Saving…" : "Save Changes"}
              </Button>
            </div>
          )}
        </CardHeader>
        <CardContent>
          {!editPricing ? (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {Object.entries(pricing).map(([plan, cfg]: [string, any]) => (
                <div key={plan} className={cn("rounded-lg border p-4", plan === "free" ? "bg-muted/30" : "bg-blue-50/50 border-blue-200")}>
                  <p className="font-semibold capitalize text-sm">{cfg.label}</p>
                  <p className="text-2xl font-bold mt-1">${cfg.price}<span className="text-sm font-normal text-muted-foreground">/mo</span></p>
                  <p className="text-xs text-muted-foreground mt-1">{cfg.calls?.toLocaleString()} tool calls/month</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="space-y-4">
              <p className="text-sm text-muted-foreground">Edit the price ($/month) and tool call limit for each plan. Changes take effect immediately for new users and usage calculations.</p>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left py-2 font-medium text-muted-foreground">Plan</th>
                      <th className="text-left py-2 font-medium text-muted-foreground">Price ($/month)</th>
                      <th className="text-left py-2 font-medium text-muted-foreground">Tool Calls / Month</th>
                    </tr>
                  </thead>
                  <tbody>
                    {["free", "plus", "pro", "max"].map((plan) => (
                      <tr key={plan} className="border-b last:border-0">
                        <td className="py-3 pr-4">
                          <Badge className={cn("capitalize", { free: "bg-slate-100 text-slate-600", plus: "bg-blue-100 text-blue-700", pro: "bg-purple-100 text-purple-700", max: "bg-amber-100 text-amber-700" }[plan])}>{plan}</Badge>
                        </td>
                        <td className="py-3 pr-4">
                          <div className="flex items-center gap-1">
                            <span className="text-muted-foreground">$</span>
                            <Input
                              type="number"
                              min={0}
                              className="w-24 h-8 text-sm"
                              value={prices[plan] ?? ""}
                              disabled={plan === "free"}
                              onChange={(e) => setPrices((p) => ({ ...p, [plan]: e.target.value }))}
                            />
                          </div>
                        </td>
                        <td className="py-3">
                          <Input
                            type="number"
                            min={1}
                            className="w-32 h-8 text-sm"
                            value={limits[plan] ?? ""}
                            onChange={(e) => setLimits((l) => ({ ...l, [plan]: e.target.value }))}
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <CreditCard className="w-4 h-4" /> Stripe Integration
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">API Key (STRIPE_SECRET_KEY)</p>
              <p className="text-xs text-muted-foreground">Required to charge customers</p>
            </div>
            {stripe.configured ? (
              <Badge className="bg-green-500/20 text-green-600 border-green-300"><CheckCircle2 className="w-3 h-3 mr-1" />Configured</Badge>
            ) : (
              <Badge className="bg-red-500/20 text-red-600 border-red-300"><XCircle className="w-3 h-3 mr-1" />Not set</Badge>
            )}
          </div>
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">Webhook Secret (STRIPE_WEBHOOK_SECRET)</p>
              <p className="text-xs text-muted-foreground">Required to handle payment events</p>
            </div>
            {stripe.webhookConfigured ? (
              <Badge className="bg-green-500/20 text-green-600 border-green-300"><CheckCircle2 className="w-3 h-3 mr-1" />Configured</Badge>
            ) : (
              <Badge className="bg-red-500/20 text-red-600 border-red-300"><XCircle className="w-3 h-3 mr-1" />Not set</Badge>
            )}
          </div>
          <div className="border-t pt-4 space-y-2">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Stripe Price IDs</p>
            {["plus", "pro", "max"].map((plan) => (
              <div key={plan} className="flex items-center justify-between">
                <span className="text-sm capitalize">{plan} Plan (STRIPE_{plan.toUpperCase()}_PRICE_ID)</span>
                {stripe.priceIds?.[plan] ? (
                  <span className="font-mono text-xs text-muted-foreground">{stripe.priceIds[plan]}</span>
                ) : (
                  <span className="text-xs text-red-500">Not configured</span>
                )}
              </div>
            ))}
          </div>
          {!stripe.configured && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800">
              Add <code className="font-mono bg-amber-100 px-1 rounded">STRIPE_SECRET_KEY</code>, <code className="font-mono bg-amber-100 px-1 rounded">STRIPE_WEBHOOK_SECRET</code>, and price IDs to the Secrets tab to enable payments.
            </div>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Mail className="w-4 h-4" /> Email Service
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-medium text-sm">Email Provider</p>
              <p className="text-xs text-muted-foreground">Used for welcome emails and alerts</p>
            </div>
            {email.configured ? (
              <Badge className="bg-green-500/20 text-green-600 border-green-300"><CheckCircle2 className="w-3 h-3 mr-1" />{email.provider} configured</Badge>
            ) : (
              <Badge className="bg-red-500/20 text-red-600 border-red-300"><XCircle className="w-3 h-3 mr-1" />Not configured</Badge>
            )}
          </div>
          {!email.configured && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-sm text-amber-800 space-y-1">
              <p className="font-medium">Configure one of these email providers:</p>
              <ul className="list-disc list-inside space-y-0.5 text-xs">
                <li>Resend: Add <code className="font-mono bg-amber-100 px-1 rounded">RESEND_API_KEY</code></li>
                <li>SendGrid: Add <code className="font-mono bg-amber-100 px-1 rounded">SENDGRID_API_KEY</code></li>
                <li>SMTP: Add <code className="font-mono bg-amber-100 px-1 rounded">SMTP_HOST</code>, <code className="font-mono bg-amber-100 px-1 rounded">SMTP_USER</code>, <code className="font-mono bg-amber-100 px-1 rounded">SMTP_PASS</code></li>
              </ul>
            </div>
          )}
          <div className="border-t pt-4">
            <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-3">Welcome Email Template Preview</p>
            <div className="border rounded-lg p-4 bg-muted/30 text-sm space-y-2">
              <p className="font-bold">Welcome to Digital Rubix Ads Campaigns! 🚀</p>
              <p className="text-muted-foreground">Your account is ready. Connect your ad platforms (Google Ads, Meta, LinkedIn, TikTok) and start managing campaigns with Claude, ChatGPT, or any AI assistant.</p>
              <p className="text-muted-foreground">Get started at: <span className="text-blue-600">your-domain.com/dashboard</span></p>
              <p className="text-xs text-muted-foreground border-t pt-2 mt-2">Free plan: {pricing.free?.calls ?? 15} tool calls/month. Upgrade anytime for more.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function AlertsTab() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [type, setType] = useState("info");

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "announcements"],
    queryFn: () => apiFetch("/api/admin/announcements").then((r) => r.json()),
  });

  const createMutation = useMutation({
    mutationFn: () => apiFetch("/api/admin/announcements", { method: "POST", body: JSON.stringify({ title, message, type }) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "announcements"] });
      toast({ title: "Alert created and published" });
      setTitle(""); setMessage(""); setType("info");
    },
    onError: () => toast({ title: "Failed to create alert", variant: "destructive" }),
  });

  const toggleMutation = useMutation({
    mutationFn: ({ id, active }: { id: string; active: boolean }) =>
      apiFetch(`/api/admin/announcements/${id}`, { method: "PATCH", body: JSON.stringify({ active }) }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin", "announcements"] }),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/api/admin/announcements/${id}`, { method: "DELETE" }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin", "announcements"] }); toast({ title: "Alert deleted" }); },
  });

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Send className="w-4 h-4" /> Create New Alert
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Alert Title</label>
              <Input placeholder="e.g. Scheduled maintenance tonight" value={title} onChange={(e) => setTitle(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <label className="text-sm font-medium">Alert Type</label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="info">ℹ️ Info</SelectItem>
                  <SelectItem value="warning">⚠️ Warning</SelectItem>
                  <SelectItem value="success">✅ Success</SelectItem>
                  <SelectItem value="error">🚨 Error</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <div className="space-y-1.5">
            <label className="text-sm font-medium">Message</label>
            <Textarea placeholder="Write the announcement message for all users…" value={message} onChange={(e) => setMessage(e.target.value)} rows={3} />
          </div>
          {title && message && (
            <div className="space-y-1.5">
              <p className="text-xs text-muted-foreground font-medium">Preview</p>
              <div className={cn("rounded-lg border p-3 text-sm flex items-start gap-2", ALERT_STYLES[type]?.color)}>
                {(() => { const S = ALERT_STYLES[type]?.icon ?? Info; return <S className="w-4 h-4 mt-0.5 shrink-0" />; })()}
                <div>
                  <p className="font-medium">{title}</p>
                  <p className="text-sm opacity-90 mt-0.5">{message}</p>
                </div>
              </div>
            </div>
          )}
          <Button
            className="bg-blue-600 hover:bg-blue-700 text-white"
            onClick={() => createMutation.mutate()}
            disabled={!title || !message || createMutation.isPending}
          >
            <Bell className="w-4 h-4 mr-2" />
            Publish Alert to All Users
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Bell className="w-4 h-4" /> Published Alerts
            <Badge variant="outline" className="ml-auto text-xs">{(data?.announcements ?? []).length} total</Badge>
          </CardTitle>
        </CardHeader>
        <CardContent>
          {isLoading ? (
            <div className="text-center py-8 text-muted-foreground">Loading…</div>
          ) : (data?.announcements ?? []).length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No alerts yet. Create one above.</p>
          ) : (
            <div className="space-y-3">
              {(data?.announcements ?? []).map((a: any) => (
                <div key={a.id} className={cn("rounded-lg border p-3 flex items-start gap-3", a.active ? ALERT_STYLES[a.type]?.color : "bg-muted/30 border-muted text-muted-foreground")}>
                  {(() => { const S = ALERT_STYLES[a.type]?.icon ?? Info; return <S className="w-4 h-4 mt-0.5 shrink-0" />; })()}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <p className="font-medium text-sm">{a.title}</p>
                      <Badge variant="outline" className={cn("text-xs", a.active ? "border-current" : "")}>{a.active ? "Active" : "Inactive"}</Badge>
                    </div>
                    <p className="text-sm opacity-90 mt-0.5">{a.message}</p>
                    <p className="text-xs opacity-60 mt-1">{new Date(a.createdAt).toLocaleString()}</p>
                  </div>
                  <div className="flex gap-1 shrink-0">
                    <Button
                      size="sm" variant="ghost"
                      className="h-7 w-7 p-0"
                      title={a.active ? "Deactivate" : "Activate"}
                      onClick={() => toggleMutation.mutate({ id: a.id, active: !a.active })}
                    >
                      {a.active ? <ToggleRight className="w-4 h-4 text-green-600" /> : <ToggleLeft className="w-4 h-4 text-muted-foreground" />}
                    </Button>
                    <Button
                      size="sm" variant="ghost"
                      className="h-7 w-7 p-0 text-destructive hover:bg-destructive/10"
                      onClick={() => { if (confirm("Delete this alert?")) deleteMutation.mutate(a.id); }}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

function ToolCallsTab() {
  const [platform, setPlatform] = useState("all");
  const [status, setStatus] = useState("all");
  const [offset, setOffset] = useState(0);
  const limit = 50;

  const { data, isLoading } = useQuery({
    queryKey: ["admin", "tool-calls", platform, status, offset],
    queryFn: () => {
      const params = new URLSearchParams({ limit: String(limit), offset: String(offset) });
      if (platform !== "all") params.set("platform", platform);
      if (status !== "all") params.set("status", status);
      return apiFetch(`/api/admin/tool-calls?${params}`).then((r) => r.json());
    },
    refetchInterval: 15000,
  });

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-3 flex-wrap">
        <Select value={platform} onValueChange={(v) => { setPlatform(v); setOffset(0); }}>
          <SelectTrigger className="w-36 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All platforms</SelectItem>
            <SelectItem value="google_ads">Google Ads</SelectItem>
            <SelectItem value="meta_ads">Meta Ads</SelectItem>
            <SelectItem value="linkedin_ads">LinkedIn Ads</SelectItem>
            <SelectItem value="tiktok_ads">TikTok Ads</SelectItem>
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={(v) => { setStatus(v); setOffset(0); }}>
          <SelectTrigger className="w-36 h-8 text-xs"><SelectValue /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All statuses</SelectItem>
            <SelectItem value="success">Success</SelectItem>
            <SelectItem value="error">Error</SelectItem>
            <SelectItem value="rate_limited">Rate limited</SelectItem>
          </SelectContent>
        </Select>
        <span className="text-xs text-muted-foreground">{data?.total ?? 0} calls</span>
      </div>

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b text-left">
                <th className="px-4 py-3 font-medium text-muted-foreground">Status</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Tool</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Platform</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">User</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">Duration</th>
                <th className="px-4 py-3 font-medium text-muted-foreground">When</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr><td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">Loading…</td></tr>
              ) : (data?.toolCalls ?? []).map((tc: any) => (
                <tr key={tc.id} className="border-b last:border-0 hover:bg-muted/30">
                  <td className="px-4 py-2.5">{STATUS_ICONS[tc.status]}</td>
                  <td className="px-4 py-2.5 font-mono text-xs">{tc.toolName}</td>
                  <td className="px-4 py-2.5">
                    {tc.platform && <span className="text-base">{PLATFORM_ICONS[tc.platform] ?? "📊"}</span>}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground truncate max-w-[160px]">
                    <Badge className={cn("text-[10px] px-1 py-0 mr-1.5", PLAN_COLORS[tc.userPlan ?? "free"])}>{tc.userPlan}</Badge>
                    {tc.userEmail ?? tc.userId}
                  </td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground">{tc.durationMs ? `${tc.durationMs}ms` : "—"}</td>
                  <td className="px-4 py-2.5 text-xs text-muted-foreground whitespace-nowrap">
                    {new Date(tc.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {(data?.total ?? 0) > limit && (
        <div className="flex gap-2 justify-end">
          <Button size="sm" variant="outline" disabled={offset === 0} onClick={() => setOffset(Math.max(0, offset - limit))}>
            <ChevronLeft className="w-4 h-4" />
          </Button>
          <Button size="sm" variant="outline" disabled={offset + limit >= (data?.total ?? 0)} onClick={() => setOffset(offset + limit)}>
            <ChevronRight className="w-4 h-4" />
          </Button>
        </div>
      )}
    </div>
  );
}

function McpToolsTab() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "mcp-tools"],
    queryFn: () => apiFetch("/api/admin/mcp-tools").then((r) => r.json()),
  });

  if (isLoading) return <div className="text-center py-12 text-muted-foreground">Loading…</div>;

  return (
    <div className="space-y-4">
      <div className="flex items-center gap-4 flex-wrap">
        <Card className="flex-1 min-w-[200px]">
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div className="p-2 bg-green-500/10 rounded-lg"><Server className="w-4 h-4 text-green-500" /></div>
            <div>
              <p className="text-xs text-muted-foreground">MCP Endpoint</p>
              <p className="font-mono text-sm">{data?.mcpEndpoint}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="flex-1 min-w-[160px]">
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div className="p-2 bg-blue-500/10 rounded-lg"><Zap className="w-4 h-4 text-blue-500" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Total Tools</p>
              <p className="text-2xl font-bold">{data?.totalTools}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="flex-1 min-w-[160px]">
          <CardContent className="pt-4 pb-4 flex items-center gap-3">
            <div className="p-2 bg-purple-500/10 rounded-lg"><Activity className="w-4 h-4 text-purple-500" /></div>
            <div>
              <p className="text-xs text-muted-foreground">Transport</p>
              <p className="text-sm font-medium">{data?.transport ?? "SSE"}</p>
            </div>
          </CardContent>
        </Card>
      </div>

      <div className="grid md:grid-cols-2 gap-4">
        {Object.entries(data?.toolsByPlatform ?? {}).map(([platform, tools]: [string, any]) => (
          <Card key={platform}>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <span>{PLATFORM_ICONS[platform] ?? "📊"}</span>
                <span className="capitalize">{platform.replace("_ads", "")} Ads</span>
                <Badge variant="outline" className="text-xs ml-auto">{tools.length} tools</Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-1.5">
              {tools.map((t: any) => (
                <div key={t.name} className="flex items-start gap-2">
                  <span className="text-green-500 text-xs mt-0.5">●</span>
                  <div>
                    <p className="font-mono text-xs">{t.name}</p>
                    <p className="text-xs text-muted-foreground">{t.desc}</p>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

function CopyButton({ value }: { value: string }) {
  const { toast } = useToast();
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(value); toast({ title: "Copied to clipboard" }); }}
      className="ml-1 p-0.5 text-muted-foreground hover:text-foreground transition-colors"
      title="Copy"
    >
      <Copy className="w-3 h-3" />
    </button>
  );
}

function StatusBadge({ ok, label }: { ok: boolean; label?: string }) {
  return ok ? (
    <span className="inline-flex items-center gap-1 text-xs bg-green-50 text-green-700 border border-green-200 rounded-full px-2 py-0.5 font-medium">
      <CheckCircle2 className="w-3 h-3" />{label ?? "Configured"}
    </span>
  ) : (
    <span className="inline-flex items-center gap-1 text-xs bg-red-50 text-red-600 border border-red-200 rounded-full px-2 py-0.5 font-medium">
      <XCircle className="w-3 h-3" />{label ?? "Not set"}
    </span>
  );
}

function CredentialRow({ envVar, set }: { envVar: string; set?: boolean }) {
  return (
    <div className="flex items-center justify-between py-1">
      <code className="text-xs font-mono text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">{envVar}</code>
      {set !== undefined && (
        set ? (
          <span className="text-xs text-green-600 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />Set</span>
        ) : (
          <span className="text-xs text-red-500 flex items-center gap-1"><XCircle className="w-3 h-3" />Missing</span>
        )
      )}
    </div>
  );
}

function IntegrationsTab() {
  const { data, isLoading } = useQuery({
    queryKey: ["admin", "integrations"],
    queryFn: () => apiFetch("/api/admin/integrations").then((r) => r.json()),
  });

  if (isLoading) return <div className="text-center py-12 text-muted-foreground">Loading integration status…</div>;

  const d = data ?? {};
  const sl = d.socialLogin ?? {};
  const ap = d.adPlatforms ?? {};
  const pm = d.payments ?? {};

  const socialItems = [
    { key: "google", icon: "🔵", ...sl.google },
    { key: "facebook", icon: "📘", ...sl.facebook },
    { key: "linkedin", icon: "💼", ...sl.linkedin },
  ];
  const adItems = [
    { key: "google_ads", icon: "🟡", ...ap.google_ads },
    { key: "meta_ads", icon: "🔵", ...ap.meta_ads },
    { key: "linkedin_ads", icon: "🔷", ...ap.linkedin_ads },
    { key: "tiktok_ads", icon: "⬛", ...ap.tiktok_ads },
  ];
  const payItems = [
    { key: "stripe", icon: "💳", ...pm.stripe },
    { key: "razorpay", icon: "🪙", ...pm.razorpay },
    { key: "paypal", icon: "🅿️", ...pm.paypal },
  ];

  return (
    <div className="space-y-8">
      {/* ── Social Login ── */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <ShieldCheck className="w-4 h-4 text-blue-600" />
          <h2 className="text-base font-semibold">Social Login OAuth</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Allow users to sign in with their existing accounts instead of creating a password.
          Add these credentials in the Secrets tab on the left. Set the callback URL in each provider's developer console.
        </p>
        <div className="grid md:grid-cols-3 gap-4">
          {socialItems.map((item) => (
            <Card key={item.key} className={cn("border", item.configured ? "border-green-200" : "border-gray-200")}>
              <CardContent className="pt-4 pb-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{item.icon}</span>
                    <span className="font-medium text-sm">{item.name}</span>
                  </div>
                  <StatusBadge ok={item.configured} />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Environment Variables</p>
                  {(item.envVars ?? []).map((v: string) => (
                    <CredentialRow key={v} envVar={v} />
                  ))}
                </div>
                {item.callbackUrl && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Redirect URI (add to dev console)</p>
                    <div className="flex items-center gap-1 bg-blue-50 border border-blue-100 rounded px-2 py-1.5">
                      <Link2 className="w-3 h-3 text-blue-500 shrink-0" />
                      <code className="text-xs font-mono text-blue-700 break-all flex-1">{item.callbackUrl}</code>
                      <CopyButton value={item.callbackUrl} />
                    </div>
                  </div>
                )}
                {item.scopes && (
                  <div>
                    <p className="text-xs text-muted-foreground"><span className="font-medium">Scopes:</span> {item.scopes}</p>
                  </div>
                )}
                {item.note && (
                  <div className="bg-amber-50 border border-amber-100 rounded p-2 text-xs text-amber-800">
                    <Info className="w-3 h-3 inline mr-1" />{item.note}
                  </div>
                )}
                {item.consoleUrl && (
                  <a href={item.consoleUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                    <ExternalLink className="w-3 h-3" />Open Developer Console
                  </a>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* ── Ad Platform OAuth ── */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <Globe className="w-4 h-4 text-purple-600" />
          <h2 className="text-base font-semibold">Ad Platform OAuth</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-2">
          Allow users to connect their ad accounts for AI-powered campaign management.
        </p>
        <div className="bg-blue-50 border border-blue-100 rounded-lg p-3 text-sm text-blue-800 mb-4 flex items-start gap-2">
          <Info className="w-4 h-4 mt-0.5 shrink-0" />
          <div>
            <span className="font-medium">Shared credentials:</span> Google Ads, Meta Ads, and LinkedIn Ads reuse the same OAuth app credentials as their Social Login equivalents above.
            You only need to set those env vars once — but you must add both callback URLs to each developer console, and enable the Ads API scopes separately.
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-4">
          {adItems.map((item) => (
            <Card key={item.key} className={cn("border", item.configured ? "border-green-200" : "border-gray-200")}>
              <CardContent className="pt-4 pb-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-base">{item.icon}</span>
                    <span className="font-medium text-sm">{item.name}</span>
                    {item.sharedWithSocial && (
                      <span className="text-[10px] bg-blue-100 text-blue-600 border border-blue-200 px-1.5 py-0.5 rounded-full">shared creds</span>
                    )}
                  </div>
                  <StatusBadge ok={item.configured} />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Environment Variables</p>
                  {(item.envVars ?? []).map((v: string) => (
                    <CredentialRow key={v} envVar={v} />
                  ))}
                </div>
                {item.callbackUrl && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">OAuth Callback URL</p>
                    <div className="flex items-center gap-1 bg-blue-50 border border-blue-100 rounded px-2 py-1.5">
                      <Link2 className="w-3 h-3 text-blue-500 shrink-0" />
                      <code className="text-xs font-mono text-blue-700 break-all flex-1">{item.callbackUrl}</code>
                      <CopyButton value={item.callbackUrl} />
                    </div>
                  </div>
                )}
                {item.note && (
                  <div className="bg-amber-50 border border-amber-100 rounded p-2 text-xs text-amber-800">
                    <Info className="w-3 h-3 inline mr-1" />{item.note}
                  </div>
                )}
                {(item.extraSteps ?? []).length > 0 && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground mb-1">Additional Setup Steps</p>
                    <ul className="space-y-1">
                      {(item.extraSteps ?? []).map((step: string, i: number) => (
                        <li key={i} className="text-xs text-muted-foreground flex items-start gap-1.5">
                          <span className="text-blue-500 font-bold mt-0.5">{i + 1}.</span>{step}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {item.consoleUrl && (
                  <a href={item.consoleUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                    <ExternalLink className="w-3 h-3" />Open Developer Console
                  </a>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* ── Payment Providers ── */}
      <div>
        <div className="flex items-center gap-2 mb-1">
          <CreditCard className="w-4 h-4 text-green-600" />
          <h2 className="text-base font-semibold">Payment Providers</h2>
        </div>
        <p className="text-sm text-muted-foreground mb-4">
          Configure at least one payment provider to accept subscriptions. You can enable multiple — users will see the active one on the billing page.
          Add credentials to the Secrets tab, then set up a webhook pointing to the URL below in each provider's dashboard.
        </p>
        <div className="grid md:grid-cols-3 gap-4">
          {payItems.map((item) => (
            <Card key={item.key} className={cn("border", item.configured ? "border-green-200" : "border-gray-200")}>
              <CardContent className="pt-4 pb-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-lg">{item.icon}</span>
                    <span className="font-medium text-sm">{item.name}</span>
                  </div>
                  <StatusBadge ok={item.configured} />
                </div>
                <div className="flex gap-2">
                  <StatusBadge ok={item.configured} label="API Keys" />
                  <StatusBadge ok={item.webhookConfigured} label="Webhook" />
                </div>
                <div className="space-y-0.5">
                  <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Environment Variables</p>
                  {(item.envVars ?? []).map((v: string) => (
                    <CredentialRow key={v} envVar={v} />
                  ))}
                  {item.priceIds && (
                    <>
                      <div className="border-t pt-2 mt-1">
                        <p className="text-xs font-medium text-muted-foreground mb-1">Plan Price IDs</p>
                        {Object.entries(item.priceIds as Record<string, boolean>).map(([plan, set]) => (
                          <div key={plan} className="flex items-center justify-between py-0.5">
                            <code className="text-xs font-mono text-muted-foreground bg-muted/50 px-1.5 py-0.5 rounded">
                              STRIPE_{plan.toUpperCase()}_PRICE_ID
                            </code>
                            <StatusBadge ok={set} label={set ? "Set" : "Missing"} />
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
                {item.webhookUrl && (
                  <div>
                    <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide mb-1">Webhook URL (add in dashboard)</p>
                    <div className="flex items-center gap-1 bg-green-50 border border-green-100 rounded px-2 py-1.5">
                      <Link2 className="w-3 h-3 text-green-600 shrink-0" />
                      <code className="text-xs font-mono text-green-700 break-all flex-1">{item.webhookUrl}</code>
                      <CopyButton value={item.webhookUrl} />
                    </div>
                  </div>
                )}
                {item.modes && (
                  <p className="text-xs text-muted-foreground"><span className="font-medium">Test vs Live:</span> {item.modes}</p>
                )}
                {item.note && (
                  <div className="bg-amber-50 border border-amber-100 rounded p-2 text-xs text-amber-800">
                    <Info className="w-3 h-3 inline mr-1" />{item.note}
                  </div>
                )}
                {item.consoleUrl && (
                  <a href={item.consoleUrl} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-xs text-blue-600 hover:underline">
                    <ExternalLink className="w-3 h-3" />Open Dashboard
                  </a>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}

const TAB_ICONS: Record<string, any> = {
  "Overview": TrendingUp, "Users": Users, "Payments": DollarSign,
  "Payment Settings": Settings, "Integrations": Key, "Alerts": Bell, "Tool Calls": Activity, "MCP Tools": Server,
};

const TAB_FROM_URL: Record<string, Tab> = {
  overview: "Overview", users: "Users", payments: "Payments",
  "payment-settings": "Payment Settings", integrations: "Integrations",
  alerts: "Alerts", "tool-calls": "Tool Calls", "mcp-tools": "MCP Tools",
};
const TAB_TO_URL: Record<string, string> = {
  Overview: "overview", Users: "users", Payments: "payments",
  "Payment Settings": "payment-settings", Integrations: "integrations",
  Alerts: "alerts", "Tool Calls": "tool-calls", "MCP Tools": "mcp-tools",
};

export default function AdminPage() {
  const getInitialTab = (): Tab => {
    const params = new URLSearchParams(window.location.search);
    return TAB_FROM_URL[params.get("tab") ?? ""] ?? "Overview";
  };
  const [activeTab, setActiveTab] = useState<Tab>(getInitialTab);

  const switchTab = (tab: Tab) => {
    setActiveTab(tab);
    const url = new URL(window.location.href);
    url.searchParams.set("tab", TAB_TO_URL[tab]);
    window.history.replaceState({}, "", url.toString());
  };

  const { data: checkData, isLoading: checkLoading } = useQuery({
    queryKey: ["admin", "check"],
    queryFn: () => apiFetch("/api/admin/check").then((r) => r.json()),
  });

  if (checkLoading) return <div className="flex items-center justify-center h-48 text-muted-foreground">Verifying access…</div>;

  if (!checkData?.isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center h-64 gap-3">
        <div className="text-4xl">🔒</div>
        <h2 className="text-lg font-semibold">Admin access required</h2>
        <p className="text-muted-foreground text-sm text-center max-w-sm">
          Your account doesn't have admin privileges. Contact the platform owner to get access.
        </p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Admin Panel</h1>
          <p className="text-muted-foreground text-sm mt-1">Full platform management for Digital Rubix</p>
        </div>
        <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs px-3 py-1">Super Admin</Badge>
      </div>

      <div className="flex gap-0.5 border-b overflow-x-auto">
        {TABS.map((tab) => {
          const Icon = TAB_ICONS[tab];
          return (
            <button
              key={tab}
              onClick={() => switchTab(tab)}
              className={cn(
                "px-3 py-2.5 text-sm font-medium border-b-2 transition-colors whitespace-nowrap flex items-center gap-1.5",
                activeTab === tab
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {Icon && <Icon className="w-3.5 h-3.5" />}
              {tab}
            </button>
          );
        })}
      </div>

      <div>
        {activeTab === "Overview" && <OverviewTab />}
        {activeTab === "Users" && <UsersTab />}
        {activeTab === "Payments" && <PaymentsTab />}
        {activeTab === "Payment Settings" && <PaymentSettingsTab />}
        {activeTab === "Integrations" && <IntegrationsTab />}
        {activeTab === "Alerts" && <AlertsTab />}
        {activeTab === "Tool Calls" && <ToolCallsTab />}
        {activeTab === "MCP Tools" && <McpToolsTab />}
      </div>
    </div>
  );
}
