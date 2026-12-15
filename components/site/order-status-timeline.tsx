import { Check, Clock, CookingPot, PackageCheck, XCircle } from "lucide-react";
import { formatDateTime } from "@/lib/format";
import type { OrderStatus } from "@/lib/types";
import { cn } from "@/lib/utils";

type StepState = "done" | "current" | "upcoming" | "failed";

interface TimelineStep {
  key: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ className?: string }>;
  state: StepState;
  time?: string | null;
}

export function OrderStatusTimeline({
  status,
  createdAt,
  updatedAt,
  compact = false,
}: {
  status: OrderStatus;
  createdAt?: string | null;
  updatedAt?: string | null;
  compact?: boolean;
}) {
  const isFinalFailure = status === "rejected" || status === "cancelled";
  const steps: TimelineStep[] = [
    {
      key: "placed",
      title: "Order placed",
      description: "Sent to the kitchen",
      icon: PackageCheck,
      state: "done",
      time: createdAt,
    },
    {
      key: "review",
      title: "Restaurant review",
      description:
        status === "pending"
          ? "Waiting for the kitchen to respond"
          : isFinalFailure
            ? "Order was not accepted"
            : "Kitchen confirmed your order",
      icon: status === "pending" ? Clock : status === "accepted" ? CookingPot : XCircle,
      state: status === "pending" ? "current" : isFinalFailure ? "failed" : "done",
      time: status !== "pending" ? updatedAt : null,
    },
    {
      key: "final",
      title:
        status === "accepted"
          ? "Accepted"
          : status === "rejected"
            ? "Rejected"
            : status === "cancelled"
              ? "Cancelled"
              : "Decision",
      description:
        status === "accepted"
          ? "The kitchen is preparing your order"
          : status === "rejected"
            ? "The vendor declined this order"
            : status === "cancelled"
              ? "This order was cancelled"
              : "You will see the update here",
      icon: status === "accepted" ? Check : isFinalFailure ? XCircle : Clock,
      state: status === "accepted" ? "done" : isFinalFailure ? "failed" : "upcoming",
      time: status === "accepted" || isFinalFailure ? updatedAt : null,
    },
  ];

  return (
    <ol
      className={cn(
        "grid gap-3",
        compact ? "sm:grid-cols-3" : "sm:grid-cols-3 sm:gap-4"
      )}
      aria-label="Order status timeline"
    >
      {steps.map((step, index) => {
        const Icon = step.icon;
        return (
          <li
            key={step.key}
            className={cn(
              "relative flex gap-3 rounded-xl border p-3",
              step.state === "done" && "border-emerald-500/25 bg-emerald-500/5",
              step.state === "current" && "border-amber-500/30 bg-amber-500/5",
              step.state === "failed" && "border-red-500/25 bg-red-500/5",
              step.state === "upcoming" && "border-border/60 bg-muted/25"
            )}
          >
            <span
              className={cn(
                "flex size-8 shrink-0 items-center justify-center rounded-lg",
                step.state === "done" && "bg-emerald-500 text-white",
                step.state === "current" && "bg-amber-500 text-white",
                step.state === "failed" && "bg-red-500 text-white",
                step.state === "upcoming" && "bg-muted text-muted-foreground"
              )}
            >
              <Icon className="size-4" />
            </span>
            <div className="min-w-0">
              <p className="text-xs font-semibold text-foreground">
                <span className="mr-1 text-muted-foreground">{index + 1}.</span>
                {step.title}
              </p>
              <p className="mt-0.5 text-[11px] leading-relaxed text-muted-foreground">{step.description}</p>
              {step.time && (
                <p className="mt-1 text-[10px] font-medium text-muted-foreground/80">{formatDateTime(step.time)}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
