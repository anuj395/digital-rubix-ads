import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import {
  Zap, Plus, Copy, Trash2, Check, AlertCircle, ExternalLink, ArrowRight,
  ChevronRight, RefreshCw, BarChart3
} from "lucide-react";
import { cn } from "@/lib/utils";
import { GoogleAdsIcon, MetaAdsIcon, LinkedInAdsIcon, TikTokAdsIcon } from "@/components/platform-icons";

const PLATFORMS = [
  {
    id: "google_ads",
    name: "Google Ads",
    Icon: GoogleAdsIcon,
    color: "bg-yellow-500/10 border-yellow-500/20",
    badgeColor: "bg-yellow-500/20 text-yellow-600",
    connectPath: "/api/oauth/google/connect",
    toolCount: 42,
    tools: ["campaigns", "keywords", "RSA ads", "Performance Max", "YouTube", "extensions", "search terms", "wasted spend", "audience targeting"],
  },
  {
    id: "meta_ads",
    name: "Meta Ads",
    Icon: MetaAdsIcon,
    color: "bg-blue-500/10 border-blue-500/20",
    badgeColor: "bg-blue-500/20 text-blue-600",
    connectPath: "/api/oauth/meta/connect",
    toolCount: 27,
    tools: ["campaigns", "ad sets", "creatives", "custom audiences", "audience insights", "creative fatigue", "wasted spend", "lead forms"],
  },
  {
    id: "linkedin_ads",
    name: "LinkedIn Ads",
    Icon: LinkedInAdsIcon,
    color: "bg-sky-500/10 border-sky-500/20",
    badgeColor: "bg-sky-500/20 text-sky-600",
    connectPath: "/api/oauth/linkedin/connect",
    toolCount: 20,
    tools: ["campaigns", "sponsored content", "audience targeting", "lead gen forms", "creative performance", "wasted spend"],
  },
  {
    id: "tiktok_ads",
    name: "TikTok Ads",
    Icon: TikTokAdsIcon,
    color: "bg-pink-500/10 border-pink-500/20",
    badgeColor: "bg-pink-500/20 text-pink-600",
    connectPath: "/api/oauth/tiktok/connect",
    toolCount: 18,
    tools: ["campaigns", "ad groups", "video ads", "audience insights", "geo performance", "anomaly detection", "budget optimizer"],
  },
];

const PLAN_LIMITS: Record<string, number> = { free: 15, plus: 150, pro: 600, max: 3000 };

export default function DashboardPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newKeyName, setNewKeyName] = useState("Default Key");
  const [createdKey, setCreatedKey] = useState<string | null>(null);

  const { data, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => fetch("/api/user/me", { credentials: "include" }).then((r) => r.json()),
  });

  const createKeyMutation = useMutation({
    mutationFn: () => fetch("/api/user/api-keys", {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: newKeyName }),
    }).then((r) => r.json()),
    onSuccess: (result) => {
      setCreatedKey(result.key);
      queryClient.invalidateQueries({ queryKey: ["me"] });
      toast({ title: "API key created", description: "Copy it now — it won't be shown again." });
    },
  });

  const deleteKeyMutation = useMutation({
    mutationFn: (id: number) => fetch(`/api/user/api-keys/${id}`, { method: "DELETE", credentials: "include" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["me"] });
      toast({ title: "API key deleted" });
    },
  });

  const disconnectMutation = useMutation({
    mutationFn: (platform: string) => fetch(`/api/oauth/${platform.replace("_ads", "")}/disconnect`, { method: "DELETE", credentials: "include" }),
    onSuccess: () => { queryClient.invalidateQueries({ queryKey: ["me"] }); },
  });

  const connectedPlatformIds = new Set(data?.connectedAccounts?.map((a: any) => a.platform) ?? []);
  const usage = data?.usage ?? { used: 0, limit: 15, plan: "free" };
  const usagePercent = Math.min(100, (usage.used / usage.limit) * 100);

  const handleConnect = async (connectPath: string, platformName: string) => {
    try {
      const res = await fetch(connectPath, { credentials: "include" });
      const data = await res.json();
      if (!res.ok || data.error) {
        toast({
          title: `${platformName} not configured`,
          description: data.error ?? "OAuth credentials are missing. Add them in the Secrets panel to enable this platform.",
          variant: "destructive",
        });
        return;
      }
      window.location.href = data.url;
    } catch {
      toast({ title: "Connection error", description: "Could not reach the server. Please try again.", variant: "destructive" });
    }
  };

  const copyToClipboard = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(id);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const mcpUrl = `${window.location.protocol}//${window.location.host}/mcp/sse`;

  return (
    <div className="max-w-5xl mx-auto space-y-6 sm:space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">Connect your ad platforms and get your AI agent ready.</p>
        </div>
        <Link href="/setup" className="flex-shrink-0">
          <Button className="bg-blue-600 hover:bg-blue-700 text-white w-full sm:w-auto">
            <Zap className="w-4 h-4 mr-2" />
            Setup AI Client
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="md:col-span-2">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <CardTitle className="text-base">Tool call usage</CardTitle>
              <Badge variant="outline" className="capitalize">{usage.plan} plan</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="flex items-end justify-between mb-2">
              <span className="text-3xl font-bold">{usage.used}</span>
              <span className="text-muted-foreground text-sm">of {usage.limit} this month</span>
            </div>
            <Progress value={usagePercent} className={cn("h-2", usagePercent > 80 ? "[&>div]:bg-amber-500" : "")} />
            {usagePercent > 80 && (
              <p className="text-amber-500 text-xs mt-2 flex items-center gap-1">
                <AlertCircle className="w-3 h-3" /> Running low —{" "}
                <Link href="/pricing" className="underline">upgrade now</Link>
              </p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-base">Connected platforms</CardTitle>
          </CardHeader>
          <CardContent>
            <span className="text-3xl font-bold">{connectedPlatformIds.size}</span>
            <span className="text-muted-foreground text-sm"> / 4</span>
            <div className="flex gap-1.5 mt-3 flex-wrap">
              {PLATFORMS.map((p) => (
                <p.Icon
                  key={p.id}
                  className={cn("w-6 h-6", connectedPlatformIds.has(p.id) ? "" : "opacity-20 grayscale")}
                />
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-4">Ad Platforms</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {PLATFORMS.map((platform) => {
            const isConnected = connectedPlatformIds.has(platform.id);
            const account = data?.connectedAccounts?.find((a: any) => a.platform === platform.id);
            return (
              <Card key={platform.id} className={cn("border transition-colors", isConnected ? platform.color : "")}>
                <CardContent className="pt-4 pb-4">
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <platform.Icon className="w-8 h-8 shrink-0" />
                      <div>
                        <p className="font-semibold text-sm">{platform.name}</p>
                        {isConnected ? (
                          <p className="text-xs text-muted-foreground">{account?.accountName ?? "Connected"}</p>
                        ) : (
                          <p className="text-xs text-muted-foreground">Not connected</p>
                        )}
                      </div>
                    </div>
                    {isConnected ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:text-destructive hover:bg-destructive/10 text-xs"
                        onClick={() => disconnectMutation.mutate(platform.id)}
                        disabled={disconnectMutation.isPending}
                      >
                        Disconnect
                      </Button>
                    ) : (
                      <Button
                        size="sm"
                        className="bg-blue-600 hover:bg-blue-700 text-white text-xs"
                        onClick={() => handleConnect(platform.connectPath, platform.name)}
                      >
                        <Plus className="w-3 h-3 mr-1" />
                        Connect
                      </Button>
                    )}
                  </div>
                  {isConnected && (
                    <div className="mt-3 space-y-1.5">
                      <p className="text-[10px] text-muted-foreground font-medium">{platform.toolCount} AI tools available:</p>
                      <div className="flex flex-wrap gap-1">
                        {platform.tools.map((t) => (
                          <span key={t} className="text-xs bg-background/50 border rounded px-2 py-0.5 text-muted-foreground">{t}</span>
                        ))}
                      </div>
                      {platform.id === "google_ads" && (account?.googleCustomerId || account?.metadata?.customerAccounts?.[0]?.id) && (
                        <div className="flex items-center gap-2 pt-2">
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-7 text-[11px] gap-1.5 border-emerald-300 text-emerald-700 hover:bg-emerald-50 hover:text-emerald-800"
                            onClick={async () => {
                              const acctId = account.googleCustomerId ?? account.metadata.customerAccounts[0].id;
                              try {
                                const res = await fetch(`/api/looker/link?platform=google_ads&account_id=${acctId}&template=performance`, { credentials: "include" });
                                const json = await res.json();
                                if (!res.ok) throw new Error(json.error);
                                window.open(json.url, "_blank", "noopener,noreferrer");
                              } catch (e: any) {
                                toast({ title: "Couldn't open Looker Studio", description: e.message, variant: "destructive" });
                              }
                            }}
                          >
                            <BarChart3 className="w-3 h-3" />
                            Open in Looker Studio
                            <ExternalLink className="w-2.5 h-2.5 opacity-60" />
                          </Button>
                        </div>
                      )}
                    </div>
                  )}
                </CardContent>
              </Card>
            );
          })}
        </div>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-4">API Keys</h2>
        <Card>
          <CardContent className="pt-4 space-y-4">
            {createdKey && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
                <p className="text-sm font-medium text-amber-500 mb-2 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4" />
                  Copy your new API key — it won't be shown again
                </p>
                <div className="flex items-center gap-2 bg-background rounded-md border px-3 py-2 font-mono text-sm">
                  <span className="flex-1 truncate">{createdKey}</span>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 w-7 p-0"
                    onClick={() => copyToClipboard(createdKey, "new")}
                  >
                    {copiedKey === "new" ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
                  </Button>
                </div>
              </div>
            )}

            {(data?.apiKeys ?? []).map((key: any) => (
              <div key={key.id} className="flex items-center justify-between py-2 border-b last:border-0">
                <div>
                  <p className="text-sm font-medium">{key.name}</p>
                  <p className="text-xs text-muted-foreground font-mono">{key.keyPrefix}••••••••••••••••</p>
                </div>
                <div className="flex items-center gap-2">
                  <p className="text-xs text-muted-foreground">
                    {key.lastUsedAt ? `Used ${new Date(key.lastUsedAt).toLocaleDateString()}` : "Never used"}
                  </p>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                    onClick={() => deleteKeyMutation.mutate(key.id)}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </Button>
                </div>
              </div>
            ))}

            {(data?.apiKeys?.length ?? 0) === 0 && !createdKey && (
              <p className="text-sm text-muted-foreground text-center py-2">No API keys yet. Create one below.</p>
            )}

            <div className="pt-2">
              <Button
                onClick={() => createKeyMutation.mutate()}
                disabled={createKeyMutation.isPending}
                size="sm"
                className="bg-blue-600 hover:bg-blue-700 text-white"
              >
                <Plus className="w-4 h-4 mr-2" />
                {createKeyMutation.isPending ? "Creating..." : "Create new API key"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="text-lg font-semibold mb-4">MCP Server URL</h2>
        <Card>
          <CardContent className="pt-4">
            <p className="text-sm text-muted-foreground mb-3">
              Use this URL when configuring your AI client (Claude, Claude Code, ChatGPT, Cursor, Gemini CLI, Windsurf, VS Code, Cline, or Zed):
            </p>
            <div className="flex items-center gap-2 bg-muted rounded-md border px-3 py-2 font-mono text-sm">
              <span className="flex-1 truncate text-primary">{mcpUrl}</span>
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0"
                onClick={() => copyToClipboard(mcpUrl, "mcp")}
              >
                {copiedKey === "mcp" ? <Check className="w-4 h-4 text-green-500" /> : <Copy className="w-4 h-4" />}
              </Button>
            </div>
            <div className="mt-4">
              <Link href="/setup">
                <Button variant="outline" size="sm" className="gap-2">
                  View AI client setup guides
                  <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
