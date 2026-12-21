"use client";

import { useEffect, useState } from "react";
import { useToast } from "@/components/ui/toast";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, AlertCircle } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, Checkbox } from "@/components/ui/field";
import { setSessionForRole, type SessionRole } from "@/lib/session";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";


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
  const t = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  // Registration hands the new account's address over so people do not retype it.
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const toast = useToast();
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
      toast.error("Enter your email address and password to continue.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/sign-in", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, remember }),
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
        toast.error(account.error ?? "Could not sign in. Try again.");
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
      toast.error("Could not reach the server. Check your connection and retry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Sign in"
      subtitle="Enter your registered email address and password."
    >
      <form method="post" onSubmit={handleSubmit} className="mt-7 space-y-5" noValidate>
        {error && (
          <div
            className="flex items-start gap-2 rounded-md border border-[var(--danger-200)] bg-danger-50 px-3 py-2.5"
            role="alert"
          >
            <span className="flex h-5 shrink-0 items-center text-brand-red">
              <AlertCircle size={15} aria-hidden="true" />
            </span>
            <p className="text-[12.5px] leading-5 text-[var(--danger-700)]"><LocalizedText>{error}</LocalizedText></p>
          </div>
        )}

        <div>
          <Label htmlFor="email" required>
            <LocalizedText>Email address
          </LocalizedText></Label>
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
              <LocalizedText>Password
            </LocalizedText></Label>
            <Link
              href="/forgot-password"
              className="text-[12.5px] font-medium text-brand-blue hover:underline"
            >
              <LocalizedText>Forgot password?
            </LocalizedText></Link>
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
              className="touch-target-square-compact absolute right-0 top-0 inline-flex h-11 w-11 items-center justify-center text-text-secondary hover:text-brand-navy"
              aria-label={t(showPassword ? "Hide password" : "Show password")}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
        </div>

        <Checkbox
          id="remember"
          label="Keep me signed in on this device"
          checked={remember}
          onChange={(e) => setRemember(e.target.checked)}
        />

        <Button type="submit" fullWidth size="lg" disabled={loading}>
          <LocalizedText>{loading ? "Signing in…" : "Sign in"}</LocalizedText>
        </Button>
      </form>

      <p className="mt-6 text-center text-[15px] text-text-secondary">
        <LocalizedText>New resident?</LocalizedText>{" "}
        <Link href="/register" className="touch-target-compact inline-flex items-center font-semibold text-brand-blue underline underline-offset-4 hover:text-primary-hover">
          <LocalizedText>Create an account
        </LocalizedText></Link>
      </p>
      <p className="mt-3 text-center text-[13px] text-text-muted">
        <LocalizedText>Need account help?</LocalizedText>{" "}
        <a href="tel:+63776330100" className="font-medium text-brand-blue underline underline-offset-4">
          <LocalizedText>Contact the Municipal Office
        </LocalizedText></a>
      </p>

    </AuthShell>
  );
}