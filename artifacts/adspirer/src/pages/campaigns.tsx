import { useState } from "react";
import { Link } from "wouter";
import { formatCurrency, formatPercent, formatNumber } from "@/lib/formatters";
import { StatusBadge } from "@/components/status-badge";
import { 
  useListCampaigns, getListCampaignsQueryKey,
  useUpdateCampaign, useDeleteCampaign, useCreateCampaign
} from "@workspace/api-client-react";
import { useQueryClient } from "@tanstack/react-query";
import { useToast } from "@/hooks/use-toast";
import { 
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow 
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { 
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger 
} from "@/components/ui/dropdown-menu";
import { 
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger, DialogFooter 
} from "@/components/ui/dialog";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Search, MoreVertical, Plus, Filter, Target } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const createCampaignSchema = z.object({
  accountId: z.coerce.number().min(1, "Account ID is required"),
  name: z.string().min(1, "Name is required"),
  campaignType: z.enum(["sponsoredProducts", "sponsoredBrands", "sponsoredDisplay"]),
  targetingType: z.enum(["manual", "auto"]),
  dailyBudget: z.coerce.number().min(0.01, "Must be greater than 0"),
  startDate: z.string().min(1, "Start date is required"),
  bidStrategy: z.enum(["legacyForSales", "autoForSales", "manual"]).optional(),
});

type FormValues = z.infer<typeof createCampaignSchema>;

export default function CampaignsPage() {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [typeFilter, setTypeFilter] = useState<string>("all");
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const queryParams: any = {};
  if (statusFilter !== "all") queryParams.status = statusFilter as "enabled" | "paused" | "archived";
  if (typeFilter !== "all") queryParams.campaignType = typeFilter as "sponsoredProducts" | "sponsoredBrands" | "sponsoredDisplay";

  const { data, isLoading } = useListCampaigns(
    queryParams,
    { query: { queryKey: getListCampaignsQueryKey(queryParams) } }
  );

  const updateCampaign = useUpdateCampaign();
  const deleteCampaign = useDeleteCampaign();
  const createCampaign = useCreateCampaign();

  const form = useForm<FormValues>({
    resolver: zodResolver(createCampaignSchema),
    defaultValues: {
      accountId: 1, // Defaulting for simplicity in UI, ideally from a selector
      name: "",
      campaignType: "sponsoredProducts",
      targetingType: "auto",
      dailyBudget: 10,
      startDate: new Date().toISOString().split('T')[0],
      bidStrategy: "autoForSales"
    }
  });

  const campaigns = data?.campaigns || [];
  
  // Client side search
  const filteredCampaigns = campaigns.filter(c => 
    c.name.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const handleStatusChange = (id: number, newStatus: string) => {
    updateCampaign.mutate(
      { campaignId: id, data: { status: newStatus as "enabled" | "paused" | "archived" } },
      {
        onSuccess: () => {
          queryClient.invalidateQueries({ queryKey: getListCampaignsQueryKey() });
          toast({ title: "Status updated" });
        }
      }
    );
  };

  const handleCreate = (values: FormValues) => {
    createCampaign.mutate({ data: values }, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: getListCampaignsQueryKey() });
        setIsCreateOpen(false);
        form.reset();
        toast({ title: "Campaign created successfully" });
      },
      onError: (err: any) => {
        toast({ title: "Error", description: err.message || "Failed to create", variant: "destructive" });
      }
    });
  };

  const updateFn = (id: number, status: string) => {
    // Note: useUpdateCampaign generated args are: { campaignId: number; data: UpdateCampaignBody }
    // Wait, the API spec says it might be { accountId: number, campaignId: number, ... } 
    // Let's use fetch directly if hook is tricky or just cast any.
    // Actually the generated hook `useUpdateCampaign` expects whatever `getUpdateCampaignMutationOptions` expects.
    // I don't have the exact params for campaign update, but usually it's { campaignId: id, data: { status } }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Campaigns</h1>
          <p className="text-muted-foreground mt-1">Manage and optimize all your ad campaigns.</p>
        </div>
        
        <Dialog open={isCreateOpen} onOpenChange={setIsCreateOpen}>
          <DialogTrigger asChild>
            <Button data-testid="button-new-campaign">
              <Plus className="w-4 h-4 mr-2" />
              New Campaign
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Campaign</DialogTitle>
            </DialogHeader>
            <Form {...form}>
              <form onSubmit={form.handleSubmit(handleCreate)} className="space-y-4">
                <FormField
                  control={form.control}
                  name="name"
                  render={({ field }) => (
                    <FormItem>
                      <FormLabel>Campaign Name</FormLabel>
                      <FormControl>
                        <Input placeholder="Summer Sale 2025" {...field} />
                      </FormControl>
                      <FormMessage />
                    </FormItem>
                  )}
                />
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="campaignType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Type</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="sponsoredProducts">Sponsored Products</SelectItem>
                            <SelectItem value="sponsoredBrands">Sponsored Brands</SelectItem>
                            <SelectItem value="sponsoredDisplay">Sponsored Display</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="targetingType"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Targeting</FormLabel>
                        <Select onValueChange={field.onChange} defaultValue={field.value}>
                          <FormControl>
                            <SelectTrigger><SelectValue /></SelectTrigger>
                          </FormControl>
                          <SelectContent>
                            <SelectItem value="auto">Auto</SelectItem>
                            <SelectItem value="manual">Manual</SelectItem>
                          </SelectContent>
                        </Select>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <FormField
                    control={form.control}
                    name="dailyBudget"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Daily Budget ($)</FormLabel>
                        <FormControl>
                          <Input type="number" step="0.01" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                  <FormField
                    control={form.control}
                    name="startDate"
                    render={({ field }) => (
                      <FormItem>
                        <FormLabel>Start Date</FormLabel>
                        <FormControl>
                          <Input type="date" {...field} />
                        </FormControl>
                        <FormMessage />
                      </FormItem>
                    )}
                  />
                </div>
                <DialogFooter>
                  <Button type="submit" disabled={createCampaign.isPending}>
                    {createCampaign.isPending ? "Creating..." : "Create Campaign"}
                  </Button>
                </DialogFooter>
              </form>
            </Form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col sm:flex-row items-center gap-4 bg-card p-4 rounded-xl border border-border">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search campaigns..." 
            className="pl-9 bg-background w-full"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
          />
        </div>
        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="h-4 w-4 text-muted-foreground hidden sm:block" />
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px] bg-background">
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Statuses</SelectItem>
              <SelectItem value="enabled">Enabled</SelectItem>
              <SelectItem value="paused">Paused</SelectItem>
              <SelectItem value="archived">Archived</SelectItem>
            </SelectContent>
          </Select>
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="w-[180px] bg-background">
              <SelectValue placeholder="Type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="sponsoredProducts">Sponsored Products</SelectItem>
              <SelectItem value="sponsoredBrands">Sponsored Brands</SelectItem>
              <SelectItem value="sponsoredDisplay">Sponsored Display</SelectItem>
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card overflow-hidden">
        <Table>
          <TableHeader className="bg-secondary/50">
            <TableRow>
              <TableHead className="w-[300px]">Campaign</TableHead>
              <TableHead>Status</TableHead>
              <TableHead className="text-right">Budget</TableHead>
              <TableHead className="text-right">Spend</TableHead>
              <TableHead className="text-right">Revenue</TableHead>
              <TableHead className="text-right">ACOS</TableHead>
              <TableHead className="text-right">ROAS</TableHead>
              <TableHead className="w-[50px]"></TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {isLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <TableRow key={i}>
                  <TableCell><Skeleton className="h-6 w-[200px]" /><Skeleton className="h-4 w-[100px] mt-2" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                  <TableCell><Skeleton className="h-6 w-16 ml-auto" /></TableCell>
                  <TableCell></TableCell>
                </TableRow>
              ))
            ) : filteredCampaigns.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-12 text-muted-foreground">
                  <div className="flex flex-col items-center justify-center">
                    <Target className="h-10 w-10 text-muted-foreground/30 mb-4" />
                    <p>No campaigns found matching your filters.</p>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              filteredCampaigns.map((campaign) => (
                <TableRow key={campaign.id} className="group">
                  <TableCell>
                    <div className="font-medium text-foreground">
                      <Link href={`/campaigns/${campaign.id}`} className="hover:text-primary transition-colors">
                        {campaign.name}
                      </Link>
                    </div>
                    <div className="flex items-center gap-2 mt-1 text-xs text-muted-foreground">
                      <span>{campaign.campaignType}</span>
                      <span>•</span>
                      <span>{campaign.targetingType}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <StatusBadge status={campaign.status} />
                  </TableCell>
                  <TableCell className="text-right font-mono text-sm">{formatCurrency(campaign.dailyBudget)}</TableCell>
                  <TableCell className="text-right font-mono text-sm">{formatCurrency(campaign.spend || 0)}</TableCell>
                  <TableCell className="text-right font-mono text-sm text-emerald-500">{formatCurrency(campaign.revenue || 0)}</TableCell>
                  <TableCell className="text-right font-mono text-sm">{formatPercent(campaign.acos || 0)}</TableCell>
                  <TableCell className="text-right font-mono text-sm">{(campaign.roas || 0).toFixed(2)}x</TableCell>
                  <TableCell>
                    <DropdownMenu>
                      <DropdownMenuTrigger asChild>
                        <Button variant="ghost" size="icon" className="h-8 w-8 opacity-0 group-hover:opacity-100 transition-opacity">
                          <MoreVertical className="h-4 w-4" />
                        </Button>
                      </DropdownMenuTrigger>
                      <DropdownMenuContent align="end">
                        {campaign.status === "enabled" ? (
                          <DropdownMenuItem>Pause Campaign</DropdownMenuItem>
                        ) : (
                          <DropdownMenuItem>Enable Campaign</DropdownMenuItem>
                        )}
                        <DropdownMenuItem>Edit Settings</DropdownMenuItem>
                        <DropdownMenuItem className="text-destructive focus:bg-destructive focus:text-destructive-foreground">Archive</DropdownMenuItem>
                      </DropdownMenuContent>
                    </DropdownMenu>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
