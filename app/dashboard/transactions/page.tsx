"use client";

import * as React from "react";
import {
  BadgeCheck,
  CalendarClock,
  CheckCircle2,
  Clock,
  Copy,
  CreditCard,
  Crown,
  Eye,
  Fingerprint,
  ReceiptText,
  RefreshCw,
  Search,
  ShieldCheck,
  TriangleAlert,
  Wallet,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/dashboard-shell";
import { StatCard } from "@/components/dashboard/stat-card";
import { EmptyState, ErrorState, StatCardsSkeleton } from "@/components/site/state-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { formatCurrency, formatDateTime, formatStripeAmount, titleCase } from "@/lib/format";
import type { Pagination, Transaction } from "@/lib/types";

interface TransactionsResponse {
  transactions: Transaction[];
  pagination: Pagination;
  summary: {
    totalTransactions: number;
    verifiedTransactions: number;
    totalAmount: number;
    currency: string;
  };
}

function TransactionStatusBadge({ status }: { status: string }) {
  const normalized = (status ?? "").toLowerCase();
  const isVerified = normalized === "verified";
  const isPending = normalized === "pending";
  return (
    <Badge
      variant="secondary"
      className={
        isVerified
          ? "border-0 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
          : isPending
            ? "border-0 bg-amber-500/15 text-amber-700 dark:text-amber-300"
            : "border-0 bg-destructive/15 text-destructive"
      }
    >
      {isVerified ? (
        <CheckCircle2 className="size-3" />
      ) : isPending ? (
        <Clock className="size-3" />
      ) : (
        <TriangleAlert className="size-3" />
      )}
      {titleCase(normalized || "unknown")}
    </Badge>
  );
}

async function copyText(value: string, label: string) {
  try {
    await navigator.clipboard.writeText(value);
    toast.success(`${label} copied to clipboard.`);
  } catch {
    toast.error("Could not copy to clipboard. Please select and copy manually.");
  }
}

export default function AdminTransactionsPage() {
  const [transactions, setTransactions] = React.useState<Transaction[]>([]);
  const [summary, setSummary] = React.useState<TransactionsResponse["summary"] | null>(null);
  const [pagination, setPagination] = React.useState<Pagination | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [searchInput, setSearchInput] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("all");
  const [page, setPage] = React.useState(1);
  const [selected, setSelected] = React.useState<Transaction | null>(null);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadTransactions = React.useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", "8");
    if (status !== "all") params.set("status", status);
    if (search) params.set("search", search);
    try {
      const data = await apiFetch<TransactionsResponse>(`/api/stripe/transactions?${params.toString()}`);
      setTransactions(data.transactions || []);
      setSummary(data.summary || null);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, status, search]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadTransactions();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadTransactions]);

  const hasFilters = Boolean(search || status !== "all");
  const verifiedCount = summary?.verifiedTransactions || 0;
  const averageVerifiedAmount = verifiedCount > 0 ? (summary?.totalAmount || 0) / verifiedCount : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Premium Transactions"
        description="Audit every server-verified lifetime Premium purchase. Amounts come directly from completed Stripe Checkout sessions and are stored in cents. No webhooks are used."
        actions={
          <Button variant="outline" className="rounded-xl" onClick={loadTransactions} disabled={loading}>
            <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} /> Refresh
          </Button>
        }
      />

      {loading && !summary ? (
        <StatCardsSkeleton count={4} />
      ) : summary ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Premium Revenue"
            value={formatStripeAmount(summary.totalAmount, summary.currency)}
            hint="All-time verified one-time payments"
            icon={<Wallet className="size-5" />}
            tone="emerald"
            delay={0}
          />
          <StatCard
            title="Verified Payments"
            value={summary.verifiedTransactions}
            hint="Completed & server-verified purchases"
            icon={<BadgeCheck className="size-5" />}
            tone="primary"
            delay={0.05}
          />
          <StatCard
            title="Total Payment Records"
            value={summary.totalTransactions}
            hint="Records stored in the transactions collection"
            icon={<ReceiptText className="size-5" />}
            tone="blue"
            delay={0.1}
          />
          <StatCard
            title="Avg. Verified Payment"
            value={formatStripeAmount(averageVerifiedAmount, summary.currency)}
            hint="Average verified Premium purchase"
            icon={<Crown className="size-5" />}
            tone="amber"
            delay={0.15}
          />
        </div>
      ) : null}

      <Card className="border-border/70 bg-card/85">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by vendor name, email, Stripe session or payment intent..."
              className="h-10 rounded-xl pl-9"
              aria-label="Search transactions"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchInput("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <Select
            value={status}
            items={[
              { value: "all", label: "All statuses" },
              { value: "verified", label: "Verified" },
              { value: "pending", label: "Pending" },
              { value: "failed", label: "Failed" },
            ]}
            onValueChange={(value) => {
              if (typeof value === "string") {
                setStatus(value);
                setPage(1);
              }
            }}
          >
            <SelectTrigger className="h-10 w-full rounded-xl sm:w-[180px]" aria-label="Filter by transaction status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="verified">Verified</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="failed">Failed</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <Card key={index} className="border-border/70">
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                <Skeleton className="size-11 shrink-0 rounded-xl" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-4 w-1/2" />
                  <Skeleton className="h-4 w-2/5" />
                </div>
                <Skeleton className="h-9 w-28 rounded-lg" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadTransactions} />
      ) : transactions.length === 0 ? (
        <EmptyState
          icon={<Wallet className="size-6" />}
          title={hasFilters ? "No transactions match your filters" : "No Premium payments yet"}
          description={
            hasFilters
              ? "Try a different search term or status filter to find the payment record you're looking for."
              : "When a vendor completes a Stripe Checkout payment and our server verifies it, the transaction will appear here with its receipt details."
          }
          action={
            hasFilters ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchInput("");
                  setSearch("");
                  setStatus("all");
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {transactions.map((transaction) => (
            <Card
              key={transaction.id}
              className="border-border/70 bg-card/90 transition-shadow hover:shadow-lg hover:shadow-primary/5"
            >
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400/20 to-orange-500/20 text-amber-600 dark:text-amber-400">
                  <Crown className="size-5" />
                </span>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-base font-semibold">
                      {transaction.vendorName || "Vendor"}
                    </h3>
                    <TransactionStatusBadge status={transaction.status} />
                    <Badge variant="outline" className="capitalize">
                      {transaction.plan === "premium" ? "Lifetime Premium" : transaction.plan}
                    </Badge>
                  </div>
                  <p className="break-all text-sm text-muted-foreground">{transaction.vendorEmail}</p>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="inline-flex items-center gap-1">
                      <CalendarClock className="size-3.5 text-primary" /> Paid{" "}
                      {formatDateTime(transaction.verifiedAt || transaction.createdAt)}
                    </span>
                    <span className="max-w-full truncate font-mono text-[10px]" title={transaction.stripeSessionId}>
                      {transaction.stripeSessionId}
                    </span>
                  </div>
                </div>

                <div className="flex items-center justify-between gap-3 sm:flex-col sm:items-end sm:justify-center">
                  <div className="text-right">
                    <p className="font-heading text-xl font-bold text-foreground">
                      {formatStripeAmount(transaction.amount, transaction.currency)}
                    </p>
                    <p className="text-[11px] text-muted-foreground">
                      {(transaction.amount ?? 0).toLocaleString()} {(transaction.currency ?? "usd").toLowerCase()} cents · one-time
                    </p>
                  </div>
                  <Button variant="outline" size="sm" className="rounded-lg" onClick={() => setSelected(transaction)}>
                    <Eye className="size-3.5" /> Receipt
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/80 px-4 py-3 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} matching transactions
          </p>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" disabled={!pagination.hasPrevPage} onClick={() => setPage((p) => Math.max(p - 1, 1))}>
              Previous
            </Button>
            <Button variant="outline" size="sm" disabled={!pagination.hasNextPage} onClick={() => setPage((p) => p + 1)}>
              Next
            </Button>
          </div>
        </div>
      )}

      <div className="flex items-start gap-2.5 rounded-2xl border border-border/70 bg-muted/30 p-4 text-xs leading-relaxed text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-primary" />
        <p>
          <strong className="text-foreground">How verification works:</strong> Stripe redirects the vendor back to
          PizzaHub with a Checkout Session ID. The PizzaHub server retrieves that session directly from Stripe and
          verifies account ownership, payment status, Price ID, quantity and amount before atomically activating
          lifetime Premium and storing a unique transaction record. No webhooks are used, and retries are
          idempotent. Totals in the cards above are all-time marketplace totals.
        </p>
      </div>

      {/* Receipt dialog */}
      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-xl">
          {selected && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2 pr-6 text-lg">
                  <span className="inline-flex items-center gap-2">
                    <ReceiptText className="size-5 text-primary" /> Premium payment receipt
                  </span>
                  <TransactionStatusBadge status={selected.status} />
                </DialogTitle>
                <DialogDescription>
                  One-time lifetime Premium purchase verified directly with Stripe.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5">
                <div className="overflow-hidden rounded-2xl border border-border/70">
                  <div className="flex flex-col gap-2 bg-gradient-to-br from-amber-500/12 via-card to-orange-500/12 p-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Paid by
                      </p>
                      <p className="mt-1 font-heading text-lg font-bold">{selected.vendorName || "Vendor"}</p>
                      <p className="break-all text-xs text-muted-foreground">{selected.vendorEmail}</p>
                    </div>
                    <div className="sm:text-right">
                      <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        Amount paid
                      </p>
                      <p className="mt-1 font-heading text-2xl font-bold text-primary">
                        {formatStripeAmount(selected.amount, selected.currency)}
                      </p>
                      <p className="text-[11px] text-muted-foreground">
                        {(selected.amount ?? 0).toLocaleString()} {(selected.currency ?? "usd").toLowerCase()} cents
                      </p>
                    </div>
                  </div>
                  <div className="space-y-3 border-t border-border/70 p-4">
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-muted-foreground">Plan</span>
                      <Badge className="border-0 bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        <Crown className="size-3" /> Lifetime Premium
                      </Badge>
                    </div>
                    <Separator />
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-muted-foreground">Billing</span>
                      <span className="font-medium">One-time payment</span>
                    </div>
                    <Separator />
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-muted-foreground">Payment status</span>
                      <span className="font-medium capitalize text-emerald-600 dark:text-emerald-400">
                        {selected.paymentStatus || "paid"}
                      </span>
                    </div>
                    <Separator />
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="text-muted-foreground">Transaction status</span>
                      <span className="font-medium capitalize">{selected.status}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  <h3 className="flex items-center gap-2 text-sm font-semibold">
                    <Fingerprint className="size-4 text-primary" /> Technical references
                  </h3>

                  <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        <CreditCard className="size-3.5 text-primary" /> Stripe Checkout Session
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 rounded-md px-2 text-[11px]"
                        onClick={() => copyText(selected.stripeSessionId, "Session ID")}
                      >
                        <Copy className="size-3" /> Copy
                      </Button>
                    </div>
                    <p className="mt-1 break-all font-mono text-xs">{selected.stripeSessionId}</p>
                  </div>

                  <div className="rounded-xl border border-border/70 bg-muted/25 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                        <Fingerprint className="size-3.5 text-primary" /> Stripe Payment Intent
                      </p>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-7 rounded-md px-2 text-[11px]"
                        onClick={() => copyText(selected.stripePaymentIntentId, "Payment Intent ID")}
                      >
                        <Copy className="size-3" /> Copy
                      </Button>
                    </div>
                    <p className="mt-1 break-all font-mono text-xs">{selected.stripePaymentIntentId}</p>
                  </div>

                  <div className="grid gap-3 sm:grid-cols-2">
                    <div className="rounded-xl bg-muted/30 p-3">
                      <p className="text-[11px] text-muted-foreground">Stripe Price ID</p>
                      <p className="mt-1 break-all font-mono text-[11px]">{selected.priceId}</p>
                    </div>
                    <div className="rounded-xl bg-muted/30 p-3">
                      <p className="text-[11px] text-muted-foreground">Currency</p>
                      <p className="mt-1 font-medium uppercase">{selected.currency}</p>
                    </div>
                    <div className="rounded-xl bg-muted/30 p-3">
                      <p className="text-[11px] text-muted-foreground">Checkout paid at</p>
                      <p className="mt-1 text-sm font-medium">{formatDateTime(selected.createdAt)}</p>
                    </div>
                    <div className="rounded-xl bg-muted/30 p-3">
                      <p className="text-[11px] text-muted-foreground">Verified on server</p>
                      <p className="mt-1 text-sm font-medium">{formatDateTime(selected.verifiedAt)}</p>
                    </div>
                    <div className="rounded-xl bg-muted/30 p-3 sm:col-span-2">
                      <p className="text-[11px] text-muted-foreground">Vendor user ID</p>
                      <p className="mt-1 break-all font-mono text-[11px]">{selected.vendorId}</p>
                    </div>
                    <div className="rounded-xl bg-muted/30 p-3 sm:col-span-2">
                      <p className="text-[11px] text-muted-foreground">Transaction record ID</p>
                      <p className="mt-1 break-all font-mono text-[11px]">{selected.id}</p>
                    </div>
                  </div>
                </div>

                <div className="flex items-start gap-2 rounded-xl bg-primary/5 p-3 text-[11px] leading-relaxed text-muted-foreground">
                  <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
                  Amount is stored in the smallest currency unit (cents). For example, 2900 cents ={" "}
                  {formatCurrency(29)}. Premium is activated for life on the matching vendor account and duplicate
                  verification retries never create a second charge or record.
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
