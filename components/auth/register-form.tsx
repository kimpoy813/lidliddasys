"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, CheckCircle2, AlertCircle, Check } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Checkbox, FieldHint } from "@/components/ui/field";
import type { Barangay } from "@/lib/types";

export function RegisterForm({ barangays }: { barangays: Barangay[] }) {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [createdEmail, setCreatedEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError("");
    const data = new FormData(e.currentTarget);
    const payload = {
      firstName: String(data.get("firstName") ?? ""),
      lastName: String(data.get("lastName") ?? ""),
      email: String(data.get("email") ?? ""),
      contact: String(data.get("contact") ?? ""),
      barangayId: String(data.get("barangayId") ?? ""),
      address: String(data.get("address") ?? ""),
      password: String(data.get("password") ?? ""),
    };

    setLoading(true);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Could not create your account. Try again.");
        return;
      }
      // The account can now be used immediately: the password chosen here is
      // the one that signs in, so send the resident straight to the form.
      setSubmitted(true);
      setCreatedEmail(payload.email.trim().toLowerCase());
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <AuthShell
        title="Resident registration"
        subtitle="Create an account to file complaints and monitor their progress."
      >
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[2px] bg-[var(--success-50)] ring-1 ring-[var(--success-200)]">
            <CheckCircle2 size={20} className="text-[var(--success-600)]" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
            Account created
          </h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
            Your resident account is ready. Sign in with{createdEmail ? ` ${createdEmail}` : " your email"}
            {" "}and the password you just chose to file and track complaints.
          </p>
          <Button
            className="mt-6"
            fullWidth
            size="lg"
            onClick={() =>
              router.push(createdEmail ? `/sign-in?email=${encodeURIComponent(createdEmail)}` : "/sign-in")
            }
          >
            Continue to sign in
          </Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Resident registration"
      subtitle="Create an account to file complaints online, upload supporting evidence, and receive status updates from your barangay."
    >
      <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
        Create an account
      </h2>
      <p className="mt-1 text-[13.5px] text-text-muted">
        For residents of participating barangays in Lidlidda.
      </p>

      <form
        className="mt-6 space-y-4"
        onSubmit={handleSubmit}
      >
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 border border-border border-l-2 border-l-[var(--stamp-600)] bg-stamp-50 px-3 py-2.5"
          >
            <span className="flex h-[1.5em] items-center"><AlertCircle size={14} className="shrink-0 text-[var(--stamp-600)]" aria-hidden="true" /></span>
            <p className="text-[12.5px] leading-5 text-[var(--danger-700)]">{error}</p>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="firstName" required>
              First name
            </Label>
            <Input id="firstName" name="firstName" autoComplete="given-name" required />
          </div>
          <div>
            <Label htmlFor="lastName" required>
              Last name
            </Label>
            <Input id="lastName" name="lastName" autoComplete="family-name" required />
          </div>
        </div>

        <div>
          <Label htmlFor="reg-email" required>
            Email address
          </Label>
          <Input id="reg-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        </div>

        <div>
          <Label htmlFor="contact" required>
            Mobile number
          </Label>
          <Input id="contact" name="contact" type="tel" autoComplete="tel" placeholder="09XX-XXX-XXXX" className="num" required />
          <FieldHint>Used for complaint status notifications</FieldHint>
        </div>

        <div>
          <Label htmlFor="barangay" required>
            Barangay
          </Label>
          <Select id="barangay" name="barangayId" required defaultValue="">
            <option value="" disabled>
              Select your barangay
            </option>
            {barangays.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </div>

        <div>
          <Label htmlFor="address" required>
            Home address
          </Label>
          <Input id="address" name="address" autoComplete="street-address" placeholder="Purok / Street / Sitio" required />
        </div>

        <div>
          <Label htmlFor="reg-password" required>
            Password
          </Label>
          <div className="relative">
            <Input
              id="reg-password"
              name="password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 10 characters"
              className="pr-11"
              minLength={10}
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              aria-describedby="password-rules"
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute right-0 top-0 h-10 w-10 inline-flex items-center justify-center text-text-muted hover:text-text-secondary"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          </div>
          <ul id="password-rules" className="mt-2 space-y-1">
            {[
              { met: password.length >= 10, label: "At least 10 characters" },
              { met: /[a-zA-Z]/.test(password) && /[0-9]/.test(password), label: "Letters and numbers" },
            ].map((rule) => (
              <li
                key={rule.label}
                className={`flex items-center gap-1.5 text-[12px] transition-colors ${
                  rule.met ? "text-[var(--success-700)]" : "text-text-muted"
                }`}
              >
                <span
                  className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-[2px] border transition-colors ${
                    rule.met
                      ? "border-[var(--success-600)] bg-[var(--success-600)] text-[var(--paper-25)]"
                      : "border-border-strong"
                  }`}
                  aria-hidden="true"
                >
                  {rule.met && <Check size={9} strokeWidth={3} />}
                </span>
                {rule.label}
                <span className="sr-only">{rule.met ? "— met" : "— not met"}</span>
              </li>
            ))}
          </ul>
        </div>

        <Checkbox
          id="privacy-consent"
          required
          label={
            <span className="text-[12.5px]">
              I have read and agree to the{" "}
              <Link href="/privacy" className="text-accent-700 hover:underline">
                Privacy Notice
              </Link>
              .
            </span>
          }
        />

        <Button type="submit" fullWidth size="lg" disabled={loading}>
          {loading ? "Creating account…" : "Create account"}
        </Button>
      </form>

      <p className="mt-6 text-center text-[13.5px] text-text-secondary">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-accent-700 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}