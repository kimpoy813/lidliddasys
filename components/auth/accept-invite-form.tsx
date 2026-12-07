"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, CheckCircle2, ShieldAlert } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldHint } from "@/components/ui/field";

export function AcceptInviteForm({
  token,
  account,
}: {
  token: string;
  account: { name: string; email: string; roleLabel: string } | null;
}) {
  const router = useRouter();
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
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[2px] bg-danger-50 ring-1 ring-[var(--danger-200)]">
            <ShieldAlert size={20} className="text-[var(--danger-600)]" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
            Link expired or already used
          </h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
            Ask the DILG Municipal Office to send a new invitation. If you already
            set a password, sign in instead.
          </p>
          <Button className="mt-6" fullWidth size="lg" onClick={() => router.push("/sign-in")}>
            Go to sign in
          </Button>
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
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[2px] bg-[var(--success-50)] ring-1 ring-[var(--success-200)]">
            <CheckCircle2 size={20} className="text-[var(--success-600)]" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
            You&apos;re all set
          </h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
            Sign in as {account.email}.
          </p>
          <Button
            className="mt-6"
            fullWidth
            size="lg"
            onClick={() => router.push(`/sign-in?email=${encodeURIComponent(account.email)}`)}
          >
            Continue to sign in
          </Button>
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
        return;
      }
      setDone(true);
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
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
        Set your password
      </h2>
      <p className="mt-1 text-[13.5px] text-text-muted">
        {account.email} · {account.roleLabel}
      </p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 border border-border border-l-2 border-l-[var(--stamp-600)] bg-stamp-50 px-3 py-2.5"
          >
            <span className="flex h-[1.5em] items-center"><AlertCircle size={14} className="shrink-0 text-[var(--stamp-600)]" aria-hidden="true" /></span>
            <p className="text-[12.5px] leading-5 text-[var(--danger-700)]">{error}</p>
          </div>
        )}

        <div>
          <Label htmlFor="invite-password" required>
            New password
          </Label>
          <Input
            id="invite-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
          />
          <FieldHint>At least 10 characters, stored only as a one-way hash</FieldHint>
        </div>

        <div>
          <Label htmlFor="invite-confirm" required>
            Confirm password
          </Label>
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
          {loading ? "Setting password…" : "Set password"}
        </Button>
      </form>

      <p className="mt-6 text-center text-[13.5px] text-text-secondary">
        Wrong account?{" "}
        <Link href="/sign-in" className="font-semibold text-accent-700 hover:underline">
          Sign in instead
        </Link>
      </p>
    </AuthShell>
  );
}
