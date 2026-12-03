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
          <div className="mx-auto flex h-12 w-12 items-center justify-center border border-border bg-surface-muted">
            <MailCheck size={27} className="text-brand-blue" aria-hidden="true" />
          </div>
          <h2 className="mt-5 text-[20px] font-semibold text-text-primary">
            Check your email
          </h2>
          <p className="mt-2 text-[13px] text-text-secondary leading-relaxed">
            If an account exists for the email address provided, password reset
            instructions have been sent. Follow the link in the email to set a
            new password.
          </p>
          <Link
            href="/sign-in"
            className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-blue hover:underline"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Back to Sign In
          </Link>
        </div>
      ) : (
        <>
          <h2 className="text-[20px] font-semibold text-text-primary">
            Reset your password
          </h2>
          <p className="mt-1 text-[13px] text-text-secondary">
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
            className="mt-6 inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-blue hover:underline"
          >
            <ArrowLeft size={15} aria-hidden="true" />
            Back to Sign In
          </Link>
        </>
      )}
    </AuthShell>
  );
}