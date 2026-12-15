"use client";

import * as React from "react";
import { Suspense } from "react";
import { SafeImage } from "@/components/ui/safe-image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  ChefHat,
  Crown,
  ImagePlus,
  Info,
  Loader2,
  Pizza,
  Save,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/dashboard-shell";
import { MenuStatusBadge } from "@/components/dashboard/status-badges";
import { ErrorState } from "@/components/site/state-panel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, getErrorMessage, uploadImage } from "@/lib/api";
import { MENU_CATEGORIES } from "@/lib/constants";
import type { MenuItem, Pagination, Plan } from "@/lib/types";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
const MAX_BYTES = 5 * 1024 * 1024;

interface VendorMenuResponse {
  items: MenuItem[];
  pagination: Pagination;
  summary: {
    totalItems: number;
    pending: number;
    approved: number;
    rejected: number;
    inactive: number;
    activeItems: number;
    limitUsed: number;
    maxItems: number | null;
    isPremium: boolean;
    subscriptionPlan: Plan;
  };
}

function MenuItemForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const editId = searchParams.get("id");
  const isEdit = Boolean(editId);

  const [itemName, setItemName] = React.useState("");
  const [category, setCategory] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [price, setPrice] = React.useState("");
  const [location, setLocation] = React.useState("");
  const [images, setImages] = React.useState<string[]>([]);
  const [uploading, setUploading] = React.useState(false);
  const [uploadCount, setUploadCount] = React.useState(0);

  const [existingItem, setExistingItem] = React.useState<MenuItem | null>(null);
  const [summary, setSummary] = React.useState<VendorMenuResponse["summary"] | null>(null);
  const [initialLoading, setInitialLoading] = React.useState(true);
  const [loadError, setLoadError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const loadForm = React.useCallback(async () => {
    await Promise.resolve();
    setInitialLoading(true);
    setLoadError(null);
    try {
      const summaryPromise = apiFetch<VendorMenuResponse>("/api/menu-items/vendor/mine?limit=1");
      if (editId) {
        const [summaryData, itemData] = await Promise.all([
          summaryPromise,
          apiFetch<{ item: MenuItem }>(`/api/menu-items/vendor/${editId}`),
        ]);
        setSummary(summaryData.summary);
        const item = itemData.item;
        setExistingItem(item);
        setItemName(item.itemName);
        setCategory(item.category);
        setDescription(item.description);
        setPrice(String(item.price));
        setLocation(item.location || "");
        setImages(item.images?.length ? item.images : item.image ? [item.image] : []);
      } else {
        const summaryData = await summaryPromise;
        setSummary(summaryData.summary);
      }
    } catch (err) {
      setLoadError(getErrorMessage(err));
    } finally {
      setInitialLoading(false);
    }
  }, [editId]);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadForm();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadForm]);

  const handleFiles = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (!files.length) return;

    const remainingSlots = 6 - images.length;
    if (remainingSlots <= 0) {
      toast.error("You can upload up to 6 images per menu item.");
      return;
    }
    const selected = files.slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      toast.info(`Only ${remainingSlots} more image${remainingSlots === 1 ? "" : "s"} can be added.`);
    }

    const validFiles: File[] = [];
    for (const file of selected) {
      if (!ALLOWED_TYPES.includes(file.type)) {
        toast.error(`${file.name}: only JPG, PNG, WEBP or GIF images are allowed.`);
        continue;
      }
      if (file.size > MAX_BYTES) {
        toast.error(`${file.name}: image is larger than 5MB.`);
        continue;
      }
      validFiles.push(file);
    }
    if (!validFiles.length) return;

    setUploading(true);
    setUploadCount(validFiles.length);
    const uploadedUrls: string[] = [];
    for (const file of validFiles) {
      try {
        const uploaded = await uploadImage(file);
        uploadedUrls.push(uploaded.displayUrl || uploaded.url);
      } catch (err) {
        toast.error(`${file.name}: ${getErrorMessage(err)}`);
      }
    }
    if (uploadedUrls.length) {
      setImages((current) => [...current, ...uploadedUrls].slice(0, 6));
      toast.success(
        uploadedUrls.length === 1
          ? "Image uploaded successfully."
          : `${uploadedUrls.length} images uploaded successfully.`
      );
    }
    setUploading(false);
    setUploadCount(0);
  };

  const removeImage = (index: number) => {
    setImages((current) => current.filter((_, currentIndex) => currentIndex !== index));
  };

  const validate = () => {
    if (itemName.trim().length < 2 || itemName.trim().length > 120) {
      return "Item name must be between 2 and 120 characters.";
    }
    if (!category) return "Please choose a category.";
    if (description.trim().length < 3) return "Please add a short description (at least 3 characters).";
    const numericPrice = Number(price);
    if (!price.trim() || !Number.isFinite(numericPrice) || numericPrice <= 0) {
      return "Price must be a positive number.";
    }
    if (location.trim().length < 2 || location.trim().length > 150) {
      return "Location must be between 2 and 150 characters.";
    }
    if (images.length === 0) return "Please upload at least one dish photo.";
    if (uploading) return "Please wait for image uploads to finish.";
    return null;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        itemName: itemName.trim(),
        category,
        description: description.trim(),
        price: Number(price),
        location: location.trim(),
        images,
      };
      const data = await apiFetch<{ item: MenuItem }>(
        isEdit ? `/api/menu-items/${editId}` : "/api/menu-items",
        {
          method: isEdit ? "PATCH" : "POST",
          body: payload,
        }
      );

      if (data.item.status === "pending") {
        toast.success(
          isEdit
            ? "Changes saved! Your item is pending admin review before appearing publicly again."
            : "Menu item submitted! It will appear publicly once an admin approves it."
        );
      } else {
        toast.success("Menu item saved.");
      }
      router.push("/dashboard/menu");
      router.refresh();
    } catch (err) {
      const message = getErrorMessage(err);
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (initialLoading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-56" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <Card className="border-border/70">
            <CardContent className="space-y-5 p-6">
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-28 w-full rounded-xl" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
            </CardContent>
          </Card>
          <Skeleton className="h-72 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (loadError) {
    return (
      <div className="space-y-6">
        <PageHeader title={isEdit ? "Edit Menu Item" : "Add Menu Item"} />
        <ErrorState message={loadError} onRetry={loadForm} />
        <div className="text-center">
          <Button variant="outline" render={<Link href="/dashboard/menu" />}>
            <ArrowLeft className="size-4" /> Back to menu management
          </Button>
        </div>
      </div>
    );
  }

  const isPremium = Boolean(summary?.isPremium);
  const limitUsed = summary?.limitUsed ?? 0;
  const maxItems = summary?.maxItems ?? 3;
  const atLimitOnCreate = !isEdit && !isPremium && limitUsed >= maxItems;

  if (atLimitOnCreate) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Add Menu Item"
          description="Grow your menu with a new dish for customers to discover."
          actions={
            <Button variant="outline" className="rounded-xl" render={<Link href="/dashboard/menu" />}>
              <ArrowLeft className="size-4" /> Back to menu
            </Button>
          }
        />
        <Card className="mx-auto max-w-2xl border-amber-500/30 bg-card/90">
          <CardContent className="flex flex-col items-center gap-4 px-6 py-10 text-center">
            <div className="flex size-16 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600">
              <Crown className="size-8" />
            </div>
            <h2 className="font-heading text-2xl font-bold">You&apos;ve used all {maxItems} Free plan slots</h2>
            <p className="max-w-md text-sm leading-relaxed text-muted-foreground">
              Your Free plan allows up to {maxItems} active menu items (pending or approved). You currently
              have {limitUsed} active slot{limitUsed === 1 ? "" : "s"}. Delete an unused dish, wait for a
              rejected item, or upgrade once to lifetime Premium for unlimited menu items, a Premium badge
              and featured placement.
            </p>
            <div className="flex flex-wrap justify-center gap-2 pt-1">
              <Button className="rounded-xl" render={<Link href="/dashboard/subscription" />}>
                <Crown className="size-4" /> Upgrade to Premium
              </Button>
              <Button variant="outline" className="rounded-xl" render={<Link href="/dashboard/menu" />}>
                Manage my menu
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  const editingNeedsReview =
    isEdit && existingItem && existingItem.status !== "pending" && existingItem.status !== "rejected";

  return (
    <div className="space-y-6">
      <PageHeader
        title={isEdit ? "Edit Menu Item" : "Add Menu Item"}
        description={
          isEdit
            ? "Update your dish details. Changes to approved items are sent back to an admin for review before going live again."
            : "Fill in the details below. Every new dish starts in Pending Review until an admin approves it."
        }
        actions={
          <Button variant="outline" className="rounded-xl" render={<Link href="/dashboard/menu" />}>
            <ArrowLeft className="size-4" /> Back to menu
          </Button>
        }
      />

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          <Info className="mt-0.5 size-4 shrink-0" />
          <div className="flex-1">{formError}</div>
        </div>
      )}

      {isEdit && existingItem && (
        <Card
          className={`border-border/70 ${
            existingItem.status === "rejected"
              ? "bg-destructive/5"
              : existingItem.status === "approved"
                ? "bg-amber-500/5"
                : "bg-card/85"
          }`}
        >
          <CardContent className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-background text-primary shadow-sm">
                <Info className="size-5" />
              </span>
              <div className="space-y-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  Current status: <MenuStatusBadge status={existingItem.status} />
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {existingItem.status === "approved"
                    ? "This item is live. If you change any detail, it automatically returns to Pending Review until an admin re-approves it."
                    : existingItem.status === "pending"
                      ? "This item is already waiting for admin review. Saving changes updates the submission."
                      : existingItem.status === "rejected"
                        ? `This item was rejected${existingItem.rejectionReason ? `: ${existingItem.rejectionReason}` : "."} Saving changes resubmits it for review.`
                        : "This item is inactive and hidden. Saving changes submits it for admin review."}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <form onSubmit={handleSubmit} className="grid gap-6 xl:grid-cols-[1fr_360px]" noValidate>
        <div className="space-y-6">
          <Card className="border-border/70 bg-card/90">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ChefHat className="size-5 text-primary" /> Dish details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="item-name">Dish name</Label>
                <Input
                  id="item-name"
                  required
                  minLength={2}
                  maxLength={120}
                  value={itemName}
                  onChange={(event) => setItemName(event.target.value)}
                  placeholder="e.g. Smoky Pepperoni Feast"
                  className="h-11 rounded-xl"
                />
                <p className="text-right text-[11px] text-muted-foreground">{itemName.length}/120</p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="item-category">Category</Label>
                  <Select
                    value={category || null}
                    items={MENU_CATEGORIES.map((option) => ({ value: option, label: option }))}
                    onValueChange={(value) => {
                      if (typeof value === "string") setCategory(value);
                    }}
                  >
                    <SelectTrigger id="item-category" className="h-11 w-full rounded-xl">
                      <SelectValue placeholder="Choose a category" />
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
                  <Label htmlFor="item-price">Price (USD)</Label>
                  <div className="relative">
                    <span className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted-foreground">
                      $
                    </span>
                    <Input
                      id="item-price"
                      type="number"
                      required
                      min="0.01"
                      step="0.01"
                      inputMode="decimal"
                      value={price}
                      onChange={(event) => setPrice(event.target.value)}
                      placeholder="12.99"
                      className="h-11 rounded-xl pl-7"
                    />
                  </div>
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="item-description">Description</Label>
                <Textarea
                  id="item-description"
                  required
                  minLength={3}
                  maxLength={2000}
                  rows={5}
                  value={description}
                  onChange={(event) => setDescription(event.target.value)}
                  placeholder="Describe the crust, sauce, toppings, size and what makes this dish special..."
                  className="resize-none rounded-xl"
                />
                <p className="text-right text-[11px] text-muted-foreground">{description.length}/2000</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="item-location">Available location / area</Label>
                <Input
                  id="item-location"
                  required
                  minLength={2}
                  maxLength={150}
                  value={location}
                  onChange={(event) => setLocation(event.target.value)}
                  placeholder="e.g. Dhanmondi, Dhaka"
                  className="h-11 rounded-xl"
                />
                <p className="text-[11px] text-muted-foreground">
                  Helps customers find this dish when filtering by location.
                </p>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 bg-card/90">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <ImagePlus className="size-5 text-primary" /> Dish photos
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div
                className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-muted/25 px-4 py-8 text-center transition-colors hover:border-primary/50"
                onDragOver={(event) => event.preventDefault()}
                onDrop={(event) => {
                  event.preventDefault();
                  const files = event.dataTransfer.files;
                  if (files?.length) {
                    const fakeEvent = { target: { files, value: "" } } as unknown as React.ChangeEvent<HTMLInputElement>;
                    handleFiles(fakeEvent);
                  }
                }}
              >
                <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                  {uploading ? <Loader2 className="size-6 animate-spin" /> : <UploadCloud className="size-6" />}
                </span>
                <p className="mt-3 text-sm font-semibold">
                  {uploading
                    ? `Uploading ${uploadCount} image${uploadCount === 1 ? "" : "s"}...`
                    : "Drag & drop dish photos here"}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  or click to browse · JPG, PNG, WEBP, GIF · up to 5MB each · max 6 images
                </p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ALLOWED_TYPES.join(",")}
                  multiple
                  className="sr-only"
                  onChange={handleFiles}
                  disabled={uploading || saving}
                />
                <Button
                  type="button"
                  variant="outline"
                  className="mt-4 rounded-xl"
                  disabled={uploading || saving || images.length >= 6}
                  onClick={() => fileInputRef.current?.click()}
                >
                  {uploading ? (
                    <>
                      <Loader2 className="size-4 animate-spin" /> Uploading...
                    </>
                  ) : (
                    <>
                      <ImagePlus className="size-4" /> Choose images
                    </>
                  )}
                </Button>
              </div>

              {images.length > 0 && (
                <div className="grid gap-3 sm:grid-cols-3">
                  {images.map((image, index) => (
                    <div
                      key={`${image}-${index}`}
                      className="group relative aspect-[4/3] overflow-hidden rounded-xl border border-border/70 bg-muted"
                    >
                      <SafeImage
                        src={image}
                        alt={`Dish photo ${index + 1}`}
                        fill
                        sizes="(max-width: 640px) 100vw, 200px"
                        className="object-cover"
                      />
                      {index === 0 && (
                        <span className="absolute left-2 top-2 rounded-full bg-primary px-2 py-0.5 text-[10px] font-bold text-primary-foreground shadow">
                          Main photo
                        </span>
                      )}
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        disabled={saving}
                        aria-label={`Remove photo ${index + 1}`}
                        className="absolute right-2 top-2 flex size-7 items-center justify-center rounded-full bg-black/60 text-white backdrop-blur transition-colors hover:bg-destructive"
                      >
                        <Trash2 className="size-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Side summary */}
        <div className="space-y-5 xl:sticky xl:top-24 xl:self-start">
          <Card className="border-border/70 bg-card/90">
            <CardHeader className="pb-3">
              <CardTitle className="flex items-center gap-2 text-base">
                <Pizza className="size-4.5 text-primary" /> {isEdit ? "Update dish" : "Publish checklist"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <ul className="space-y-2.5 text-xs text-muted-foreground">
                <li className="flex items-start gap-2">
                  <span className={`mt-0.5 size-2 shrink-0 rounded-full ${itemName.trim().length >= 2 ? "bg-emerald-500" : "bg-muted-foreground/30"}`} />
                  Clear dish name
                </li>
                <li className="flex items-start gap-2">
                  <span className={`mt-0.5 size-2 shrink-0 rounded-full ${category ? "bg-emerald-500" : "bg-muted-foreground/30"}`} />
                  Category selected
                </li>
                <li className="flex items-start gap-2">
                  <span className={`mt-0.5 size-2 shrink-0 rounded-full ${Number(price) > 0 ? "bg-emerald-500" : "bg-muted-foreground/30"}`} />
                  Positive price
                </li>
                <li className="flex items-start gap-2">
                  <span className={`mt-0.5 size-2 shrink-0 rounded-full ${description.trim().length >= 3 ? "bg-emerald-500" : "bg-muted-foreground/30"}`} />
                  Helpful description
                </li>
                <li className="flex items-start gap-2">
                  <span className={`mt-0.5 size-2 shrink-0 rounded-full ${location.trim().length >= 2 ? "bg-emerald-500" : "bg-muted-foreground/30"}`} />
                  Location / area
                </li>
                <li className="flex items-start gap-2">
                  <span className={`mt-0.5 size-2 shrink-0 rounded-full ${images.length > 0 ? "bg-emerald-500" : "bg-muted-foreground/30"}`} />
                  At least one photo ({images.length}/6)
                </li>
              </ul>

              <div className="rounded-xl bg-muted/40 p-3 text-[11px] leading-relaxed text-muted-foreground">
                {editingNeedsReview ? (
                  <>
                    <strong className="text-foreground">Heads up:</strong> saving changes to this{" "}
                    {existingItem?.status} item sends it back to Pending Review. Customers won&apos;t see it
                    until an admin approves it again.
                  </>
                ) : (
                  <>
                    New and edited dishes are reviewed by an admin before going live. Once approved, they
                    appear on the public menu when available.
                  </>
                )}
              </div>

              <Button
                type="submit"
                size="lg"
                disabled={saving || uploading}
                className="h-11 w-full rounded-xl shadow-lg shadow-primary/20"
              >
                {saving ? (
                  <>
                    <Loader2 className="size-4 animate-spin" /> {isEdit ? "Saving changes..." : "Submitting dish..."}
                  </>
                ) : (
                  <>
                    <Save className="size-4" /> {isEdit ? "Save changes" : "Submit for review"}
                  </>
                )}
              </Button>
              <Button
                type="button"
                variant="outline"
                className="w-full rounded-xl"
                disabled={saving || uploading}
                render={<Link href="/dashboard/menu" />}
              >
                Cancel
              </Button>
            </CardContent>
          </Card>

          {!isPremium && summary && (
            <Card className="border-primary/20 bg-primary/5">
              <CardContent className="space-y-2.5 p-4">
                <p className="flex items-center gap-2 text-sm font-semibold">
                  <Crown className="size-4 text-amber-500" /> Free plan usage
                </p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  {limitUsed} of {maxItems} active slots used (pending + approved). Need more dishes?
                  Upgrade once for life.
                </p>
                <Button variant="outline" size="sm" className="w-full rounded-lg" render={<Link href="/dashboard/subscription" />}>
                  View Premium
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </form>
    </div>
  );
}

export default function NewMenuItemPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-[50vh] items-center justify-center">
          <Loader2 className="size-7 animate-spin text-primary" />
        </div>
      }
    >
      <MenuItemForm />
    </Suspense>
  );
}
