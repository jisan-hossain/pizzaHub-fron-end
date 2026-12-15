"use client";

import * as React from "react";
import { SafeImage } from "@/components/ui/safe-image";
import Link from "next/link";
import {
  Ban,
  CalendarDays,
  Check,
  Clock,
  Eye,
  Loader2,
  MapPin,
  MessageSquareText,
  PackageCheck,
  Pizza,
  RefreshCw,
  Search,
  ShoppingBag,
  UserRound,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/dashboard-shell";
import { StatCard } from "@/components/dashboard/stat-card";
import { OrderStatusBadge } from "@/components/dashboard/status-badges";
import { useSessionContext } from "@/components/providers/session-provider";
import { OrderStatusTimeline } from "@/components/site/order-status-timeline";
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
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import type { Order, OrderStats, Pagination, Role } from "@/lib/types";

type ActionType = "cancel" | "accept" | "reject";

interface OrdersResponse {
  orders: Order[];
  pagination: Pagination;
  stats: OrderStats;
}

function endpointForRole(role: Role) {
  if (role === "vendor") return "/api/orders/vendor";
  if (role === "admin") return "/api/orders/admin";
  return "/api/orders/my";
}

export default function OrdersPage() {
  const { user } = useSessionContext();
  const role = user?.role;

  const [orders, setOrders] = React.useState<Order[]>([]);
  const [stats, setStats] = React.useState<OrderStats | null>(null);
  const [pagination, setPagination] = React.useState<Pagination | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [searchInput, setSearchInput] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const [selectedOrder, setSelectedOrder] = React.useState<Order | null>(null);
  const [actionOrder, setActionOrder] = React.useState<{ order: Order; type: ActionType } | null>(null);
  const [actionLoading, setActionLoading] = React.useState(false);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadOrders = React.useCallback(async () => {
    if (!role) return;
    await Promise.resolve();
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", "8");
    if (status !== "all") params.set("status", status);
    if (search) params.set("search", search);
    try {
      const data = await apiFetch<OrdersResponse>(`${endpointForRole(role)}?${params.toString()}`);
      setOrders(data.orders || []);
      setStats(data.stats || null);
      setPagination(data.pagination || null);
      setSelectedOrder((current) => {
        if (!current) return null;
        return (data.orders || []).find((order) => order.id === current.id) || current;
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [role, page, status, search]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadOrders();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadOrders]);

  const confirmAction = async () => {
    if (!actionOrder) return;
    const { order, type } = actionOrder;
    setActionLoading(true);
    try {
      const path =
        type === "cancel"
          ? `/api/orders/my/${order.id}/cancel`
          : `/api/orders/vendor/${order.id}/${type}`;
      const data = await apiFetch<{ order: Order }>(path, { method: "PATCH", body: {} });
      toast.success(
        type === "cancel"
          ? "Order cancelled successfully."
          : type === "accept"
            ? "Order accepted! The customer can see the update now."
            : "Order rejected."
      );
      setActionOrder(null);
      setSelectedOrder((current) => (current?.id === data.order.id ? data.order : current));
      await loadOrders();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setActionLoading(false);
    }
  };

  const pageTitle =
    role === "vendor" ? "Incoming Orders" : role === "admin" ? "All Orders" : "My Orders";
  const pageDescription =
    role === "vendor"
      ? "Review order requests for your menu items. Accept or reject pending orders — once a decision is made it can't be changed."
      : role === "admin"
        ? "Monitor every food order placed across PizzaHub. Orders are paid directly to restaurants — no Stripe payment is involved."
        : "Follow every order you've placed, see kitchen updates and cancel pending requests before they're accepted.";

  const canAct = (order: Order) =>
    order.status === "pending" &&
    ((role === "customer" && order.customerId === user?.id) ||
      (role === "vendor" && order.vendorId === user?.id));

  const confirmCopy =
    actionOrder?.type === "cancel"
      ? {
          title: "Cancel this order?",
          description: `This will cancel your pending order for ${actionOrder.order.itemName}. You can place a new order later if the dish is still available.`,
          label: "Yes, cancel order",
          variant: "destructive" as const,
        }
      : actionOrder?.type === "accept"
        ? {
            title: "Accept this order?",
            description: `Accept the order from ${actionOrder.order.customer?.name || "the customer"} for ${actionOrder.order.itemName}. This confirms you'll prepare and deliver it.`,
            label: "Accept order",
            variant: "default" as const,
          }
        : {
            title: "Reject this order?",
            description: `Reject the order for ${actionOrder?.order.itemName || "this item"}. The customer will see that the kitchen declined it.`,
            label: "Reject order",
            variant: "destructive" as const,
          };

  return (
    <div className="space-y-6">
      <PageHeader
        title={pageTitle}
        description={pageDescription}
        actions={
          <Button variant="outline" className="rounded-xl" onClick={loadOrders} disabled={loading}>
            <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} /> Refresh
          </Button>
        }
      />

      {loading && !stats ? (
        <StatCardsSkeleton count={4} />
      ) : stats ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Total Orders"
            value={stats.total}
            hint={role === "admin" ? "All marketplace food orders" : "All time"}
            icon={<ShoppingBag className="size-5" />}
            tone="primary"
            delay={0}
          />
          <StatCard
            title="Pending"
            value={stats.pending}
            hint="Awaiting kitchen response"
            icon={<Clock className="size-5" />}
            tone="amber"
            delay={0.05}
          />
          <StatCard
            title="Accepted"
            value={stats.accepted}
            hint="Confirmed by restaurants"
            icon={<Check className="size-5" />}
            tone="emerald"
            delay={0.1}
          />
          <StatCard
            title="Total Order Value"
            value={formatCurrency(stats.totalValue)}
            hint={`${stats.rejected} rejected · ${stats.cancelled} cancelled`}
            icon={<Pizza className="size-5" />}
            tone="blue"
            delay={0.15}
          />
        </div>
      ) : null}

      {/* Filters */}
      <Card className="border-border/70 bg-card/85">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder={
                role === "vendor"
                  ? "Search by dish, address or customer..."
                  : role === "admin"
                    ? "Search by dish, customer, vendor or address..."
                    : "Search by dish, restaurant or address..."
              }
              className="h-10 rounded-xl pl-9"
              aria-label="Search orders"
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
              { value: "pending", label: "Pending" },
              { value: "accepted", label: "Accepted" },
              { value: "rejected", label: "Rejected" },
              { value: "cancelled", label: "Cancelled" },
            ]}
            onValueChange={(value) => {
              if (typeof value === "string") {
                setStatus(value);
                setPage(1);
              }
            }}
          >
            <SelectTrigger className="h-10 w-full rounded-xl sm:w-[180px]" aria-label="Filter by status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">Pending</SelectItem>
              <SelectItem value="accepted">Accepted</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="cancelled">Cancelled</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <div className="space-y-3">
          {Array.from({ length: 4 }).map((_, index) => (
            <Card key={index} className="border-border/70">
              <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
                <Skeleton className="h-20 w-full rounded-xl sm:w-28" />
                <div className="flex-1 space-y-2">
                  <Skeleton className="h-5 w-1/3" />
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-4 w-1/2" />
                </div>
                <Skeleton className="h-9 w-28 rounded-lg" />
              </CardContent>
            </Card>
          ))}
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadOrders} />
      ) : orders.length === 0 ? (
        <EmptyState
          icon={<ShoppingBag className="size-6" />}
          title={
            search || status !== "all"
              ? "No orders match your filters"
              : role === "vendor"
                ? "No orders yet"
                : role === "admin"
                  ? "No orders have been placed yet"
                  : "You haven't placed any orders yet"
          }
          description={
            search || status !== "all"
              ? "Try changing the status filter or clearing your search."
              : role === "vendor"
                ? "When customers order from your menu, their requests will appear here for you to accept or reject."
                : role === "admin"
                  ? "Once customers start ordering from approved menu items, all activity will show up here."
                  : "Explore the menu, find a pizza you love and place your first order — it only takes a moment."
          }
          action={
            (search || status !== "all") ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchInput("");
                  setStatus("all");
                  setPage(1);
                }}
              >
                Clear filters
              </Button>
            ) : role === "customer" ? (
              <Button render={<Link href="/menu" />}>Browse the menu</Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          {orders.map((order) => (
            <Card key={order.id} className="card-lift overflow-hidden border-border/70 bg-card/90">
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row sm:items-center sm:p-5">
                <div className="relative h-24 w-full shrink-0 overflow-hidden rounded-xl bg-muted sm:h-20 sm:w-28">
                  {order.itemImage ? (
                    <SafeImage
                      src={order.itemImage}
                      alt={order.itemName}
                      fill
                      sizes="(max-width: 640px) 100vw, 112px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-primary">
                      <Pizza className="size-7" />
                    </div>
                  )}
                </div>

                <div className="min-w-0 flex-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-heading text-base font-semibold">{order.itemName}</h3>
                    <OrderStatusBadge status={order.status} />
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
                    <span className="font-semibold text-foreground">{formatCurrency(order.totalPrice)}</span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="size-3.5 text-primary" /> Delivery {formatDate(order.deliveryDate)}
                    </span>
                    {role !== "vendor" && order.vendor && (
                      <span className="inline-flex items-center gap-1">
                        <Pizza className="size-3.5 text-primary" /> {order.vendor.businessName || order.vendor.name}
                      </span>
                    )}
                    {role === "vendor" && order.customer && (
                      <span className="inline-flex items-center gap-1">
                        <UserRound className="size-3.5 text-primary" /> {order.customer.name}
                      </span>
                    )}
                    {role === "admin" && order.vendor && (
                      <span>Vendor: {order.vendor.businessName || order.vendor.name}</span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Clock className="size-3.5 text-primary" /> {formatDateTime(order.createdAt)}
                    </span>
                  </div>
                  <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                    <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" />
                    <span className="line-clamp-1">{order.deliveryAddress}</span>
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <Button variant="outline" size="sm" className="rounded-lg" onClick={() => setSelectedOrder(order)}>
                    <Eye className="size-3.5" /> Details
                  </Button>
                  {canAct(order) && (
                    <>
                      {role === "vendor" && (
                        <Button
                          size="sm"
                          className="rounded-lg bg-emerald-600 text-white hover:bg-emerald-600/90"
                          onClick={() => setActionOrder({ order, type: "accept" })}
                        >
                          <Check className="size-3.5" /> Accept
                        </Button>
                      )}
                      {role === "vendor" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-lg text-destructive hover:text-destructive"
                          onClick={() => setActionOrder({ order, type: "reject" })}
                        >
                          <X className="size-3.5" /> Reject
                        </Button>
                      )}
                      {role === "customer" && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="rounded-lg text-destructive hover:text-destructive"
                          onClick={() => setActionOrder({ order, type: "cancel" })}
                        >
                          <Ban className="size-3.5" /> Cancel
                        </Button>
                      )}
                    </>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/80 px-4 py-3 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} total orders
          </p>
          <div className="flex gap-2">
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasPrevPage}
              onClick={() => setPage((current) => Math.max(current - 1, 1))}
            >
              Previous
            </Button>
            <Button
              variant="outline"
              size="sm"
              disabled={!pagination.hasNextPage}
              onClick={() => setPage((current) => current + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Details dialog */}
      <Dialog open={Boolean(selectedOrder)} onOpenChange={(open) => !open && setSelectedOrder(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {selectedOrder && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2 pr-6 text-lg">
                  {selectedOrder.itemName}
                  <OrderStatusBadge status={selectedOrder.status} />
                </DialogTitle>
                <DialogDescription>
                  Order placed {formatDateTime(selectedOrder.createdAt)}
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-5">
                <div className="flex gap-4 rounded-xl border border-border/70 bg-muted/25 p-3">
                  <div className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-muted">
                    {selectedOrder.itemImage ? (
                      <SafeImage
                        src={selectedOrder.itemImage}
                        alt={selectedOrder.itemName}
                        fill
                        sizes="80px"
                        className="object-cover"
                      />
                    ) : (
                      <div className="flex size-full items-center justify-center text-primary">
                        <Pizza className="size-7" />
                      </div>
                    )}
                  </div>
                  <div className="min-w-0 space-y-1 text-sm">
                    <p className="font-semibold">{selectedOrder.itemName}</p>
                    <p className="text-xs text-muted-foreground">
                      {selectedOrder.vendor?.businessName || selectedOrder.vendor?.name || "PizzaHub Kitchen"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      Quantity {selectedOrder.quantity} · Price lock {formatCurrency(selectedOrder.priceSnapshot)}
                    </p>
                    <p className="font-heading text-lg font-bold text-primary">
                      {formatCurrency(selectedOrder.totalPrice)}
                    </p>
                  </div>
                </div>

                <div>
                  <h3 className="mb-2.5 flex items-center gap-2 text-sm font-semibold">
                    <PackageCheck className="size-4 text-primary" /> Order progress
                  </h3>
                  <OrderStatusTimeline
                    status={selectedOrder.status}
                    createdAt={selectedOrder.createdAt}
                    updatedAt={selectedOrder.updatedAt}
                  />
                </div>

                <Separator />

                <div className="grid gap-4 text-sm sm:grid-cols-2">
                  <div className="space-y-1 rounded-xl bg-muted/25 p-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <MapPin className="size-3.5 text-primary" /> Delivery address
                    </p>
                    <p className="leading-relaxed">{selectedOrder.deliveryAddress}</p>
                    <p className="pt-1 text-xs text-muted-foreground">
                      Requested date: <span className="font-medium text-foreground">{formatDate(selectedOrder.deliveryDate)}</span>
                    </p>
                  </div>
                  <div className="space-y-1 rounded-xl bg-muted/25 p-3">
                    <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      <MessageSquareText className="size-3.5 text-primary" /> Note to kitchen
                    </p>
                    <p className="leading-relaxed text-muted-foreground">
                      {selectedOrder.message || "No special instructions provided."}
                    </p>
                  </div>
                  {selectedOrder.customer && role !== "customer" && (
                    <div className="space-y-1 rounded-xl bg-muted/25 p-3 sm:col-span-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Customer</p>
                      <p className="font-medium">{selectedOrder.customer.name}</p>
                      <p className="text-xs text-muted-foreground">{selectedOrder.customer.email}</p>
                    </div>
                  )}
                </div>

                {canAct(selectedOrder) && (
                  <div className="flex flex-wrap justify-end gap-2 border-t border-border/70 pt-4">
                    {role === "vendor" ? (
                      <>
                        <Button
                          variant="outline"
                          className="text-destructive hover:text-destructive"
                          onClick={() => {
                            const order = selectedOrder;
                            setSelectedOrder(null);
                            setActionOrder({ order, type: "reject" });
                          }}
                        >
                          <X className="size-4" /> Reject order
                        </Button>
                        <Button
                          className="bg-emerald-600 text-white hover:bg-emerald-600/90"
                          onClick={() => {
                            const order = selectedOrder;
                            setSelectedOrder(null);
                            setActionOrder({ order, type: "accept" });
                          }}
                        >
                          <Check className="size-4" /> Accept order
                        </Button>
                      </>
                    ) : (
                      <Button
                        variant="outline"
                        className="text-destructive hover:text-destructive"
                        onClick={() => {
                          const order = selectedOrder;
                          setSelectedOrder(null);
                          setActionOrder({ order, type: "cancel" });
                        }}
                      >
                        <Ban className="size-4" /> Cancel order
                      </Button>
                    )}
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm action dialog */}
      <AlertDialog open={Boolean(actionOrder)} onOpenChange={(open) => !open && !actionLoading && setActionOrder(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmCopy.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirmCopy.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={actionLoading}>Keep as is</AlertDialogCancel>
            <AlertDialogAction variant={confirmCopy.variant} onClick={confirmAction} disabled={actionLoading}>
              {actionLoading ? <Loader2 className="size-4 animate-spin" /> : null}
              {confirmCopy.label}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
