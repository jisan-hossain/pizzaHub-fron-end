"use client";

import * as React from "react";
import { SafeImage } from "@/components/ui/safe-image";
import Link from "next/link";
import {
  Check,
  ChefHat,
  Crown,
  Eye,
  Loader2,
  Pencil,
  Pizza,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  TriangleAlert,
  X,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/dashboard-shell";
import { StatCard } from "@/components/dashboard/stat-card";
import { MenuStatusBadge } from "@/components/dashboard/status-badges";
import { useSessionContext } from "@/components/providers/session-provider";
import { EmptyState, ErrorState, StatCardsSkeleton, TableSkeleton } from "@/components/site/state-panel";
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
import { Label } from "@/components/ui/label";
import { Progress, ProgressIndicator, ProgressTrack } from "@/components/ui/progress";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { MENU_CATEGORIES } from "@/lib/constants";
import { formatCurrency, formatDate, formatDateTime } from "@/lib/format";
import type { MenuItem, MenuStats, Pagination } from "@/lib/types";

interface VendorMenuSummary {
  totalItems: number;
  pending: number;
  approved: number;
  rejected: number;
  inactive: number;
  activeItems: number;
  limitUsed: number;
  maxItems: number | null;
  isPremium: boolean;
  subscriptionPlan: string;
}

interface VendorMenuResponse {
  items: MenuItem[];
  pagination: Pagination;
  summary: VendorMenuSummary;
}

interface AdminMenuResponse {
  items: MenuItem[];
  pagination: Pagination;
  summary: MenuStats;
}

/* ---------------------------------- Vendor --------------------------------- */

function VendorMenuView() {
  const [items, setItems] = React.useState<MenuItem[]>([]);
  const [summary, setSummary] = React.useState<VendorMenuSummary | null>(null);
  const [pagination, setPagination] = React.useState<Pagination | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [searchInput, setSearchInput] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const [deleteTarget, setDeleteTarget] = React.useState<MenuItem | null>(null);
  const [deleting, setDeleting] = React.useState(false);
  const [togglingId, setTogglingId] = React.useState<string | null>(null);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadItems = React.useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", "6");
    if (status !== "all") params.set("status", status);
    if (search) params.set("search", search);
    try {
      const data = await apiFetch<VendorMenuResponse>(`/api/menu-items/vendor/mine?${params.toString()}`);
      setItems(data.items || []);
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
      void loadItems();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadItems]);

  const toggleAvailability = async (item: MenuItem, nextValue: boolean) => {
    setTogglingId(item.id);
    try {
      const data = await apiFetch<{ item: MenuItem }>(`/api/menu-items/${item.id}/availability`, {
        method: "PATCH",
        body: { isAvailable: nextValue },
      });
      setItems((current) => current.map((entry) => (entry.id === item.id ? data.item : entry)));
      toast.success(
        nextValue
          ? `${item.itemName} is now available for ordering.`
          : `${item.itemName} is marked unavailable and hidden from customers.`
      );
      await loadItems();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setTogglingId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(`/api/menu-items/${deleteTarget.id}`, { method: "DELETE" });
      toast.success(`${deleteTarget.itemName} was deleted from your menu.`);
      setDeleteTarget(null);
      await loadItems();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const isPremium = Boolean(summary?.isPremium);
  const limitUsed = summary?.limitUsed ?? 0;
  const maxItems = summary?.maxItems ?? 3;
  const remaining = isPremium ? null : Math.max(maxItems - limitUsed, 0);
  const atLimit = !isPremium && remaining === 0;

  const emptyFiltered = Boolean(search || status !== "all");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menu Management"
        description="Create dishes, keep them available and follow the admin review status. New and edited items are always reviewed before appearing publicly."
        actions={
          <>
            <Button variant="outline" className="rounded-xl" onClick={loadItems} disabled={loading}>
              <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} /> Refresh
            </Button>
            <Button className="rounded-xl shadow-lg shadow-primary/20" render={<Link href="/dashboard/menu/new" />}>
              <Plus className="size-4" /> Add menu item
            </Button>
          </>
        }
      />

      {!summary && loading ? (
        <StatCardsSkeleton count={4} />
      ) : summary ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="Active Slots Used"
              value={isPremium ? `${limitUsed} / ∞` : `${limitUsed} / ${maxItems}`}
              hint={
                isPremium
                  ? "Premium plan — unlimited pending & approved items"
                  : `${remaining} slot${remaining === 1 ? "" : "s"} remaining (pending + approved)`
              }
              icon={<ChefHat className="size-5" />}
              tone={atLimit ? "rose" : "primary"}
              delay={0}
            />
            <StatCard
              title="Approved & Available"
              value={summary.activeItems}
              hint="Visible to customers right now"
              icon={<Check className="size-5" />}
              tone="emerald"
              delay={0.05}
            />
            <StatCard
              title="Pending Review"
              value={summary.pending}
              hint="Waiting for admin approval"
              icon={<ShieldCheck className="size-5" />}
              tone="amber"
              delay={0.1}
            />
            <StatCard
              title="Total Dishes"
              value={summary.totalItems}
              hint={`${summary.rejected} rejected · ${summary.inactive} inactive`}
              icon={<Pizza className="size-5" />}
              tone="blue"
              delay={0.15}
            />
          </div>

          <Card className="overflow-hidden border-border/70 bg-card/90">
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-start gap-3">
                <span
                  className={`flex size-10 shrink-0 items-center justify-center rounded-xl ${
                    isPremium
                      ? "bg-gradient-to-br from-amber-400 to-orange-500 text-white"
                      : "bg-primary/10 text-primary"
                  }`}
                >
                  {isPremium ? <Crown className="size-5" /> : <Pizza className="size-5" />}
                </span>
                <div>
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {isPremium ? "Lifetime Premium plan" : "Free plan"}
                    {isPremium && (
                      <Badge className="border-0 bg-amber-500/15 text-amber-700 dark:text-amber-300">
                        Unlimited items
                      </Badge>
                    )}
                  </p>
                  <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                    {isPremium
                      ? "You have unlimited menu slots plus the Premium badge and featured placement."
                      : "The Free plan includes up to 3 active items (pending + approved). Rejected or inactive dishes don't use a slot."}
                  </p>
                </div>
              </div>
              <div className="flex shrink-0 flex-col items-stretch gap-2 sm:w-56">
                {!isPremium && (
                  <div className="space-y-1.5">
                    <Progress value={Math.min((limitUsed / maxItems) * 100, 100)}>
                      <ProgressTrack className="h-2">
                        <ProgressIndicator
                          className={atLimit ? "bg-destructive" : "bg-gradient-to-r from-primary to-orange-500"}
                        />
                      </ProgressTrack>
                    </Progress>
                    <p className="text-right text-[11px] text-muted-foreground">
                      {limitUsed} of {maxItems} slots used
                    </p>
                  </div>
                )}
                <Button
                  variant={isPremium ? "outline" : "default"}
                  className="rounded-xl"
                  render={<Link href="/dashboard/subscription" />}
                >
                  {isPremium ? "View subscription" : "Upgrade to Premium"}
                </Button>
              </div>
            </CardContent>
          </Card>
        </>
      ) : null}

      <Card className="border-border/70 bg-card/85">
        <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search your dishes by name, category or description..."
              className="h-10 rounded-xl pl-9"
              aria-label="Search your menu items"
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
              { value: "pending", label: "Pending review" },
              { value: "approved", label: "Approved" },
              { value: "rejected", label: "Rejected" },
              { value: "inactive", label: "Inactive" },
            ]}
            onValueChange={(value) => {
              if (typeof value === "string") {
                setStatus(value);
                setPage(1);
              }
            }}
          >
            <SelectTrigger className="h-10 w-full rounded-xl sm:w-[180px]" aria-label="Filter by review status">
              <SelectValue placeholder="All statuses" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All statuses</SelectItem>
              <SelectItem value="pending">Pending review</SelectItem>
              <SelectItem value="approved">Approved</SelectItem>
              <SelectItem value="rejected">Rejected</SelectItem>
              <SelectItem value="inactive">Inactive</SelectItem>
            </SelectContent>
          </Select>
        </CardContent>
      </Card>

      {loading ? (
        <div className="grid gap-5 lg:grid-cols-2">
          <TableSkeleton rows={3} cols={3} />
          <TableSkeleton rows={3} cols={3} />
        </div>
      ) : error ? (
        <ErrorState message={error} onRetry={loadItems} />
      ) : items.length === 0 ? (
        emptyFiltered ? (
          <EmptyState
            icon={<Search className="size-6" />}
            title="No dishes match your filters"
            description="Try another search term or clear the status filter to see all of your menu items."
            action={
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
            }
          />
        ) : (
          <EmptyState
            icon={<ChefHat className="size-6" />}
            title="Your menu is waiting for its first dish"
            description="Add a pizza, side or drink with a clear photo and description. Every new item is reviewed by an admin before it goes live."
            action={
              <Button render={<Link href="/dashboard/menu/new" />}>
                <Plus className="size-4" /> Add your first menu item
              </Button>
            }
          />
        )
      ) : (
        <div className="grid gap-5 lg:grid-cols-2">
          {items.map((item) => (
            <Card key={item.id} className="overflow-hidden border-border/70 bg-card/90">
              <CardContent className="flex flex-col gap-4 p-4 sm:flex-row">
                <div className="relative h-40 w-full shrink-0 overflow-hidden rounded-xl bg-muted sm:h-36 sm:w-36">
                  {item.image ? (
                    <SafeImage
                      src={item.image}
                      alt={item.itemName}
                      fill
                      sizes="(max-width: 640px) 100vw, 144px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-primary">
                      <Pizza className="size-9" />
                    </div>
                  )}
                  {(item.status === "approved" || item.status === "pending") && (
                    <span className="absolute left-2 top-2 rounded-full bg-background/90 px-2 py-0.5 text-[10px] font-semibold text-foreground shadow-sm backdrop-blur">
                      Uses 1 slot
                    </span>
                  )}
                </div>

                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <h3 className="line-clamp-1 font-heading text-base font-semibold">{item.itemName}</h3>
                      <p className="mt-0.5 text-xs text-muted-foreground">
                        {item.category} · {formatCurrency(item.price)}
                      </p>
                    </div>
                    <MenuStatusBadge status={item.status} />
                  </div>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
                  <p className="mt-1.5 text-[11px] text-muted-foreground">
                    Updated {formatDate(item.updatedAt || item.createdAt)} · {item.location || "No location set"}
                  </p>

                  {item.status === "pending" && (
                    <p className="mt-2 rounded-lg bg-amber-500/10 px-2.5 py-1.5 text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
                      Waiting for admin review. This item is not visible to customers yet.
                    </p>
                  )}
                  {item.status === "rejected" && (
                    <p className="mt-2 rounded-lg bg-destructive/10 px-2.5 py-1.5 text-[11px] leading-relaxed text-destructive">
                      Rejected by admin{item.rejectionReason ? `: ${item.rejectionReason}` : "."} Edit and save changes
                      to resubmit for review.
                    </p>
                  )}
                  {item.status === "approved" && !item.isAvailable && (
                    <p className="mt-2 rounded-lg bg-muted px-2.5 py-1.5 text-[11px] leading-relaxed text-muted-foreground">
                      Currently unavailable — hidden from customers until you switch availability back on.
                    </p>
                  )}

                  <div className="mt-auto flex flex-wrap items-center justify-between gap-3 border-t border-border/60 pt-3">
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={item.isAvailable}
                        disabled={togglingId === item.id}
                        onCheckedChange={(checked) => toggleAvailability(item, checked)}
                        aria-label={`Toggle availability for ${item.itemName}`}
                      />
                      <span className="text-xs font-medium text-muted-foreground">
                        {item.isAvailable ? "Available" : "Unavailable"}
                      </span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <Button variant="outline" size="sm" className="rounded-lg" render={<Link href={`/dashboard/menu/new?id=${item.id}`} />}>
                        <Pencil className="size-3.5" /> Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="rounded-lg text-destructive hover:bg-destructive/10 hover:text-destructive"
                        onClick={() => setDeleteTarget(item)}
                      >
                        <Trash2 className="size-3.5" /> Delete
                      </Button>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {pagination && pagination.totalPages > 1 && (
        <div className="flex flex-col items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/80 px-4 py-3 sm:flex-row">
          <p className="text-xs text-muted-foreground">
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} dishes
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

      <AlertDialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && !deleting && setDeleteTarget(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {deleteTarget?.itemName}?</AlertDialogTitle>
            <AlertDialogDescription>
              This permanently removes the dish from your restaurant menu. Existing orders keep their
              saved item details. This action cannot be undone.
              {deleteTarget && deleteTarget.status !== "rejected" && deleteTarget.status !== "inactive"
                ? " Deleting it also frees up a plan slot."
                : ""}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleting}>Keep dish</AlertDialogCancel>
            <AlertDialogAction variant="destructive" onClick={confirmDelete} disabled={deleting}>
              {deleting ? <Loader2 className="size-4 animate-spin" /> : <Trash2 className="size-4" />}
              Delete permanently
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

/* ---------------------------------- Admin ---------------------------------- */

type AdminAction =
  | { type: "approve" | "deactivate" | "delete"; item: MenuItem }
  | { type: "reject"; item: MenuItem; reason: string };

function AdminMenuView() {
  const [items, setItems] = React.useState<MenuItem[]>([]);
  const [summary, setSummary] = React.useState<MenuStats | null>(null);
  const [pagination, setPagination] = React.useState<Pagination | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  const [searchInput, setSearchInput] = React.useState("");
  const [search, setSearch] = React.useState("");
  const [status, setStatus] = React.useState("all");
  const [category, setCategory] = React.useState("all");
  const [page, setPage] = React.useState(1);

  const [selectedItem, setSelectedItem] = React.useState<MenuItem | null>(null);
  const [confirmAction, setConfirmAction] = React.useState<AdminAction | null>(null);
  const [rejectTarget, setRejectTarget] = React.useState<MenuItem | null>(null);
  const [rejectReason, setRejectReason] = React.useState("");
  const [submitting, setSubmitting] = React.useState(false);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      setSearch(searchInput.trim());
      setPage(1);
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchInput]);

  const loadItems = React.useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", "8");
    if (status !== "all") params.set("status", status);
    if (category !== "all") params.set("category", category);
    if (search) params.set("search", search);
    try {
      const data = await apiFetch<AdminMenuResponse>(`/api/admin/menu-items?${params.toString()}`);
      setItems(data.items || []);
      setSummary(data.summary || null);
      setPagination(data.pagination || null);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, status, category, search]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadItems();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadItems]);

  const runConfirmAction = async () => {
    if (!confirmAction) return;
    const { type, item } = confirmAction;
    setSubmitting(true);
    try {
      if (type === "delete") {
        await apiFetch(`/api/admin/menu-items/${item.id}`, { method: "DELETE" });
        toast.success(`${item.itemName} was permanently deleted.`);
      } else {
        const nextStatus = type === "approve" ? "approved" : "inactive";
        await apiFetch(`/api/admin/menu-items/${item.id}/status`, {
          method: "PATCH",
          body: { status: nextStatus },
        });
        toast.success(
          type === "approve"
            ? `${item.itemName} approved and published publicly.`
            : `${item.itemName} is now inactive and hidden from the public menu.`
        );
      }
      setConfirmAction(null);
      await loadItems();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const submitReject = async () => {
    if (!rejectTarget) return;
    setSubmitting(true);
    try {
      await apiFetch(`/api/admin/menu-items/${rejectTarget.id}/reject`, {
        method: "PATCH",
        body: { reason: rejectReason.trim() },
      });
      toast.success(`${rejectTarget.itemName} was rejected. The vendor can edit and resubmit it.`);
      setRejectTarget(null);
      setRejectReason("");
      await loadItems();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const hasFilters = Boolean(search || status !== "all" || category !== "all");
  const confirmCopy = confirmAction
    ? confirmAction.type === "approve"
      ? {
          title: `Approve "${confirmAction.item.itemName}"?`,
          description:
            "The dish will appear publicly as soon as it is marked available. If the vendor is on the Free plan, approval is blocked when their 3 active slots are already used.",
          label: "Approve & publish",
          variant: "default" as const,
        }
      : confirmAction.type === "deactivate"
        ? {
            title: `Deactivate "${confirmAction.item.itemName}"?`,
            description:
              "The dish will be marked inactive and removed from the public menu and featured sections. The vendor can edit it to resubmit, or you can approve it again later.",
            label: "Deactivate item",
            variant: "destructive" as const,
          }
        : {
            title: `Delete "${confirmAction.item.itemName}" permanently?`,
            description:
              "This removes the menu item from the marketplace and cannot be undone. Existing order records keep their saved item details.",
            label: "Delete permanently",
            variant: "destructive" as const,
          }
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Menu Moderation"
        description="Review new vendor submissions and edits, approve quality dishes and keep the public menu accurate. Edited approved items return here as pending."
        actions={
          <Button variant="outline" className="rounded-xl" onClick={loadItems} disabled={loading}>
            <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} /> Refresh
          </Button>
        }
      />

      {!summary && loading ? (
        <StatCardsSkeleton count={4} />
      ) : summary ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          <StatCard
            title="Pending Review"
            value={summary.pending}
            hint="Needs an approval decision"
            icon={<ShieldCheck className="size-5" />}
            tone="amber"
            delay={0}
          />
          <StatCard
            title="Approved Items"
            value={summary.approved}
            hint={`${summary.active} currently available & public`}
            icon={<Check className="size-5" />}
            tone="emerald"
            delay={0.05}
          />
          <StatCard
            title="Rejected Items"
            value={summary.rejected}
            hint="Vendors can edit and resubmit"
            icon={<X className="size-5" />}
            tone="rose"
            delay={0.1}
          />
          <StatCard
            title="Total Menu Items"
            value={summary.total}
            hint={`${summary.inactive} inactive across all vendors`}
            icon={<Pizza className="size-5" />}
            tone="primary"
            delay={0.15}
          />
        </div>
      ) : null}

      <Card className="border-border/70 bg-card/85">
        <CardContent className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search dishes, descriptions or locations..."
              className="h-10 rounded-xl pl-9"
              aria-label="Search menu items"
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
          <div className="flex flex-col gap-3 sm:flex-row">
            <Select
              value={status}
              items={[
                { value: "all", label: "All statuses" },
                { value: "pending", label: "Pending" },
                { value: "approved", label: "Approved" },
                { value: "rejected", label: "Rejected" },
                { value: "inactive", label: "Inactive" },
              ]}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  setStatus(value);
                  setPage(1);
                }
              }}
            >
              <SelectTrigger className="h-10 w-full rounded-xl sm:w-[170px]" aria-label="Filter by status">
                <SelectValue placeholder="All statuses" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All statuses</SelectItem>
                <SelectItem value="pending">Pending</SelectItem>
                <SelectItem value="approved">Approved</SelectItem>
                <SelectItem value="rejected">Rejected</SelectItem>
                <SelectItem value="inactive">Inactive</SelectItem>
              </SelectContent>
            </Select>
            <Select
              value={category}
              items={[
                { value: "all", label: "All categories" },
                ...MENU_CATEGORIES.map((option) => ({ value: option, label: option })),
              ]}
              onValueChange={(value) => {
                if (typeof value === "string") {
                  setCategory(value);
                  setPage(1);
                }
              }}
            >
              <SelectTrigger className="h-10 w-full rounded-xl sm:w-[210px]" aria-label="Filter by category">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All categories</SelectItem>
                {MENU_CATEGORIES.map((option) => (
                  <SelectItem key={option} value={option}>
                    {option}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardContent>
      </Card>

      {loading ? (
        <TableSkeleton rows={5} cols={4} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadItems} />
      ) : items.length === 0 ? (
        <EmptyState
          icon={<ChefHat className="size-6" />}
          title={hasFilters ? "No menu items match your filters" : "No menu items submitted yet"}
          description={
            hasFilters
              ? "Try a different status, category or search term to find the dish you're looking for."
              : "When vendors add dishes to their restaurants, they'll show up here for review and approval."
          }
          action={
            hasFilters ? (
              <Button
                variant="outline"
                onClick={() => {
                  setSearchInput("");
                  setStatus("all");
                  setCategory("all");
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
          {items.map((item) => {
            const vendorInfo = item.vendor;
            return (
              <Card key={item.id} className="overflow-hidden border-border/70 bg-card/90">
                <CardContent className="flex flex-col gap-4 p-4 lg:flex-row lg:items-center lg:p-5">
                  <div className="relative h-36 w-full shrink-0 overflow-hidden rounded-xl bg-muted sm:h-24 sm:w-32">
                    {item.image ? (
                      <SafeImage
                        src={item.image}
                        alt={item.itemName}
                        fill
                        sizes="(max-width: 1024px) 100vw, 128px"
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
                      <h3 className="font-heading text-base font-semibold">{item.itemName}</h3>
                      <MenuStatusBadge status={item.status} />
                      {!item.isAvailable && (
                        <Badge variant="outline" className="text-muted-foreground">
                          Unavailable
                        </Badge>
                      )}
                      {vendorInfo && "isPremium" in vendorInfo && vendorInfo.isPremium && (
                        <Badge className="border-0 bg-amber-500/15 text-amber-700 dark:text-amber-300">
                          <Crown className="size-3" /> Premium vendor
                        </Badge>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {item.category} · <span className="font-semibold text-foreground">{formatCurrency(item.price)}</span> ·{" "}
                      {item.location || "No location"}
                    </p>
                    <p className="line-clamp-2 text-xs leading-relaxed text-muted-foreground">{item.description}</p>
                    <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted-foreground">
                      <span>
                        Vendor:{" "}
                        <span className="font-medium text-foreground">
                          {vendorInfo?.businessName || vendorInfo?.name || "Unknown vendor"}
                        </span>
                        {vendorInfo && "email" in vendorInfo && vendorInfo.email ? ` (${vendorInfo.email})` : ""}
                      </span>
                      <span>Updated {formatDateTime(item.updatedAt || item.createdAt)}</span>
                    </div>
                    {item.status === "rejected" && item.rejectionReason && (
                      <p className="rounded-lg bg-destructive/10 px-2.5 py-1.5 text-[11px] text-destructive">
                        Rejection note: {item.rejectionReason}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-2 lg:w-44 lg:shrink-0 lg:flex-col">
                    <Button variant="outline" size="sm" className="rounded-lg" onClick={() => setSelectedItem(item)}>
                      <Eye className="size-3.5" /> View details
                    </Button>
                    {item.status !== "approved" && (
                      <Button
                        size="sm"
                        className="rounded-lg bg-emerald-600 text-white hover:bg-emerald-600/90"
                        onClick={() => setConfirmAction({ type: "approve", item })}
                      >
                        <Check className="size-3.5" /> Approve
                      </Button>
                    )}
                    {item.status === "approved" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-lg"
                        onClick={() => setConfirmAction({ type: "deactivate", item })}
                      >
                        <TriangleAlert className="size-3.5" /> Deactivate
                      </Button>
                    )}
                    {item.status !== "rejected" && (
                      <Button
                        size="sm"
                        variant="outline"
                        className="rounded-lg text-destructive hover:text-destructive"
                        onClick={() => {
                          setRejectTarget(item);
                          setRejectReason("");
                        }}
                      >
                        <X className="size-3.5" /> Reject
                      </Button>
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      className="rounded-lg text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setConfirmAction({ type: "delete", item })}
                    >
                      <Trash2 className="size-3.5" /> Delete
                    </Button>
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
            Page {pagination.page} of {pagination.totalPages} · {pagination.total} menu items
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

      {/* View details dialog */}
      <Dialog open={Boolean(selectedItem)} onOpenChange={(open) => !open && setSelectedItem(null)}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
          {selectedItem && (
            <>
              <DialogHeader>
                <DialogTitle className="flex flex-wrap items-center gap-2 pr-6 text-lg">
                  {selectedItem.itemName} <MenuStatusBadge status={selectedItem.status} />
                </DialogTitle>
                <DialogDescription>
                  {selectedItem.category} · {formatCurrency(selectedItem.price)}
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="relative aspect-[16/9] w-full overflow-hidden rounded-xl bg-muted">
                  {selectedItem.image ? (
                    <SafeImage
                      src={selectedItem.image}
                      alt={selectedItem.itemName}
                      fill
                      sizes="640px"
                      className="object-cover"
                    />
                  ) : (
                    <div className="flex size-full items-center justify-center text-primary">
                      <Pizza className="size-12" />
                    </div>
                  )}
                </div>
                <p className="text-sm leading-relaxed text-muted-foreground">{selectedItem.description}</p>
                <div className="grid gap-3 text-sm sm:grid-cols-2">
                  <div className="rounded-xl bg-muted/30 p-3">
                    <p className="text-xs text-muted-foreground">Vendor</p>
                    <p className="mt-0.5 font-medium">
                      {selectedItem.vendor?.businessName || selectedItem.vendor?.name || "Unknown"}
                    </p>
                    {selectedItem.vendor && "email" in selectedItem.vendor && (
                      <p className="break-all text-xs text-muted-foreground">{selectedItem.vendor.email}</p>
                    )}
                  </div>
                  <div className="rounded-xl bg-muted/30 p-3">
                    <p className="text-xs text-muted-foreground">Availability</p>
                    <p className="mt-0.5 font-medium">{selectedItem.isAvailable ? "Available" : "Unavailable"}</p>
                    <p className="text-xs text-muted-foreground">{selectedItem.location || "No location"}</p>
                  </div>
                  <div className="rounded-xl bg-muted/30 p-3">
                    <p className="text-xs text-muted-foreground">Created</p>
                    <p className="mt-0.5 font-medium">{formatDateTime(selectedItem.createdAt)}</p>
                  </div>
                  <div className="rounded-xl bg-muted/30 p-3">
                    <p className="text-xs text-muted-foreground">Last updated</p>
                    <p className="mt-0.5 font-medium">{formatDateTime(selectedItem.updatedAt)}</p>
                  </div>
                </div>
                {selectedItem.rejectionReason && (
                  <div className="rounded-xl border border-destructive/25 bg-destructive/5 p-3 text-sm text-destructive">
                    Rejection note: {selectedItem.rejectionReason}
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* Confirm approve / deactivate / delete */}
      <AlertDialog open={Boolean(confirmAction)} onOpenChange={(open) => !open && !submitting && setConfirmAction(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{confirmCopy?.title}</AlertDialogTitle>
            <AlertDialogDescription>{confirmCopy?.description}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={submitting}>Cancel</AlertDialogCancel>
            <AlertDialogAction variant={confirmCopy?.variant || "default"} onClick={runConfirmAction} disabled={submitting}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : null}
              {confirmCopy?.label}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Reject with reason dialog */}
      <Dialog
        open={Boolean(rejectTarget)}
        onOpenChange={(open) => {
          if (!open && !submitting) {
            setRejectTarget(null);
            setRejectReason("");
          }
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject &ldquo;{rejectTarget?.itemName}&rdquo;?</DialogTitle>
            <DialogDescription>
              The item stays hidden from customers and the vendor will see your note so they can fix it
              and resubmit.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label htmlFor="rejection-reason">Reason for rejection (optional)</Label>
            <Textarea
              id="rejection-reason"
              rows={3}
              maxLength={500}
              value={rejectReason}
              onChange={(event) => setRejectReason(event.target.value)}
              placeholder="e.g. Photo is unclear, price looks incorrect, description needs more detail..."
              className="resize-none rounded-lg"
            />
            <p className="text-right text-[11px] text-muted-foreground">{rejectReason.length}/500</p>
          </div>
          <div className="flex justify-end gap-2">
            <Button
              variant="outline"
              className="rounded-lg"
              disabled={submitting}
              onClick={() => {
                setRejectTarget(null);
                setRejectReason("");
              }}
            >
              Cancel
            </Button>
            <Button variant="destructive" className="rounded-lg" onClick={submitReject} disabled={submitting}>
              {submitting ? <Loader2 className="size-4 animate-spin" /> : <X className="size-4" />}
              Reject item
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function DashboardMenuPage() {
  const { user } = useSessionContext();
  if (!user) return null;
  if (user.role === "admin") return <AdminMenuView />;
  if (user.role === "vendor") return <VendorMenuView />;
  return null;
}
