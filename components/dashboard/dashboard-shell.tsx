"use client";

import * as React from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BarChart3,
  Crown,
  LayoutDashboard,
  Loader2,
  LogOut,
  Menu as MenuIcon,
  PlusCircle,
  ReceiptText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Store,
  UserRound,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";
import { toast } from "sonner";

import { useSessionContext } from "@/components/providers/session-provider";
import { ThemeToggle } from "@/components/site/theme-toggle";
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
import { Separator } from "@/components/ui/separator";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Skeleton } from "@/components/ui/skeleton";
import { ROLE_LABELS } from "@/lib/constants";
import { getInitials } from "@/lib/format";
import type { Role } from "@/lib/types";
import { cn } from "@/lib/utils";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  exact?: boolean;
}

const NAV_BY_ROLE: Record<Role, NavItem[]> = {
  customer: [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/orders", label: "My Orders", icon: ReceiptText },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
  ],
  vendor: [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/menu", label: "Menu Management", icon: UtensilsCrossed, exact: true },
    { href: "/dashboard/menu/new", label: "Add Menu Item", icon: PlusCircle },
    { href: "/dashboard/orders", label: "Incoming Orders", icon: ReceiptText },
    { href: "/dashboard/subscription", label: "Subscription", icon: Crown },
    { href: "/dashboard/restaurant", label: "Restaurant Profile", icon: Store },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
  ],
  admin: [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/users", label: "Users & Vendors", icon: Users },
    { href: "/dashboard/menu", label: "Menu Moderation", icon: ShieldCheck },
    { href: "/dashboard/orders", label: "All Orders", icon: ReceiptText },
    { href: "/dashboard/transactions", label: "Transactions", icon: Wallet },
    { href: "/dashboard/settings", label: "Settings", icon: Settings },
  ],
};

function isNavActive(pathname: string, item: NavItem) {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

function getRequiredRole(pathname: string): Role | null {
  if (pathname === "/dashboard" || pathname === "/dashboard/orders" || pathname === "/dashboard/settings") {
    return null;
  }
  if (pathname === "/dashboard/menu") return null; // vendors + admins
  if (pathname.startsWith("/dashboard/menu/new")) return "vendor";
  if (pathname.startsWith("/dashboard/subscription")) return "vendor";
  if (pathname.startsWith("/dashboard/restaurant")) return "vendor";
  if (pathname.startsWith("/dashboard/users")) return "admin";
  if (pathname.startsWith("/dashboard/transactions")) return "admin";
  return null;
}

function isAllowed(pathname: string, role: Role) {
  if (pathname === "/dashboard/menu" || pathname.startsWith("/dashboard/menu/")) {
    if (pathname.startsWith("/dashboard/menu/new")) return role === "vendor";
    return role === "vendor" || role === "admin";
  }
  const required = getRequiredRole(pathname);
  if (!required) return true;
  return role === required;
}

const ROLE_ICONS: Record<Role, React.ComponentType<{ className?: string }>> = {
  customer: UserRound,
  vendor: Store,
  admin: ShieldCheck,
};

function SidebarContent({
  user,
  pathname,
  onNavigate,
}: {
  user: NonNullable<ReturnType<typeof useSessionContext>["user"]>;
  pathname: string;
  onNavigate?: () => void;
}) {
  const items = NAV_BY_ROLE[user.role];
  const RoleIcon = ROLE_ICONS[user.role];

  return (
    <div className="flex h-full flex-col bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center gap-2.5 border-b border-sidebar-border px-5">
        <Link href="/" className="flex items-center gap-2.5" onClick={onNavigate}>
          <span className="flex size-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary via-orange-500 to-amber-400 text-white shadow-lg shadow-primary/25">
            <BarChart3 className="size-5" />
          </span>
          <span className="font-heading text-lg font-bold tracking-tight text-white">
            Pizza<span className="text-primary">Hub</span>
          </span>
        </Link>
      </div>

      <div className="px-4 pt-5">
        <div className="rounded-2xl border border-sidebar-border bg-sidebar-accent/70 p-3.5">
          <div className="flex items-center gap-3">
            <Avatar className="size-10">
              {user.image ? <AvatarImage src={user.image} alt={user.name} /> : null}
              <AvatarFallback className="bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground">
                {getInitials(user.name)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-sidebar-foreground">{user.name}</p>
              <p className="mt-0.5 flex items-center gap-1 text-[11px] text-sidebar-foreground/65">
                <RoleIcon className="size-3" /> {ROLE_LABELS[user.role]}
              </p>
            </div>
          </div>
          {user.role === "vendor" && (
            <div className="mt-3">
              {user.isPremium ? (
                <span className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-amber-500 to-orange-500 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-white">
                  <Crown className="size-3" /> Premium · Lifetime
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full bg-sidebar-primary/20 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-sidebar-primary-foreground">
                  Free Plan
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-4 py-5" aria-label="Dashboard navigation">
        <p className="mb-2 px-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-sidebar-foreground/45">
          {user.role === "admin" ? "Administration" : user.role === "vendor" ? "Restaurant" : "My Account"}
        </p>
        {items.map((item) => {
          const active = isNavActive(pathname, item);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all",
                active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground shadow-lg shadow-black/20"
                  : "text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
              )}
            >
              <Icon className="size-4.5 shrink-0" />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-sidebar-border p-4">
        <Button
          variant="ghost"
          className="w-full justify-start text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-foreground"
          render={<Link href="/" onClick={onNavigate} />}
        >
          <ArrowLeft className="size-4" /> Back to storefront
        </Button>
      </div>
    </div>
  );
}

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const { user, loading, logout } = useSessionContext();
  const [mobileOpen, setMobileOpen] = React.useState(false);
  const [loggingOut, setLoggingOut] = React.useState(false);

  React.useEffect(() => {
    if (!loading && !user) {
      const redirect = encodeURIComponent(pathname || "/dashboard");
      router.replace(`/login?redirect=${redirect}`);
    }
  }, [loading, user, pathname, router]);

  const handleLogout = async () => {
    setLoggingOut(true);
    try {
      await logout();
      toast.success("You have been signed out.");
      router.replace("/");
      router.refresh();
    } catch {
      toast.error("Could not sign out. Please try again.");
      setLoggingOut(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-svh items-center justify-center bg-background p-6">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="size-8 animate-spin text-primary" />
          <p className="text-sm text-muted-foreground">Loading your dashboard...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <div className="w-full max-w-sm space-y-4 rounded-2xl border border-border/70 bg-card p-6">
          <Skeleton className="h-6 w-2/3" />
          <Skeleton className="h-4 w-full" />
          <Skeleton className="h-10 w-full" />
          <p className="text-center text-xs text-muted-foreground">Redirecting to sign in...</p>
        </div>
      </div>
    );
  }

  if (user.isBlocked) {
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <div className="surface-card w-full max-w-md space-y-4 p-8 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-destructive/10 text-destructive">
            <ShieldAlert className="size-7" />
          </div>
          <h1 className="font-heading text-2xl font-bold">Account blocked</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Your account has been blocked by an administrator. You can&apos;t access dashboard features
            or place orders right now. Please contact support if you believe this is a mistake.
          </p>
          <Button variant="outline" className="rounded-xl" onClick={handleLogout} disabled={loggingOut}>
            {loggingOut ? <Loader2 className="size-4 animate-spin" /> : <LogOut className="size-4" />}
            Sign out
          </Button>
        </div>
      </div>
    );
  }

  if (!isAllowed(pathname, user.role)) {
    return (
      <div className="flex min-h-svh items-center justify-center p-6">
        <div className="surface-card w-full max-w-md space-y-4 p-8 text-center">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
            <ShieldAlert className="size-7" />
          </div>
          <h1 className="font-heading text-2xl font-bold">Access restricted</h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            This section isn&apos;t available for your account role. Your dashboard only shows the tools
            relevant to you.
          </p>
          <Button className="rounded-xl" render={<Link href="/dashboard" />}>
            Back to my dashboard
          </Button>
        </div>
      </div>
    );
  }

  const navItems = NAV_BY_ROLE[user.role];
  const currentItem =
    navItems.find((item) => isNavActive(pathname, item)) ||
    (pathname === "/dashboard/menu/new" ? navItems.find((item) => item.href === "/dashboard/menu/new") : undefined);

  return (
    <div className="min-h-svh bg-background lg:grid lg:grid-cols-[270px_1fr]">
      {/* Desktop sidebar */}
      <aside className="sticky top-0 hidden h-svh lg:block">
        <SidebarContent user={user} pathname={pathname} />
      </aside>

      {/* Mobile sheet */}
      <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
        <SheetContent side="left" className="w-[280px] border-0 bg-sidebar p-0 text-sidebar-foreground sm:max-w-[280px]" showCloseButton={false}>
          <SheetHeader className="sr-only">
            <SheetTitle>Dashboard navigation</SheetTitle>
          </SheetHeader>
          <SidebarContent user={user} pathname={pathname} onNavigate={() => setMobileOpen(false)} />
        </SheetContent>
      </Sheet>

      <div className="flex min-w-0 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-border/60 bg-background/80 px-4 backdrop-blur-xl supports-[backdrop-filter]:bg-background/70 sm:px-6 lg:px-8">
          <div className="flex min-w-0 items-center gap-3">
            <Sheet open={mobileOpen} onOpenChange={setMobileOpen}>
              <SheetTrigger
                render={
                  <Button variant="outline" size="icon" className="lg:hidden" aria-label="Open dashboard menu" />
                }
              >
                <MenuIcon className="size-4.5" />
              </SheetTrigger>
            </Sheet>
            <div className="min-w-0">
              <p className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
                {ROLE_LABELS[user.role]} dashboard
              </p>
              <h1 className="truncate font-heading text-base font-semibold sm:text-lg">
                {currentItem?.label || "Dashboard"}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-1.5 sm:gap-2">
            <ThemeToggle />
            <DropdownMenu>
              <DropdownMenuTrigger
                render={<Button variant="ghost" size="icon" className="rounded-full" aria-label="Account menu" />}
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
                <DropdownMenuItem onClick={() => router.push("/dashboard/settings")}>
                  <Settings className="size-4" /> Account settings
                </DropdownMenuItem>
                <DropdownMenuItem onClick={() => router.push("/")}>
                  <Store className="size-4" /> Storefront
                </DropdownMenuItem>
                <DropdownMenuSeparator />
                <DropdownMenuItem variant="destructive" onClick={handleLogout}>
                  <LogOut className="size-4" /> Sign out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1440px] flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}

export function PageHeader({
  title,
  description,
  actions,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
}) {
  return (
    <div className="mb-6 flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
      <div className="space-y-1">
        <h2 className="font-heading text-2xl font-bold tracking-tight sm:text-3xl">{title}</h2>
        {description && <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2 sm:shrink-0">{actions}</div>}
    </div>
  );
}

export { Separator };
