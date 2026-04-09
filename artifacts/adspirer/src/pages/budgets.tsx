import { useState } from "react";
import { formatCurrency, formatPercent } from "@/lib/formatters";
import { 
  useListBudgets, getListBudgetsQueryKey, useCreateBudget, useDeleteBudget
} from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Plus, CreditCard, AlertTriangle } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

export default function BudgetsPage() {
  const { data: budgets, isLoading } = useListBudgets({}, { 
    query: { queryKey: getListBudgetsQueryKey({}) } 
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Budgets</h1>
          <p className="text-muted-foreground mt-1">Manage spending limits and threshold alerts.</p>
        </div>
        <Button>
          <Plus className="w-4 h-4 mr-2" />
          Create Budget
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {isLoading ? (
          Array.from({ length: 3 }).map((_, i) => (
            <Card key={i}>
              <CardContent className="p-6">
                <Skeleton className="h-6 w-32 mb-4" />
                <Skeleton className="h-10 w-48 mb-6" />
                <Skeleton className="h-4 w-full mb-2" />
                <Skeleton className="h-4 w-32" />
              </CardContent>
            </Card>
          ))
        ) : budgets?.length === 0 ? (
          <div className="col-span-full py-12 text-center border border-dashed border-border rounded-xl bg-card">
            <CreditCard className="h-12 w-12 mx-auto text-muted-foreground mb-4 opacity-50" />
            <h3 className="text-lg font-medium mb-1">No Budgets Setup</h3>
            <p className="text-muted-foreground">Create a budget to track spending against limits.</p>
          </div>
        ) : (
          budgets?.map((budget) => {
            const isAlert = budget.isAlertEnabled && budget.utilizationPct >= (budget.alertThreshold || 80);
            
            return (
              <Card key={budget.id} className={cn("overflow-hidden transition-all", isAlert ? "border-amber-500/50 shadow-[0_0_15px_rgba(245,158,11,0.15)]" : "")}>
                <CardHeader className="pb-2">
                  <div className="flex justify-between items-start">
                    <div>
                      <CardTitle className="text-lg">{budget.name}</CardTitle>
                      <div className="text-sm text-muted-foreground capitalize mt-1">{budget.budgetType} Budget</div>
                    </div>
                    {isAlert && (
                      <div className="bg-amber-500/10 text-amber-500 px-2 py-1 rounded text-xs font-bold flex items-center gap-1">
                        <AlertTriangle className="w-3 h-3" /> Over Threshold
                      </div>
                    )}
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="mb-6">
                    <span className="text-3xl font-extrabold tracking-tight">{formatCurrency(budget.spent)}</span>
                    <span className="text-muted-foreground ml-2">of {formatCurrency(budget.amount)}</span>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="text-foreground font-medium">Utilization</span>
                      <span className={cn("font-mono", isAlert ? "text-amber-500" : "text-foreground")}>
                        {formatPercent(budget.utilizationPct)}
                      </span>
                    </div>
                    <Progress 
                      value={budget.utilizationPct} 
                      className={cn("h-2", isAlert ? "[&>div]:bg-amber-500" : "")}
                    />
                    <div className="flex justify-between text-xs text-muted-foreground pt-1">
                      <span>{formatCurrency(budget.remaining)} remaining</span>
                      {budget.isAlertEnabled && <span>Alert at {budget.alertThreshold}%</span>}
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })
        )}
      </div>
    </div>
  );
}
