import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

export function StatusBadge({ status }: { status: string }) {
  let color = "bg-muted text-muted-foreground";
  
  if (status === "enabled" || status === "active") {
    color = "bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20";
  } else if (status === "paused") {
    color = "bg-amber-500/10 text-amber-500 hover:bg-amber-500/20";
  } else if (status === "archived") {
    color = "bg-red-500/10 text-red-500 hover:bg-red-500/20";
  }

  return (
    <Badge variant="outline" className={cn("capitalize", color)}>
      {status}
    </Badge>
  );
}
