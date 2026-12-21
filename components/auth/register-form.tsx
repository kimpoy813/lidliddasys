"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/toast";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, CheckCircle2, AlertCircle, Check } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Checkbox, FieldHint } from "@/components/ui/field";
import type { Barangay } from "@/lib/types";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";


export function RegisterForm({ barangays }: { barangays: Barangay[] }) {
  const router = useRouter();
  const t = useTranslation();
  const [showPassword, setShowPassword] = useState(false);
  const [password, setPassword] = useState("");
  const [submitted, setSubmitted] = useState(false);
  const [createdEmail, setCreatedEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const toast = useToast();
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
        toast.error(json.error ?? "Could not create your account. Try again.");
        return;
      }
      // The account can now be used immediately: the password chosen here is
      // the one that signs in, so send the resident straight to the form.
      setSubmitted(true);
      setCreatedEmail(payload.email.trim().toLowerCase());
      toast.success("Account created. You can sign in now.");
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
      toast.error("Could not reach the server. Check your connection and retry.");
    } finally {
      setLoading(false);
    }
  }

  if (submitted) {
    return (
      <AuthShell
        title="Resident registration"
        subtitle="Create an account to file complaints and monitor their progress."
        contentWidth="wide"
      >
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--success-50)] ring-1 ring-[var(--success-200)]">
            <CheckCircle2 size={20} className="text-[var(--success-600)]" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
            <LocalizedText>Account created
          </LocalizedText></h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
            <LocalizedText>Your resident account is ready. Sign in with</LocalizedText>{createdEmail ? ` ${createdEmail}` : " your email"}
            {" "}<LocalizedText>and the password you just chose to file and track complaints.
          </LocalizedText></p>
          <Button
            className="mt-6"
            fullWidth
            size="lg"
            onClick={() =>
              router.push(createdEmail ? `/sign-in?email=${encodeURIComponent(createdEmail)}` : "/sign-in")
            }
          >
            <LocalizedText>Continue to sign in
          </LocalizedText></Button>
        </div>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Resident registration"
      subtitle="Create an account to file complaints online, upload supporting evidence, and receive status updates from your barangay."
      contentWidth="wide"
    >
      <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
        <LocalizedText>Create an account
      </LocalizedText></h2>
      <p className="mt-1 text-[13px] text-text-muted">
        <LocalizedText>For residents of participating barangays in Lidlidda.
      </LocalizedText></p>

      <form
        method="post"
        className="mt-6 space-y-4"
        onSubmit={handleSubmit}
      >
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-[var(--danger-200)] bg-danger-50 px-3 py-2.5"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0 text-brand-red" aria-hidden="true" />
            <p className="text-[12.5px] leading-5 text-[var(--danger-700)]"><LocalizedText>{error}</LocalizedText></p>
          </div>
        )}

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="firstName" required>
              <LocalizedText>First name
            </LocalizedText></Label>
            <Input id="firstName" name="firstName" autoComplete="given-name" required />
          </div>
          <div>
            <Label htmlFor="lastName" required>
              <LocalizedText>Last name
            </LocalizedText></Label>
            <Input id="lastName" name="lastName" autoComplete="family-name" required />
          </div>
        </div>

        <div>
          <Label htmlFor="reg-email" required>
            <LocalizedText>Email address
          </LocalizedText></Label>
          <Input id="reg-email" name="email" type="email" autoComplete="email" placeholder="you@example.com" required />
        </div>

        <div>
          <Label htmlFor="contact" required>
            <LocalizedText>Mobile number
          </LocalizedText></Label>
          <Input id="contact" name="contact" type="tel" autoComplete="tel" placeholder="09XX-XXX-XXXX" className="tnum" required />
          <FieldHint><LocalizedText>Staff may use it for case follow-up; no SMS alerts are sent</LocalizedText></FieldHint>
        </div>

        <div>
          <Label htmlFor="barangay" required>
            <LocalizedText>Barangay
          </LocalizedText></Label>
          <Select id="barangay" name="barangayId" required defaultValue="">
            <option value="" disabled data-localize-option="true">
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
            <LocalizedText>Home address
          </LocalizedText></Label>
          <Input id="address" name="address" autoComplete="street-address" placeholder="Purok / Street / Sitio" required />
        </div>

        <div>
          <Label htmlFor="reg-password" required>
            <LocalizedText>Password
          </LocalizedText></Label>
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
              className="touch-target-square-compact absolute right-0 top-0 h-10 w-10 inline-flex items-center justify-center text-text-muted hover:text-text-secondary"
              aria-label={t(showPassword ? "Hide password" : "Show password")}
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
                  className={`flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full border transition-colors ${
                    rule.met
                      ? "border-[var(--success-600)] bg-[var(--success-600)] text-white"
                      : "border-border-strong"
                  }`}
                  aria-hidden="true"
                >
                  {rule.met && <Check size={9} strokeWidth={3} />}
                </span>
                <LocalizedText>{rule.label}</LocalizedText>
                <span className="sr-only"><LocalizedText>{rule.met ? "— met" : "— not met"}</LocalizedText></span>
              </li>
            ))}
          </ul>
        </div>

        <Checkbox
          id="privacy-consent"
          required
          label={
            <span className="text-[12.5px]">
              <LocalizedText>I have read and agree to the</LocalizedText>{" "}
              <Link href="/privacy" className="text-brand-blue hover:underline">
                <LocalizedText>Privacy Notice
              </LocalizedText></Link>
              <LocalizedText>.
            </LocalizedText></span>
          }
        />

        <Button type="submit" fullWidth size="lg" disabled={loading}>
          <LocalizedText>{loading ? "Creating account…" : "Create Account"}</LocalizedText>
        </Button>
      </form>

      <p className="mt-6 text-center text-[13px] text-text-secondary">
        <LocalizedText>Already have an account?</LocalizedText>{" "}
        <Link href="/sign-in" className="font-medium text-brand-blue hover:underline">
          <LocalizedText>Sign in
        </LocalizedText></Link>
      </p>
    </AuthShell>
  );
}