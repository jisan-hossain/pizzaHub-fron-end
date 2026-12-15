"use client";

import * as React from "react";
import { SafeImage } from "@/components/ui/safe-image";
import Link from "next/link";
import { motion } from "framer-motion";
import {
  Building2,
  CheckCircle2,
  Crown,
  Globe,
  ImagePlus,
  Info,
  Loader2,
  MapPin,
  Phone,
  RefreshCw,
  Save,
  Store,
  Trash2,
  UploadCloud,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/dashboard-shell";
import { useSessionContext } from "@/components/providers/session-provider";
import { EmptyState, ErrorState } from "@/components/site/state-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { apiFetch, getErrorMessage, uploadImage } from "@/lib/api";
import type { RestaurantProfile } from "@/lib/types";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
const MAX_BYTES = 5 * 1024 * 1024;

interface FormState {
  businessName: string;
  restaurantDescription: string;
  restaurantLocation: string;
  restaurantCity: string;
  restaurantImage: string;
  restaurantContact: string;
  restaurantPhone: string;
}

const EMPTY_FORM: FormState = {
  businessName: "",
  restaurantDescription: "",
  restaurantLocation: "",
  restaurantCity: "",
  restaurantImage: "",
  restaurantContact: "",
  restaurantPhone: "",
};

function toForm(profile: RestaurantProfile): FormState {
  return {
    businessName: profile.businessName || profile.name || "",
    restaurantDescription: profile.restaurantDescription || profile.description || "",
    restaurantLocation: profile.restaurantLocation || profile.location || "",
    restaurantCity: profile.restaurantCity || profile.city || "",
    restaurantImage: profile.restaurantImage || "",
    restaurantContact: profile.restaurantContact || profile.contact || "",
    restaurantPhone: profile.restaurantPhone || profile.phone || "",
  };
}

export default function RestaurantProfilePage() {
  const { refresh } = useSessionContext();

  const [form, setForm] = React.useState<FormState>(EMPTY_FORM);
  const [profile, setProfile] = React.useState<RestaurantProfile | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [saving, setSaving] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [justSaved, setJustSaved] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const loadProfile = React.useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ restaurant: RestaurantProfile }>("/api/restaurants/me");
      setProfile(data.restaurant);
      setForm(toForm(data.restaurant));
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  React.useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadProfile();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadProfile]);

  const setField = <K extends keyof FormState>(key: K, value: FormState[K]) => {
    setForm((current) => ({ ...current, [key]: value }));
    setJustSaved(false);
    if (formError) setFormError(null);
  };

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!ALLOWED_TYPES.includes(file.type)) {
      toast.error("Please choose a JPG, PNG, WEBP or GIF image.");
      return;
    }
    if (file.size > MAX_BYTES) {
      toast.error("Image is too large. Maximum allowed size is 5MB.");
      return;
    }
    setUploading(true);
    try {
      const uploaded = await uploadImage(file);
      setField("restaurantImage", uploaded.displayUrl || uploaded.url);
      toast.success("Restaurant cover uploaded. Save changes to publish it.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const validate = () => {
    if (form.businessName.trim().length < 2 || form.businessName.trim().length > 100) {
      return "Restaurant/business name must be between 2 and 100 characters.";
    }
    if (form.restaurantDescription.trim().length < 5 || form.restaurantDescription.trim().length > 2000) {
      return "Restaurant description must be between 5 and 2000 characters.";
    }
    if (form.restaurantLocation.trim().length < 2 || form.restaurantLocation.trim().length > 150) {
      return "Restaurant location must be between 2 and 150 characters.";
    }
    if (form.restaurantCity.trim().length < 2 || form.restaurantCity.trim().length > 100) {
      return "City/area must be between 2 and 100 characters.";
    }
    if (form.restaurantContact.trim().length > 150) {
      return "Contact information must be 150 characters or fewer.";
    }
    if (form.restaurantPhone.trim().length > 40) {
      return "Phone number must be 40 characters or fewer.";
    }
    if (uploading) return "Please wait for the cover image to finish uploading.";
    return null;
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setJustSaved(false);
    const validationError = validate();
    if (validationError) {
      setFormError(validationError);
      toast.error(validationError);
      return;
    }

    setSaving(true);
    try {
      const payload = {
        businessName: form.businessName.trim(),
        restaurantDescription: form.restaurantDescription.trim(),
        restaurantLocation: form.restaurantLocation.trim(),
        restaurantCity: form.restaurantCity.trim(),
        restaurantImage: form.restaurantImage.trim(),
        restaurantContact: form.restaurantContact.trim(),
        restaurantPhone: form.restaurantPhone.trim(),
      };
      const data = await apiFetch<{ restaurant: RestaurantProfile }>("/api/restaurants/me", {
        method: "PUT",
        body: payload,
      });
      setProfile(data.restaurant);
      setForm(toForm(data.restaurant));
      setJustSaved(true);
      await refresh();
      toast.success("Restaurant profile saved! Your storefront details are now up to date.");
    } catch (err) {
      const message = getErrorMessage(err);
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-64" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
          <Card className="border-border/70">
            <CardContent className="space-y-5 p-6">
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-28 w-full rounded-xl" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
              <div className="grid gap-4 sm:grid-cols-2">
                <Skeleton className="h-10 w-full rounded-xl" />
                <Skeleton className="h-10 w-full rounded-xl" />
              </div>
            </CardContent>
          </Card>
          <Skeleton className="h-96 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="space-y-6">
        <PageHeader title="Restaurant Profile" />
        <ErrorState message={error} onRetry={loadProfile} />
      </div>
    );
  }

  const isPremium = Boolean(profile?.isPremium);
  const previewName = form.businessName.trim() || "Your Restaurant Name";
  const previewLocation =
    [form.restaurantLocation.trim(), form.restaurantCity.trim()].filter(Boolean).join(", ") ||
    "Location will appear here";
  const hasProfile = Boolean(form.businessName.trim() && form.restaurantDescription.trim());

  const checklist = [
    { label: "Restaurant name", ok: form.businessName.trim().length >= 2 && form.businessName.trim().length <= 100 },
    {
      label: "Description (at least 5 characters)",
      ok: form.restaurantDescription.trim().length >= 5 && form.restaurantDescription.trim().length <= 2000,
    },
    { label: "Street / area location", ok: form.restaurantLocation.trim().length >= 2 },
    { label: "City", ok: form.restaurantCity.trim().length >= 2 },
    { label: "Cover image (optional but recommended)", ok: Boolean(form.restaurantImage) },
    { label: "Contact or phone (optional)", ok: Boolean(form.restaurantContact.trim() || form.restaurantPhone.trim()) },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Restaurant Profile"
        description="Tell customers who you are. Your restaurant name, story, location and contact details appear on your public storefront and on every dish you list."
        actions={
          <>
            <Button variant="outline" className="rounded-xl" onClick={loadProfile} disabled={loading || saving}>
              <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} /> Refresh
            </Button>
            {profile?.id && hasProfile && (
              <Button variant="outline" className="rounded-xl" render={<Link href={`/menu?search=${encodeURIComponent(previewName)}`} />}>
                <Globe className="size-4" /> View on storefront
              </Button>
            )}
          </>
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

      {justSaved && (
        <motion.div
          initial={{ opacity: 0, y: -6 }}
          animate={{ opacity: 1, y: 0 }}
          className="flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300"
        >
          <CheckCircle2 className="size-4 shrink-0" /> Restaurant profile saved successfully.
        </motion.div>
      )}

      {!profile?.businessName && !form.businessName && (
        <div className="flex items-start gap-3 rounded-2xl border border-primary/25 bg-primary/5 p-4 sm:p-5">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
            <Store className="size-5" />
          </span>
          <div>
            <p className="text-sm font-semibold">Welcome! Let&apos;s set up your restaurant storefront.</p>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              Complete the profile below so customers can recognize your kitchen, see where you are located and
              find your contact details. You can update these details at any time.
            </p>
          </div>
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <form onSubmit={handleSubmit} className="space-y-6" noValidate>
          <Card className="border-border/70 bg-card/90">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Building2 className="size-5 text-primary" /> Basic information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="business-name">
                  Restaurant / business name <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="business-name"
                  required
                  minLength={2}
                  maxLength={100}
                  value={form.businessName}
                  onChange={(event) => setField("businessName", event.target.value)}
                  placeholder="e.g. Napoli Brick Oven"
                  className="h-11 rounded-xl"
                />
                <p className="text-right text-[11px] text-muted-foreground">{form.businessName.length}/100</p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="restaurant-description">
                  Description <span className="text-destructive">*</span>
                </Label>
                <Textarea
                  id="restaurant-description"
                  required
                  minLength={5}
                  maxLength={2000}
                  rows={5}
                  value={form.restaurantDescription}
                  onChange={(event) => setField("restaurantDescription", event.target.value)}
                  placeholder="Share your story, what makes your pizzas special, your signature styles and what customers can expect..."
                  className="resize-none rounded-xl"
                />
                <p className="text-right text-[11px] text-muted-foreground">
                  {form.restaurantDescription.length}/2000
                </p>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="restaurant-location">
                    Street / area location <span className="text-destructive">*</span>
                  </Label>
                  <div className="relative">
                    <MapPin className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                      id="restaurant-location"
                      required
                      minLength={2}
                      maxLength={150}
                      value={form.restaurantLocation}
                      onChange={(event) => setField("restaurantLocation", event.target.value)}
                      placeholder="e.g. 12 Baker Street, Dhanmondi"
                      className="h-11 rounded-xl pl-10"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label htmlFor="restaurant-city">
                    City <span className="text-destructive">*</span>
                  </Label>
                  <Input
                    id="restaurant-city"
                    required
                    minLength={2}
                    maxLength={100}
                    value={form.restaurantCity}
                    onChange={(event) => setField("restaurantCity", event.target.value)}
                    placeholder="e.g. Dhaka"
                    className="h-11 rounded-xl"
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          <Card className="border-border/70 bg-card/90">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <Phone className="size-5 text-primary" /> Contact & cover image
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="restaurant-phone">Phone number</Label>
                  <Input
                    id="restaurant-phone"
                    maxLength={40}
                    value={form.restaurantPhone}
                    onChange={(event) => setField("restaurantPhone", event.target.value)}
                    placeholder="e.g. +880 1712-345678"
                    className="h-11 rounded-xl"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="restaurant-contact">Contact info / website</Label>
                  <Input
                    id="restaurant-contact"
                    maxLength={150}
                    value={form.restaurantContact}
                    onChange={(event) => setField("restaurantContact", event.target.value)}
                    placeholder="e.g. hello@napoli.com or @napoli_dhaka"
                    className="h-11 rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <Label>Restaurant cover image</Label>
                {form.restaurantImage ? (
                  <div className="relative aspect-[16/9] w-full overflow-hidden rounded-2xl border border-border/70 bg-muted">
                    <SafeImage
                      src={form.restaurantImage}
                      alt="Restaurant cover preview"
                      fill
                      sizes="(max-width: 1280px) 100vw, 720px"
                      className="object-cover"
                    />
                    <div className="absolute right-3 top-3 flex gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        className="rounded-lg shadow"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading || saving}
                      >
                        {uploading ? <Loader2 className="size-3.5 animate-spin" /> : <ImagePlus className="size-3.5" />}
                        Change
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        className="rounded-lg shadow"
                        onClick={() => setField("restaurantImage", "")}
                        disabled={uploading || saving}
                      >
                        <Trash2 className="size-3.5" /> Remove
                      </Button>
                    </div>
                  </div>
                ) : (
                  <div
                    className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed border-border bg-muted/25 px-4 py-9 text-center transition-colors hover:border-primary/50"
                    onDragOver={(event) => event.preventDefault()}
                    onDrop={(event) => {
                      event.preventDefault();
                      const file = event.dataTransfer.files?.[0];
                      if (file) {
                        const synthetic = {
                          target: { files: [file], value: "" },
                        } as unknown as React.ChangeEvent<HTMLInputElement>;
                        handleFile(synthetic);
                      }
                    }}
                  >
                    <span className="flex size-12 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                      {uploading ? <Loader2 className="size-6 animate-spin" /> : <UploadCloud className="size-6" />}
                    </span>
                    <p className="mt-3 text-sm font-semibold">
                      {uploading ? "Uploading cover image..." : "Drag & drop a cover photo here"}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      JPG, PNG, WEBP or GIF up to 5MB · hosted securely through our server
                    </p>
                    <Button
                      type="button"
                      variant="outline"
                      className="mt-4 rounded-xl"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading || saving}
                    >
                      <ImagePlus className="size-4" /> Choose image
                    </Button>
                  </div>
                )}
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ALLOWED_TYPES.join(",")}
                  className="sr-only"
                  onChange={handleFile}
                  disabled={uploading || saving}
                />
              </div>
            </CardContent>
          </Card>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="rounded-xl"
              onClick={() => {
                if (profile) {
                  setForm(toForm(profile));
                  setFormError(null);
                  setJustSaved(false);
                }
              }}
              disabled={saving || uploading}
            >
              Reset changes
            </Button>
            <Button
              type="submit"
              size="lg"
              className="rounded-xl shadow-lg shadow-primary/20"
              disabled={saving || uploading}
            >
              {saving ? (
                <>
                  <Loader2 className="size-4 animate-spin" /> Saving profile...
                </>
              ) : (
                <>
                  <Save className="size-4" /> Save restaurant profile
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Live preview & checklist */}
        <div className="space-y-5 xl:sticky xl:top-24 xl:self-start">
          <Card className="overflow-hidden border-border/70 bg-card/90">
            <div className="relative aspect-[16/10] w-full bg-muted">
              {form.restaurantImage ? (
                <SafeImage
                  src={form.restaurantImage}
                  alt="Storefront cover preview"
                  fill
                  sizes="380px"
                  className="object-cover"
                />
              ) : (
                <div className="flex size-full flex-col items-center justify-center gap-2 bg-gradient-to-br from-primary/15 via-orange-500/10 to-amber-400/15 text-primary">
                  <Store className="size-10" />
                  <span className="text-xs font-medium text-muted-foreground">Cover image preview</span>
                </div>
              )}
              {isPremium && (
                <Badge className="absolute left-3 top-3 border-0 bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow">
                  <Crown className="size-3" /> Premium kitchen
                </Badge>
              )}
            </div>
            <CardContent className="space-y-3 p-5">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-primary">Storefront preview</p>
              <h3 className="font-heading text-xl font-bold leading-tight">{previewName}</h3>
              <p className="flex items-start gap-1.5 text-xs text-muted-foreground">
                <MapPin className="mt-0.5 size-3.5 shrink-0 text-primary" /> {previewLocation}
              </p>
              <p className="line-clamp-4 text-xs leading-relaxed text-muted-foreground">
                {form.restaurantDescription.trim() ||
                  "Your restaurant description will appear here so customers know what makes your kitchen special."}
              </p>
              {(form.restaurantPhone.trim() || form.restaurantContact.trim()) && (
                <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-border/60 pt-3 text-[11px] text-muted-foreground">
                  {form.restaurantPhone.trim() && (
                    <span className="inline-flex items-center gap-1">
                      <Phone className="size-3 text-primary" /> {form.restaurantPhone.trim()}
                    </span>
                  )}
                  {form.restaurantContact.trim() && <span>{form.restaurantContact.trim()}</span>}
                </div>
              )}
            </CardContent>
          </Card>

          <Card className="border-border/70 bg-card/90">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Profile completeness</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {checklist.map((entry) => (
                <div key={entry.label} className="flex items-start gap-2 text-xs">
                  <span
                    className={`mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-full ${
                      entry.ok ? "bg-emerald-500 text-white" : "bg-muted text-muted-foreground"
                    }`}
                  >
                    {entry.ok ? <CheckCircle2 className="size-3" /> : <span className="size-1.5 rounded-full bg-current" />}
                  </span>
                  <span className={entry.ok ? "text-foreground" : "text-muted-foreground"}>{entry.label}</span>
                </div>
              ))}
              <div className="flex items-start gap-2 rounded-xl bg-muted/40 p-3 text-[11px] leading-relaxed text-muted-foreground">
                <Info className="mt-0.5 size-3.5 shrink-0 text-primary" />
                Your storefront preview shows how customers will discover your kitchen. Required fields are marked
                with an asterisk.
              </div>
            </CardContent>
          </Card>

          {!hasProfile && (
            <EmptyState
              icon={<Store className="size-5" />}
              title="Fresh storefront"
              description="Save the required details to make your restaurant discoverable to customers."
              className="bg-muted/20 py-8"
            />
          )}
        </div>
      </div>
    </div>
  );
}
