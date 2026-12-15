import { Badge } from "@/components/ui/badge";
import { MENU_STATUS_STYLES, ORDER_STATUS_STYLES } from "@/lib/constants";
import { titleCase } from "@/lib/format";
import type { MenuStatus, OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

export function OrderStatusBadge({ status, className }: { status: OrderStatus | string; className?: string }) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        "border-0 capitalize",
        ORDER_STATUS_STYLES[status] || "bg-muted text-muted-foreground",
        className
      )}
    >
      {titleCase(status)}
    </Badge>
  );
}

export function MenuStatusBadge({ status, className }: { status: MenuStatus | string; className?: string }) {
  return (
    <Badge
      variant="secondary"
      className={cn(
        "border-0 capitalize",
        MENU_STATUS_STYLES[status] || "bg-muted text-muted-foreground",
        className
      )}
    >
      {titleCase(status)}
    </Badge>
  );
}

export function PremiumBadge({ className }: { className?: string }) {
  return (
    <Badge className={cn("border-0 bg-gradient-to-r from-amber-500 to-orange-500 text-white", className)}>
      Premium
    </Badge>
  );
}
