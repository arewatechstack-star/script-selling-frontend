import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

const styles: Record<string, string> = {
  success: "border-success/40 bg-success/15 text-success",
  pending: "border-warning/40 bg-warning/15 text-warning",
  failed: "border-destructive/40 bg-destructive/15 text-destructive",
  abandoned: "border-border bg-muted text-muted-foreground",
};

export function StatusBadge({ status }: { status?: string | undefined }) {
  const key = status ?? "pending";
  return (
    <Badge variant="outline" className={cn("capitalize", styles[key] ?? styles["abandoned"])}>
      {key}
    </Badge>
  );
}
