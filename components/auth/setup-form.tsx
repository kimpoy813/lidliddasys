"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldHint } from "@/components/ui/field";

/**
 * First-run setup form.
 *
 * The setup token is pasted once and used for exactly one request. The
 * administrator chooses their own password here — the system never generates a
 * default one, so there is no credential for anyone else to know.
 */
export function SetupForm() {
  const router = useRouter();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);

    const password = String(data.get("password") ?? "");
    const confirm = String(data.get("confirm") ?? "");
    if (password !== confirm) {
      setError("The two passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/setup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          token: String(data.get("token") ?? ""),
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
          password,
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Setup could not be completed.");
        return;
      }
      setDone(true);
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
    } finally {
      setLoading(false);
    }
  }

  if (done) {
    return (
      <AuthShell
        title="BaraAction is ready"
        subtitle="The first administrator account exists. Sign in to add barangay staff and begin accepting complaints."
      >
        <div className="text-center">
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-[2px] bg-[var(--success-50)] ring-1 ring-[var(--success-200)]">
            <CheckCircle2 size={20} className="text-[var(--success-600)]" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
            Setup complete
          </h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
            Sign in with the email and password you just set.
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
      title="Set up BaraAction"
      subtitle="Create the first administrator account. This page stops working once an administrator exists."
    >
      <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
        First administrator
      </h2>
      <p className="mt-1 text-[14px] leading-relaxed text-text-muted">
        The setup token is the value of <code className="font-mono text-[12px]">SETUP_TOKEN</code> in
        this deployment&apos;s environment. It is used once and never stored.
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
          <Label htmlFor="token" required>
            Setup token
          </Label>
          <Input id="token" name="token" type="password" autoComplete="off" required />
        </div>

        <div>
          <Label htmlFor="setup-name" required>
            Full name
          </Label>
          <Input id="setup-name" name="name" autoComplete="name" required />
        </div>

        <div>
          <Label htmlFor="setup-email" required>
            Official email address
          </Label>
          <Input
            id="setup-email"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="name@lidlidda.gov.ph"
            required
          />
        </div>

        <div>
          <Label htmlFor="setup-password" required>
            Password
          </Label>
          <Input
            id="setup-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
          />
          <FieldHint>At least 10 characters, stored only as a one-way hash</FieldHint>
        </div>

        <div>
          <Label htmlFor="setup-confirm" required>
            Confirm password
          </Label>
          <Input
            id="setup-confirm"
            name="confirm"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
          />
        </div>

        <Button type="submit" fullWidth size="lg" disabled={loading}>
          {loading ? "Creating account…" : "Create administrator"}
        </Button>
      </form>

      <p className="mt-6 text-center text-[13.5px] text-text-secondary">
        Already set up?{" "}
        <Link href="/sign-in" className="font-semibold text-accent-700 hover:underline">
          Sign in
        </Link>
      </p>
    </AuthShell>
  );
}
