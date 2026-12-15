import Link from "next/link";
import { ArrowLeft, CreditCard, ShieldCheck, XCircle } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function PaymentCancelPage() {
  return (
    <div className="container-page py-16 sm:py-20">
      <Card className="mx-auto max-w-xl border-border/70 bg-card/90 shadow-xl shadow-primary/5">
        <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center sm:px-10">
          <div className="flex size-16 items-center justify-center rounded-2xl bg-muted text-muted-foreground">
            <XCircle className="size-8" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Checkout cancelled</p>
          <h1 className="font-heading text-3xl font-bold">No payment was made</h1>
          <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
            You closed the Stripe Checkout page before finishing, so your account is unchanged and no
            charge was made. You can upgrade to lifetime Premium whenever you&apos;re ready.
          </p>

          <div className="grid w-full gap-3 text-left sm:grid-cols-2">
            <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <CreditCard className="size-4 text-primary" /> One-time payment
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Pay once, keep Premium forever — no recurring subscription.
              </p>
            </div>
            <div className="rounded-xl border border-border/70 bg-muted/25 p-3.5">
              <p className="flex items-center gap-2 text-sm font-semibold">
                <ShieldCheck className="size-4 text-primary" /> Secure verification
              </p>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                Premium only activates after our server confirms your paid checkout with Stripe.
              </p>
            </div>
          </div>

          <div className="flex flex-col gap-2 pt-2 sm:flex-row">
            <Button size="lg" className="rounded-xl" render={<Link href="/dashboard/subscription" />}>
              <ArrowLeft className="size-4" /> Back to subscription
            </Button>
            <Button size="lg" variant="outline" className="rounded-xl" render={<Link href="/menu" />}>
              Browse the menu
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
