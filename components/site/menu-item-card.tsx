import { SafeImage } from "@/components/ui/safe-image";
import Link from "next/link";
import { ArrowUpRight, Crown, MapPin, Pizza } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatCurrency } from "@/lib/format";
import type { MenuItem } from "@/lib/types";
import { cn } from "@/lib/utils";

export function MenuItemCard({ item, className }: { item: MenuItem; className?: string }) {
  const vendor = item.vendor;
  const vendorName = vendor?.businessName || vendor?.name || "PizzaHub Kitchen";
  const location = item.location || vendor?.location;
  const isPremium = Boolean(vendor && "isPremium" in vendor && vendor.isPremium);

  return (
    <Card
      className={cn(
        "card-lift group overflow-hidden border-border/70 bg-card/90 pt-0",
        isPremium && "ring-1 ring-amber-400/50 dark:ring-amber-400/35",
        className
      )}
    >
      <Link href={`/menu/${item.id}`} className="relative block aspect-[4/3] overflow-hidden bg-muted">
        {item.image ? (
          <SafeImage
            src={item.image}
            alt={item.itemName}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover transition-transform duration-500 group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center bg-gradient-to-br from-primary/15 to-amber-400/20 text-primary">
            <Pizza className="size-14" />
          </div>
        )}
        <div className="absolute inset-x-0 top-0 flex items-start justify-between gap-2 p-3">
          <Badge className="border-0 bg-background/90 text-foreground shadow-sm backdrop-blur">
            {item.category}
          </Badge>
          {isPremium && (
            <Badge className="border-0 bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-sm">
              <Crown className="size-3" />
              Premium
            </Badge>
          )}
        </div>
      </Link>
      <CardContent className="flex flex-1 flex-col gap-3 p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h3 className="line-clamp-1 font-heading text-lg font-semibold">{item.itemName}</h3>
            <p className="mt-0.5 flex items-center gap-1.5 text-xs text-muted-foreground">
              <MapPin className="size-3.5 shrink-0 text-primary" />
              <span className="truncate">{vendorName}</span>
              {location ? <span className="truncate">· {location}</span> : null}
            </p>
          </div>
          <span className="shrink-0 font-heading text-lg font-bold text-primary">
            {formatCurrency(item.price)}
          </span>
        </div>
        <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{item.description}</p>
        <div className="mt-auto flex items-center justify-between gap-3 pt-1">
          <span className="text-xs font-medium text-muted-foreground">Freshly made to order</span>
          <Button
            size="sm"
            variant="secondary"
            className="rounded-lg"
            render={<Link href={`/menu/${item.id}`} />}
          >
            View details
            <ArrowUpRight className="size-3.5" />
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
