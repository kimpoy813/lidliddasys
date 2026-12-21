"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/toast";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ShieldAlert } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldHint } from "@/components/ui/field";
import { LocalizedText } from "@/components/i18n/language-provider";


export function AcceptInviteForm({
  token,
  account,
}: {
  token: string;
  account: { name: string; email: string; roleLabel: string } | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  // An invalid link never renders a password field at all.
  if (!account) {
    return (
      <AuthShell
        title="This invitation is no longer valid"
        subtitle="Invitation links expire after 72 hours and can only be used once."
      >
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-danger-50 ring-1 ring-[var(--danger-200)]">
            <ShieldAlert size={20} className="text-[var(--danger-600)]" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
            <LocalizedText>Link expired or already used
          </LocalizedText></h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
            <LocalizedText>Ask the DILG Municipal Office to send a new invitation. If you already
            set a password, sign in instead.
          </LocalizedText></p>
          <Button className="mt-6" fullWidth size="lg" onClick={() => router.push("/sign-in")}>
            <LocalizedText>Go to sign in
          </LocalizedText></Button>
        </div>
      </AuthShell>
    );
  }

  if (done) {
    return (
      <AuthShell
        title="Password set"
        subtitle="Your account is active. Sign in with the password you just chose."
      >
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--success-50)] ring-1 ring-[var(--success-200)]">
            <CheckCircle2 size={20} className="text-[var(--success-600)]" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
            <LocalizedText>You&apos;re all set
          </LocalizedText></h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
            <LocalizedText>Sign in as </LocalizedText>{account.email}<LocalizedText>.
          </LocalizedText></p>
          <Button
            className="mt-6"
            fullWidth
            size="lg"
            onClick={() => router.push(`/sign-in?email=${encodeURIComponent(account.email)}`)}
          >
            <LocalizedText>Continue to sign in
          </LocalizedText></Button>
        </div>
      </AuthShell>
    );
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);
    const password = String(data.get("password") ?? "");
    if (password !== String(data.get("confirm") ?? "")) {
      setError("The two passwords do not match.");
      toast.error("The two passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/accept-invite", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token, password, confirm: data.get("confirm") }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Could not set the password.");
        toast.error(json.error ?? "Could not set the password.");
        return;
      }
      setDone(true);
      toast.success("Password set. You can sign in now.");
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
      toast.error("Could not reach the server. Check your connection and retry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title={`Welcome, ${account.name.split(" ")[0]}`}
      subtitle="Choose a password to activate your account. Nobody else knows it, including whoever sent this link."
    >
      <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
        <LocalizedText>Set your password
      </LocalizedText></h2>
      <p className="mt-1 text-[13px] text-text-muted">
        {account.email} <LocalizedText>· </LocalizedText><LocalizedText>{account.roleLabel}</LocalizedText>
      </p>

      <form method="post" className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-[var(--danger-200)] bg-danger-50 px-3 py-2.5"
          >
            <AlertCircle size={15} className="mt-0.5 shrink-0 text-brand-red" aria-hidden="true" />
            <p className="text-[12.5px] leading-5 text-[var(--danger-700)]"><LocalizedText>{error}</LocalizedText></p>
          </div>
        )}

        <div>
          <Label htmlFor="invite-password" required>
            <LocalizedText>New password
          </LocalizedText></Label>
          <Input
            id="invite-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
          />
          <FieldHint><LocalizedText>At least 10 characters, stored only as a one-way hash</LocalizedText></FieldHint>
        </div>

        <div>
          <Label htmlFor="invite-confirm" required>
            <LocalizedText>Confirm password
          </LocalizedText></Label>
          <Input
            id="invite-confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
          />
        </div>

        <Button type="submit" fullWidth size="lg" disabled={loading}>
          <LocalizedText>{loading ? "Setting password…" : "Set password"}</LocalizedText>
        </Button>
      </form>

      <p className="mt-6 text-center text-[13px] text-text-secondary">
        <LocalizedText>Wrong account?</LocalizedText>{" "}
        <Link href="/sign-in" className="font-semibold text-brand-blue hover:underline">
          <LocalizedText>Sign in instead
        </LocalizedText></Link>
      </p>
    </AuthShell>
  );
}
