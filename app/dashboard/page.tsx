"use client";

import * as React from "react";
import { SafeImage } from "@/components/ui/safe-image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Check,
  ChefHat,
  Clock,
  Crown,
  DollarSign,
  Flame,
  Pizza,
  Plus,
  ReceiptText,
  RefreshCw,
  ShieldCheck,
  ShoppingBag,
  Sparkles,
  Store,
  TrendingUp,
  UserRound,
  Users,
  UtensilsCrossed,
  Wallet,
} from "lucide-react";

import {
  MonthlyOrdersChart,
  StatusBarChart,
  StatusDonutChart,
  type ChartDatum,
} from "@/components/dashboard/charts";
import { PageHeader } from "@/components/dashboard/dashboard-shell";
import { StatCard } from "@/components/dashboard/stat-card";
import { MenuStatusBadge, OrderStatusBadge } from "@/components/dashboard/status-badges";
import { useSessionContext } from "@/components/providers/session-provider";
import { EmptyState, ErrorState, StatCardsSkeleton } from "@/components/site/state-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { formatCurrency, formatDateTime, formatStripeAmount } from "@/lib/format";
import type {
  MenuItem,
  MenuStats,
  Order,
  OrderStats,
  Plan,
  Transaction,
} from "@/lib/types";

/* ------------------------------- Shared types ------------------------------ */

interface CustomerDashboard {
  stats: {
    totalOrders: number;
    pendingOrders: number;
    acceptedOrders: number;
    rejectedOrders: number;
    cancelledOrders: number;
    totalValue: number;
  };
  orderStats: OrderStats;
  recentOrders: Order[];
  chart: ChartDatum[];
}

interface VendorDashboard {
  stats: {
    totalMenuItems: number;
    activeMenuItems: number;
    pendingMenuItems: number;
    approvedMenuItems: number;
    rejectedMenuItems: number;
    inactiveMenuItems: number;
    totalOrders: number;
    pendingOrders: number;
    acceptedOrders: number;
    rejectedOrders: number;
    cancelledOrders: number;
    totalOrderValue: number;
  };
  menuStats: MenuStats;
  orderStats: OrderStats;
  subscription: {
    plan: Plan;
    subscriptionPlan: Plan;
    isPremium: boolean;
    premiumSince: string | null;
    limitUsed: number;
    activeItems: number;
    maxItems: number | null;
    remaining: number | null;
  };
  recentOrders: Order[];
  recentItems: MenuItem[];
  charts: {
    menuStatus: ChartDatum[];
    orderStatus: ChartDatum[];
  };
}

interface AdminStats {
  users: {
    totalUsers: number;
    vendors: number;
    customers: number;
    admins: number;
    premiumVendors: number;
  };
  menuItems: MenuStats;
  orders: OrderStats;
  transactions: {
    total: number;
    verified: number;
    totalAmount: number;
    currency: string;
  };
  charts: {
    usersByRole: ChartDatum[];
    menuByCategory: ChartDatum[];
    menuByStatus: ChartDatum[];
    ordersByStatus: ChartDatum[];
    monthlyOrders: Array<{ month: string; label: string; orders: number; value: number }>;
  };
  recentOrders: Order[];
  recentTransactions: Transaction[];
}

type DashboardData =
  | { role: "customer"; data: CustomerDashboard }
  | { role: "vendor"; data: VendorDashboard }
  | { role: "admin"; data: AdminStats };

/* ------------------------------ Shared widgets ----------------------------- */

function ChartCard({
  title,
  description,
  icon,
  children,
  className,
}: {
  title: string;
  description?: string;
  icon?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <Card className={`border-border/70 bg-card/90 ${className || ""}`}>
      <CardHeader className="pb-2">
        <CardTitle className="flex items-center gap-2 text-base">
          {icon}
          {title}
        </CardTitle>
        {description && <p className="text-xs leading-relaxed text-muted-foreground">{description}</p>}
      </CardHeader>
      <CardContent className="pt-2">{children}</CardContent>
    </Card>
  );
}

function MiniOrderRow({ order, showVendor = true }: { order: Order; showVendor?: boolean }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-background/50 p-3">
      <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
        {order.itemImage ? (
          <SafeImage src={order.itemImage} alt={order.itemName} fill sizes="48px" className="object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-primary">
            <Pizza className="size-5" />
          </div>
        )}
      </div>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{order.itemName}</p>
        <p className="truncate text-[11px] text-muted-foreground">
          {showVendor && order.vendor
            ? `${order.vendor.businessName || order.vendor.name} · `
            : ""}
          {formatDateTime(order.createdAt)}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold">{formatCurrency(order.totalPrice)}</p>
        <OrderStatusBadge status={order.status} className="mt-1 text-[10px]" />
      </div>
    </div>
  );
}

function MiniTransactionRow({ transaction }: { transaction: Transaction }) {
  return (
    <div className="flex items-center gap-3 rounded-xl border border-border/60 bg-background/50 p-3">
      <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
        <Crown className="size-4" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-semibold">{transaction.vendorName || transaction.vendorEmail}</p>
        <p className="truncate text-[11px] text-muted-foreground">{transaction.vendorEmail}</p>
        <p className="mt-0.5 text-[10px] text-muted-foreground">
          {formatDateTime(transaction.verifiedAt || transaction.createdAt)}
        </p>
      </div>
      <div className="shrink-0 text-right">
        <p className="text-sm font-semibold">{formatStripeAmount(transaction.amount, transaction.currency)}</p>
        <Badge className="mt-1 border-0 bg-emerald-500/15 text-[10px] capitalize text-emerald-700 dark:text-emerald-300">
          {transaction.status}
        </Badge>
      </div>
    </div>
  );
}

function RecentOrdersCard({ orders, role }: { orders: Order[]; role: "customer" | "vendor" | "admin" }) {
  return (
    <Card className="border-border/70 bg-card/90">
      <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
        <div>
          <CardTitle className="flex items-center gap-2 text-base">
            <ReceiptText className="size-4.5 text-primary" /> Recent orders
          </CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">
            {role === "customer"
              ? "Your latest order requests and kitchen decisions."
              : role === "vendor"
                ? "Newest requests for your menu items."
                : "Latest food orders placed across PizzaHub."}
          </p>
        </div>
        <Button variant="ghost" size="sm" className="shrink-0 rounded-lg" render={<Link href="/dashboard/orders" />}>
          View all <ArrowRight className="size-3.5" />
        </Button>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {orders.length === 0 ? (
          <EmptyState
            icon={<ShoppingBag className="size-5" />}
            title="No orders yet"
            description={
              role === "customer"
                ? "Find something delicious on the menu and place your first order."
                : "Orders will show up here as soon as customers start ordering."
            }
            className="border-0 bg-muted/20 py-8"
            action={
              role === "customer" ? (
                <Button size="sm" render={<Link href="/menu" />}>
                  Browse menu
                </Button>
              ) : undefined
            }
          />
        ) : (
          orders.map((order) => (
            <MiniOrderRow key={order.id} order={order} showVendor={role !== "vendor"} />
          ))
        )}
      </CardContent>
    </Card>
  );
}

/* --------------------------------- Customer -------------------------------- */

function CustomerOverview({ data }: { data: CustomerDashboard }) {
  const { stats, chart, recentOrders } = data;
  const total = stats.totalOrders || 0;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Orders"
          value={stats.totalOrders}
          hint="Every request you've placed"
          icon={<ShoppingBag className="size-5" />}
          tone="primary"
          delay={0}
        />
        <StatCard
          title="Waiting for Kitchen"
          value={stats.pendingOrders}
          hint="Pending orders you can still cancel"
          icon={<Clock className="size-5" />}
          tone="amber"
          delay={0.05}
        />
        <StatCard
          title="Accepted Orders"
          value={stats.acceptedOrders}
          hint="Confirmed and being prepared"
          icon={<Check className="size-5" />}
          tone="emerald"
          delay={0.1}
        />
        <StatCard
          title="Total Order Value"
          value={formatCurrency(stats.totalValue)}
          hint={`${stats.rejectedOrders} rejected · ${stats.cancelledOrders} cancelled`}
          icon={<Pizza className="size-5" />}
          tone="blue"
          delay={0.15}
        />
      </div>

      <div className="grid gap-5 lg:grid-cols-[1fr_1.05fr]">
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
          className="relative overflow-hidden rounded-2xl border border-primary/20 bg-gradient-to-br from-primary/10 via-card to-orange-500/10 p-6 sm:p-7"
        >
          <div className="absolute -right-14 -top-14 size-44 rounded-full bg-primary/15 blur-2xl" />
          <div className="relative">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-[11px] font-semibold text-primary">
              <Flame className="size-3.5" /> Hungry for something good?
            </span>
            <h3 className="mt-4 font-heading text-2xl font-bold leading-tight sm:text-3xl">
              Fresh pizzas from local kitchens, just a few clicks away.
            </h3>
            <p className="mt-2 max-w-md text-sm leading-relaxed text-muted-foreground">
              Browse admin-approved menus, filter by category or location, and place an order directly with the
              restaurant. No online payment needed for food orders.
            </p>
            <div className="mt-5 flex flex-wrap gap-2">
              <Button className="rounded-xl shadow-lg shadow-primary/20" render={<Link href="/menu" />}>
                <Pizza className="size-4" /> Explore the menu
              </Button>
              <Button variant="outline" className="rounded-xl" render={<Link href="/dashboard/settings" />}>
                <UserRound className="size-4" /> Account settings
              </Button>
            </div>
          </div>
        </motion.div>

        <ChartCard
          title="Order status breakdown"
          description="Where all of your orders stand right now."
          icon={<TrendingUp className="size-4.5 text-primary" />}
        >
          {total === 0 ? (
            <EmptyState
              icon={<Pizza className="size-5" />}
              title="No order activity yet"
              description="Once you place an order, its status will be visualised here."
              className="border-0 bg-muted/20 py-10"
            />
          ) : (
            <StatusDonutChart data={chart} valueLabel="Orders" />
          )}
        </ChartCard>
      </div>

      <RecentOrdersCard orders={recentOrders} role="customer" />
    </div>
  );
}

/* ---------------------------------- Vendor --------------------------------- */

function VendorOverview({ data }: { data: VendorDashboard }) {
  const { stats, subscription, charts, recentOrders, recentItems } = data;
  const isPremium = subscription.isPremium;
  const limitUsed = subscription.limitUsed;
  const maxItems = subscription.maxItems ?? 3;
  const remaining = subscription.remaining ?? Math.max(maxItems - limitUsed, 0);

  return (
    <div className="space-y-6">
      {!isPremium && (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="flex flex-col gap-4 rounded-2xl border border-amber-500/30 bg-gradient-to-r from-amber-500/10 via-card to-orange-500/10 p-5 sm:flex-row sm:items-center"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-amber-400 to-orange-500 text-white shadow-lg shadow-orange-500/20">
            <Crown className="size-5" />
          </span>
          <div className="flex-1 space-y-1">
            <p className="text-sm font-semibold">
              You&apos;re on the Free plan · {limitUsed} of {maxItems} active menu slots used
            </p>
            <Progress value={Math.min((limitUsed / maxItems) * 100, 100)}>
              <ProgressTrack className="h-2">
                <ProgressIndicator
                  className={remaining === 0 ? "bg-destructive" : "bg-gradient-to-r from-amber-500 to-orange-500"}
                />
              </ProgressTrack>
            </Progress>
            <p className="text-xs leading-relaxed text-muted-foreground">
              {remaining === 0
                ? "All slots are in use. Delete an unused dish or upgrade for unlimited items."
                : `${remaining} slot${remaining === 1 ? "" : "s"} left (pending + approved items use a slot). Upgrade once for lifetime Premium and unlimited dishes.`}
            </p>
          </div>
          <Button
            className="shrink-0 rounded-xl bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-lg shadow-orange-500/20 hover:opacity-95"
            render={<Link href="/dashboard/subscription" />}
          >
            <Sparkles className="size-4" /> Go Premium
          </Button>
        </motion.div>
      )}

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Menu Items"
          value={stats.totalMenuItems}
          hint={`${stats.activeMenuItems} active & visible · ${stats.pendingMenuItems} pending review`}
          icon={<ChefHat className="size-5" />}
          tone="primary"
          delay={0}
        />
        <StatCard
          title="Incoming Orders"
          value={stats.totalOrders}
          hint={`${stats.pendingOrders} pending · ${stats.acceptedOrders} accepted`}
          icon={<ReceiptText className="size-5" />}
          tone="amber"
          delay={0.05}
        />
        <StatCard
          title="Total Order Value"
          value={formatCurrency(stats.totalOrderValue)}
          hint="Value of all orders for your dishes"
          icon={<DollarSign className="size-5" />}
          tone="emerald"
          delay={0.1}
        />
        <StatCard
          title="Plan"
          value={
            <span className="flex items-center gap-2">
              {isPremium ? "Premium" : "Free"}
              {isPremium && <Crown className="size-6 text-amber-500" />}
            </span>
          }
          hint={
            isPremium
              ? "Lifetime access · unlimited menu items"
              : `${remaining} of ${maxItems} active slots remaining`
          }
          icon={<BadgeCheck className="size-5" />}
          tone={isPremium ? "amber" : "blue"}
          delay={0.15}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button className="rounded-xl shadow-lg shadow-primary/20" render={<Link href="/dashboard/menu/new" />}>
          <Plus className="size-4" /> Add menu item
        </Button>
        <Button variant="outline" className="rounded-xl" render={<Link href="/dashboard/orders" />}>
          <ReceiptText className="size-4" /> Review incoming orders
          {stats.pendingOrders > 0 && (
            <span className="ml-1 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {stats.pendingOrders}
            </span>
          )}
        </Button>
        {!isPremium && (
          <Button variant="outline" className="rounded-xl" render={<Link href="/dashboard/subscription" />}>
            <Crown className="size-4 text-amber-500" /> Upgrade plan
          </Button>
        )}
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <ChartCard
          title="Menu status"
          description="How your dishes are distributed across review states."
          icon={<UtensilsCrossed className="size-4.5 text-primary" />}
        >
          {stats.totalMenuItems === 0 ? (
            <EmptyState
              icon={<ChefHat className="size-5" />}
              title="No dishes yet"
              description="Add your first dish to see your menu status breakdown here."
              className="border-0 bg-muted/20 py-8"
              action={
                <Button size="sm" render={<Link href="/dashboard/menu/new" />}>
                  <Plus className="size-3.5" /> Add menu item
                </Button>
              }
            />
          ) : (
            <StatusBarChart data={charts.menuStatus} valueLabel="Items" />
          )}
        </ChartCard>

        <ChartCard
          title="Order status overview"
          description="A quick look at requests from customers for your menu."
          icon={<ShoppingBag className="size-4.5 text-primary" />}
        >
          {stats.totalOrders === 0 ? (
            <EmptyState
              icon={<ShoppingBag className="size-5" />}
              title="No incoming orders yet"
              description="Once customers order from your approved dishes, their status will show here."
              className="border-0 bg-muted/20 py-8"
            />
          ) : (
            <StatusDonutChart data={charts.orderStatus} valueLabel="Orders" />
          )}
        </ChartCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <RecentOrdersCard orders={recentOrders} role="vendor" />

        <Card className="border-border/70 bg-card/90">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Pizza className="size-4.5 text-primary" /> Recently added dishes
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">Your newest menu submissions and their status.</p>
            </div>
            <Button variant="ghost" size="sm" className="shrink-0 rounded-lg" render={<Link href="/dashboard/menu" />}>
              Manage menu <ArrowRight className="size-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recentItems.length === 0 ? (
              <EmptyState
                icon={<ChefHat className="size-5" />}
                title="No menu items yet"
                description="Start building your storefront by adding your first dish."
                className="border-0 bg-muted/20 py-8"
                action={
                  <Button size="sm" render={<Link href="/dashboard/menu/new" />}>
                    <Plus className="size-3.5" /> Add menu item
                  </Button>
                }
              />
            ) : (
              recentItems.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 rounded-xl border border-border/60 bg-background/50 p-3"
                >
                  <div className="relative size-12 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {item.image ? (
                      <SafeImage src={item.image} alt={item.itemName} fill sizes="48px" className="object-cover" />
                    ) : (
                      <div className="flex size-full items-center justify-center text-primary">
                        <Pizza className="size-5" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-semibold">{item.itemName}</p>
                    <p className="truncate text-[11px] text-muted-foreground">
                      {item.category} · {formatCurrency(item.price)}
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-end gap-1">
                    <MenuStatusBadge status={item.status} className="text-[10px]" />
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-6 rounded-md px-2 text-[11px]"
                      render={<Link href={`/dashboard/menu/new?id=${item.id}`} />}
                    >
                      Edit
                    </Button>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* ---------------------------------- Admin ---------------------------------- */

function AdminOverview({ data }: { data: AdminStats }) {
  const { users, menuItems, orders, transactions, charts, recentOrders, recentTransactions } = data;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          title="Total Users"
          value={users.totalUsers}
          hint={`${users.customers} customers · ${users.admins} admins`}
          icon={<Users className="size-5" />}
          tone="primary"
          delay={0}
        />
        <StatCard
          title="Vendors"
          value={users.vendors}
          hint={`${users.premiumVendors} on lifetime Premium`}
          icon={<Store className="size-5" />}
          tone="amber"
          delay={0.05}
        />
        <StatCard
          title="Menu Items"
          value={menuItems.total}
          hint={`${menuItems.active} live · ${menuItems.pending} pending review`}
          icon={<UtensilsCrossed className="size-5" />}
          tone="emerald"
          delay={0.1}
        />
        <StatCard
          title="Premium Revenue"
          value={formatStripeAmount(transactions.totalAmount, transactions.currency)}
          hint={`${transactions.verified} verified of ${transactions.total} records · ${orders.total} food orders`}
          icon={<Wallet className="size-5" />}
          tone="blue"
          delay={0.15}
        />
      </div>

      <div className="flex flex-wrap gap-2">
        <Button className="rounded-xl shadow-lg shadow-primary/20" render={<Link href="/dashboard/users" />}>
          <Users className="size-4" /> Manage users
        </Button>
        <Button variant="outline" className="rounded-xl" render={<Link href="/dashboard/menu" />}>
          <ShieldCheck className="size-4" /> Review menu
          {menuItems.pending > 0 && (
            <span className="ml-1 rounded-full bg-amber-500 px-1.5 py-0.5 text-[10px] font-bold text-white">
              {menuItems.pending}
            </span>
          )}
        </Button>
        <Button variant="outline" className="rounded-xl" render={<Link href="/dashboard/orders" />}>
          <ReceiptText className="size-4" /> View all orders
        </Button>
        <Button variant="outline" className="rounded-xl" render={<Link href="/dashboard/transactions" />}>
          <Wallet className="size-4" /> Transactions
        </Button>
      </div>

      <div className="grid gap-5 xl:grid-cols-[1.25fr_1fr]">
        <ChartCard
          title="Orders & order value — last 6 months"
          description="Monthly food order count and total value (no Stripe payments involved)."
          icon={<TrendingUp className="size-4.5 text-primary" />}
        >
          <MonthlyOrdersChart data={charts.monthlyOrders} />
        </ChartCard>

        <ChartCard
          title="Users by role"
          description="Customers, vendors and admins across the marketplace."
          icon={<Users className="size-4.5 text-primary" />}
        >
          <StatusDonutChart data={charts.usersByRole} valueLabel="Users" height={280} />
        </ChartCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <ChartCard
          title="Menu moderation status"
          description="Submissions across pending, approved, rejected and inactive."
          icon={<ShieldCheck className="size-4.5 text-primary" />}
        >
          <StatusBarChart data={charts.menuByStatus} valueLabel="Items" height={270} />
        </ChartCard>
        <ChartCard
          title="Menu by category"
          description="Which categories vendors list the most."
          icon={<Pizza className="size-4.5 text-primary" />}
        >
          <StatusBarChart data={charts.menuByCategory} valueLabel="Items" height={270} />
        </ChartCard>
        <ChartCard
          title="Orders by status"
          description="Marketplace-wide food order outcomes."
          icon={<ShoppingBag className="size-4.5 text-primary" />}
        >
          <StatusBarChart data={charts.ordersByStatus} valueLabel="Orders" height={270} />
        </ChartCard>
      </div>

      <div className="grid gap-5 lg:grid-cols-2">
        <RecentOrdersCard orders={recentOrders} role="admin" />

        <Card className="border-border/70 bg-card/90">
          <CardHeader className="flex flex-row items-center justify-between gap-2 pb-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Wallet className="size-4.5 text-primary" /> Recent Premium payments
              </CardTitle>
              <p className="mt-1 text-xs text-muted-foreground">
                Server-verified one-time Stripe purchases, newest first.
              </p>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="shrink-0 rounded-lg"
              render={<Link href="/dashboard/transactions" />}
            >
              View all <ArrowRight className="size-3.5" />
            </Button>
          </CardHeader>
          <CardContent className="space-y-2.5">
            {recentTransactions.length === 0 ? (
              <EmptyState
                icon={<Wallet className="size-5" />}
                title="No Premium payments yet"
                description="When a vendor upgrades and their payment is verified, the record will appear here."
                className="border-0 bg-muted/20 py-8"
              />
            ) : (
              recentTransactions.map((transaction) => (
                <MiniTransactionRow key={transaction.id} transaction={transaction} />
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/* --------------------------------- Page ------------------------------------ */

const PAGE_COPY: Record<
  "customer" | "vendor" | "admin",
  { title: string; description: string }
> = {
  customer: {
    title: "Your pizza dashboard",
    description: "Track your orders, see kitchen decisions and discover your next favorite slice.",
  },
  vendor: {
    title: "Restaurant overview",
    description: "Your menu performance, incoming orders, plan usage and review status at a glance.",
  },
  admin: {
    title: "Marketplace overview",
    description: "Live statistics for users, vendors, menu moderation, food orders and Premium payments.",
  },
};

export default function DashboardOverviewPage() {
  const { user } = useSessionContext();
  const role = user?.role;
  const [state, setState] = React.useState<{
    key: string;
    data: DashboardData | null;
    error: string | null;
  }>({ key: "", data: null, error: null });
  const [reloadToken, setReloadToken] = React.useState(0);

  React.useEffect(() => {
    if (!role || !user?.id) return;
    let cancelled = false;
    const requestKey = `${role}:${user.id}:${reloadToken}`;

    const load = async () => {
      try {
        let next: DashboardData;
        if (role === "customer") {
          next = { role, data: await apiFetch<CustomerDashboard>("/api/dashboard/customer") };
        } else if (role === "vendor") {
          next = { role, data: await apiFetch<VendorDashboard>("/api/dashboard/vendor") };
        } else {
          next = { role, data: await apiFetch<AdminStats>("/api/admin/stats") };
        }
        if (!cancelled) setState({ key: requestKey, data: next, error: null });
      } catch (err) {
        if (!cancelled) {
          setState((current) => ({
            key: requestKey,
            data: current.key === requestKey ? current.data : null,
            error: getErrorMessage(err),
          }));
        }
      }
    };

    load();
    return () => {
      cancelled = true;
    };
  }, [role, user?.id, reloadToken]);

  if (!role) return null;

  const copy = PAGE_COPY[role];
  const currentRequestKey = `${role}:${user?.id}:${reloadToken}`;
  const loading = state.key !== currentRequestKey;
  const data = state.data;
  const error = state.error;

  const refresh = () => {
    setState((current) => ({ ...current, error: null }));
    setReloadToken((token) => token + 1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={copy.title}
        description={copy.description}
        actions={
          <Button variant="outline" className="rounded-xl" onClick={refresh} disabled={loading}>
            <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} /> Refresh
          </Button>
        }
      />

      {loading && !data ? (
        <div className="space-y-6">
          <StatCardsSkeleton count={4} />
          <div className="grid gap-5 lg:grid-cols-2">
            <Card className="border-border/70">
              <CardContent className="space-y-4 p-6">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-56 w-full rounded-xl" />
              </CardContent>
            </Card>
            <Card className="border-border/70">
              <CardContent className="space-y-4 p-6">
                <Skeleton className="h-5 w-40" />
                <Skeleton className="h-56 w-full rounded-xl" />
              </CardContent>
            </Card>
          </div>
        </div>
      ) : error && !data ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : data ? (
        <>
          {error && (
            <div
              role="alert"
              className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            >
              <span>{error}</span>
              <Button variant="outline" size="sm" onClick={refresh}>
                Try again
              </Button>
            </div>
          )}
          {data.role === "customer" && <CustomerOverview data={data.data} />}
          {data.role === "vendor" && <VendorOverview data={data.data} />}
          {data.role === "admin" && <AdminOverview data={data.data} />}
        </>
      ) : null}
    </div>
  );
}
