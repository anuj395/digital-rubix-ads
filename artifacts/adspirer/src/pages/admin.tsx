import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import {
  Users, Activity, Zap, DollarSign, Globe, TrendingUp,
  Trash2, Search, RefreshCw, ChevronLeft, ChevronRight, Server, CheckCircle, XCircle, Clock
} from "lucide-react";
import { cn } from "@/lib/utils";

const TABS = ["Overview", "Users", "Tool Calls", "MCP Tools"] as const;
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
const STATUS_ICONS: Record<string, React.ReactNode> = {
  success: <CheckCircle className="w-3.5 h-3.5 text-green-500" />,
  error: <XCircle className="w-3.5 h-3.5 text-red-500" />,
  rate_limited: <Clock className="w-3.5 h-3.5 text-amber-500" />,
};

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
    queryFn: () => fetch("/api/admin/stats").then((r) => r.json()),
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
            {(data?.toolCallsByPlatform ?? []).map((row: any) => (
              <div key={row.platform} className="flex items-center justify-between">
                <span className="text-sm flex items-center gap-2">
                  <span>{PLATFORM_ICONS[row.platform] ?? "❓"}</span>
                  <span className="text-muted-foreground">{row.platform}</span>
                </span>
                <span className="text-sm font-medium">{row.count}</span>
              </div>
            ))}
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
    queryFn: () => fetch(`/api/admin/users?search=${encodeURIComponent(search)}&limit=${limit}&offset=${offset}`).then((r) => r.json()),
  });

  const planMutation = useMutation({
    mutationFn: ({ id, plan }: { id: string; plan: string }) =>
      fetch(`/api/admin/users/${id}/plan`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ plan }) }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["admin"] }); toast({ title: "Plan updated" }); },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => fetch(`/api/admin/users/${id}`, { method: "DELETE" }),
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
                <th className="px-4 py-3 font-medium text-muted-foreground w-12"></th>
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
                      <SelectTrigger className="h-7 w-24 text-xs">
                        <SelectValue />
                      </SelectTrigger>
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
                  <td className="px-4 py-3">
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
      return fetch(`/api/admin/tool-calls?${params}`).then((r) => r.json());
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
                    <span className={cn("mr-1.5 inline-flex", PLAN_COLORS[tc.userPlan ?? "free"])}>
                      <Badge className={cn("text-[10px] px-1 py-0", PLAN_COLORS[tc.userPlan ?? "free"])}>{tc.userPlan}</Badge>
                    </span>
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
    queryFn: () => fetch("/api/admin/mcp-tools").then((r) => r.json()),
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

export default function AdminPage() {
  const [activeTab, setActiveTab] = useState<Tab>("Overview");

  const { data: checkData, isLoading: checkLoading } = useQuery({
    queryKey: ["admin", "check"],
    queryFn: () => fetch("/api/admin/check").then((r) => r.json()),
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

      <div className="flex gap-1 border-b">
        {TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={cn(
              "px-4 py-2.5 text-sm font-medium border-b-2 transition-colors",
              activeTab === tab
                ? "border-primary text-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      <div>
        {activeTab === "Overview" && <OverviewTab />}
        {activeTab === "Users" && <UsersTab />}
        {activeTab === "Tool Calls" && <ToolCallsTab />}
        {activeTab === "MCP Tools" && <McpToolsTab />}
      </div>
    </div>
  );
}
