"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { AlertCircle } from "lucide-react";
import { AuthShell } from "@/components/auth/auth-shell";
import { Button } from "@/components/ui/button";
import { Input, Label, FieldHint } from "@/components/ui/field";
import { useToast } from "@/components/ui/toast";
import { LocalizedText } from "@/components/i18n/language-provider";

/**
 * The second half of account recovery.
 *
 * The Municipal Office has set a temporary password, so the account is signed
 * in but held closed: the sign-in route sends the holder here, and both
 * workspace layouts send them back if they try to skip it. Choosing a new
 * password clears that flag and opens the account.
 *
 * The temporary password is asked for again, not assumed: it is the only proof
 * that the person at the keyboard is the one the office handed it to.
 */
export function SetPasswordForm({
  email,
  workspace,
}: {
  email: string;
  /** Where the account belongs once the new password is chosen. */
  workspace: string;
}) {
  const router = useRouter();
  const toast = useToast();
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);
    const current = String(data.get("current") ?? "");
    const password = String(data.get("password") ?? "");
    if (password !== String(data.get("confirm") ?? "")) {
      setError("The two passwords do not match.");
      toast.error("The two passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ current, password, confirm: data.get("confirm") }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Could not set the password. Try again.");
        toast.error(json.error ?? "Could not set the password. Try again.");
        return;
      }
      toast.success("Password changed. Your account is open.");
      router.push(workspace);
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
      toast.error("Could not reach the server. Check your connection and retry.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      title="Choose a new password"
      subtitle="The Municipal Office set a temporary password for this account. Choose your own to continue."
    >
      <h2 className="text-[20px] font-semibold tracking-[-0.02em] text-text-primary">
        <LocalizedText>Set your own password
        </LocalizedText>
      </h2>
      <p className="mt-1 text-[13px] text-text-muted">{email}</p>

      <form className="mt-6 space-y-4" onSubmit={handleSubmit} noValidate>
        {error && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-md border border-[var(--danger-200)] bg-danger-50 px-3 py-2.5"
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
          <Label htmlFor="current-password" required>
            <LocalizedText>Temporary password
            </LocalizedText>
          </Label>
          <Input
            id="current-password"
            name="current"
            type="password"
            autoComplete="current-password"
            placeholder="The password the office gave you"
            required
          />
          <FieldHint>
            <LocalizedText>The one-time password from the Municipal Office</LocalizedText>
          </FieldHint>
        </div>

        <div>
          <Label htmlFor="new-password" required>
            <LocalizedText>New password
            </LocalizedText>
          </Label>
          <Input
            id="new-password"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
          />
          <FieldHint>
            <LocalizedText>At least 10 characters, stored only as a one-way hash</LocalizedText>
          </FieldHint>
        </div>

        <div>
          <Label htmlFor="confirm-password" required>
            <LocalizedText>Confirm new password
            </LocalizedText>
          </Label>
          <Input
            id="confirm-password"
            name="confirm"
            type="password"
            autoComplete="new-password"
            minLength={10}
            required
          />
        </div>

        <Button type="submit" fullWidth size="lg" disabled={loading}>
          <LocalizedText>{loading ? "Saving…" : "Save new password"}</LocalizedText>
        </Button>
      </form>

      <p className="mt-6 text-[14px] leading-relaxed text-text-secondary">
        <LocalizedText>The temporary password stops working as soon as you save this one, and any
        other device that was signed in is signed out.</LocalizedText>
      </p>
    </AuthShell>
  );
}
