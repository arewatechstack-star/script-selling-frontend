import { cn } from "@/lib/utils";
import fullLogo from "@/assets/full-logo.png";
import monogramLogo from "@/assets/logo.jpeg";

export function BrandLogo({
  compact = false,
  className,
}: {
  compact?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("inline-flex shrink-0 items-center", className)}>
      <img
        src={compact ? monogramLogo : fullLogo}
        alt={compact ? "Sayen-Script monogram" : "Sayen-Script"}
        className={
          compact ? "size-9 rounded-sm object-contain" : "h-9 w-auto max-w-[220px] object-contain"
        }
      />
    </span>
  );
}
