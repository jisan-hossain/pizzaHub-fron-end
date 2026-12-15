"use client";

import * as React from "react";
import { SafeImage } from "@/components/ui/safe-image";
import Link from "next/link";
import {
  AtSign,
  Camera,
  Check,
  Crown,
  ImagePlus,
  Info,
  Loader2,
  LockKeyhole,
  RefreshCw,
  Save,
  ShieldCheck,
  Sparkles,
  Store,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { PageHeader } from "@/components/dashboard/dashboard-shell";
import { useSessionContext } from "@/components/providers/session-provider";
import { ErrorState } from "@/components/site/state-panel";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { apiFetch, getErrorMessage, uploadImage } from "@/lib/api";
import { ROLE_LABELS } from "@/lib/constants";
import { formatDate, formatDateTime, getInitials } from "@/lib/format";
import type { AppUser } from "@/lib/types";

const ALLOWED_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
const MAX_BYTES = 5 * 1024 * 1024;

export default function SettingsPage() {
  const { refresh } = useSessionContext();

  const [profile, setProfile] = React.useState<AppUser | null>(null);
  const [loading, setLoading] = React.useState(true);
  const [error, setError] = React.useState<string | null>(null);
  const [name, setName] = React.useState("");
  const [imageUrl, setImageUrl] = React.useState("");
  const [imageDirty, setImageDirty] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [uploading, setUploading] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(null);
  const [saved, setSaved] = React.useState(false);
  const fileInputRef = React.useRef<HTMLInputElement>(null);

  const loadProfile = React.useCallback(async () => {
    await Promise.resolve();
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch<{ user: AppUser }>("/api/users/me");
      setProfile(data.user);
      setName(data.user.name || "");
      setImageUrl(data.user.image || "");
      setImageDirty(false);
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
    setFormError(null);
    setSaved(false);
    try {
      const uploaded = await uploadImage(file);
      setImageUrl(uploaded.displayUrl || uploaded.url);
      setImageDirty(true);
      toast.success("Photo uploaded. Save changes to update your profile.");
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    setSaved(false);
    const trimmedName = name.trim();
    if (trimmedName.length < 2 || trimmedName.length > 80) {
      setFormError("Full name must be between 2 and 80 characters.");
      return;
    }
    if (uploading) {
      setFormError("Please wait for your photo to finish uploading.");
      return;
    }
    if (!imageDirty && profile && trimmedName === profile.name) {
      toast.info("You haven't made any changes yet.");
      return;
    }

    setSaving(true);
    try {
      const payload: { name: string; image?: string } = { name: trimmedName };
      if (imageDirty) payload.image = imageUrl || "";
      const data = await apiFetch<{ user: AppUser }>("/api/users/me", {
        method: "PATCH",
        body: payload,
      });
      setProfile(data.user);
      setName(data.user.name || "");
      setImageUrl(data.user.image || "");
      setImageDirty(false);
      setSaved(true);
      await refresh();
      toast.success(
        imageDirty && !imageUrl
          ? "Profile updated and photo removed."
          : "Profile updated successfully."
      );
    } catch (err) {
      const message = getErrorMessage(err);
      setFormError(message);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  };

  if (!profile && loading) {
    return (
      <div className="space-y-6">
        <div className="space-y-2">
          <Skeleton className="h-8 w-52" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
          <Card className="border-border/70">
            <CardContent className="space-y-5 p-6">
              <Skeleton className="size-24 rounded-full" />
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-10 w-full rounded-xl" />
              <Skeleton className="h-11 w-40 rounded-xl" />
            </CardContent>
          </Card>
          <Skeleton className="h-80 w-full rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error && !profile) {
    return (
      <div className="space-y-6">
        <PageHeader title="Account Settings" />
        <ErrorState message={error} onRetry={loadProfile} />
      </div>
    );
  }

  if (!profile) return null;
  const role = profile.role;
  const roleLabel = ROLE_LABELS[role] || "Customer";
  const RoleIcon = role === "vendor" ? Store : role === "admin" ? ShieldCheck : UserRound;
  const isVendor = role === "vendor";
  const isPremium = Boolean(profile.isPremium);
  const hasUnsavedChanges = imageDirty || (profile ? name.trim() !== profile.name : false);

  return (
    <div className="space-y-6">
      <PageHeader
        title="Account Settings"
        description="Manage your personal profile details and review your PizzaHub account information. Your role and plan can only be changed by secure server processes."
        actions={
          <Button variant="outline" className="rounded-xl" onClick={loadProfile} disabled={loading || saving}>
            <RefreshCw className={loading ? "size-4 animate-spin" : "size-4"} /> Refresh
          </Button>
        }
      />

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
        >
          <Info className="mt-0.5 size-4 shrink-0" />
          <span>{formError}</span>
        </div>
      )}

      {saved && (
        <div className="flex items-center gap-2.5 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-4 py-3 text-sm text-emerald-700 dark:text-emerald-300">
          <Check className="size-4 shrink-0" /> Your profile changes have been saved.
        </div>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_360px]">
        <div className="space-y-6">
          <Card className="border-border/70 bg-card/90">
            <CardHeader>
              <CardTitle className="flex items-center gap-2 text-lg">
                <UserRound className="size-5 text-primary" /> Personal profile
              </CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                {/* Avatar */}
                <div className="flex flex-col gap-4 rounded-2xl border border-border/70 bg-muted/25 p-4 sm:flex-row sm:items-center">
                  <div className="relative mx-auto flex size-24 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-background bg-primary/10 text-2xl font-bold text-primary shadow-lg sm:mx-0">
                    {imageUrl ? (
                      <SafeImage
                        src={imageUrl}
                        alt="Profile photo preview"
                        fill
                        sizes="96px"
                        unoptimized
                        className="object-cover"
                        fallbackClassName="bg-primary/10 text-2xl font-bold"
                        fallback={getInitials(name || profile.name)}
                      />
                    ) : (
                      getInitials(name || profile.name)
                    )}
                    {uploading && (
                      <div className="absolute inset-0 flex items-center justify-center bg-black/50 text-white">
                        <Loader2 className="size-6 animate-spin" />
                      </div>
                    )}
                  </div>
                  <div className="flex-1 space-y-2 text-center sm:text-left">
                    <div>
                      <p className="text-sm font-semibold">Profile photo</p>
                      <p className="mt-0.5 text-xs leading-relaxed text-muted-foreground">
                        JPG, PNG, WEBP or GIF up to 5MB. Uploaded securely through the PizzaHub server.
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-center gap-2 sm:justify-start">
                      <input
                        ref={fileInputRef}
                        type="file"
                        accept={ALLOWED_TYPES.join(",")}
                        className="sr-only"
                        onChange={handleFile}
                        disabled={uploading || saving}
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="rounded-lg"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={uploading || saving}
                      >
                        {uploading ? (
                          <>
                            <Loader2 className="size-3.5 animate-spin" /> Uploading...
                          </>
                        ) : (
                          <>
                            <ImagePlus className="size-3.5" /> {imageUrl ? "Change photo" : "Upload photo"}
                          </>
                        )}
                      </Button>
                      {imageUrl && (
                        <Button
                          type="button"
                          variant="ghost"
                          size="sm"
                          className="rounded-lg text-destructive hover:bg-destructive/10 hover:text-destructive"
                          onClick={() => {
                            setImageUrl("");
                            setImageDirty(true);
                            setSaved(false);
                            setFormError(null);
                            toast.info("Photo marked for removal. Save changes to confirm.");
                          }}
                          disabled={uploading || saving}
                        >
                          <Trash2 className="size-3.5" /> Remove photo
                        </Button>
                      )}
                    </div>
                    {imageDirty && (
                      <p className="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                        Photo change not saved yet — click &ldquo;Save changes&rdquo; below.
                      </p>
                    )}
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="settings-name">Full name</Label>
                    <div className="relative">
                      <UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="settings-name"
                        required
                        minLength={2}
                        maxLength={80}
                        value={name}
                        onChange={(event) => {
                          setName(event.target.value);
                          setSaved(false);
                          if (formError) setFormError(null);
                        }}
                        placeholder="Your full name"
                        className="h-11 rounded-xl pl-10"
                      />
                    </div>
                    <p className="text-right text-[11px] text-muted-foreground">{name.length}/80</p>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="settings-email">Email address</Label>
                    <div className="relative">
                      <AtSign className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                      <Input
                        id="settings-email"
                        value={profile.email}
                        readOnly
                        disabled
                        className="h-11 rounded-xl bg-muted/50 pl-10"
                      />
                    </div>
                    <p className="flex items-center gap-1 text-[11px] text-muted-foreground">
                      <LockKeyhole className="size-3" /> Email is managed by Better Auth and can&apos;t be changed here.
                    </p>
                  </div>
                </div>

                <Separator />

                <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <p className="text-xs text-muted-foreground">
                    {hasUnsavedChanges ? "You have unsaved profile changes." : "All profile changes are saved."}
                  </p>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <Button
                      type="button"
                      variant="outline"
                      className="rounded-xl"
                      disabled={saving || uploading || !hasUnsavedChanges}
                      onClick={() => {
                        setName(profile.name || "");
                        setImageUrl(profile.image || "");
                        setImageDirty(false);
                        setFormError(null);
                        setSaved(false);
                      }}
                    >
                      Discard changes
                    </Button>
                    <Button
                      type="submit"
                      className="rounded-xl shadow-lg shadow-primary/20"
                      disabled={saving || uploading}
                    >
                      {saving ? (
                        <>
                          <Loader2 className="size-4 animate-spin" /> Saving changes...
                        </>
                      ) : (
                        <>
                          <Save className="size-4" /> Save changes
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </form>
            </CardContent>
          </Card>

          <Card className="border-border/70 bg-muted/30">
            <CardContent className="flex flex-col gap-4 p-5 sm:flex-row">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                <LockKeyhole className="size-5" />
              </span>
              <div className="space-y-1.5">
                <p className="text-sm font-semibold">Account security &amp; protected fields</p>
                <p className="text-xs leading-relaxed text-muted-foreground">
                  Your role, Premium plan, blocked status, email verification and restaurant profile are protected
                  server-side. This form only updates your display name and profile photo. Profile photos are hosted
                  through ImgBB using our server&apos;s secure key, so no image credentials are ever exposed to your
                  browser.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Account summary */}
        <div className="space-y-5 xl:sticky xl:top-24 xl:self-start">
          <Card className="overflow-hidden border-border/70 bg-card/90">
            <div className="bg-gradient-to-br from-primary/12 via-transparent to-orange-500/12 p-5">
              <div className="flex items-center gap-3">
                <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-background text-primary shadow-sm">
                  <RoleIcon className="size-5" />
                </span>
                <div className="min-w-0">
                  <p className="truncate font-heading text-lg font-bold">{profile.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{profile.email}</p>
                </div>
              </div>
              <div className="mt-4 flex flex-wrap gap-1.5">
                <Badge variant="secondary">{roleLabel} account</Badge>
                {isVendor &&
                  (isPremium ? (
                    <Badge className="border-0 bg-gradient-to-r from-amber-500 to-orange-500 text-white">
                      <Crown className="size-3" /> Premium · Lifetime
                    </Badge>
                  ) : (
                    <Badge variant="outline">Free plan</Badge>
                  ))}
                {profile.isBlocked ? (
                  <Badge variant="destructive">Blocked</Badge>
                ) : (
                  <Badge className="border-0 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300">
                    <Check className="size-3" /> Active
                  </Badge>
                )}
              </div>
            </div>
            <CardContent className="space-y-3 p-5">
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">Role</span>
                <span className="font-medium capitalize">{role}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">Email verified</span>
                <span className="font-medium">{profile.emailVerified ? "Yes" : "Not verified"}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">Member since</span>
                <span className="font-medium">{formatDate(profile.createdAt)}</span>
              </div>
              <Separator />
              <div className="flex items-center justify-between gap-3 text-sm">
                <span className="text-muted-foreground">Last updated</span>
                <span className="text-right text-xs font-medium">
                  {profile.updatedAt ? formatDateTime(profile.updatedAt) : "—"}
                </span>
              </div>
            </CardContent>
          </Card>

          {isVendor && (
            <Card className="border-border/70 bg-card/90">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-base">
                  <Sparkles className="size-4 text-amber-500" /> Vendor shortcuts
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <Button variant="outline" className="w-full justify-start rounded-xl" render={<Link href="/dashboard/restaurant" />}>
                  <Store className="size-4 text-primary" /> Edit restaurant profile
                </Button>
                <Button variant="outline" className="w-full justify-start rounded-xl" render={<Link href="/dashboard/subscription" />}>
                  <Crown className="size-4 text-amber-500" />
                  {isPremium ? "View Premium subscription" : "Upgrade to lifetime Premium"}
                </Button>
                <Button variant="outline" className="w-full justify-start rounded-xl" render={<Link href="/dashboard/menu" />}>
                  <Camera className="size-4 text-primary" /> Manage menu items
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
