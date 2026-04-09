import { useState } from "react";
import { formatCurrency, formatPercent, formatNumber } from "@/lib/formatters";
import { StatusBadge } from "@/components/status-badge";
import { 
  useListKeywords, getListKeywordsQueryKey
} from "@workspace/api-client-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Search, Key, Plus } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function KeywordsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [matchType, setMatchType] = useState<string>("all");

  const queryParams: any = {};
  if (matchType !== "all") queryParams.matchType = matchType;

  const { data, isLoading } = useListKeywords(queryParams, { 
    query: { queryKey: getListKeywordsQueryKey(queryParams) } 
  });

  const keywords = data?.keywords || [];
  
  const filteredKeywords = keywords.filter(kw => 
    kw.keywordText.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Keywords</h1>
          <p className="text-muted-foreground mt-1">Manage keyword bids, match types, and performance.</p>
        </div>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Add Keyword
        </Button>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 bg-card p-4 rounded-xl border border-border">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search keywords..." 
            className="pl-9 bg-background w-full"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="w-full sm:w-auto">
          <Select value={matchType} onValueChange={setMatchType}>
            <SelectTrigger className="w-[180px] bg-background">
              <SelectValue placeholder="Match Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Match Types</SelectItem>
              <SelectItem value="exact">Exact</SelectItem>
              <SelectItem value="phrase">Phrase</SelectItem>
              <SelectItem value="broad">Broad</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/50">
            <TableRow>
              <TableHead>Keyword</TableHead>
              <TableHead>Match</TableHead>
              <TableHead>State</TableHead>
              <TableHead className="text-right">Bid</TableHead>
              <TableHead className="text-right">Spend</TableHead>
              <TableHead className="text-right">Revenue</TableHead>
              <TableHead className="text-right">ACOS</TableHead>
              <TableHead className="text-right">ROAS</TableHead>
              <TableHead className="text-right">Clicks</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-6 w-[150px]" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-12 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-12 ml-auto" /></TableCell>
                </TableRow>
              ))
            ) : filteredKeywords.length === 0 ? (
              <TableRow>
                <TableCell colSpan={9} className="text-center py-12 text-muted-foreground">
                  <div className="flex flex-col items-center justify-center">
                    <Key className="h-10 w-10 text-muted-foreground/30 mb-4" />
                    <p>No keywords found matching your filters.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredKeywords.map((kw) => (
                <TableRow key={kw.id} className="group">
                  <TableCell>
                    <div className="font-medium text-foreground">{kw.keywordText}</div>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs uppercase bg-secondary px-2 py-1 rounded text-muted-foreground">
                      {kw.matchType}
                    </span>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={kw.state} />
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">{formatCurrency(kw.bid)}</TableCell>
                  <TableCell className="text-right font-mono text-sm">{formatCurrency(kw.spend || 0)}</TableCell>
                  <TableCell className="text-right font-mono text-sm text-emerald-500">{formatCurrency(kw.revenue || 0)}</TableCell>
                  <TableCell className="text-right font-mono text-sm">{formatPercent(kw.acos || 0)}</TableCell>
                  <TableCell className="text-right font-mono text-sm">{(kw.roas || 0).toFixed(2)}x</TableCell>
                  <TableCell className="text-right font-mono text-sm">{formatNumber(kw.clicks || 0)}</TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
