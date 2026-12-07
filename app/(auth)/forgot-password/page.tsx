"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft, MailCheck } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";

export default function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);

  return (
    <AuthShell
      title="Account recovery"
      subtitle="Reset your password to regain access to your BaraAction account."
    >
      {sent ? (
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[2px] bg-accent-50 ring-1 ring-[var(--accent-100)]">
            <MailCheck size={20} className="text-accent-700" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
            Check your email
          </h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
            If an account exists for the email address provided, password reset
            instructions have been sent. Follow the link in the email to set a
            new password.
          </p>
          <Link
            href="/sign-in"
            className="mt-6 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-accent-700 hover:underline"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Back to sign in
          </Link>
        </div>
      ) : (
        <>
          <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
            Reset your password
          </h2>
          <p className="mt-1 text-[13.5px] text-text-muted">
            Enter your registered email address and we will send you reset
            instructions.
          </p>
          <form
            className="mt-6 space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              setSent(true);
            }}
          >
            <div>
              <Label htmlFor="reset-email" required>
                Email address
              </Label>
              <Input
                id="reset-email"
                type="email"
                autoComplete="email"
                placeholder="you@example.com"
                required
              />
            </div>
            <Button type="submit" fullWidth size="lg">
              Send Reset Instructions
            </Button>
          </form>
          <Link
            href="/sign-in"
            className="mt-6 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-accent-700 hover:underline"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Back to sign in
          </Link>
        </>
      )}
    </AuthShell>
  );
}