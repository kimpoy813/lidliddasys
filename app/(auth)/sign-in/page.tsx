"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, Checkbox } from "@/components/ui/field";
import { setSessionForRole, type SessionRole } from "@/lib/session";

/**
 * The page renders one shell and one form. `useSearchParams` used to suspend
 * during prerender, and the fix at the time was to put the whole form behind a
 * boundary whose fallback was a *second* full shell — which produced two <h1>
 * elements, and in the production build served the placeholder with no form at
 * all. The prefill is read from `window.location` after mount instead, so there
 * is nothing to suspend on and the form is present in the first response.
 */
export default function SignInPage() {
  return <SignInForm />;
}

function SignInForm() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  // Registration hands the new account's address over so people do not retype it.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const handover = new URLSearchParams(window.location.search).get("email");
    if (handover) {
      // Hydrate the optional handover only after the browser URL is available.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setEmail((current) => current || handover);
    }
  }, []);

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
        body: JSON.stringify({ email, password }),
      });
      const account = (await res.json()) as {
        ok?: boolean;
        error?: string;
        role?: SessionRole;
        name?: string;
        email?: string;
        redirectTo?: string;
      };
      if (!res.ok || !account.ok || !account.role) {
        setError(account.error ?? "Could not sign in. Try again.");
        return;
      }

      // The session itself is an httpOnly cookie set by the server, so this
      // only mirrors the identity for the client-rendered chrome.
      setSessionForRole(account.role, {
        name: account.name,
        email: account.email ?? email,
      });

      router.push(account.redirectTo ?? "/resident");
      router.refresh();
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

      <h2 className="hidden font-heading text-[27px] font-semibold text-text-primary lg:block">
        Welcome back
      </h2>
      <p className="mt-1 hidden text-[15px] text-text-secondary lg:block">
        Enter your credentials to access your workspace.
      </p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
        {error && (
          <div
            className="flex items-start gap-2 border border-border border-l-2 border-l-[var(--stamp-600)] bg-stamp-50 px-3 py-2.5"
            role="alert"
          >
            <span className="flex h-5 shrink-0 items-center text-[var(--stamp-600)]">
              <AlertCircle size={15} aria-hidden="true" />
            </span>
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
              className="text-[12.5px] font-medium text-accent-700 hover:underline"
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
              className="absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center text-text-secondary hover:text-text-primary"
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
        <Link href="/register" className="font-semibold text-accent-700 underline underline-offset-4 hover:text-primary-hover">
          Create an account
        </Link>
      </p>

    </AuthShell>
  );
}