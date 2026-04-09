import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, CheckCircle2, Link2, RefreshCw, Star, ChevronDown, ChevronUp, Building2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { GoogleAdsIcon, MetaAdsIcon, LinkedInAdsIcon, TikTokAdsIcon } from "@/components/platform-icons";

const PLATFORMS = [
  {
    id: "google_ads",
    name: "Google Ads",
    Icon: GoogleAdsIcon,
    color: "bg-yellow-500/10 border-yellow-500/20",
    badgeColor: "bg-yellow-100 text-yellow-700",
    connectPath: "/api/oauth/google/connect",
    disconnectPath: "/api/oauth/google/disconnect",
    tools: ["list campaigns", "pause/enable", "update budget", "get keywords", "performance reports"],
    description: "Search, Shopping, Display, and YouTube advertising.",
  },
  {
    id: "meta_ads",
    name: "Meta Ads",
    Icon: MetaAdsIcon,
    color: "bg-blue-500/10 border-blue-500/20",
    badgeColor: "bg-blue-100 text-blue-700",
    connectPath: "/api/oauth/meta/connect",
    disconnectPath: "/api/oauth/meta/disconnect",
    tools: ["list campaigns", "pause/enable", "create campaigns", "ad set management", "insights"],
    description: "Facebook, Instagram, Audience Network, and Messenger ads.",
  },
  {
    id: "linkedin_ads",
    name: "LinkedIn Ads",
    Icon: LinkedInAdsIcon,
    color: "bg-sky-500/10 border-sky-500/20",
    badgeColor: "bg-sky-100 text-sky-700",
    connectPath: "/api/oauth/linkedin/connect",
    disconnectPath: "/api/oauth/linkedin/disconnect",
    tools: ["list campaigns", "pause/update", "analytics", "budget management"],
    description: "B2B campaigns with professional audience targeting.",
  },
  {
    id: "tiktok_ads",
    name: "TikTok Ads",
    Icon: TikTokAdsIcon,
    color: "bg-pink-500/10 border-pink-500/20",
    badgeColor: "bg-pink-100 text-pink-700",
    connectPath: "/api/oauth/tiktok/connect",
    disconnectPath: "/api/oauth/tiktok/disconnect",
    tools: ["list campaigns", "pause/enable", "reports", "ad group management"],
    description: "Short-form video advertising on TikTok.",
  },
];

function formatCustomerId(id: string) {
  const clean = id.replace(/-/g, "");
  if (clean.length === 10) return `${clean.slice(0, 3)}-${clean.slice(3, 6)}-${clean.slice(6)}`;
  return id;
}

function AccountRow({ acct, primaryId, onSelect, isPending }: { acct: any; primaryId: string | null; onSelect: (id: string) => void; isPending: boolean }) {
  const isPrimary = acct.id === primaryId;
  const canSelect = !acct.isManager;
  return (
    <div
      key={acct.id}
      className={cn(
        "flex items-center justify-between rounded px-2 py-1.5 text-xs border transition-colors",
        isPrimary ? "bg-yellow-50 border-yellow-300" :
        acct.isManager ? "bg-gray-50 border-gray-200 opacity-70" :
        "bg-background hover:bg-muted/50 border-border cursor-pointer"
      )}
      onClick={() => canSelect && !isPrimary && onSelect(acct.id)}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        {isPrimary && <Star className="w-3 h-3 text-yellow-600 fill-yellow-400 shrink-0" />}
        <span className={cn("font-medium truncate", isPrimary ? "text-yellow-800" : acct.isManager ? "text-gray-500" : "text-foreground")}>
          {acct.name}
        </span>
        {acct.isManager && <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 shrink-0 text-gray-400">MCC</Badge>}
        {acct.isTest && <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 shrink-0 text-muted-foreground">test</Badge>}
      </div>
      <div className="flex items-center gap-2 shrink-0 ml-2">
        <span className="text-muted-foreground font-mono">{formatCustomerId(acct.id)}</span>
        {canSelect && !isPrimary && (
          <Button size="sm" variant="ghost" className="h-5 px-1.5 text-[10px]" disabled={isPending}
            onClick={(e) => { e.stopPropagation(); onSelect(acct.id); }}>
            Use
          </Button>
        )}
        {isPrimary && <span className="text-[10px] text-yellow-600 font-medium">Active</span>}
      </div>
    </div>
  );
}

function GoogleAdsAccountPicker({ account }: { account: any }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [showAccounts, setShowAccounts] = useState(false);

  const { data: accountsData, isFetching, refetch } = useQuery({
    queryKey: ["google-customer-accounts"],
    queryFn: async () => {
      const res = await fetch("/api/oauth/google/customer-accounts", { credentials: "include" });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error ?? "Failed to fetch accounts");
      return json as { accounts: any[]; primaryCustomerId: string | null };
    },
    enabled: false,
    retry: false,
  });

  const selectMutation = useMutation({
    mutationFn: (customerId: string) =>
      fetch("/api/oauth/google/customer-accounts/select", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ customerId }),
      }).then((r) => r.json()),
    onSuccess: (_, customerId) => {
      toast({ title: "Active account set", description: `Claude will now manage account ${formatCustomerId(customerId)}` });
      queryClient.invalidateQueries({ queryKey: ["me"] });
      queryClient.invalidateQueries({ queryKey: ["google-customer-accounts"] });
      refetch();
    },
  });

  const handleFetch = async () => {
    setShowAccounts(true);
    try { await refetch(); } catch (e: any) {
      toast({ title: "Could not fetch accounts", description: e.message, variant: "destructive" });
    }
  };

  const primaryId = accountsData?.primaryCustomerId ?? account?.googleCustomerId;
  const topAccounts: any[] = accountsData?.accounts ?? (account?.metadata?.customerAccounts ?? []);

  // Find active account name across top-level and children
  const findAccountName = (id: string | null): string | null => {
    if (!id) return null;
    for (const a of topAccounts) {
      if (a.id === id) return a.name;
      for (const c of (a.children ?? [])) {
        if (c.id === id) return c.name;
      }
    }
    return null;
  };
  const activeName = findAccountName(primaryId);

  // Count all selectable sub-accounts
  const totalSelectable = topAccounts.reduce((n, a) => n + (a.isManager ? (a.children ?? []).filter((c: any) => !c.isManager).length : (a.isManager ? 0 : 1)), 0);

  return (
    <div className="border-t pt-3 mt-1 space-y-2">
      <div className="flex items-center justify-between">
        <p className="text-xs font-medium text-foreground flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5" />
          Google Ads Accounts
        </p>
        <Button size="sm" variant="ghost" className="h-6 px-2 text-xs gap-1" onClick={handleFetch} disabled={isFetching}>
          <RefreshCw className={cn("w-3 h-3", isFetching && "animate-spin")} />
          {isFetching ? "Loading…" : "Refresh"}
        </Button>
      </div>

      {primaryId && (
        <div className="flex items-center gap-1.5 text-xs bg-yellow-50 border border-yellow-200 rounded px-2 py-1.5">
          <Star className="w-3 h-3 text-yellow-600 fill-yellow-400 shrink-0" />
          <div className="min-w-0">
            <span className="font-medium text-yellow-800">{activeName ?? formatCustomerId(primaryId)}</span>
            <span className="text-yellow-600 ml-1.5 font-mono">{formatCustomerId(primaryId)}</span>
          </div>
          <span className="text-yellow-600 ml-auto text-[10px]">active for Claude</span>
        </div>
      )}

      {!primaryId && topAccounts.length === 0 && (
        <p className="text-xs text-muted-foreground">
          {account?.metadata?.customerAccounts === undefined
            ? "Click Refresh to load your Google Ads accounts."
            : "No Google Ads accounts found under this Google account."}
        </p>
      )}

      {topAccounts.length > 0 && (
        <div>
          <button className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground w-full mb-1"
            onClick={() => setShowAccounts(!showAccounts)}>
            {showAccounts ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            {showAccounts ? "Hide" : "Show"} accounts
            {!primaryId && <span className="ml-1 text-blue-600 font-medium">— select a client account below</span>}
          </button>

          {showAccounts && (
            <div className="mt-1 space-y-2 max-h-64 overflow-y-auto pr-1">
              {topAccounts.map((acct: any) => (
                <div key={acct.id}>
                  {/* MCC header row */}
                  <AccountRow acct={acct} primaryId={primaryId} onSelect={(id) => selectMutation.mutate(id)} isPending={selectMutation.isPending} />

                  {/* Sub-accounts under MCC */}
                  {acct.isManager && (acct.children ?? []).length > 0 && (
                    <div className="ml-3 mt-1 space-y-1 border-l-2 border-gray-100 pl-2">
                      {(acct.children ?? []).map((child: any) => (
                        <AccountRow key={child.id} acct={child} primaryId={primaryId} onSelect={(id) => selectMutation.mutate(id)} isPending={selectMutation.isPending} />
                      ))}
                    </div>
                  )}

                  {acct.isManager && (acct.children ?? []).length === 0 && (
                    <p className="ml-3 mt-1 text-[10px] text-muted-foreground pl-2 border-l-2 border-gray-100">No client accounts found under this MCC</p>
                  )}
                </div>
              ))}

              <p className="text-[10px] text-muted-foreground pt-1">
                MCC accounts cannot be selected directly. Choose a client account (sub-account) to use with Claude. You can also ask Claude to "switch to [account name]".
              </p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default function ConnectionsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["me"],
    queryFn: () => fetch("/api/user/me", { credentials: "include" }).then((r) => r.json()),
  });

  const disconnectMutation = useMutation({
    mutationFn: (platform: string) => fetch(`/api/oauth/${platform.replace("_ads", "")}/disconnect`, {
      method: "DELETE", credentials: "include",
    }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["me"] });
      toast({ title: "Platform disconnected" });
    },
  });

  const connectedPlatformIds = new Set(data?.connectedAccounts?.map((a: any) => a.platform) ?? []);
  const connectedCount = connectedPlatformIds.size;

  const handleConnect = async (connectPath: string, platformName: string) => {
    try {
      const res = await fetch(connectPath, { credentials: "include" });
      const json = await res.json();
      if (!res.ok || json.error) {
        toast({
          title: `${platformName} not configured`,
          description: json.error ?? "OAuth credentials are missing. Add them in the Secrets panel.",
          variant: "destructive",
        });
        return;
      }
      window.location.href = json.url;
    } catch {
      toast({ title: "Connection error", description: "Could not reach the server.", variant: "destructive" });
    }
  };

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Connections</h1>
          <p className="text-muted-foreground mt-1">Connect your ad platforms to manage them with AI agents.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="flex gap-1">
            {PLATFORMS.map((p) => (
              <p.Icon key={p.id} className={cn("w-6 h-6", connectedPlatformIds.has(p.id) ? "" : "opacity-20 grayscale")} />
            ))}
          </div>
          <Badge variant="outline" className="font-medium">{connectedCount}/4 connected</Badge>
        </div>
      </div>

      {connectedCount === 0 && (
        <div className="rounded-lg border border-dashed p-6 text-center">
          <Link2 className="w-8 h-8 text-muted-foreground mx-auto mb-3" />
          <p className="font-medium">No platforms connected yet</p>
          <p className="text-sm text-muted-foreground mt-1">Connect at least one ad platform to start using AI agents.</p>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {isLoading ? (
          Array.from({ length: 4 }).map((_, i) => (
            <Card key={i} className="animate-pulse"><CardContent className="pt-6 h-32 bg-muted/30 rounded" /></Card>
          ))
        ) : PLATFORMS.map((platform) => {
          const isConnected = connectedPlatformIds.has(platform.id);
          const account = data?.connectedAccounts?.find((a: any) => a.platform === platform.id);
          return (
            <Card key={platform.id} className={cn("border transition-all", isConnected ? platform.color : "hover:border-muted-foreground/20")}>
              <CardHeader className="pb-3">
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <platform.Icon className="w-10 h-10 shrink-0" />
                    <div>
                      <CardTitle className="text-base">{platform.name}</CardTitle>
                      <p className="text-xs text-muted-foreground mt-0.5">{platform.description}</p>
                    </div>
                  </div>
                  {isConnected ? (
                    <Badge className={cn("text-xs", platform.badgeColor)}>
                      <CheckCircle2 className="w-3 h-3 mr-1" />
                      Connected
                    </Badge>
                  ) : null}
                </div>
              </CardHeader>
              <CardContent className="pt-0 space-y-3">
                {isConnected && account && (
                  <p className="text-xs text-muted-foreground">
                    Account: <span className="font-medium text-foreground">{account.accountName}</span>
                    {account.metadata?.email && account.metadata.email !== account.accountName && (
                      <span className="ml-1 text-muted-foreground">({account.metadata.email})</span>
                    )}
                  </p>
                )}
                <div className="flex flex-wrap gap-1">
                  {platform.tools.map((t) => (
                    <span key={t} className="text-xs bg-background/80 border rounded-full px-2 py-0.5 text-muted-foreground">{t}</span>
                  ))}
                </div>

                {isConnected && platform.id === "google_ads" && account && (
                  <GoogleAdsAccountPicker account={account} />
                )}

                <div className="pt-1">
                  {isConnected ? (
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-destructive border-destructive/30 hover:bg-destructive/10 text-xs"
                      onClick={() => { if (confirm(`Disconnect ${platform.name}?`)) disconnectMutation.mutate(platform.id); }}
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
                      Connect {platform.name}
                    </Button>
                  )}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
