import * as React from "react";
import { motion } from "framer-motion";
import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function StatCard({
  title,
  value,
  hint,
  icon,
  tone = "primary",
  delay = 0,
}: {
  title: string;
  value: React.ReactNode;
  hint?: string;
  icon: React.ReactNode;
  tone?: "primary" | "amber" | "emerald" | "blue" | "rose" | "slate";
  delay?: number;
}) {
  const tones: Record<string, string> = {
    primary: "bg-primary/10 text-primary",
    amber: "bg-amber-500/12 text-amber-600 dark:text-amber-400",
    emerald: "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400",
    blue: "bg-sky-500/12 text-sky-600 dark:text-sky-400",
    rose: "bg-rose-500/12 text-rose-600 dark:text-rose-400",
    slate: "bg-slate-500/12 text-slate-600 dark:text-slate-300",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, delay }}
    >
      <Card className="card-lift border-border/70 bg-card/90">
        <CardContent className="p-5">
          <div className="flex items-start justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{title}</p>
              <p className="mt-2 font-heading text-2xl font-bold tracking-tight sm:text-3xl">{value}</p>
              {hint && <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">{hint}</p>}
            </div>
            <span className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl", tones[tone])}>
              {icon}
            </span>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
