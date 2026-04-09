import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, CheckCircle2, Link2 } from "lucide-react";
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
                  </p>
                )}
                <div className="flex flex-wrap gap-1">
                  {platform.tools.map((t) => (
                    <span key={t} className="text-xs bg-background/80 border rounded-full px-2 py-0.5 text-muted-foreground">{t}</span>
                  ))}
                </div>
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
