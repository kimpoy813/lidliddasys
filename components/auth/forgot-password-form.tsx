"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertCircle, ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldHint, Textarea } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { LocalizedText } from "@/components/i18n/language-provider";

/**
 * The account-recovery request form.
 *
 * What this form does *not* do matters as much as what it does: it never says
 * whether an address is registered, never claims a reset link was sent, and
 * never asks for a password. It records a request on the account and notifies
 * the Municipal Office; an administrator then issues a single-use link that the
 * account holder redeems to choose a new password.
 *
 * The server's acknowledgement is shown verbatim. Rewriting it locally would be
 * the one place where "if an account uses that address" could quietly become
 * "we found your account".
 */
export function ForgotPasswordForm() {
  const toast = useToast();
  const [email, setEmail] = useState("");
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const [acknowledgement, setAcknowledgement] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const address = email.trim();
    if (!address) {
      setError("Enter the email address on your account.");
      toast.error("Enter the email address on your account.");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) {
      setError("Enter a valid email address.");
      toast.error("Enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/password-reset-request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: address, note }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string; message?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Could not send the request. Try again.");
        toast.error(json.error ?? "Could not send the request. Try again.");
        return;
      }
      // The form is replaced by the confirmation, so a second submit cannot
      // file a duplicate request for the same account.
      setAcknowledgement(json.message ?? "The Municipal Office has been notified.");
      toast.success("Request sent to the Municipal Office.");
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
      toast.error("Could not reach the server. Check your connection and retry.");
    } finally {
      setLoading(false);
    }
  }

  if (acknowledgement) {
    return (
      <div>
        <div
          className="flex items-start gap-2 rounded-md border border-[var(--success-200)] bg-[var(--success-50)] px-3 py-2.5"
          role="status"
          aria-live="polite"
        >
          <CheckCircle2 size={16} className="shrink-0 text-[var(--success-600)]" aria-hidden="true" />
          <p className="text-[13px] leading-5 text-[var(--success-700)]">
            <LocalizedText>{acknowledgement}</LocalizedText>
          </p>
        </div>
        <p className="mt-4 text-[14px] leading-relaxed text-text-secondary">
          <LocalizedText>The office will contact you using the details on your account. No email is
          sent from this system, and nobody at the office will ask you for your password.
          </LocalizedText>
        </p>
        <a
          href="tel:+63776330100"
          className="mt-4 inline-flex min-h-11 items-center gap-1.5 text-[14px] font-medium text-brand-blue underline underline-offset-4"
        >
          <LocalizedText>Call the Municipal Office
          </LocalizedText><ArrowRight size={15} aria-hidden="true" />
        </a>
        <Link
          href="/sign-in"
          className="mt-5 flex items-center gap-1.5 text-[13px] font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <LocalizedText>Back to sign in
          </LocalizedText>
        </Link>
      </div>
    );
  }

  return (
    <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
      {error && (
        <div
          className="flex items-start gap-2 rounded-md border border-[var(--danger-200)] bg-danger-50 px-3 py-2.5"
          role="alert"
        >
          <span className="flex h-5 shrink-0 items-center text-brand-red">
            <AlertCircle size={15} aria-hidden="true" />
          </span>
          <p className="text-[12.5px] leading-5 text-[var(--danger-700)]">
            <LocalizedText>{error}</LocalizedText>
          </p>
        </div>
      )}

      <div>
        <Label htmlFor="reset-email" required>
          <LocalizedText>Email address on your account
          </LocalizedText>
        </Label>
        <Input
          id="reset-email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
        />
        <FieldHint>
          <LocalizedText>The address you registered with — the office verifies the request with you
          before a new password is set</LocalizedText>
        </FieldHint>
      </div>

      <div>
        <Label htmlFor="reset-note" optional>
          <LocalizedText>Message for the office
          </LocalizedText>
        </Label>
        <Textarea
          id="reset-note"
          name="note"
          maxLength={300}
          placeholder="For example: I lost my phone. Please call me at 0917 000 0000."
          value={note}
          onChange={(e) => setNote(e.target.value)}
        />
        <FieldHint>
          <LocalizedText>Optional — never write your password here; the office will not ask for it</LocalizedText>
        </FieldHint>
      </div>

      <Button type="submit" fullWidth size="lg" disabled={loading}>
        <LocalizedText>{loading ? "Sending request…" : "Ask the office to reset my password"}</LocalizedText>
      </Button>

      <a
        href="tel:+63776330100"
        className="inline-flex min-h-11 items-center gap-1.5 text-[13.5px] font-medium text-brand-blue underline underline-offset-4"
      >
        <LocalizedText>Or call the Municipal Office
        </LocalizedText><ArrowRight size={15} aria-hidden="true" />
      </a>

      <div className="border-t border-border pt-4">
        <Link
          href="/sign-in"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-text-secondary hover:text-text-primary"
        >
          <ArrowLeft size={15} aria-hidden="true" />
          <LocalizedText>Back to sign in
          </LocalizedText>
        </Link>
      </div>
    </form>
  );
}
