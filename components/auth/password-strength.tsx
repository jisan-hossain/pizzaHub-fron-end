import { Check, Circle } from "lucide-react";
import { cn } from "@/lib/utils";

export function getPasswordChecks(password: string) {
  return [
    { label: "At least 6 characters", ok: password.length >= 6 },
    { label: "One uppercase letter", ok: /[A-Z]/.test(password) },
    { label: "One lowercase letter", ok: /[a-z]/.test(password) },
  ];
}

export function isPasswordStrong(password: string) {
  return getPasswordChecks(password).every((check) => check.ok);
}

export function PasswordStrength({ password }: { password: string }) {
  const checks = getPasswordChecks(password);
  return (
    <ul className="grid gap-1.5 sm:grid-cols-3">
      {checks.map((check) => (
        <li
          key={check.label}
          className={cn(
            "flex items-center gap-1.5 text-[11px] font-medium transition-colors",
            check.ok ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground"
          )}
        >
          {check.ok ? <Check className="size-3.5" /> : <Circle className="size-3.5" />}
          {check.label}
        </li>
      ))}
    </ul>
  );
}
