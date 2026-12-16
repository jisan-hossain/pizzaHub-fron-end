"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Filter, Pizza, Search, SlidersHorizontal, X } from "lucide-react";

import { MenuItemCard } from "@/components/site/menu-item-card";
import { EmptyState, ErrorState, MenuGridSkeleton } from "@/components/site/state-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { apiFetch, getErrorMessage } from "@/lib/api";
import { MENU_CATEGORIES } from "@/lib/constants";
import type { MenuItem, Pagination } from "@/lib/types";
import { cn } from "@/lib/utils";

interface MenuResponse {
  items: MenuItem[];
  pagination: Pagination;
}

const SORT_OPTIONS = [
  { value: "newest", label: "Newest first" },
  { value: "price_asc", label: "Price: low to high" },
  { value: "price_desc", label: "Price: high to low" },
];

function MenuBrowse() {
  const router = useRouter();
  const searchParams = useSearchParams();

  // URL query params are the single source of truth for committed filters so
  // category links, navbar resets and browser back/forward stay in sync.
  const search = (searchParams.get("search") || "").trim();
  const rawCategory = searchParams.get("category") || "";
  const category = MENU_CATEGORIES.includes(rawCategory as (typeof MENU_CATEGORIES)[number])
    ? rawCategory
    : "";
  const location = searchParams.get("location") || "";
  const minPrice = searchParams.get("minPrice") || "";
  const maxPrice = searchParams.get("maxPrice") || "";
  const rawSort = searchParams.get("sort") || "newest";
  const sort = SORT_OPTIONS.some((option) => option.value === rawSort) ? rawSort : "newest";
  const rawPage = Number.parseInt(searchParams.get("page") || "1", 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  const updateQuery = React.useCallback(
    (changes: Record<string, string | number | null>) => {
      const next = new URLSearchParams(searchParams.toString());
      for (const [key, value] of Object.entries(changes)) {
        if (value === null || value === undefined || value === "") next.delete(key);
        else next.set(key, String(value));
      }
      const query = next.toString();
      router.replace(query ? `/menu?${query}` : "/menu", { scroll: false });
    },
    [router, searchParams]
  );

  const [searchInput, setSearchInput] = React.useState(search);
  const [prevUrlSearch, setPrevUrlSearch] = React.useState(search);
  const [pendingSearch, setPendingSearch] = React.useState<string | null>(null);
  const [showFilters, setShowFilters] = React.useState(false);

  const [items, setItems] = React.useState<MenuItem[]>([]);
  const [pagination, setPagination] = React.useState<Pagination | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);

  // Adopt external search URL changes (navbar reset, back/forward) in the
  // input without clobbering text typed while our own search update lands.
  if (search !== prevUrlSearch) {
    setPrevUrlSearch(search);
    if (pendingSearch !== null && search === pendingSearch) {
      setPendingSearch(null);
    } else {
      setPendingSearch(null);
      setSearchInput(search);
    }
  }

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      const next = searchInput.trim();
      if (next === search) return;
      setPendingSearch(next);
      updateQuery({ search: next || null, page: null });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [searchInput, search, updateQuery]);

  const loadItems = React.useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    const params = new URLSearchParams();
    params.set("page", String(page));
    params.set("limit", "9");
    if (search) params.set("search", search);
    if (category) params.set("category", category);
    if (location.trim()) params.set("location", location.trim());
    if (minPrice.trim()) params.set("minPrice", minPrice.trim());
    if (maxPrice.trim()) params.set("maxPrice", maxPrice.trim());
    if (sort) params.set("sort", sort);
    try {
      const data = await apiFetch<MenuResponse>(`/api/menu-items?${params.toString()}`);
      setItems(data.items || []);
      setPagination(data.pagination);
    } catch (err) {
      setError(getErrorMessage(err));
      setItems([]);
    } finally {
      setLoading(false);
    }
  }, [page, search, category, location, minPrice, maxPrice, sort]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadItems();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadItems]);

  const hasActiveFilters = Boolean(search || category || location.trim() || minPrice.trim() || maxPrice.trim());
  const activeFilterCount = [search, category, location.trim(), minPrice.trim(), maxPrice.trim()].filter(Boolean).length;

  const clearFilters = () => {
    setSearchInput("");
    setPendingSearch(search === "" ? null : "");
    updateQuery({
      search: null,
      category: null,
      location: null,
      minPrice: null,
      maxPrice: null,
      sort: null,
      page: null,
    });
  };

  return (
    <div className="container-page py-10 sm:py-14">
      <div className="max-w-2xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-primary">Explore local kitchens</p>
        <h1 className="mt-2 font-heading text-3xl font-bold sm:text-4xl lg:text-5xl">Find your next favorite slice</h1>
        <p className="mt-3 text-sm leading-relaxed text-muted-foreground sm:text-base">
          Search by dish name or toppings, filter by category, location and price, and order straight
          from the kitchen.
        </p>
      </div>

      {/* Search + quick category chips */}
      <div className="mt-8 space-y-4">
        <div className="flex flex-col gap-3 lg:flex-row">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={searchInput}
              onChange={(event) => setSearchInput(event.target.value)}
              placeholder="Search pizza, toppings or description..."
              aria-label="Search menu items"
              className="h-11 rounded-xl border-border/80 bg-card pl-10 shadow-sm"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => setSearchInput("")}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                <X className="size-4" />
              </button>
            )}
          </div>
          <div className="flex gap-2">
            <Select
              value={sort}
              items={SORT_OPTIONS.map((option) => ({ value: option.value, label: option.label }))}
              onValueChange={(value) => {
                if (typeof value === "string" && value) {
                  updateQuery({ sort: value === "newest" ? null : value, page: null });
                }
              }}
            >
              <SelectTrigger className="h-11 min-w-[170px] rounded-xl border-border/80 bg-card shadow-sm">
                <SlidersHorizontal className="size-4 text-muted-foreground" />
                <SelectValue placeholder="Sort by" />
              </SelectTrigger>
              <SelectContent>
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              variant="outline"
              className="h-11 rounded-xl lg:hidden"
              onClick={() => setShowFilters((open) => !open)}
            >
              <Filter className="size-4" />
              Filters
              {activeFilterCount > 0 && (
                <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[10px] font-bold text-primary-foreground">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => updateQuery({ category: null, page: null })}
            className={cn(
              "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
              category === ""
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border/80 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
            )}
          >
            All pizzas & more
          </button>
          {MENU_CATEGORIES.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => updateQuery({ category: option, page: null })}
              className={cn(
                "rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors",
                category === option
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-border/80 bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
              )}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-[280px_1fr]">
        {/* Filters panel */}
        <aside className={cn("space-y-4", showFilters ? "block" : "hidden lg:block")}>
          <Card className="border-border/70 bg-card/85 lg:sticky lg:top-24">
            <CardContent className="space-y-5 p-5">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 font-heading text-base font-semibold">
                  <Filter className="size-4 text-primary" /> Refine results
                </h2>
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="text-xs font-semibold text-primary hover:underline"
                  >
                    Clear all
                  </button>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="filter-category">Category</Label>
                <Select
                  value={category || null}
                  items={MENU_CATEGORIES.map((option) => ({ value: option, label: option }))}
                  onValueChange={(value) => {
                    updateQuery({
                      category: typeof value === "string" && value ? value : null,
                      page: null,
                    });
                  }}
                >
                  <SelectTrigger id="filter-category" className="w-full rounded-lg">
                    <SelectValue placeholder="All categories" />
                  </SelectTrigger>
                  <SelectContent>
                    {MENU_CATEGORIES.map((option) => (
                      <SelectItem key={option} value={option}>
                        {option}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label htmlFor="filter-location">Location</Label>
                <Input
                  id="filter-location"
                  value={location}
                  onChange={(event) => {
                    updateQuery({ location: event.target.value || null, page: null });
                  }}
                  placeholder="City, area or neighborhood"
                  className="rounded-lg"
                />
              </div>

              <div className="space-y-2">
                <Label>Price range</Label>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <Label htmlFor="filter-min" className="text-xs font-normal text-muted-foreground">
                      Min ($)
                    </Label>
                    <Input
                      id="filter-min"
                      type="number"
                      min={0}
                      step="0.5"
                      inputMode="decimal"
                      value={minPrice}
                      onChange={(event) => {
                        updateQuery({ minPrice: event.target.value || null, page: null });
                      }}
                      placeholder="0"
                      className="rounded-lg"
                    />
                  </div>
                  <div className="space-y-1">
                    <Label htmlFor="filter-max" className="text-xs font-normal text-muted-foreground">
                      Max ($)
                    </Label>
                    <Input
                      id="filter-max"
                      type="number"
                      min={0}
                      step="0.5"
                      inputMode="decimal"
                      value={maxPrice}
                      onChange={(event) => {
                        updateQuery({ maxPrice: event.target.value || null, page: null });
                      }}
                      placeholder="50"
                      className="rounded-lg"
                    />
                  </div>
                </div>
              </div>

              <div className="rounded-xl bg-muted/50 p-3 text-xs leading-relaxed text-muted-foreground">
                Only approved and currently available dishes from our partner kitchens are shown here.
              </div>
            </CardContent>
          </Card>
        </aside>

        {/* Results */}
        <div className="min-w-0">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground">
              {loading ? (
                "Loading delicious options..."
              ) : (
                <>
                  Showing{" "}
                  <span className="font-semibold text-foreground">{items.length}</span> of{" "}
                  <span className="font-semibold text-foreground">{pagination?.total ?? 0}</span>{" "}
                  {pagination?.total === 1 ? "dish" : "dishes"}
                </>
              )}
            </p>
            {category && (
              <button
                type="button"
                onClick={() => updateQuery({ category: null, page: null })}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary"
              >
                {category} <X className="size-3" />
              </button>
            )}
          </div>

          {loading ? (
            <MenuGridSkeleton count={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={loadItems} />
          ) : items.length === 0 ? (
            <EmptyState
              icon={<Pizza className="size-6" />}
              title="No matching dishes found"
              description="Try a different search term, clear a filter or explore all categories to see what local kitchens are baking."
              action={
                hasActiveFilters ? (
                  <Button variant="outline" onClick={clearFilters}>
                    Clear filters
                  </Button>
                ) : (
                  <Button render={<Link href="/" />}>Back to home</Button>
                )
              }
            />
          ) : (
            <>
              <div className="grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((menuItem) => (
                  <MenuItemCard key={menuItem.id} item={menuItem} className="h-full" />
                ))}
              </div>

              {pagination && pagination.totalPages > 1 && (
                <div className="mt-10 flex flex-col items-center justify-between gap-3 rounded-2xl border border-border/70 bg-card/80 px-4 py-3 sm:flex-row">
                  <p className="text-xs text-muted-foreground">
                    Page {pagination.page} of {pagination.totalPages}
                  </p>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!pagination.hasPrevPage}
                      onClick={() => updateQuery({ page: page > 2 ? page - 1 : null })}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={!pagination.hasNextPage}
                      onClick={() => updateQuery({ page: page + 1 })}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function MenuPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page py-14">
          <MenuGridSkeleton count={6} />
        </div>
      }
    >
      <MenuBrowse />
    </Suspense>
  );
}
