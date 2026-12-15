"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import {
  ArrowRight,
  CheckCircle2,
  Crown,
  Loader2,
  ReceiptText,
  ShieldCheck,
  TriangleAlert,
} from "lucide-react";
import { toast } from "sonner";

import { useSessionContext } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { formatDateTime, formatStripeAmount } from "@/lib/format";
import type { AppUser, Transaction } from "@/lib/types";

interface VerifyPayload {
  premium: boolean;
  alreadyVerified: boolean;
  message: string;
  user: AppUser;
  transaction: Transaction;
}

type Status = "idle" | "verifying" | "success" | "error" | "missing";

function PaymentSuccessContent() {
  const searchParams = useSearchParams();
  const { user, loading: sessionLoading, refresh } = useSessionContext();
  const sessionId = (searchParams.get("session_id") || "").trim();

  const [status, setStatus] = React.useState<Status>(sessionId ? "idle" : "missing");
  const [result, setResult] = React.useState<VerifyPayload | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const attemptedRef = React.useRef(false);

  const verify = React.useCallback(async () => {
    if (!sessionId) {
      setStatus("missing");
      return;
    }
    setStatus("verifying");
    setError(null);
    try {
      const data = await apiFetch<VerifyPayload>("/api/stripe/verify-payment", {
        method: "POST",
        body: { sessionId },
      });
      setResult(data);
      setStatus("success");
      await refresh();
      toast.success(data.message || "Premium activated successfully!");
    } catch (err) {
      setError(getErrorMessage(err));
      setStatus("error");
    }
  }, [sessionId, refresh]);

  React.useEffect(() => {
    if (sessionLoading || !user || user.role !== "vendor" || !sessionId) return;
    if (attemptedRef.current) return;
    attemptedRef.current = true;
    verify();
  }, [sessionLoading, user, sessionId, verify]);

  if (sessionLoading) {
    return (
      <div className="container-page flex min-h-[60vh] flex-col items-center justify-center py-16">
        <Loader2 className="size-7 animate-spin text-primary" />
        <p className="mt-3 text-sm text-muted-foreground">Checking your session...</p>
      </div>
    );
  }

  if (!user) {
    const redirect = `/payment/success${sessionId ? `?session_id=${encodeURIComponent(sessionId)}` : ""}`;
    return (
      <div className="container-page py-16">
        <Card className="mx-auto max-w-lg border-border/70 bg-card/90">
          <CardContent className="space-y-4 p-8 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
              <ShieldCheck className="size-6" />
            </div>
            <h1 className="font-heading text-2xl font-bold">Sign in to confirm your payment</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              For your security, only the vendor account that started this checkout can verify and
              activate Premium. Sign in and we&apos;ll finish the verification automatically.
            </p>
            <Button
              size="lg"
              className="rounded-xl"
              render={<Link href={`/login?redirect=${encodeURIComponent(redirect)}`} />}
            >
              Sign in to continue <ArrowRight className="size-4" />
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  if (user.role !== "vendor") {
    return (
      <div className="container-page py-16">
        <Card className="mx-auto max-w-lg border-border/70 bg-card/90">
          <CardContent className="space-y-4 p-8 text-center">
            <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
              <TriangleAlert className="size-6" />
            </div>
            <h1 className="font-heading text-2xl font-bold">Vendor accounts only</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              Premium checkout is available for vendor accounts. Food orders never use Stripe on
              PizzaHub — they are placed directly from the menu page.
            </p>
            <Button className="rounded-xl" render={<Link href="/dashboard" />}>
              Go to dashboard
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="container-page py-12 sm:py-16">
      <div className="mx-auto max-w-2xl">
        {(status === "idle" || status === "verifying") && (
          <Card className="border-border/70 bg-card/90">
            <CardContent className="flex flex-col items-center gap-4 px-6 py-14 text-center">
              <div className="relative flex size-16 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                <Loader2 className="size-8 animate-spin" />
              </div>
              <h1 className="font-heading text-2xl font-bold">Verifying your payment...</h1>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                We&apos;re confirming with Stripe that the checkout belongs to your account and is fully
                paid. Please keep this page open for a moment.
              </p>
            </CardContent>
          </Card>
        )}

        {status === "missing" && (
          <Card className="border-border/70 bg-card/90">
            <CardContent className="flex flex-col items-center gap-4 px-6 py-14 text-center">
              <div className="flex size-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
                <TriangleAlert className="size-7" />
              </div>
              <h1 className="font-heading text-2xl font-bold">Missing checkout reference</h1>
              <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
                This page needs a valid Stripe checkout session reference. If you completed a payment,
                open the success link from Stripe again or contact support with your receipt.
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button className="rounded-xl" render={<Link href="/dashboard/subscription" />}>
                  Go to subscription <ArrowRight className="size-4" />
                </Button>
                <Button variant="outline" className="rounded-xl" render={<Link href="/dashboard" />}>
                  Dashboard
                </Button>
              </div>
            </CardContent>
          </Card>
        )}

        {status === "error" && (
          <Card className="border-destructive/25 bg-card/90">
            <CardContent className="flex flex-col items-center gap-4 px-6 py-14 text-center">
              <div className="flex size-16 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
                <TriangleAlert className="size-7" />
              </div>
              <h1 className="font-heading text-2xl font-bold">We couldn&apos;t verify your payment yet</h1>
              <p className="max-w-lg text-sm leading-relaxed text-muted-foreground">
                {error || "Payment verification failed. If you completed the payment, please retry. You will not be charged twice."}
              </p>
              <div className="flex flex-wrap justify-center gap-2">
                <Button className="rounded-xl" onClick={verify}>
                  <Loader2 className="size-4" /> Retry verification
                </Button>
                <Button variant="outline" className="rounded-xl" render={<Link href="/dashboard/subscription" />}>
                  Back to subscription
                </Button>
              </div>
              <p className="max-w-md text-xs leading-relaxed text-muted-foreground">
                Premium is only activated after our server verifies a completed, paid checkout session
                directly with Stripe. No webhook is used.
              </p>
            </CardContent>
          </Card>
        )}

        {status === "success" && result && (
          <motion.div
            initial={{ opacity: 0, scale: 0.97 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.4 }}
          >
            <Card className="overflow-hidden border-emerald-500/25 bg-card/95 shadow-2xl shadow-emerald-500/10">
              <div className="bg-gradient-to-br from-emerald-500/15 via-transparent to-amber-400/15 px-6 py-9 text-center sm:px-10">
                <motion.div
                  initial={{ scale: 0.5, rotate: -12 }}
                  animate={{ scale: 1, rotate: 0 }}
                  transition={{ type: "spring", stiffness: 220, damping: 14 }}
                  className="mx-auto flex size-20 items-center justify-center rounded-3xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-xl shadow-orange-500/25"
                >
                  <Crown className="size-10" />
                </motion.div>
                <h1 className="mt-5 font-heading text-3xl font-bold">You&apos;re Premium for life!</h1>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
                  {result.message}
                </p>
                <div className="mt-4 flex flex-wrap justify-center gap-2">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-700 dark:text-emerald-300">
                    <CheckCircle2 className="size-3.5" /> Payment verified by our server
                  </span>
                  {result.alreadyVerified && (
                    <span className="rounded-full bg-muted px-3 py-1 text-xs font-semibold text-muted-foreground">
                      Already verified earlier
                    </span>
                  )}
                </div>
              </div>

              <CardContent className="space-y-5 p-6 sm:p-8">
                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { title: "Unlimited dishes", text: "Add as many menu items as you like." },
                    { title: "Premium badge", text: "Stand out across menu and cards." },
                    { title: "Featured placement", text: "Priority spots on the homepage." },
                  ].map((perk) => (
                    <div key={perk.title} className="rounded-xl border border-border/70 bg-muted/25 p-3.5">
                      <p className="text-sm font-semibold">{perk.title}</p>
                      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{perk.text}</p>
                    </div>
                  ))}
                </div>

                <Separator />

                <div>
                  <h2 className="flex items-center gap-2 font-heading text-base font-semibold">
                    <ReceiptText className="size-4 text-primary" /> Payment receipt
                  </h2>
                  <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                    <div className="rounded-xl bg-muted/30 p-3">
                      <dt className="text-xs text-muted-foreground">Amount paid</dt>
                      <dd className="mt-0.5 font-semibold">
                        {formatStripeAmount(result.transaction.amount, result.transaction.currency)}{" "}
                        <span className="text-xs font-normal text-muted-foreground">one-time</span>
                      </dd>
                    </div>
                    <div className="rounded-xl bg-muted/30 p-3">
                      <dt className="text-xs text-muted-foreground">Status</dt>
                      <dd className="mt-0.5 font-semibold capitalize text-emerald-600 dark:text-emerald-400">
                        {result.transaction.paymentStatus || "paid"} · {result.transaction.status}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-muted/30 p-3 sm:col-span-2">
                      <dt className="text-xs text-muted-foreground">Verified on</dt>
                      <dd className="mt-0.5 break-words font-medium">
                        {formatDateTime(result.transaction.verifiedAt || result.transaction.createdAt)}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-muted/30 p-3 sm:col-span-2">
                      <dt className="text-xs text-muted-foreground">Stripe session reference</dt>
                      <dd className="mt-0.5 break-all font-mono text-xs">{result.transaction.stripeSessionId}</dd>
                    </div>
                  </dl>
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button size="lg" className="flex-1 rounded-xl" render={<Link href="/dashboard/menu/new" />}>
                    Add a new menu item <ArrowRight className="size-4" />
                  </Button>
                  <Button size="lg" variant="outline" className="flex-1 rounded-xl" render={<Link href="/dashboard/subscription" />}>
                    View subscription
                  </Button>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        )}
      </div>
    </div>
  );
}

export default function PaymentSuccessPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
          <Loader2 className="size-7 animate-spin text-primary" />
        </div>
      }
    >
      <PaymentSuccessContent />
    </Suspense>
  );
}
