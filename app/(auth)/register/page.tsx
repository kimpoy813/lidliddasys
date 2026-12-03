"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, CheckCircle2 } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Checkbox, FieldHint } from "@/components/ui/field";
import { barangays } from "@/lib/data";

export default function RegisterPage() {
  const router = useRouter();
  const [showPassword, setShowPassword] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  if (submitted) {
    return (
      <AuthShell
        title="Resident registration"
        subtitle="Create an account to file complaints and monitor their progress."
      >
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--success-50)] ring-1 ring-[var(--success-200)]">
            <CheckCircle2 size={20} className="text-[var(--success-600)]" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
            Account created
          </h2>
          <p className="mt-1.5 text-[13px] leading-relaxed text-text-secondary">
            Your resident account has been created. You may now sign in to file
            and track complaints.
          </p>
          <Button className="mt-6" fullWidth size="lg" onClick={() => router.push("/sign-in")}>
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
      <p className="mt-1 text-[13px] text-text-muted">
        For residents of participating barangays in Lidlidda.
      </p>

      <form
        className="mt-6 space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setSubmitted(true);
        }}
      >
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <Label htmlFor="firstName" required>
              First name
            </Label>
            <Input id="firstName" autoComplete="given-name" required />
          </div>
          <div>
            <Label htmlFor="lastName" required>
              Last name
            </Label>
            <Input id="lastName" autoComplete="family-name" required />
          </div>
        </div>

        <div>
          <Label htmlFor="reg-email" required>
            Email address
          </Label>
          <Input id="reg-email" type="email" autoComplete="email" placeholder="you@example.com" required />
        </div>

        <div>
          <Label htmlFor="contact" required>
            Mobile number
          </Label>
          <Input id="contact" type="tel" autoComplete="tel" placeholder="09XX-XXX-XXXX" className="tnum" required />
          <FieldHint>Used for complaint status notifications.</FieldHint>
        </div>

        <div>
          <Label htmlFor="barangay" required>
            Barangay
          </Label>
          <Select id="barangay" required defaultValue="">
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
          <Input id="address" autoComplete="street-address" placeholder="Purok / Street / Sitio" required />
        </div>

        <div>
          <Label htmlFor="reg-password" required>
            Password
          </Label>
          <div className="relative">
            <Input
              id="reg-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="At least 8 characters"
              className="pr-11"
              minLength={8}
              required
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
        </div>

        <Checkbox
          id="privacy-consent"
          required
          label={
            <span className="text-[12.5px]">
              I have read and agree to the{" "}
              <Link href="/privacy" className="text-brand-blue hover:underline">
                Privacy Notice
              </Link>
              .
            </span>
          }
        />

        <Button type="submit" fullWidth size="lg">
          Create Account
        </Button>
      </form>

      <p className="mt-6 text-center text-[13px] text-text-secondary">
        Already have an account?{" "}
        <Link href="/sign-in" className="font-medium text-brand-blue hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}