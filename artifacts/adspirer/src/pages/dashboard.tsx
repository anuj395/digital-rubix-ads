import { useState, useMemo } from "react";
import { Link } from "wouter";
import { formatCurrency, formatPercent, formatNumber } from "@/lib/formatters";
import { MetricCard } from "@/components/metric-card";
import { StatusBadge } from "@/components/status-badge";
import { 
  useListAccounts, getListAccountsQueryKey,
  useGetDashboardSummary, getGetDashboardSummaryQueryKey,
  useGetSpendTrend, getGetSpendTrendQueryKey,
  useGetTopCampaigns, getGetTopCampaignsQueryKey,
  useGetCampaignTypeBreakdown, getGetCampaignTypeBreakdownQueryKey
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { 
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
  PieChart, Pie, Cell, Legend
} from "recharts";
import { ArrowRight, DollarSign, Target, ShoppingCart, Eye, MousePointerClick, Activity } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function DashboardPage() {
  const [selectedAccountId, setSelectedAccountId] = useState<string>("all");

  const { data: accounts } = useListAccounts({ 
    query: { queryKey: getListAccountsQueryKey() } 
  });

  const accountIdParam = selectedAccountId === "all" ? undefined : Number(selectedAccountId);

  const { data: summary, isLoading: isLoadingSummary } = useGetDashboardSummary(
    { accountId: accountIdParam },
    { query: { queryKey: getGetDashboardSummaryQueryKey({ accountId: accountIdParam }) } }
  );

  const { data: spendTrend, isLoading: isLoadingTrend } = useGetSpendTrend(
    { accountId: accountIdParam, days: 30 },
    { query: { queryKey: getGetSpendTrendQueryKey({ accountId: accountIdParam, days: 30 }) } }
  );

  const { data: topCampaigns, isLoading: isLoadingTop } = useGetTopCampaigns(
    { accountId: accountIdParam, limit: 5 },
    { query: { queryKey: getGetTopCampaignsQueryKey({ accountId: accountIdParam, limit: 5 }) } }
  );

  const { data: typeBreakdown, isLoading: isLoadingBreakdown } = useGetCampaignTypeBreakdown(
    { accountId: accountIdParam },
    { query: { queryKey: getGetCampaignTypeBreakdownQueryKey({ accountId: accountIdParam }) } }
  );

  const pieColors = ["hsl(var(--chart-1))", "hsl(var(--chart-2))", "hsl(var(--chart-3))"];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground mt-1">Command center for your Amazon Ads performance.</p>
        </div>
        
        <div className="w-full sm:w-64">
          <Select value={selectedAccountId} onValueChange={setSelectedAccountId}>
            <SelectTrigger data-testid="select-account">
              <SelectValue placeholder="All Accounts" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Accounts</SelectItem>
              {accounts?.map((acc) => (
                <SelectItem key={acc.id} value={acc.id.toString()}>{acc.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {isLoadingSummary ? (
          Array.from({ length: 6 }).map((_, i) => (
            <Skeleton key={i} className="h-[120px] w-full rounded-xl" />
          ))
        ) : (
          <>
            <MetricCard 
              title="Spend" 
              value={formatCurrency(summary?.totalSpend || 0)} 
              change={summary?.spendChange}
              icon={<DollarSign className="w-4 h-4" />}
            />
            <MetricCard 
              title="Revenue" 
              value={formatCurrency(summary?.totalRevenue || 0)} 
              change={summary?.revenueChange}
              icon={<Activity className="w-4 h-4" />}
            />
            <MetricCard 
              title="ACOS" 
              value={formatPercent(summary?.avgAcos || 0)} 
              change={summary?.acosChange ? -summary.acosChange : undefined} // lower is better
              icon={<Target className="w-4 h-4" />}
            />
            <MetricCard 
              title="ROAS" 
              value={`${(summary?.avgRoas || 0).toFixed(2)}x`} 
              change={summary?.roasChange}
            />
            <MetricCard 
              title="Orders" 
              value={formatNumber(summary?.totalOrders || 0)} 
              icon={<ShoppingCart className="w-4 h-4" />}
            />
            <MetricCard 
              title="Impressions" 
              value={formatNumber(summary?.totalImpressions || 0)} 
              icon={<Eye className="w-4 h-4" />}
            />
          </>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Trend Chart */}
        <Card className="col-span-1 lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">Spend vs Revenue (30 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingTrend ? (
              <Skeleton className="w-full h-[300px]" />
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <LineChart data={spendTrend || []} margin={{ top: 5, right: 20, left: 0, bottom: 5 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" vertical={false} />
                    <XAxis 
                      dataKey="date" 
                      stroke="hsl(var(--muted-foreground))" 
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => new Date(val).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    />
                    <YAxis 
                      yAxisId="left"
                      stroke="hsl(var(--muted-foreground))" 
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => `$${val}`}
                    />
                    <YAxis 
                      yAxisId="right"
                      orientation="right"
                      stroke="hsl(var(--muted-foreground))" 
                      fontSize={12}
                      tickLine={false}
                      axisLine={false}
                      tickFormatter={(val) => `$${val}`}
                    />
                    <Tooltip 
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))' }}
                      formatter={(value: number) => formatCurrency(value)}
                      labelFormatter={(label) => new Date(label as string).toLocaleDateString()}
                    />
                    <Legend />
                    <Line yAxisId="left" type="monotone" dataKey="spend" name="Spend" stroke="hsl(var(--chart-2))" strokeWidth={2} dot={false} activeDot={{ r: 6 }} />
                    <Line yAxisId="right" type="monotone" dataKey="revenue" name="Revenue" stroke="hsl(var(--chart-1))" strokeWidth={2} dot={false} activeDot={{ r: 6 }} />
                  </LineChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Type Breakdown */}
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle className="text-base">Spend by Campaign Type</CardTitle>
          </CardHeader>
          <CardContent>
            {isLoadingBreakdown ? (
              <Skeleton className="w-full h-[300px]" />
            ) : (
              <div className="h-[300px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={typeBreakdown || []}
                      cx="50%"
                      cy="45%"
                      innerRadius={60}
                      outerRadius={80}
                      paddingAngle={5}
                      dataKey="spend"
                      nameKey="campaignType"
                      stroke="none"
                    >
                      {typeBreakdown?.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={pieColors[index % pieColors.length]} />
                      ))}
                    </Pie>
                    <Tooltip 
                      formatter={(value: number) => formatCurrency(value)}
                      contentStyle={{ backgroundColor: 'hsl(var(--card))', borderColor: 'hsl(var(--border))', color: 'hsl(var(--foreground))' }}
                    />
                    <Legend verticalAlign="bottom" height={36} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Top Campaigns Table */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-base">Top 5 Campaigns by Revenue</CardTitle>
          <Link href="/campaigns">
            <Button variant="ghost" size="sm" className="text-xs">
              View All <ArrowRight className="ml-1 w-3 h-3" />
            </Button>
          </Link>
        </CardHeader>
        <CardContent>
          {isLoadingTop ? (
            <div className="space-y-4">
              {Array.from({ length: 5 }).map((_, i) => (
                <Skeleton key={i} className="h-10 w-full" />
              ))}
            </div>
          ) : (
            <div className="rounded-md border border-border overflow-hidden">
              <Table>
                <TableHeader className="bg-secondary/50">
                  <TableRow>
                    <TableHead>Campaign</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Spend</TableHead>
                    <TableHead className="text-right">Revenue</TableHead>
                    <TableHead className="text-right">ACOS</TableHead>
                    <TableHead className="text-right">ROAS</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {topCampaigns?.length === 0 ? (
                    <TableRow>
                      <TableCell colSpan={6} className="text-center py-6 text-muted-foreground">
                        No campaigns found
                      </TableCell>
                    </TableRow>
                  ) : (
                    topCampaigns?.map((campaign) => (
                      <TableRow key={campaign.id}>
                        <TableCell className="font-medium">
                          <Link href={`/campaigns/${campaign.id}`} className="hover:underline text-primary">
                            {campaign.name}
                          </Link>
                          <div className="text-xs text-muted-foreground mt-0.5">{campaign.campaignType}</div>
                        </TableCell>
                        <TableCell>
                          <StatusBadge status={campaign.status} />
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm">{formatCurrency(campaign.spend)}</TableCell>
                        <TableCell className="text-right font-mono text-sm text-emerald-500">{formatCurrency(campaign.revenue)}</TableCell>
                        <TableCell className="text-right font-mono text-sm">{formatPercent(campaign.acos)}</TableCell>
                        <TableCell className="text-right font-mono text-sm">{campaign.roas.toFixed(2)}x</TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
