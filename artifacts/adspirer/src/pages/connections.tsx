import { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import { Plus, CheckCircle2, Link2, RefreshCw, Star, ChevronDown, ChevronUp, Building2, Search, X } from "lucide-react";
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
    tools: ["create campaigns", "list campaigns", "pause/enable", "update budgets", "manage keywords", "ad groups", "performance reports", "search terms", "switch accounts"],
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

function ClientAccountRow({ acct, isPrimary, onSelect, isPending }: { acct: any; isPrimary: boolean; onSelect: () => void; isPending: boolean }) {
  return (
    <div
      className={cn(
        "flex items-center justify-between rounded px-2 py-1.5 text-xs border transition-colors",
        isPrimary
          ? "bg-yellow-50 border-yellow-300"
          : "bg-background hover:bg-blue-50 hover:border-blue-200 border-border cursor-pointer"
      )}
      onClick={() => !isPrimary && onSelect()}
    >
      <div className="flex items-center gap-1.5 min-w-0">
        {isPrimary && <Star className="w-3 h-3 text-yellow-600 fill-yellow-400 shrink-0" />}
        <span className={cn("font-medium truncate", isPrimary ? "text-yellow-800" : "text-foreground")}>
          {acct.name}
        </span>
        {acct.isTest && (
          <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 shrink-0 text-muted-foreground">test</Badge>
        )}
      </div>
      <div className="flex items-center gap-2 shrink-0 ml-2">
        <span className="text-muted-foreground font-mono text-[10px]">{formatCustomerId(acct.id)}</span>
        {isPrimary
          ? <span className="text-[10px] text-yellow-600 font-semibold">Active</span>
          : (
            <Button size="sm" variant="ghost" className="h-5 px-2 text-[10px] text-blue-600 hover:text-blue-700 hover:bg-blue-50"
              disabled={isPending} onClick={(e) => { e.stopPropagation(); onSelect(); }}>
              Select
            </Button>
          )
        }
      </div>
    </div>
  );
}

function MccGroup({ mcc, primaryId, onSelect, isPending, searchQuery }: {
  mcc: any; primaryId: string | null; onSelect: (id: string) => void; isPending: boolean; searchQuery: string;
}) {
  const children: any[] = mcc.children ?? [];
  const filteredChildren = searchQuery
    ? children.filter((c: any) =>
        c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        c.id.includes(searchQuery.replace(/-/g, ""))
      )
    : children;

  const [open, setOpen] = useState(false);
  const clientCount = children.filter((c: any) => !c.isManager).length;
  const hasActiveChild = children.some((c: any) => c.id === primaryId);

  // Auto-open if search matches children or if has active child
  const isOpen = searchQuery ? filteredChildren.length > 0 : open;

  return (
    <div className="rounded border border-gray-200 overflow-hidden">
      {/* MCC Header — clickable to expand/collapse */}
      <button
        className={cn(
          "w-full flex items-center gap-2 px-3 py-2 text-xs font-medium transition-colors text-left",
          hasActiveChild ? "bg-yellow-50" : "bg-gray-50 hover:bg-gray-100"
        )}
        onClick={() => !searchQuery && setOpen(!isOpen)}
      >
        {searchQuery ? (
          <ChevronDown className="w-3 h-3 text-gray-400 shrink-0" />
        ) : isOpen ? (
          <ChevronUp className="w-3 h-3 text-gray-400 shrink-0" />
        ) : (
          <ChevronDown className="w-3 h-3 text-gray-400 shrink-0" />
        )}
        <Building2 className="w-3 h-3 text-gray-400 shrink-0" />
        <span className={cn("truncate flex-1", hasActiveChild ? "text-yellow-800" : "text-gray-600")}>{mcc.name}</span>
        <Badge variant="outline" className="text-[10px] px-1 py-0 h-4 shrink-0 text-gray-400 border-gray-300">MCC</Badge>
        <span className="text-[10px] text-gray-400 shrink-0 font-normal">{clientCount} account{clientCount !== 1 ? "s" : ""}</span>
      </button>

      {/* Children */}
      {(isOpen || (searchQuery && filteredChildren.length > 0)) && (
        <div className="divide-y divide-gray-100 border-t border-gray-100">
          {filteredChildren.length === 0 ? (
            <p className="px-4 py-2 text-[10px] text-muted-foreground">No matching accounts</p>
          ) : (
            filteredChildren.map((child: any) => (
              <div key={child.id} className="px-1 py-0.5">
                <ClientAccountRow
                  acct={child}
                  isPrimary={child.id === primaryId}
                  onSelect={() => !child.isManager && onSelect(child.id)}
                  isPending={isPending}
                />
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}

function GoogleAdsAccountPicker({ account }: { account: any }) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [panelOpen, setPanelOpen] = useState(false);
  const [search, setSearch] = useState("");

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
      const flat = allFlat;
      const found = flat.find((a: any) => a.id === customerId);
      toast({ title: "Active account set", description: `Now using "${found?.name ?? formatCustomerId(customerId)}"` });
      queryClient.invalidateQueries({ queryKey: ["me"] });
      queryClient.invalidateQueries({ queryKey: ["google-customer-accounts"] });
      refetch();
    },
  });

  const handleFetch = async () => {
    setPanelOpen(true);
    try { await refetch(); } catch (e: any) {
      toast({ title: "Could not fetch accounts", description: e.message, variant: "destructive" });
    }
  };

  const primaryId = accountsData?.primaryCustomerId ?? account?.googleCustomerId;
  const topAccounts: any[] = accountsData?.accounts ?? (account?.metadata?.customerAccounts ?? []);

  // Flatten all accounts for name lookup
  const allFlat: any[] = useMemo(() => topAccounts.flatMap(a =>
    a.isManager ? [a, ...(a.children ?? [])] : [a]
  ), [topAccounts]);

  const activeName = useMemo(() => {
    if (!primaryId) return null;
    return allFlat.find(a => a.id === primaryId)?.name ?? null;
  }, [primaryId, allFlat]);

  // Split top-level accounts into MCC groups and standalone client accounts
  const mccGroups = topAccounts.filter(a => a.isManager);
  const standaloneClients = topAccounts.filter(a => !a.isManager);

  // Filter standalone clients by search
  const filteredStandalone = search
    ? standaloneClients.filter(a =>
        a.name.toLowerCase().includes(search.toLowerCase()) ||
        a.id.includes(search.replace(/-/g, ""))
      )
    : standaloneClients;

  const totalAccounts = allFlat.filter(a => !a.isManager).length;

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

      {/* Active account pill */}
      {primaryId && (
        <div className="flex items-center gap-1.5 text-xs bg-yellow-50 border border-yellow-200 rounded px-2 py-1.5">
          <Star className="w-3 h-3 text-yellow-600 fill-yellow-400 shrink-0" />
          <div className="min-w-0 flex-1">
            <span className="font-medium text-yellow-800">{activeName ?? formatCustomerId(primaryId)}</span>
            <span className="text-yellow-600 ml-1.5 font-mono text-[10px]">{formatCustomerId(primaryId)}</span>
          </div>
          <span className="text-yellow-600 text-[10px] shrink-0">active for all AI tools</span>
        </div>
      )}

      {/* Empty state */}
      {!primaryId && topAccounts.length === 0 && (
        <p className="text-xs text-muted-foreground">
          {account?.metadata?.customerAccounts === undefined
            ? "Click Refresh to load your Google Ads accounts."
            : "No Google Ads accounts found."}
        </p>
      )}

      {/* Account list panel */}
      {topAccounts.length > 0 && (
        <div>
          <button
            className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-foreground w-full mb-2"
            onClick={() => setPanelOpen(!panelOpen)}
          >
            {panelOpen ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
            <span>{panelOpen ? "Hide" : "Show"} all accounts</span>
            <span className="ml-1 text-[10px] text-muted-foreground">({totalAccounts} client account{totalAccounts !== 1 ? "s" : ""})</span>
            {!primaryId && <span className="ml-auto text-[10px] text-blue-600 font-medium">Select one to use with Claude →</span>}
          </button>

          {panelOpen && (
            <div className="space-y-2">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-2 top-1/2 -translate-y-1/2 w-3 h-3 text-muted-foreground pointer-events-none" />
                <Input
                  className="h-7 pl-6 pr-6 text-xs"
                  placeholder="Search by name or account ID…"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
                {search && (
                  <button className="absolute right-2 top-1/2 -translate-y-1/2" onClick={() => setSearch("")}>
                    <X className="w-3 h-3 text-muted-foreground hover:text-foreground" />
                  </button>
                )}
              </div>

              {/* MCC groups */}
              <div className="space-y-1.5 max-h-72 overflow-y-auto pr-0.5">
                {mccGroups.map((mcc: any) => (
                  <MccGroup
                    key={mcc.id}
                    mcc={mcc}
                    primaryId={primaryId}
                    onSelect={(id) => selectMutation.mutate(id)}
                    isPending={selectMutation.isPending}
                    searchQuery={search}
                  />
                ))}

                {/* Standalone client accounts (not under any MCC) */}
                {filteredStandalone.length > 0 && (
                  <div className="space-y-1">
                    {mccGroups.length > 0 && (
                      <p className="text-[10px] text-muted-foreground px-1 pt-1">Standalone accounts</p>
                    )}
                    {filteredStandalone.map((acct: any) => (
                      <ClientAccountRow
                        key={acct.id}
                        acct={acct}
                        isPrimary={acct.id === primaryId}
                        onSelect={() => selectMutation.mutate(acct.id)}
                        isPending={selectMutation.isPending}
                      />
                    ))}
                  </div>
                )}

                {mccGroups.length === 0 && filteredStandalone.length === 0 && search && (
                  <p className="text-xs text-muted-foreground text-center py-3">No accounts match "{search}"</p>
                )}
              </div>

              <p className="text-[10px] text-muted-foreground pt-0.5">
                MCC accounts are manager accounts — select a client account underneath. You can also tell Claude to "switch to [account name]".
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
