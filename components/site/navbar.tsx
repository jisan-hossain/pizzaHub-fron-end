"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Crown,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  Settings,
  ShieldCheck,
  Store,
  User,
} from "lucide-react";
import { toast } from "sonner";

import { Logo } from "@/components/site/logo";
import { ThemeToggle } from "@/components/site/theme-toggle";
import { useSessionContext } from "@/components/providers/session-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { getInitials } from "@/lib/format";
import { ROLE_LABELS } from "@/lib/constants";
import { cn } from "@/lib/utils";

const navLinks = [
  { href: "/", label: "Home" },
  { href: "/menu", label: "Browse Menu" },
  { href: "/#how-it-works", label: "How it Works" },
];

export function Navbar() {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, logout } = useSessionContext();
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const handleLogout = async () => {
    try {
      await logout();
      toast.success("You have been signed out.");
      router.push("/");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Please try again.");
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-border/60 bg-background/80 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        <Logo />

        <nav className="hidden items-center gap-1 md:flex" aria-label="Main navigation">
          {navLinks.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={cn(
                  "rounded-lg px-3.5 py-2 text-sm font-medium transition-colors",
                  active && !link.href.includes("#")
                    ? "bg-primary/10 text-primary"
                    : "text-muted-foreground hover:bg-muted hover:text-foreground"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2">
          <ThemeToggle />
          {loading ? (
            <div className="hidden h-8 w-24 animate-pulse rounded-lg bg-muted sm:block" />
          ) : user ? (
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="outline" size="sm" className="rounded-lg" render={<Link href="/dashboard" />}>
                <LayoutDashboard className="size-4" />
                Dashboard
              </Button>
              <DropdownMenu>
                <DropdownMenuTrigger
                  render={
                    <Button variant="ghost" size="icon" className="rounded-full" aria-label="Account menu" />
                  }
                >
                  <Avatar className="size-8">
                    {user.image ? <AvatarImage src={user.image} alt={user.name} /> : null}
                    <AvatarFallback className="bg-primary/10 text-xs font-semibold text-primary">
                      {getInitials(user.name)}
                    </AvatarFallback>
                  </Avatar>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-60">
                  <DropdownMenuGroup>
                    <DropdownMenuLabel className="px-2 py-1.5">
                      <span className="block truncate text-sm font-semibold text-foreground">{user.name}</span>
                      <span className="block truncate text-xs font-normal text-muted-foreground">{user.email}</span>
                    </DropdownMenuLabel>
                    <div className="flex flex-wrap gap-1.5 px-2 pb-2">
                      <Badge variant="secondary">{ROLE_LABELS[user.role]}</Badge>
                      {user.isPremium && (
                        <Badge className="border-0 bg-gradient-to-r from-amber-500 to-orange-500 text-white">
                          <Crown className="size-3" /> Premium
                        </Badge>
                      )}
                    </div>
                  </DropdownMenuGroup>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={() => router.push("/dashboard")}>
                    <LayoutDashboard className="size-4" /> Dashboard
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={() => router.push("/dashboard/settings")}>
                    <Settings className="size-4" /> Account settings
                  </DropdownMenuItem>
                  {user.role === "vendor" && (
                    <DropdownMenuItem onClick={() => router.push("/dashboard/subscription")}>
                      <Crown className="size-4" /> Subscription
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem variant="destructive" onClick={handleLogout}>
                    <LogOut className="size-4" /> Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Button variant="ghost" size="sm" render={<Link href="/login" />}>
                Sign in
              </Button>
              <Button size="sm" className="rounded-lg" render={<Link href="/signup" />}>
                Get started
              </Button>
            </div>
          )}

          <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
            <SheetTrigger
              render={
                <Button variant="ghost" size="icon" className="md:hidden" aria-label="Open navigation menu" />
              }
            >
              <MenuIcon className="size-5" />
            </SheetTrigger>
            <SheetContent side="right" className="w-80">
              <SheetHeader>
                <SheetTitle>
                  <Logo />
                </SheetTitle>
              </SheetHeader>
              <div className="flex flex-1 flex-col gap-1 px-4">
                {navLinks.map((link) => (
                  <Link
                    key={link.href}
                    href={link.href}
                    onClick={() => setMobileOpen(false)}
                    className="rounded-xl px-3 py-2.5 text-sm font-medium text-foreground transition-colors hover:bg-muted"
                  >
                    {link.label}
                  </Link>
                ))}
                <div className="my-3 h-px bg-border" />
                {user ? (
                  <>
                    <div className="mb-2 flex items-center gap-3 rounded-xl bg-muted/50 p-3">
                      <Avatar className="size-10">
                        {user.image ? <AvatarImage src={user.image} alt={user.name} /> : null}
                        <AvatarFallback className="bg-primary/10 text-primary">
                          {getInitials(user.name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold">{user.name}</p>
                        <p className="truncate text-xs text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                    <Button
                      variant="outline"
                      className="justify-start"
                      render={<Link href="/dashboard" onClick={() => setMobileOpen(false)} />}
                    >
                      <User className="size-4" /> Dashboard
                    </Button>
                    {user.role === "vendor" && (
                      <Button
                        variant="ghost"
                        className="justify-start"
                        render={<Link href="/dashboard/subscription" onClick={() => setMobileOpen(false)} />}
                      >
                        <Crown className="size-4" /> Subscription
                      </Button>
                    )}
                    {user.role === "admin" && (
                      <Button
                        variant="ghost"
                        className="justify-start"
                        render={<Link href="/dashboard/users" onClick={() => setMobileOpen(false)} />}
                      >
                        <ShieldCheck className="size-4" /> Manage users
                      </Button>
                    )}
                    <Button variant="ghost" className="justify-start" render={<Link href="/dashboard/settings" onClick={() => setMobileOpen(false)} />}>
                      <Settings className="size-4" /> Account settings
                    </Button>
                    <Button variant="ghost" className="justify-start" onClick={() => { setMobileOpen(false); handleLogout(); }}>
                      <LogOut className="size-4" /> Sign out
                    </Button>
                  </>
                ) : (
                  <>
                    <Button variant="outline" render={<Link href="/login" onClick={() => setMobileOpen(false)} />}>
                      Sign in
                    </Button>
                    <Button render={<Link href="/signup" onClick={() => setMobileOpen(false)} />}>
                      Get started
                    </Button>
                    <p className="mt-3 flex items-center gap-2 px-2 text-xs text-muted-foreground">
                      <Store className="size-3.5 text-primary" /> Own a pizzeria? Join as a vendor.
                    </p>
                  </>
                )}
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
