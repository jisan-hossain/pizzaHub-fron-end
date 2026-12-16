"use client";

import * as React from "react";
import { Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Eye, EyeOff, Loader2, LockKeyhole, Mail } from "lucide-react";
import { toast } from "sonner";

import { AuthShell, GoogleIcon } from "@/components/auth/auth-shell";
import { useSessionContext } from "@/components/providers/session-provider";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { authClient } from "@/lib/auth-client";
import { getAuthErrorMessage, getOAuthCallbackErrorMessage } from "@/lib/auth-errors";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refresh } = useSessionContext();

  const redirectParam = searchParams.get("redirect") || "";
  const safeRedirect = redirectParam.startsWith("/") && !redirectParam.startsWith("//") ? redirectParam : "/dashboard";
  const oauthErrorCode = searchParams.get("error");

  const [email, setEmail] = React.useState("");
  const [password, setPassword] = React.useState("");
  const [showPassword, setShowPassword] = React.useState(false);
  const [loading, setLoading] = React.useState(false);
  const [googleLoading, setGoogleLoading] = React.useState(false);
  const [formError, setFormError] = React.useState<string | null>(() =>
    getOAuthCallbackErrorMessage(oauthErrorCode)
  );

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setFormError(null);
    if (!email.trim() || !password.trim()) {
      setFormError("Please enter your email and password.");
      return;
    }
    setLoading(true);
    try {
      const { error } = await authClient.signIn.email({
        email: email.trim().toLowerCase(),
        password,
        callbackURL: safeRedirect,
      });
      if (error) {
        setFormError(getAuthErrorMessage(error, "Invalid email or password. Please try again."));
        return;
      }
      await refresh();
      toast.success("Welcome back! You are signed in.");
      router.replace(safeRedirect);
      router.refresh();
    } catch {
      setFormError("Unable to sign in right now. Please check your connection and try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogle = async () => {
    setFormError(null);
    setGoogleLoading(true);
    try {
      const callbackURL = `${window.location.origin}${safeRedirect}`;
      const redirectQuery =
        redirectParam && safeRedirect ? `?redirect=${encodeURIComponent(safeRedirect)}` : "";
      const errorCallbackURL = `${window.location.origin}/login${redirectQuery}`;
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
      setFormError("Google sign-in is unavailable right now. Please try again or use email.");
      setGoogleLoading(false);
    }
  };

  return (
    <AuthShell
      badge="Welcome back"
      title="Sign in to PizzaHub"
      subtitle="Track your orders, manage your restaurant or keep an eye on the whole marketplace."
      footer={
        <>
          New to PizzaHub?{" "}
          <Link href="/signup" className="font-semibold text-primary hover:underline">
            Create an account
          </Link>
        </>
      }
    >
      <div className="space-y-4">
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

        <div className="flex items-center gap-3">
          <Separator className="flex-1" />
          <span className="text-[11px] font-medium uppercase tracking-wider text-muted-foreground">or with email</span>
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
          <div className="space-y-2">
            <Label htmlFor="login-email">Email address</Label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
              <Input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="you@example.com"
                className="h-11 rounded-xl pl-10"
                aria-invalid={Boolean(formError)}
              />
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="login-password">Password</Label>
              <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                <LockKeyhole className="size-3" /> Protected by Better Auth
              </span>
            </div>
            <div className="relative">
              <Input
                id="login-password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                required
                value={password}
                onChange={(event) => setPassword(event.target.value)}
                placeholder="Enter your password"
                className="h-11 rounded-xl pr-11"
                aria-invalid={Boolean(formError)}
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
          </div>

          <Button
            type="submit"
            size="lg"
            disabled={loading || googleLoading}
            className="h-11 w-full rounded-xl shadow-lg shadow-primary/20"
          >
            {loading ? (
              <>
                <Loader2 className="size-4 animate-spin" /> Signing in...
              </>
            ) : (
              "Sign in"
            )}
          </Button>
        </form>

        <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
          Google sign-in creates a customer account. Restaurant owners should{" "}
          <Link href="/signup?role=vendor" className="font-semibold text-primary hover:underline">
            sign up as a vendor
          </Link>{" "}
          with email.
        </p>
      </div>
    </AuthShell>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="container-page flex min-h-[60vh] items-center justify-center py-16">
          <Loader2 className="size-7 animate-spin text-primary" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
