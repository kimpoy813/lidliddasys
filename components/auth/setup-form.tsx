"use client";

import { useState } from "react";
import { useToast } from "@/components/ui/toast";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldHint } from "@/components/ui/field";
import { LocalizedText } from "@/components/i18n/language-provider";


/**
 * First-run setup form.
 *
 * The setup token is pasted once and used for exactly one request. The
 * administrator chooses their own password here — the system never generates a
 * default one, so there is no credential for anyone else to know.
 */
export function SetupForm() {
  const router = useRouter();
  const toast = useToast();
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
      toast.error("The two passwords do not match.");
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
        toast.error(json.error ?? "Setup could not be completed.");
        return;
      }
      setDone(true);
      toast.success("Administrator account created. Sign in to continue.");
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
      toast.error("Could not reach the server. Check your connection and retry.");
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
          <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-full bg-[var(--success-50)] ring-1 ring-[var(--success-200)]">
            <CheckCircle2 size={20} className="text-[var(--success-600)]" aria-hidden="true" />
          </div>
          <h2 className="mt-4 text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
            <LocalizedText>Setup complete
          </LocalizedText></h2>
          <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
            <LocalizedText>Sign in with the email and password you just set.
          </LocalizedText></p>
          <Button className="mt-6" fullWidth size="lg" onClick={() => router.push("/sign-in")}>
            <LocalizedText>Continue to sign in
          </LocalizedText></Button>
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
        <LocalizedText>First administrator
      </LocalizedText></h2>
      <p className="mt-1 text-[14px] leading-relaxed text-text-muted">
        <LocalizedText>The setup token is the value of </LocalizedText><code className="font-mono text-[12px]">SETUP_TOKEN</code> <LocalizedText>in
        this deployment&apos;s environment. It is used once and never stored.
      </LocalizedText></p>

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
          <Label htmlFor="token" required>
            <LocalizedText>Setup token
          </LocalizedText></Label>
          <Input id="token" name="token" type="password" autoComplete="off" required />
        </div>

        <div>
          <Label htmlFor="setup-name" required>
            <LocalizedText>Full name
          </LocalizedText></Label>
          <Input id="setup-name" name="name" autoComplete="name" required />
        </div>

        <div>
          <Label htmlFor="setup-email" required>
            <LocalizedText>Official email address
          </LocalizedText></Label>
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
            <LocalizedText>Password
          </LocalizedText></Label>
          <Input
            id="setup-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
          />
          <FieldHint><LocalizedText>At least 10 characters, stored only as a one-way hash</LocalizedText></FieldHint>
        </div>

        <div>
          <Label htmlFor="setup-confirm" required>
            <LocalizedText>Confirm password
          </LocalizedText></Label>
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
          <LocalizedText>{loading ? "Creating account…" : "Create administrator"}</LocalizedText>
        </Button>
      </form>

      <p className="mt-6 text-center text-[13px] text-text-secondary">
        <LocalizedText>Already set up?</LocalizedText>{" "}
        <Link href="/sign-in" className="font-semibold text-brand-blue hover:underline">
          <LocalizedText>Sign in
        </LocalizedText></Link>
      </p>
    </AuthShell>
  );
}
