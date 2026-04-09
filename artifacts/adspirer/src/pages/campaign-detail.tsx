import { useState } from "react";
import { Link, useParams } from "wouter";
import { formatCurrency, formatPercent, formatNumber } from "@/lib/formatters";
import { StatusBadge } from "@/components/status-badge";
import { MetricCard } from "@/components/metric-card";
import { 
  useGetCampaign, getGetCampaignQueryKey,
  useListAdGroups, getListAdGroupsQueryKey,
  useGetKeywordReport, getGetKeywordReportQueryKey
} from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { ArrowLeft, DollarSign, Target, ShoppingCart, Eye, MousePointerClick, Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function CampaignDetailPage() {
  const { id } = useParams();
  const campaignId = Number(id);

  const { data: campaign, isLoading: isLoadingCampaign } = useGetCampaign(
    campaignId,
    { query: { enabled: !!campaignId, queryKey: getGetCampaignQueryKey(campaignId) } }
  );

  const { data: adGroupsData, isLoading: isLoadingAdGroups } = useListAdGroups(
    { campaignId },
    { query: { enabled: !!campaignId, queryKey: getListAdGroupsQueryKey({ campaignId }) } }
  );

  // Default past 30 days for keyword report
  const endDate = new Date().toISOString().split('T')[0];
  const startDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const { data: keywordReport, isLoading: isLoadingKeywords } = useGetKeywordReport(
    { campaignId, startDate, endDate },
    { query: { enabled: !!campaignId, queryKey: getGetKeywordReportQueryKey({ campaignId, startDate, endDate }) } }
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href="/campaigns">
          <Button variant="outline" size="icon" className="h-8 w-8">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        {isLoadingCampaign ? (
          <Skeleton className="h-8 w-64" />
        ) : (
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight">{campaign?.name}</h1>
            <StatusBadge status={campaign?.status || ""} />
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
        {isLoadingCampaign ? (
          Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[100px] w-full rounded-xl" />
          ))
        ) : (
          <>
            <MetricCard 
              title="Spend" 
              value={formatCurrency(campaign?.spend || 0)} 
              icon={<DollarSign className="w-4 h-4" />}
            />
            <MetricCard 
              title="Revenue" 
              value={formatCurrency(campaign?.revenue || 0)} 
              icon={<Activity className="w-4 h-4" />}
            />
            <MetricCard 
              title="ACOS" 
              value={formatPercent(campaign?.acos || 0)} 
              icon={<Target className="w-4 h-4" />}
            />
            <MetricCard 
              title="ROAS" 
              value={`${(campaign?.roas || 0).toFixed(2)}x`} 
            />
            <MetricCard 
              title="Clicks" 
              value={formatNumber(campaign?.clicks || 0)} 
              icon={<MousePointerClick className="w-4 h-4" />}
            />
            <MetricCard 
              title="Impressions" 
              value={formatNumber(campaign?.impressions || 0)} 
              icon={<Eye className="w-4 h-4" />}
            />
          </>
        )}
      </div>

      <Tabs defaultValue="adgroups" className="w-full">
        <TabsList className="bg-secondary/50 border border-border">
          <TabsTrigger value="adgroups">Ad Groups</TabsTrigger>
          <TabsTrigger value="keywords">Keyword Performance</TabsTrigger>
          <TabsTrigger value="settings">Settings</TabsTrigger>
        </TabsList>
        
        <TabsContent value="adgroups" className="pt-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <Table>
              <TableHeader className="bg-secondary/50">
                <TableRow>
                  <TableHead>Ad Group</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="text-right">Default Bid</TableHead>
                  <TableHead className="text-right">Spend</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">ACOS</TableHead>
                  <TableHead className="text-right">ROAS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingAdGroups ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-6 w-[200px]" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : adGroupsData?.adGroups?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                      No ad groups found in this campaign.
                    </TableCell>
                  </TableRow>
                ) : (
                  adGroupsData?.adGroups?.map((ag) => (
                    <TableRow key={ag.id}>
                      <TableCell className="font-medium text-foreground">{ag.name}</TableCell>
                      <TableCell><StatusBadge status={ag.status} /></TableCell>
                      <TableCell className="text-right font-mono text-sm">{formatCurrency(ag.defaultBid)}</TableCell>
                      <TableCell className="text-right font-mono text-sm">{formatCurrency(ag.spend || 0)}</TableCell>
                      <TableCell className="text-right font-mono text-sm text-emerald-500">{formatCurrency(ag.revenue || 0)}</TableCell>
                      <TableCell className="text-right font-mono text-sm">{formatPercent(ag.acos || 0)}</TableCell>
                      <TableCell className="text-right font-mono text-sm">{(ag.roas || 0).toFixed(2)}x</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
        
        <TabsContent value="keywords" className="pt-4">
          <div className="rounded-xl border border-border bg-card overflow-hidden">
            <Table>
              <TableHeader className="bg-secondary/50">
                <TableRow>
                  <TableHead>Keyword</TableHead>
                  <TableHead>Match Type</TableHead>
                  <TableHead className="text-right">Spend</TableHead>
                  <TableHead className="text-right">Revenue</TableHead>
                  <TableHead className="text-right">Orders</TableHead>
                  <TableHead className="text-right">ACOS</TableHead>
                  <TableHead className="text-right">ROAS</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {isLoadingKeywords ? (
                  Array.from({ length: 3 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell><Skeleton className="h-6 w-[200px]" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                      <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                    </TableRow>
                  ))
                ) : keywordReport?.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-12 text-muted-foreground">
                      No keyword data available for this campaign.
                    </TableCell>
                  </TableRow>
                ) : (
                  keywordReport?.map((kw) => (
                    <TableRow key={kw.keywordId}>
                      <TableCell className="font-medium text-foreground">{kw.keywordText}</TableCell>
                      <TableCell><span className="text-xs uppercase bg-secondary px-2 py-1 rounded text-muted-foreground">{kw.matchType}</span></TableCell>
                      <TableCell className="text-right font-mono text-sm">{formatCurrency(kw.spend || 0)}</TableCell>
                      <TableCell className="text-right font-mono text-sm text-emerald-500">{formatCurrency(kw.revenue || 0)}</TableCell>
                      <TableCell className="text-right font-mono text-sm">{formatNumber(kw.orders || 0)}</TableCell>
                      <TableCell className="text-right font-mono text-sm">{formatPercent(kw.acos || 0)}</TableCell>
                      <TableCell className="text-right font-mono text-sm">{(kw.roas || 0).toFixed(2)}x</TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </TabsContent>
        
        <TabsContent value="settings" className="pt-4">
          <div className="p-6 rounded-xl border border-border bg-card">
            <h3 className="text-lg font-medium mb-4">Campaign Settings</h3>
            <p className="text-muted-foreground mb-4">Settings modification form would go here. Data available:</p>
            <pre className="p-4 bg-background rounded-md text-xs text-muted-foreground overflow-auto border border-border">
              {JSON.stringify(campaign, null, 2)}
            </pre>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
