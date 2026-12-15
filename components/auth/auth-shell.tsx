"use client";

import * as React from "react";
import { SafeImage } from "@/components/ui/safe-image";
import Link from "next/link";
import { ArrowLeft, Crown, ShieldCheck, Sparkles, Store } from "lucide-react";

const AUTH_IMAGE =
  "https://images.unsplash.com/photo-1579751626657-72bc17010498?auto=format&fit=crop&w=1200&q=85";

export function AuthShell({
  children,
  badge,
  title,
  subtitle,
  footer,
}: {
  children: React.ReactNode;
  badge: string;
  title: string;
  subtitle: string;
  footer: React.ReactNode;
}) {
  return (
    <div className="container-page py-8 sm:py-12 lg:py-16">
      <div className="grid overflow-hidden rounded-[2rem] border border-border/70 bg-card shadow-2xl shadow-primary/10 lg:min-h-[680px] lg:grid-cols-[0.92fr_1.08fr]">
        {/* Visual side */}
        <div className="relative hidden overflow-hidden lg:block">
          <SafeImage
            src={AUTH_IMAGE}
            alt="Fresh pizza on a wooden table"
            fill
            sizes="45vw"
            className="object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-[oklch(0.22_0.05_30)]/95 via-[oklch(0.32_0.1_32)]/85 to-[oklch(0.5_0.18_48)]/75" />
          <div className="relative flex h-full flex-col justify-between p-9 text-white">
            <Link
              href="/"
              className="inline-flex w-fit items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-medium backdrop-blur transition-colors hover:bg-white/20"
            >
              <ArrowLeft className="size-3.5" /> Back to PizzaHub
            </Link>

            <div className="space-y-6">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold backdrop-blur">
                <Sparkles className="size-3.5 text-amber-300" /> {badge}
              </span>
              <div>
                <h2 className="font-heading text-3xl font-bold leading-tight xl:text-4xl">
                  Your neighborhood pizza night starts here.
                </h2>
                <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/80">
                  One account to order from local kitchens, follow every order update and manage your
                  restaurant&apos;s menu.
                </p>
              </div>
              <div className="grid gap-3 text-xs text-white/85">
                <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-3 backdrop-blur">
                  <Store className="size-4 shrink-0 text-amber-300" />
                  Local restaurants with admin-approved menus
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-3 backdrop-blur">
                  <Crown className="size-4 shrink-0 text-amber-300" />
                  Free vendor plan, or upgrade once for lifetime Premium
                </div>
                <div className="flex items-center gap-2.5 rounded-xl border border-white/15 bg-white/10 px-3.5 py-3 backdrop-blur">
                  <ShieldCheck className="size-4 shrink-0 text-amber-300" />
                  Secure accounts and protected ordering
                </div>
              </div>
            </div>

            <p className="text-[11px] text-white/60">
              © {new Date().getFullYear()} PizzaHub. Made for pizza lovers and local kitchens.
            </p>
          </div>
        </div>

        {/* Form side */}
        <div className="flex flex-col justify-center p-6 sm:p-10 lg:p-12">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-7">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">{badge}</p>
              <h1 className="mt-2 font-heading text-3xl font-bold tracking-tight">{title}</h1>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{subtitle}</p>
            </div>
            {children}
            <div className="mt-6 text-center text-sm text-muted-foreground">{footer}</div>
          </div>
        </div>
      </div>
    </div>
  );
}

export function GoogleIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92a5.06 5.06 0 0 1-2.2 3.32v2.76h3.56c2.08-1.92 3.28-4.74 3.28-8.09Z"
        fill="#4285F4"
      />
      <path
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.56-2.76c-.98.66-2.23 1.06-3.72 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84A11 11 0 0 0 12 23Z"
        fill="#34A853"
      />
      <path
        d="M5.84 14.09A6.6 6.6 0 0 1 5.5 12c0-.73.13-1.43.34-2.09V7.07H2.18A11 11 0 0 0 1 12c0 1.77.43 3.45 1.18 4.93l2.85-2.22.81-.62Z"
        fill="#FBBC05"
      />
      <path
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1A11 11 0 0 0 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53Z"
        fill="#EA4335"
      />
    </svg>
  );
}
