"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, Checkbox } from "@/components/ui/field";
import { setSessionForRole, type SessionRole } from "@/lib/session";

export default function SignInPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Enter your email address and password to continue.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const account = (await res.json()) as {
        ok?: boolean;
        error?: string;
        role?: SessionRole;
        name?: string;
        email?: string;
      };
      if (!res.ok || !account.ok || !account.role) {
        setError(account.error ?? "Could not sign in. Try again.");
        return;
      }

      setSessionForRole(account.role, {
        name: account.name,
        email: account.email ?? email,
      });

      const destination =
        account.role === "super_admin"
          ? "/admin/municipal"
          : account.role === "barangay_admin"
            ? "/admin/barangay"
            : "/resident";
      router.push(destination);
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Sign in to your account"
      subtitle="Access your complaints, assignments, or municipal oversight workspace using your registered account."
    >
      <div className="mb-7 lg:hidden">
        <h2 className="text-[22px] font-semibold text-text-primary">Sign in</h2>
        <p className="mt-1 text-[15px] text-text-secondary">
          Access your BaraAction account.
        </p>
      </div>

      <h2 className="hidden font-heading text-[28px] font-bold text-brand-navy lg:block">
        Welcome back
      </h2>
      <p className="mt-1 hidden text-[15px] text-text-secondary lg:block">
        Enter your credentials to access your workspace.
      </p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
        {error && (
          <div
            className="flex items-start gap-2 rounded-md border border-[var(--danger-200)] bg-danger-50 px-3 py-2.5"
            role="alert"
          >
            <AlertCircle
              size={15}
              className="mt-0.5 shrink-0 text-brand-red"
              aria-hidden="true"
            />
            <p className="text-[12.5px] leading-5 text-[var(--danger-700)]">{error}</p>
          </div>
        )}

        <div>
          <Label htmlFor="email" required>
            Email address
          </Label>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </div>

        <div>
          <div className="flex items-center justify-between">
            <Label htmlFor="password" required className="mb-0">
              Password
            </Label>
            <Link
              href="/forgot-password"
              className="text-[12.5px] font-medium text-brand-blue hover:underline"
            >
              Forgot password?
            </Link>
          </div>
          <div className="relative mt-1.5">
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              autoComplete="current-password"
              placeholder="Enter your password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="pr-11"
              required
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center text-text-secondary hover:text-brand-navy"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <Checkbox id="remember" label="Keep me signed in on this device" />

        <Button type="submit" fullWidth size="lg" disabled={loading}>
          {loading ? "Signing in…" : "Sign in"}
        </Button>
      </form>

      <p className="mt-6 text-center text-[15px] text-text-secondary">
        New resident user?{" "}
        <Link href="/register" className="font-semibold text-brand-blue underline underline-offset-4 hover:text-primary-hover">
          Create an account
        </Link>
      </p>

      <div className="mt-8 rounded-lg border border-[var(--warning-200)] bg-warning-50 p-3.5">
        <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-text-muted">
          Demonstration accounts
        </h3>
        <ul className="mt-2.5 space-y-1.5 text-[14px] text-text-secondary">
          <li className="flex justify-between gap-3">
            <span>Super Administrator</span>
            <span className="text-text-faint">admin@lidlidda.gov.ph</span>
          </li>
          <li className="flex justify-between gap-3">
            <span>Barangay Administrator</span>
            <span className="text-text-faint">poblacion@lidlidda.gov.ph</span>
          </li>
          <li className="flex justify-between gap-3">
            <span>Resident</span>
            <span className="text-text-faint">juan.delacruz@example.com</span>
          </li>
        </ul>
        <p className="mt-3 border-t border-border pt-2.5 text-[11px] leading-relaxed text-text-faint">
          Any password is accepted. These accounts exist only for this
          demonstration.
        </p>
      </div>
    </AuthShell>
  );
}