import { useState } from "react";
import { formatCurrency, formatPercent, formatNumber } from "@/lib/formatters";
import { StatusBadge } from "@/components/status-badge";
import { 
  useListAdGroups, getListAdGroupsQueryKey
} from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Search, Layers } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function AdGroupsPage() {
  const [searchTerm, setSearchTerm] = useState("");

  const { data, isLoading } = useListAdGroups({}, { 
    query: { queryKey: getListAdGroupsQueryKey({}) } 
  });

  const adGroups = data?.adGroups || [];
  
  const filteredAdGroups = adGroups.filter(ag => 
    ag.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Ad Groups</h1>
          <p className="text-muted-foreground mt-1">Manage all ad groups across your campaigns.</p>
        </div>
      </div>

      <div className="flex items-center gap-4 bg-card p-4 rounded-xl border border-border">
        <div className="relative flex-1 w-full max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search ad groups..." 
            className="pl-9 bg-background w-full"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/50">
            <TableRow>
              <TableHead>Ad Group</TableHead>
              <TableHead>Campaign ID</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Default Bid</TableHead>
              <TableHead className="text-right">Spend</TableHead>
              <TableHead className="text-right">Revenue</TableHead>
              <TableHead className="text-right">ACOS</TableHead>
              <TableHead className="text-right">ROAS</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-6 w-[200px]" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-12" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : filteredAdGroups.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                  <div className="flex flex-col items-center justify-center">
                    <Layers className="h-10 w-10 text-muted-foreground/30 mb-4" />
                    <p>No ad groups found matching your filters.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredAdGroups.map((ag) => (
                <TableRow key={ag.id} className="group">
                  <TableCell>
                    <div className="font-medium text-foreground">{ag.name}</div>
                  </TableCell>
                  <TableCell className="text-muted-foreground text-xs">{ag.campaignId}</TableCell>
                  <TableCell>
                    <StatusBadge status={ag.status} />
                  </TableCell>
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
    </div>
  );
}
