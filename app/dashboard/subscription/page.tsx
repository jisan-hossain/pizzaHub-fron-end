"use client";

import * as React from "react";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  BadgeCheck,
  Check,
  Crown,
  Infinity as InfinityIcon,
  Loader2,
  LockKeyhole,
  RefreshCw,
  ReceiptText,
  ShieldCheck,
  Sparkles,
  Star,
  Store,
  TrendingUp,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/dashboard-shell";
import { StatCard } from "@/components/dashboard/stat-card";
import { useSessionContext } from "@/components/providers/session-provider";
import { EmptyState, ErrorState, StatCardsSkeleton } from "@/components/site/state-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress";
import { Separator } from "@/components/ui/separator";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { formatDate, formatDateTime, formatStripeAmount } from "@/lib/format";
import type { CheckoutSessionResponse, Plan, Transaction } from "@/lib/types";

interface SubscriptionStatus {
  isPremium: boolean;
  subscriptionPlan: Plan;
  premiumSince: string | null;
  limitUsed: number;
  activeItems: number;
  maxItems: number | null;
  remaining: number | null;
  transactions: Transaction[];
}

const COMPARISON = [
  {
    feature: "Active menu items",
    free: "Up to 3 (pending + approved)",
    premium: "Unlimited dishes",
  },
  {
    feature: "Premium badge",
    free: false,
    premium: "Shown on your dishes & restaurant",
  },
  {
    feature: "Featured placement",
    free: "Standard listing",
    premium: "Priority on homepage & featured sections",
  },
  {
    feature: "Restaurant profile",
    free: "Included",
    premium: "Included",
  },
  {
    feature: "Order management",
    free: "Included",
    premium: "Included",
  },
  {
    feature: "Billing",
    free: "Free forever",
    premium: "One-time payment · lifetime access",
  },
];

export default function SubscriptionPage() {
  const { user, refresh } = useSessionContext();
  const [status, setStatus] = React.useState<SubscriptionStatus | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [upgrading, setUpgrading] = React.useState(false);

  const loadStatus = React.useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<SubscriptionStatus>("/api/stripe/status");
      setStatus(data);
      await refresh();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [refresh]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadStatus();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadStatus]);

  const handleUpgrade = async () => {
    if (status?.isPremium) {
      toast.info("Your account already has lifetime Premium access.");
      return;
    }
    setUpgrading(true);
    try {
      const data = await apiFetch<CheckoutSessionResponse>("/api/stripe/create-checkout-session", {
        method: "POST",
        body: {},
      });
      if (!data.url) {
        toast.error("Stripe did not return a checkout link. Please try again.");
        setUpgrading(false);
        return;
      }
      toast.info("Redirecting to secure Stripe Checkout...");
      window.location.assign(data.url);
    } catch (err) {
      toast.error(getErrorMessage(err));
      setUpgrading(false);
    }
  };

  const isPremium = Boolean(status?.isPremium ?? user?.isPremium);
  const limitUsed = status?.limitUsed ?? 0;
  const maxItems = status?.maxItems ?? 3;
  const remaining = status?.remaining ?? Math.max(maxItems - limitUsed, 0);
  const transactions = status?.transactions || [];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Subscription & Billing"
        description="Your vendor plan, menu limits and Premium payment history — all in one place. Premium is a one-time purchase for lifetime access."
        actions={
          <Button variant="outline" className="rounded-xl" onClick={loadStatus} disabled={loading}>
            <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} /> Refresh
          </Button>
        }
      />

      {loading && !status ? (
        <StatCardsSkeleton count={3} />
      ) : error && !status ? (
        <ErrorState message={error} onRetry={loadStatus} />
      ) : (
        <>
          {error && (
            <div className="rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive">
              {error}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <StatCard
              title="Current Plan"
              value={
                <span className="flex items-center gap-2">
                  {isPremium ? "Premium" : "Free"}
                  {isPremium && <Crown className="size-6 text-amber-500" />}
                </span>
              }
              hint={
                isPremium
                  ? status?.premiumSince
                    ? `Lifetime access since ${formatDate(status.premiumSince)}`
                    : "Lifetime access · one-time payment"
                  : "Upgrade once to unlock unlimited menu items"
              }
              icon={<Sparkles className="size-5" />}
              tone={isPremium ? "amber" : "primary"}
              delay={0}
            />
            <StatCard
              title="Active Menu Slots"
              value={isPremium ? `${limitUsed} / ∞` : `${limitUsed} / ${maxItems}`}
              hint={
                isPremium
                  ? "Unlimited pending & approved dishes"
                  : `${remaining} slot${remaining === 1 ? "" : "s"} remaining on the Free plan`
              }
              icon={<Store className="size-5" />}
              tone="blue"
              delay={0.05}
            />
            <StatCard
              title="Verified Payments"
              value={transactions.length}
              hint={
                transactions.length
                  ? `Latest ${formatDateTime(transactions[0].verifiedAt || transactions[0].createdAt)}`
                  : "No Premium payments recorded yet"
              }
              icon={<ReceiptText className="size-5" />}
              tone="emerald"
              delay={0.1}
            />
          </div>

          {!isPremium && (
            <Card className="border-amber-500/30 bg-amber-500/5">
              <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
                  <Crown className="size-5" />
                </span>
                <div className="flex-1 space-y-2">
                  <p className="text-sm font-semibold">
                    Free plan usage: {limitUsed} of {maxItems} active slots
                  </p>
                  <Progress value={Math.min((limitUsed / maxItems) * 100, 100)}>
                    <ProgressTrack className="h-2">
                      <ProgressIndicator
                        className={limitUsed >= maxItems ? "bg-destructive" : "bg-gradient-to-r from-amber-500 to-orange-500"}
                      />
                    </ProgressTrack>
                  </Progress>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    Pending and approved items both reserve a slot so approvals never exceed the limit.
                    Rejected and inactive items don&apos;t count.
                  </p>
                </div>
                <Button
                  className="shrink-0 rounded-xl shadow-lg shadow-primary/20"
                  onClick={() => document.getElementById("upgrade-card")?.scrollIntoView({ behavior: "smooth" })}
                >
                  <Crown className="size-4" /> See Premium
                </Button>
              </CardContent>
            </Card>
          )}

          {/* Plan cards */}
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="border-border/70 bg-card/90">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Store className="size-5 text-primary" /> Free Plan
                  </CardTitle>
                  {!isPremium && <Badge variant="secondary">Current plan</Badge>}
                </div>
                <p className="text-sm text-muted-foreground">Everything you need to start selling.</p>
              </CardHeader>
              <CardContent className="space-y-5">
                <p className="font-heading text-4xl font-bold">
                  $0 <span className="text-sm font-normal text-muted-foreground">forever</span>
                </p>
                <Separator />
                <ul className="space-y-3 text-sm">
                  {[
                    { ok: true, text: "Up to 3 active menu items (pending + approved)" },
                    { ok: true, text: "Full restaurant profile & public menu page" },
                    { ok: true, text: "Incoming order management (accept / reject)" },
                    { ok: true, text: "Admin review for every dish" },
                    { ok: false, text: "Premium badge on dishes & restaurant" },
                    { ok: false, text: "Priority featured placement" },
                  ].map((row) => (
                    <li key={row.text} className="flex items-start gap-2.5">
                      {row.ok ? (
                        <Check className="mt-0.5 size-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                      ) : (
                        <X className="mt-0.5 size-4 shrink-0 text-muted-foreground/60" />
                      )}
                      <span className={row.ok ? "text-foreground" : "text-muted-foreground"}>{row.text}</span>
                    </li>
                  ))}
                </ul>
                {!isPremium ? (
                  <Button variant="outline" className="w-full rounded-xl" disabled>
                    <BadgeCheck className="size-4" /> You&apos;re on the Free plan
                  </Button>
                ) : (
                  <p className="rounded-xl bg-muted/40 px-3 py-2.5 text-center text-xs text-muted-foreground">
                    You&apos;ve upgraded beyond the Free plan. Lifetime Premium stays on your account.
                  </p>
                )}
              </CardContent>
            </Card>

            <motion.div
              id="upgrade-card"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.35, delay: 0.08 }}
              className="scroll-mt-24"
            >
              <Card className="relative h-full overflow-hidden border-amber-400/50 bg-card/95 shadow-xl shadow-amber-500/10 ring-1 ring-amber-400/30">
                <div className="absolute -right-16 -top-16 size-48 rounded-full bg-gradient-to-br from-amber-400/25 to-orange-500/20 blur-2xl" />
                <div className="relative bg-gradient-to-br from-amber-500/10 via-transparent to-orange-500/10 px-6 pt-6">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-3 py-1 text-[11px] font-bold uppercase tracking-wide text-white shadow">
                      <Crown className="size-3.5" /> Lifetime deal
                    </span>
                    {isPremium && (
                      <Badge className="border-0 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                        <Check className="size-3.5" /> Active on your account
                      </Badge>
                    )}
                  </div>
                  <h2 className="mt-4 flex items-center gap-2 font-heading text-2xl font-bold">
                    <Sparkles className="size-5 text-amber-500" /> Premium Plan
                  </h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Stand out, list everything and grow without limits.
                  </p>
                </div>
                <CardContent className="relative space-y-5 pt-5">
                  <div className="flex items-end gap-2">
                    <p className="font-heading text-4xl font-bold text-gradient-brand">$29</p>
                    <span className="pb-1.5 text-sm text-muted-foreground">one-time · lifetime access</span>
                  </div>
                  <Separator />
                  <ul className="space-y-3 text-sm">
                    {[
                      { icon: InfinityIcon, text: "Unlimited menu items — add as many dishes as you like" },
                      { icon: Crown, text: "Premium badge on your dishes, cards & restaurant profile" },
                      { icon: TrendingUp, text: "Priority featured placement on the homepage & featured sections" },
                      { icon: ShieldCheck, text: "One-time secure Stripe payment — no recurring subscription" },
                      { icon: Star, text: "All Free plan features included forever" },
                    ].map((row) => (
                      <li key={row.text} className="flex items-start gap-2.5">
                        <row.icon className="mt-0.5 size-4 shrink-0 text-amber-600 dark:text-amber-400" />
                        <span>{row.text}</span>
                      </li>
                    ))}
                  </ul>

                  {isPremium ? (
                    <div className="space-y-2">
                      <Button size="lg" className="h-11 w-full rounded-xl bg-emerald-600 text-white hover:bg-emerald-600/90" disabled>
                        <BadgeCheck className="size-4" /> Premium is active
                      </Button>
                      <p className="text-center text-[11px] text-muted-foreground">
                        You have lifetime Premium access. Repurchasing is blocked automatically.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Button
                        size="lg"
                        className="h-11 w-full rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg shadow-orange-500/25 hover:opacity-95"
                        onClick={handleUpgrade}
                        disabled={upgrading || loading}
                      >
                        {upgrading ? (
                          <>
                            <Loader2 className="size-4 animate-spin" /> Opening Stripe Checkout...
                          </>
                        ) : (
                          <>
                            <LockKeyhole className="size-4" /> Upgrade to Lifetime Premium
                          </>
                        )}
                      </Button>
                      <p className="flex items-center justify-center gap-1.5 text-center text-[11px] text-muted-foreground">
                        <ShieldCheck className="size-3.5 text-emerald-500" /> Secure one-time payment via Stripe
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </motion.div>
          </div>

          {/* Comparison table */}
          <Card className="border-border/70 bg-card/90">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <Wallet className="size-5 text-primary" /> Compare plans
              </CardTitle>
            </CardHeader>
            <CardContent className="overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                    <th className="pb-3 pr-4 font-medium">Feature</th>
                    <th className="pb-3 pr-4 font-medium">Free</th>
                    <th className="pb-3 font-medium">Premium</th>
                  </tr>
                </thead>
                <tbody>
                  {COMPARISON.map((row) => (
                    <tr key={row.feature} className="border-b border-border/60 last:border-0">
                      <td className="py-3 pr-4 font-medium">{row.feature}</td>
                      <td className="py-3 pr-4 text-muted-foreground">
                        {typeof row.free === "boolean" ? (
                          row.free ? (
                            <Check className="size-4 text-emerald-600" />
                          ) : (
                            <X className="size-4 text-muted-foreground/50" />
                          )
                        ) : (
                          row.free
                        )}
                      </td>
                      <td className="py-3">
                        {typeof row.premium === "boolean" ? (
                          row.premium ? (
                            <Check className="size-4 text-emerald-600" />
                          ) : (
                            <X className="size-4 text-muted-foreground/50" />
                          )
                        ) : (
                          <span className="inline-flex items-center gap-1.5 font-medium text-foreground">
                            {row.premium}
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </CardContent>
          </Card>

          {/* Explanation */}
          <Card className="border-border/70 bg-muted/30">
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <ShieldCheck className="size-5" />
              </span>
              <div className="space-y-1.5 text-sm">
                <p className="font-semibold">How your Premium upgrade is verified</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  When you click upgrade, you&apos;re taken to a secure Stripe Checkout page for a one-time
                  payment of one Premium plan. After paying, Stripe returns you to PizzaHub where our server
                  verifies the checkout session directly with Stripe — confirming ownership, payment status,
                  exact price and quantity. No webhooks are used. Once verified, Premium is activated
                  immediately for life and a unique payment record is stored; retrying the same payment never
                  charges or records twice. Your card details never touch PizzaHub servers.
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Payment history */}
          <Card className="border-border/70 bg-card/90">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-lg">
                <ReceiptText className="size-5 text-primary" /> Payment history
              </CardTitle>
            </CardHeader>
            <CardContent>
              {loading && !status ? (
                <div className="flex items-center justify-center py-10 text-sm text-muted-foreground">
                  <Loader2 className="mr-2 size-4 animate-spin" /> Loading payments...
                </div>
              ) : transactions.length === 0 ? (
                <EmptyState
                  icon={<ReceiptText className="size-6" />}
                  title="No payments yet"
                  description="Verified Premium payments will appear here with their receipt details. Unpaid or cancelled checkouts are never recorded."
                  className="border-0 bg-muted/20 py-10"
                />
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[640px] text-sm">
                    <thead>
                      <tr className="border-b border-border text-left text-xs uppercase tracking-wide text-muted-foreground">
                        <th className="pb-3 pr-4 font-medium">Date</th>
                        <th className="pb-3 pr-4 font-medium">Plan</th>
                        <th className="pb-3 pr-4 font-medium">Amount</th>
                        <th className="pb-3 pr-4 font-medium">Status</th>
                        <th className="pb-3 font-medium">Reference</th>
                      </tr>
                    </thead>
                    <tbody>
                      {transactions.map((transaction) => (
                        <tr key={transaction.id} className="border-b border-border/60 last:border-0">
                          <td className="py-3 pr-4 text-muted-foreground">
                            {formatDateTime(transaction.verifiedAt || transaction.createdAt)}
                          </td>
                          <td className="py-3 pr-4">
                            <Badge className="border-0 bg-amber-500/15 text-amber-700 dark:text-amber-300">
                              <Crown className="size-3" /> {transaction.plan === "premium" ? "Lifetime Premium" : transaction.plan}
                            </Badge>
                          </td>
                          <td className="py-3 pr-4 font-semibold">
                            {formatStripeAmount(transaction.amount, transaction.currency)}
                            <span className="ml-1 text-xs font-normal text-muted-foreground">one-time</span>
                          </td>
                          <td className="py-3 pr-4">
                            <Badge className="border-0 bg-emerald-500/15 capitalize text-emerald-700 dark:text-emerald-300">
                              <Check className="size-3" /> {transaction.paymentStatus || "paid"} · {transaction.status}
                            </Badge>
                          </td>
                          <td className="max-w-[200px] truncate py-3 font-mono text-xs text-muted-foreground" title={transaction.stripeSessionId}>
                            {transaction.stripeSessionId}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </CardContent>
          </Card>

          {!isPremium && (
            <p className="text-center text-xs text-muted-foreground">
              Questions about plans?{" "}
              <Link href="/dashboard/restaurant" className="font-semibold text-primary hover:underline">
                Complete your restaurant profile
              </Link>{" "}
              to make the most of your storefront.
            </p>
          )}
        </>
      )}
    </div>
  );
}
