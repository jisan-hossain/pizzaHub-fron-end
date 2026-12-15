"use client";

import * as React from "react";
import {
  Ban,
  Crown,
  Eye,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  ShoppingBag,
  Store,
  UserRound,
  Users,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/dashboard-shell";
import { StatCard } from "@/components/dashboard/stat-card";
import { useSessionContext } from "@/components/providers/session-provider";
import { EmptyState, ErrorState, StatCardsSkeleton } from "@/components/site/state-panel";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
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
import { ROLE_LABELS } from "@/lib/constants";
import { formatCurrency, formatDate, formatDateTime, formatStripeAmount, getInitials } from "@/lib/format";
import type {
  AppUser,
  MenuStats,
  OrderStats,
  Pagination,
  Role,
  Transaction,
} from "@/lib/types";

interface UsersSummary {
  totalUsers: number;
  vendors: number;
  customers: number;
  admins: number;
  premiumVendors: number;
}

interface UsersResponse {
  users: AppUser[];
  pagination: Pagination;
  summary: UsersSummary;
}

interface UserDetails {
  user: AppUser;
  menuStats?: MenuStats;
  orderStats?: OrderStats;
  paymentSummary?: { count: number; totalAmount: number; currency: string };
  recentTransactions?: Transaction[];
}

type BlockAction = { user: AppUser; type: "block" | "unblock" };

function RoleBadge({ role }: { role: Role }) {
  if (role === "admin") {
    return (
      <Badge className="border-0 bg-violet-500/15 text-violet-700 dark:text-violet-300">
        <ShieldCheck className="size-3" /> Admin
      </Badge>
    );
  }
  if (role === "vendor") {
    return (
      <Badge className="border-0 bg-orange-500/15 text-orange-700 dark:text-orange-300">
        <Store className="size-3" /> Vendor
      </Badge>
    );
  }
  return (
    <Badge variant="secondary">
      <UserRound className="size-3" /> Customer
    </Badge>
  );
}

export default function AdminUsersPage() {
  const { user: currentUser } = useSessionContext();

  const [users, setUsers] = React.useState<AppUser[]>([]);
  const [summary, setSummary] = React.useState<UsersSummary | null>(null);
  const [pagination, setPagination] = React.useState<Pagination | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [searchInput, setSearchInput] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [role, setRole] = React.useState("all");
  const [premium, setPremium] = React.useState("all");
  const [blocked, setBlocked] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const [selectedId, setSelectedId] = React.useState<string | null>(null);
  const [details, setDetails] = React.useState<UserDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = React.useState(false);
  const [detailsError, setDetailsError] = React.useState<string | null>(null);

  const [blockAction, setBlockAction] = React.useState<BlockAction | null>(null);
  const [blockLoading, setBlockLoading] = React.useState(false);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadUsers = React.useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", "8");
    if (search) params.set("search", search);
    if (role !== "all") params.set("role", role);
    if (premium !== "all") params.set("premium", premium);
    if (blocked !== "all") params.set("blocked", blocked);
    try {
      const data = await apiFetch<UsersResponse>(`/api/admin/users?${params.toString()}`);
      setUsers(data.users || []);
      setSummary(data.summary || null);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, search, role, premium, blocked]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadUsers();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadUsers]);

  const loadDetails = React.useCallback(async (userId: string) => {
    setDetailsLoading(true);
    setDetailsError(null);
    setDetails(null);
    try {
      const data = await apiFetch<UserDetails>(`/api/admin/users/${userId}`);
      setDetails(data);
    } catch (err) {
      setDetailsError(getErrorMessage(err));
    } finally {
      setDetailsLoading(false);
    }
  }, []);

  const openDetails = (user: AppUser) => {
    setSelectedId(user.id);
    loadDetails(user.id);
  };

  const closeDetails = () => {
    if (blockLoading) return;
    setSelectedId(null);
    setDetails(null);
    setDetailsError(null);
  };

  const confirmBlockAction = async () => {
    if (!blockAction) return;
    const { user: target, type } = blockAction;
    setBlockLoading(true);
    try {
      const data = await apiFetch<{ user: AppUser; message: string }>(
        `/api/admin/users/${target.id}/${type}`,
        { method: "PATCH", body: {} }
      );
      toast.success(data.message || (type === "block" ? "User blocked." : "User unblocked."));
      setBlockAction(null);
      setUsers((current) => current.map((entry) => (entry.id === data.user.id ? data.user : entry)));
      setDetails((current) =>
        current && current.user.id === data.user.id ? { ...current, user: data.user } : current
      );
      await loadUsers();
      if (selectedId === data.user.id) {
        await loadDetails(data.user.id);
      }
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setBlockLoading(false);
    }
  };

  const hasFilters = Boolean(search || role !== "all" || premium !== "all" || blocked !== "all");

  const clearFilters = () => {
    setSearchInput("");
    setSearch("");
    setRole("all");
    setPremium("all");
    setBlocked("all");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title="Users & Vendors"
        description="Browse every customer, vendor and admin account. Review account details, verify Premium status and block or unblock accounts when needed."
        actions={
          <Button variant="outline" className="rounded-xl" onClick={loadUsers} disabled={loading}>
            <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} /> Refresh
          </Button>
        }
      />

      {loading && !summary ? (
        <StatCardsSkeleton count={4} />
      ) : summary ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
          <StatCard
            title="Total Users"
            value={summary.totalUsers}
            hint="Every registered account"
            icon={<Users className="size-5" />}
            tone="primary"
            delay={0}
          />
          <StatCard
            title="Customers"
            value={summary.customers}
            hint="Can place food orders"
            icon={<UserRound className="size-5" />}
            tone="blue"
            delay={0.04}
          />
          <StatCard
            title="Vendors"
            value={summary.vendors}
            hint="Manage restaurant menus"
            icon={<Store className="size-5" />}
            tone="amber"
            delay={0.08}
          />
          <StatCard
            title="Premium Vendors"
            value={summary.premiumVendors}
            hint="Lifetime Premium accounts"
            icon={<Crown className="size-5" />}
            tone="emerald"
            delay={0.12}
          />
          <StatCard
            title="Admins"
            value={summary.admins}
            hint="Marketplace moderators"
            icon={<ShieldCheck className="size-5" />}
            tone="slate"
            delay={0.16}
          />
        </div>
      ) : null}

      {/* Filters */}
      <Card className="border-border/70 bg-card/85">
        <CardContent className="flex flex-col gap-3 p-4 xl:flex-row xl:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search by name, email or restaurant business name..."
              className="h-10 rounded-xl pl-9"
              aria-label="Search users"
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
          <div className="grid gap-3 sm:grid-cols-3">
            <Select
              value={role}
              items={[
                { value: "all", label: "All roles" },
                { value: "customer", label: "Customers" },
                { value: "vendor", label: "Vendors" },
                { value: "admin", label: "Admins" },
              ]}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  setRole(value);
                  setPage(1);
                }
              }}
            >
              <SelectTrigger className="h-10 w-full rounded-xl sm:w-[150px]" aria-label="Filter by role">
                <SelectValue placeholder="All roles" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All roles</SelectItem>
                <SelectItem value="customer">Customers</SelectItem>
                <SelectItem value="vendor">Vendors</SelectItem>
                <SelectItem value="admin">Admins</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={premium}
              items={[
                { value: "all", label: "All plans" },
                { value: "true", label: "Premium only" },
                { value: "false", label: "Free plan" },
              ]}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  setPremium(value);
                  setPage(1);
                }
              }}
            >
              <SelectTrigger className="h-10 w-full rounded-xl sm:w-[160px]" aria-label="Filter by plan">
                <SelectValue placeholder="All plans" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All plans</SelectItem>
                <SelectItem value="true">Premium only</SelectItem>
                <SelectItem value="false">Free plan</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={blocked}
              items={[
                { value: "all", label: "All accounts" },
                { value: "false", label: "Active only" },
                { value: "true", label: "Blocked only" },
              ]}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  setBlocked(value);
                  setPage(1);
                }
              }}
            >
              <SelectTrigger className="h-10 w-full rounded-xl sm:w-[160px]" aria-label="Filter by account status">
                <SelectValue placeholder="All accounts" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All accounts</SelectItem>
                <SelectItem value="false">Active only</SelectItem>
                <SelectItem value="true">Blocked only</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 5 }).map((_, index) => (
            <Card key={index} className="border-border/70">
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                <Skeleton className="size-12 shrink-0 rounded-full" />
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
        <ErrorState message={error} onRetry={loadUsers} />
      ) : users.length === 0 ? (
        <EmptyState
          icon={<Users className="size-6" />}
          title={hasFilters ? "No users match your filters" : "No users found yet"}
          description={
            hasFilters
              ? "Try a different search term, role, plan or account status filter."
              : "Registered customers, vendors and admins will appear here."
          }
          action={
            hasFilters ? (
              <Button variant="outline" onClick={clearFilters}>
                Clear filters
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {users.map((entry) => {
            const isSelf = entry.id === currentUser?.id;
            const isAdmin = entry.role === "admin";
            return (
              <Card key={entry.id} className="border-border/70 bg-card/90 transition-shadow hover:shadow-lg hover:shadow-primary/5">
                <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                  <Avatar className="size-12 shrink-0">
                    {entry.image ? <AvatarImage src={entry.image} alt={entry.name} /> : null}
                    <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">
                      {getInitials(entry.name)}
                    </AvatarFallback>
                  </Avatar>

                  <div className="min-w-0 flex-1 space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="truncate font-heading text-base font-semibold">{entry.name}</h3>
                      <RoleBadge role={entry.role} />
                      {entry.role === "vendor" &&
                        (entry.isPremium ? (
                          <Badge className="border-0 bg-gradient-to-r from-amber-500 to-orange-500 text-white">
                            <Crown className="size-3" /> Premium · Lifetime
                          </Badge>
                        ) : (
                          <Badge variant="outline">Free plan</Badge>
                        ))}
                      {entry.isBlocked && (
                        <Badge variant="destructive">
                          <Ban className="size-3" /> Blocked
                        </Badge>
                      )}
                      {isSelf && <Badge variant="outline">You</Badge>}
                    </div>
                    <p className="truncate text-sm text-muted-foreground">{entry.email}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                      {entry.role === "vendor" && entry.businessName && (
                        <span className="inline-flex items-center gap-1">
                          <Store className="size-3.5 text-primary" /> {entry.businessName}
                        </span>
                      )}
                      {entry.role === "vendor" && entry.restaurantLocation && (
                        <span>{entry.restaurantLocation}</span>
                      )}
                      <span>Joined {formatDate(entry.createdAt)}</span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                    <Button variant="outline" size="sm" className="rounded-lg" onClick={() => openDetails(entry)}>
                      <Eye className="size-3.5" /> View details
                    </Button>
                    {isAdmin ? (
                      <Badge variant="outline" className="h-8 rounded-lg px-2.5 text-[11px] text-muted-foreground">
                        <ShieldCheck className="size-3" /> Protected admin
                      </Badge>
                    ) : (
                      <Button
                        size="sm"
                        variant="outline"
                        className={`rounded-lg ${
                          entry.isBlocked
                            ? "text-emerald-700 hover:text-emerald-700 dark:text-emerald-400"
                            : "text-destructive hover:text-destructive"
                        }`}
                        onClick={() => setBlockAction({ user: entry, type: entry.isBlocked ? "unblock" : "block" })}
                      >
                        {entry.isBlocked ? (
                          <>
                            <ShieldCheck className="size-3.5" /> Unblock
                          </>
                        ) : (
                          <>
                            <Ban className="size-3.5" /> Block
                          </>
                        )}
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/80 px-4 py-3 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} matching users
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

      {/* Details dialog */}
      <Dialog open={Boolean(selectedId)} onOpenChange={(open) => !open && closeDetails()}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          <DialogHeader>
            <DialogTitle className="pr-6 text-lg">Account details</DialogTitle>
            <DialogDescription>
              Safe account information, restaurant stats and payment summary. Sensitive auth data is never exposed.
            </DialogDescription>
          </DialogHeader>

          {detailsLoading ? (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <Skeleton className="size-16 rounded-full" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-1/2" />
                  <Skeleton className="h-4 w-2/3" />
                </div>
              </div>
              <Skeleton className="h-24 w-full rounded-xl" />
              <Skeleton className="h-24 w-full rounded-xl" />
            </div>
          ) : detailsError ? (
            <ErrorState
              message={detailsError}
              onRetry={() => selectedId && loadDetails(selectedId)}
              className="py-10"
            />
          ) : details?.user ? (
            <div className="space-y-5">
              <div className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-muted/25 p-4 sm:flex-row sm:items-center">
                <Avatar className="size-16 shrink-0">
                  {details.user.image ? <AvatarImage src={details.user.image} alt={details.user.name} /> : null}
                  <AvatarFallback className="bg-primary/10 text-lg font-semibold text-primary">
                    {getInitials(details.user.name)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-xl font-bold">{details.user.name}</h3>
                    <RoleBadge role={details.user.role} />
                    {details.user.isBlocked && (
                      <Badge variant="destructive">
                        <Ban className="size-3" /> Blocked
                      </Badge>
                    )}
                  </div>
                  <p className="mt-1 break-all text-sm text-muted-foreground">{details.user.email}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Joined {formatDateTime(details.user.createdAt)} · Last updated{" "}
                    {formatDateTime(details.user.updatedAt)}
                  </p>
                </div>
              </div>

              {details.user.role === "vendor" && (
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="flex items-center gap-2 text-sm font-semibold">
                      <Store className="size-4 text-primary" /> Restaurant & plan
                    </h4>
                    {details.user.isPremium ? (
                      <Badge className="border-0 bg-gradient-to-r from-amber-500 to-orange-500 text-white">
                        <Crown className="size-3" /> Premium · Lifetime
                        {details.user.premiumSince ? ` since ${formatDate(details.user.premiumSince)}` : ""}
                      </Badge>
                    ) : (
                      <Badge variant="outline">Free plan</Badge>
                    )}
                  </div>
                  <div className="grid gap-3 text-sm sm:grid-cols-2">
                    <div className="rounded-xl bg-muted/30 p-3">
                      <p className="text-xs text-muted-foreground">Business name</p>
                      <p className="mt-0.5 font-medium">{details.user.businessName || "Not set yet"}</p>
                    </div>
                    <div className="rounded-xl bg-muted/30 p-3">
                      <p className="text-xs text-muted-foreground">Location</p>
                      <p className="mt-0.5 font-medium">
                        {[details.user.restaurantLocation, details.user.restaurantCity].filter(Boolean).join(", ") ||
                          "Not set yet"}
                      </p>
                    </div>
                    <div className="rounded-xl bg-muted/30 p-3 sm:col-span-2">
                      <p className="text-xs text-muted-foreground">Contact</p>
                      <p className="mt-0.5 font-medium">
                        {[details.user.restaurantPhone, details.user.restaurantContact].filter(Boolean).join(" · ") ||
                          "Not set yet"}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {details.user.role === "vendor" && (details.menuStats || details.orderStats) && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {details.menuStats && (
                    <div className="rounded-xl border border-border/70 p-4">
                      <p className="flex items-center gap-2 text-sm font-semibold">
                        <Store className="size-4 text-primary" /> Menu items
                      </p>
                      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <dt className="text-muted-foreground">Total</dt>
                          <dd className="font-heading text-lg font-bold">{details.menuStats.total}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Active public</dt>
                          <dd className="font-heading text-lg font-bold text-emerald-600 dark:text-emerald-400">
                            {details.menuStats.active}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Pending</dt>
                          <dd className="font-semibold">{details.menuStats.pending}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Rejected / inactive</dt>
                          <dd className="font-semibold">
                            {details.menuStats.rejected} / {details.menuStats.inactive}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  )}
                  {details.orderStats && (
                    <div className="rounded-xl border border-border/70 p-4">
                      <p className="flex items-center gap-2 text-sm font-semibold">
                        <ShoppingBag className="size-4 text-primary" />
                        {details.user.role === "vendor" ? "Incoming orders" : "Orders placed"}
                      </p>
                      <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                        <div>
                          <dt className="text-muted-foreground">Total</dt>
                          <dd className="font-heading text-lg font-bold">{details.orderStats.total}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Total value</dt>
                          <dd className="font-heading text-lg font-bold text-primary">
                            {formatCurrency(details.orderStats.totalValue)}
                          </dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Pending</dt>
                          <dd className="font-semibold">{details.orderStats.pending}</dd>
                        </div>
                        <div>
                          <dt className="text-muted-foreground">Accepted</dt>
                          <dd className="font-semibold text-emerald-600 dark:text-emerald-400">
                            {details.orderStats.accepted}
                          </dd>
                        </div>
                      </dl>
                    </div>
                  )}
                </div>
              )}

              {details.user.role === "customer" && details.orderStats && (
                <div className="rounded-xl border border-border/70 p-4">
                  <p className="flex items-center gap-2 text-sm font-semibold">
                    <ShoppingBag className="size-4 text-primary" /> Order activity
                  </p>
                  <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
                    <div>
                      <dt className="text-muted-foreground">Total orders</dt>
                      <dd className="font-heading text-xl font-bold">{details.orderStats.total}</dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Pending</dt>
                      <dd className="font-heading text-xl font-bold text-amber-600 dark:text-amber-400">
                        {details.orderStats.pending}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Accepted</dt>
                      <dd className="font-heading text-xl font-bold text-emerald-600 dark:text-emerald-400">
                        {details.orderStats.accepted}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-muted-foreground">Total value</dt>
                      <dd className="font-heading text-xl font-bold text-primary">
                        {formatCurrency(details.orderStats.totalValue)}
                      </dd>
                    </div>
                  </dl>
                </div>
              )}

              {details.user.role === "vendor" && details.paymentSummary && (
                <div className="space-y-3">
                  <Separator />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="flex items-center gap-2 text-sm font-semibold">
                      <Crown className="size-4 text-amber-500" /> Premium payment summary
                    </h4>
                    <Badge variant="secondary">
                      {details.paymentSummary.count} verified payment
                      {details.paymentSummary.count === 1 ? "" : "s"} ·{" "}
                      {formatStripeAmount(details.paymentSummary.totalAmount, details.paymentSummary.currency)}
                    </Badge>
                  </div>
                  {details.recentTransactions && details.recentTransactions.length > 0 ? (
                    <div className="space-y-2">
                      {details.recentTransactions.map((transaction) => (
                        <div
                          key={transaction.id}
                          className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-muted/30 p-3 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="font-semibold">
                              {formatStripeAmount(transaction.amount, transaction.currency)} ·{" "}
                              <span className="capitalize">{transaction.status}</span>
                            </p>
                            <p className="mt-0.5 text-muted-foreground">
                              {formatDateTime(transaction.verifiedAt || transaction.createdAt)}
                            </p>
                          </div>
                          <span
                            className="max-w-full truncate font-mono text-[10px] text-muted-foreground sm:max-w-[220px]"
                            title={transaction.stripeSessionId}
                          >
                            {transaction.stripeSessionId}
                          </span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="rounded-xl bg-muted/30 p-3 text-xs text-muted-foreground">
                      No verified Premium payments recorded for this vendor yet.
                    </p>
                  )}
                </div>
              )}

              {details.user.role !== "admin" && (
                <>
                  <Separator />
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs leading-relaxed text-muted-foreground">
                      {details.user.isBlocked
                        ? "This account is blocked. Unblocking restores dashboard access and ordering."
                        : "Blocking immediately prevents sign-in and blocks dashboard, ordering and vendor actions."}
                    </p>
                    <Button
                      variant="outline"
                      className={
                        details.user.isBlocked
                          ? "rounded-xl text-emerald-700 hover:text-emerald-700 dark:text-emerald-400"
                          : "rounded-xl text-destructive hover:text-destructive"
                      }
                      onClick={() =>
                        setBlockAction({
                          user: details.user,
                          type: details.user.isBlocked ? "unblock" : "block",
                        })
                      }
                    >
                      {details.user.isBlocked ? (
                        <>
                          <ShieldCheck className="size-4" /> Unblock account
                        </>
                      ) : (
                        <>
                          <Ban className="size-4" /> Block account
                        </>
                      )}
                    </Button>
                  </div>
                </>
              )}
            </div>
          ) : null}
        </DialogContent>
      </Dialog>

      {/* Confirm block / unblock */}
      <AlertDialog
        open={Boolean(blockAction)}
        onOpenChange={(open) => !open && !blockLoading && setBlockAction(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {blockAction?.type === "block"
                ? `Block ${blockAction.user.name}?`
                : `Unblock ${blockAction?.user.name}?`}
            </AlertDialogTitle>
            <AlertDialogDescription>
              {blockAction?.type === "block"
                ? `This immediately stops ${blockAction.user.email} from signing in or using PizzaHub. Existing data, orders and menu items are kept unchanged. You can unblock the account at any time.`
                : `This restores access for ${blockAction?.user.email}. They will be able to sign in and use PizzaHub according to their ${ROLE_LABELS[blockAction?.user.role || "customer"]} role again.`}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={blockLoading}>Keep as is</AlertDialogCancel>
            <AlertDialogAction
              variant={blockAction?.type === "block" ? "destructive" : "default"}
              onClick={confirmBlockAction}
              disabled={blockLoading}
            >
              {blockLoading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : blockAction?.type === "block" ? (
                <Ban className="size-4" />
              ) : (
                <ShieldCheck className="size-4" />
              )}
              {blockAction?.type === "block" ? "Block account" : "Unblock account"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
