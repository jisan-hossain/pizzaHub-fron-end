import Link from "next/link";
import { Pizza } from "lucide-react";
import { cn } from "@/lib/utils";

export function Logo({
  href = "/",
  className,
  compact = false,
}: {
  href?: string;
  className?: string;
  compact?: boolean;
}) {
  return (
    <Link
      href={href}
      className={cn("group inline-flex items-center gap-2.5 font-heading text-xl font-bold tracking-tight", className)}
      aria-label="PizzaHub home"
    >
      <span className="relative flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary via-orange-500 to-amber-400 text-white shadow-lg shadow-primary/25 transition-transform duration-300 group-hover:-rotate-6">
        <Pizza className="size-5" strokeWidth={2.2} />
      </span>
      {!compact && (
        <span>
          Pizza<span className="text-primary">Hub</span>
        </span>
      )}
    </Link>
  );
}
