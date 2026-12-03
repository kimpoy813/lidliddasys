"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, Checkbox } from "@/components/ui/field";
import { setSessionForRole } from "@/lib/session";

export default function SignInPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!email || !password) {
      setError("Enter your email address and password to continue.");
      return;
    }
    setLoading(true);
    // Demo routing based on account role
    setTimeout(() => {
      if (email.includes("admin") && !email.includes("poblacion") && !email.includes("sanvicente")) {
        setSessionForRole("super_admin");
        router.push("/admin/municipal");
      } else if (email.includes("poblacion") || email.includes("sanvicente") || email.includes("barangay")) {
        setSessionForRole("barangay_admin");
        router.push("/admin/barangay");
      } else {
        setSessionForRole("resident");
        router.push("/resident");
      }
    }, 600);
  }

  return (
    <AuthShell
      title="Sign in to your account"
      subtitle="Access your complaints, assignments, or municipal oversight workspace using your registered account."
    >
      <div className="mb-7 lg:hidden">
        <h2 className="font-heading text-[22px] font-semibold text-brand-navy">
          Sign in
        </h2>
      </div>

      <h2 className="hidden text-[20px] font-semibold text-brand-navy lg:block">
        Account details
      </h2>
      <p className="mt-1 hidden text-[13px] text-text-secondary lg:block">
        Use the credentials issued to you by the municipal office.
      </p>

      <form onSubmit={handleSubmit} className="mt-7 space-y-5 lg:mt-6" noValidate>
        {error && (
          <div
            className="border-l-2 border-brand-red bg-danger-surface px-3.5 py-2.5"
            role="alert"
          >
            <p className="text-[13px] text-[#7C1D24]">{error}</p>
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
              className="text-[13px] font-medium text-brand-blue underline decoration-1 underline-offset-2 hover:decoration-2"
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

      <p className="mt-6 text-[13px] text-text-secondary">
        No account yet?{" "}
        <Link
          href="/register"
          className="font-medium text-brand-blue underline decoration-1 underline-offset-2 hover:decoration-2"
        >
          Register as a resident
        </Link>
      </p>

      <div className="mt-8 border-t border-border pt-4">
        <h3 className="text-[10.5px] font-bold uppercase tracking-[0.1em] text-text-muted">
          Demonstration accounts
        </h3>
        <ul className="mt-2.5 space-y-1.5 text-[13px] text-text-secondary">
          <li className="flex justify-between gap-3">
            <span>Super Administrator</span>
            <span className="text-text-muted">admin@lidlidda.gov.ph</span>
          </li>
          <li className="flex justify-between gap-3">
            <span>Barangay Administrator</span>
            <span className="text-text-muted">poblacion@lidlidda.gov.ph</span>
          </li>
          <li className="flex justify-between gap-3">
            <span>Resident</span>
            <span className="text-text-muted">juan.delacruz@example.com</span>
          </li>
        </ul>
        <p className="mt-3 text-[12.5px] leading-relaxed text-text-muted">
          Any password is accepted. Accounts exist only for this demonstration.
        </p>
      </div>
    </AuthShell>
  );
}