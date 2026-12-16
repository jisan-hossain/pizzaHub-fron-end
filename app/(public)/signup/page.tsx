"use client";

import * as React from "react";
import { Suspense } from "react";
import { SafeImage } from "@/components/ui/safe-image";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  Camera,
  Check,
  Crown,
  Eye,
  EyeOff,
  ImagePlus,
  Loader2,
  LockKeyhole,
  Mail,
  ShieldCheck,
  Store,
  Trash2,
  UserRound,
} from "lucide-react";
import { toast } from "sonner";

import { AuthShell, GoogleIcon } from "@/components/auth/auth-shell";
import { PasswordStrength, isPasswordStrong } from "@/components/auth/password-strength";
import { useSessionContext } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { getErrorMessage, uploadImage } from "@/lib/api";
import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage, getOAuthCallbackErrorMessage } from "@/lib/auth-errors";
import type { AppUser, Role } from "@/lib/types";
import { cn } from "@/lib/utils";

const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp", "image/gif"];
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

interface SignupResponse {
  user?: AppUser;
}

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useSessionContext();

  const roleParam = searchParams.get("role");
  const redirectParam = searchParams.get("redirect") || "";
  const safeRedirect = redirectParam.startsWith("/") && !redirectParam.startsWith("//") ? redirectParam : "";
  const initialRole: Role = roleParam === "vendor" ? "vendor" : "customer";
  const oauthErrorCode = searchParams.get("error");

  const [role, setRole] = React.useState<Role>(initialRole);
  const [name, setName] = React.useState("");
  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [confirmPassword, setConfirmPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [showConfirm, setShowConfirm] = React.useState(false);
  const [imageUrl, setImageUrl] = React.useState("");
  const [uploading, setUploading] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(() =>
    getOAuthCallbackErrorMessage(oauthErrorCode)
  );

  const fileInputRef = React.useRef<HTMLInputElement>(null);
  const objectUrlRef = React.useRef<string | null>(null);
  const [previewUrl, setPreviewUrl] = React.useState<string | null>(null);

  React.useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    if (!ALLOWED_IMAGE_TYPES.includes(file.type)) {
      toast.error("Please choose a JPG, PNG, WEBP or GIF image.");
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      toast.error("Image is too large. Maximum allowed size is 5MB.");
      return;
    }

    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const localUrl = URL.createObjectURL(file);
    objectUrlRef.current = localUrl;
    setPreviewUrl(localUrl);
    setUploading(true);
    try {
      const uploaded = await uploadImage(file);
      setImageUrl(uploaded.url || uploaded.displayUrl);
      setPreviewUrl(uploaded.displayUrl || uploaded.url);
      toast.success("Profile photo uploaded.");
    } catch (err) {
      toast.error(getErrorMessage(err));
      setPreviewUrl(imageUrl || null);
    } finally {
      setUploading(false);
    }
  };

  const removeImage = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setPreviewUrl(null);
    setImageUrl("");
  };

  const validate = () => {
    if (name.trim().length < 2) return "Please enter your full name (at least 2 characters).";
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) return "Please enter a valid email address.";
    if (!isPasswordStrong(password)) {
      return "Password must be at least 6 characters and include at least one uppercase and one lowercase letter.";
    }
    if (password !== confirmPassword) return "Passwords do not match.";
    if (uploading) return "Please wait for your profile photo to finish uploading.";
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

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        email: (email || "").trim().toLowerCase(),
        password,
        role,
        ...(imageUrl ? { image: imageUrl } : {}),
      };
      const rawResult = await authClient.signUp.email(
        payload as unknown as Parameters<typeof authClient.signUp.email>[0]
      );
      const result = rawResult as unknown as {
        data?: SignupResponse | null;
        error?: { message?: string } | null;
      };
      if (result.error) {
        setFormError(getAuthErrorMessage(result.error, "We could not create your account. Please try again."));
        return;
      }

      await refresh();
      const returnedRole = result.data?.user?.role || role;
      toast.success(
        returnedRole === "vendor"
          ? "Vendor account created! Set up your restaurant profile next."
          : "Account created! Welcome to PizzaHub."
      );
      if (safeRedirect) {
        router.replace(safeRedirect);
      } else if (returnedRole === "vendor") {
        router.replace("/dashboard/restaurant");
      } else {
        router.replace("/dashboard");
      }
      router.refresh();
    } catch {
      setFormError("Unable to create your account right now. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setFormError(null);
    setGoogleLoading(true);
    try {
      const callbackURL = `${window.location.origin}${safeRedirect || "/dashboard"}`;
      const redirectQuery = safeRedirect ? `?redirect=${encodeURIComponent(safeRedirect)}` : "";
      const errorCallbackURL = `${window.location.origin}/signup${redirectQuery}`;
      const { error } = await authClient.signIn.social({
        provider: "google",
        callbackURL,
        errorCallbackURL,
      });
      if (error) {
        setFormError(getAuthErrorMessage(error, "Google sign-in could not be started. Please try again."));
        setGoogleLoading(false);
      }
    } catch {
      setFormError("Google sign-in is unavailable right now. Please try again or sign up with email.");
      setGoogleLoading(false);
    }
  };

  return (
    <AuthShell
      badge="Join PizzaHub"
      title="Create your account"
      subtitle="Order from local pizza kitchens or open your own restaurant storefront in minutes."
      footer={
        <>
          Already have an account?{" "}
          <Link href="/login" className="font-semibold text-primary hover:underline">
            Sign in
          </Link>
        </>
      }
    >
      <div className="space-y-5">
        {/* Role picker */}
        <div className="space-y-2">
          <Label>I want to join as</Label>
          <div className="grid gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => setRole("customer")}
              className={cn(
                "relative flex items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all",
                role === "customer"
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border/70 hover:border-primary/40"
              )}
              aria-pressed={role === "customer"}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <UserRound className="size-4.5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">Customer</span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">
                  Browse menus and order from local kitchens.
                </span>
              </span>
              {role === "customer" && (
                <span className="absolute right-2.5 top-2.5 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-2.5" />
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setRole("vendor")}
              className={cn(
                "relative flex items-start gap-3 rounded-xl border-2 p-3.5 text-left transition-all",
                role === "vendor"
                  ? "border-primary bg-primary/5 shadow-sm"
                  : "border-border/70 hover:border-primary/40"
              )}
              aria-pressed={role === "vendor"}
            >
              <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
                <Store className="size-4.5" />
              </span>
              <span className="min-w-0">
                <span className="block text-sm font-semibold">Vendor</span>
                <span className="mt-0.5 block text-[11px] leading-relaxed text-muted-foreground">
                  List your restaurant and manage menu items.
                </span>
              </span>
              {role === "vendor" && (
                <span className="absolute right-2.5 top-2.5 flex size-4 items-center justify-center rounded-full bg-primary text-primary-foreground">
                  <Check className="size-2.5" />
                </span>
              )}
            </button>
          </div>
          {role === "vendor" && (
            <p className="flex items-start gap-1.5 rounded-lg bg-amber-500/10 px-3 py-2 text-[11px] leading-relaxed text-amber-800 dark:text-amber-300">
              <Crown className="mt-0.5 size-3.5 shrink-0" />
              Vendor accounts start on the Free plan with up to 3 active menu items. You can upgrade to
              lifetime Premium anytime from your dashboard.
            </p>
          )}
          <p className="flex items-start gap-1.5 text-[11px] leading-relaxed text-muted-foreground">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0 text-primary" />
            Admin accounts are never created through public signup. Roles are verified by our servers.
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          className="h-11 w-full rounded-xl"
          onClick={handleGoogle}
          disabled={googleLoading || loading}
        >
          {googleLoading ? <Loader2 className="size-4 animate-spin" /> : <GoogleIcon className="size-4" />}
          Continue with Google
        </Button>
        <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
          Google sign-up creates a customer account. Restaurant owners should sign up with email below.
        </p>

        <div className="flex items-center gap-3">
          <Separator className="flex-1" />
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">
            or sign up with email
          </span>
          <Separator className="flex-1" />
        </div>

        {formError && (
          <div
            role="alert"
            className="rounded-xl border border-destructive/25 bg-destructive/5 px-3.5 py-2.5 text-sm text-destructive"
          >
            {formError}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* Avatar upload */}
          <div className="flex items-center gap-4 rounded-2xl border border-border/70 bg-muted/25 p-3.5">
            <div className="relative flex size-16 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-background">
              {previewUrl ? (
                <SafeImage src={previewUrl} alt="Profile photo preview" fill sizes="64px" unoptimized className="object-cover" />
              ) : (
                <Camera className="size-6 text-muted-foreground" />
              )}
              {uploading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/45 text-white">
                  <Loader2 className="size-5 animate-spin" />
                </div>
              )}
            </div>
            <div className="min-w-0 flex-1 space-y-1.5">
              <p className="text-sm font-semibold">Profile photo <span className="font-normal text-muted-foreground">(optional)</span></p>
              <p className="text-[11px] leading-relaxed text-muted-foreground">
                JPG, PNG, WEBP or GIF up to 5MB. Hosted securely through our server.
              </p>
              <div className="flex flex-wrap gap-2 pt-0.5">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept={ALLOWED_IMAGE_TYPES.join(",")}
                  className="sr-only"
                  onChange={handleFileChange}
                  disabled={uploading || loading}
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading || loading}
                >
                  {uploading ? (
                    <>
                      <Loader2 className="size-3.5 animate-spin" /> Uploading...
                    </>
                  ) : previewUrl ? (
                    <>
                      <ImagePlus className="size-3.5" /> Change photo
                    </>
                  ) : (
                    <>
                      <ImagePlus className="size-3.5" /> Upload photo
                    </>
                  )}
                </Button>
                {previewUrl && !uploading && (
                  <Button type="button" variant="ghost" size="sm" onClick={removeImage} disabled={loading}>
                    <Trash2 className="size-3.5" /> Remove
                  </Button>
                )}
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="signup-name">Full name</Label>
            <div className="relative">
              <UserRound className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="signup-name"
                autoComplete="name"
                required
                minLength={2}
                maxLength={80}
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={role === "vendor" ? "Owner or contact name" : "Your name"}
                className="h-11 rounded-xl pl-10"
              />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="signup-email">Email address</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="signup-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="h-11 rounded-xl pl-10"
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="signup-password">Password</Label>
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <LockKeyhole className="size-3" /> Strong &amp; secure
              </span>
            </div>
            <div className="relative">
              <Input
                id="signup-password"
                type={showPassword ? "text" : "password"}
                autoComplete="new-password"
                required
                minLength={6}
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Create a password"
                className="h-11 rounded-xl pr-11"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            <PasswordStrength password={password} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="signup-confirm">Confirm password</Label>
            <div className="relative">
              <Input
                id="signup-confirm"
                type={showConfirm ? "text" : "password"}
                autoComplete="new-password"
                required
                value={confirmPassword}
                onChange={(event) => setConfirmPassword(event.target.value)}
                placeholder="Repeat your password"
                className="h-11 rounded-xl pr-11"
                aria-invalid={Boolean(confirmPassword) && confirmPassword !== password}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((visible) => !visible)}
                className="absolute right-3 top-1/2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                aria-label={showConfirm ? "Hide password confirmation" : "Show password confirmation"}
              >
                {showConfirm ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
              </button>
            </div>
            {confirmPassword && confirmPassword !== password && (
              <p className="text-xs text-destructive">Passwords do not match yet.</p>
            )}
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={loading || googleLoading || uploading}
            className="h-11 w-full rounded-xl shadow-lg shadow-primary/20"
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Creating your account...
              </>
            ) : (
              `Create ${role === "vendor" ? "vendor" : "customer"} account`
            )}
          </Button>
        </form>

        <p className="text-center text-[0.7rem] leading-relaxed text-muted-foreground">
          By creating an account you agree to use PizzaHub responsibly and provide accurate order and
          restaurant information.
        </p>
      </div>
    </AuthShell>
  );
}

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
          <Loader2 className="size-7 animate-spin text-primary" />
        </div>
      }
    >
      <SignupForm />
    </Suspense>
  );
}
