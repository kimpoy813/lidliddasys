"use client";

import { useState } from "react";
import { Button } from "./button";
import { Input, Label, FieldHint } from "./field";
import { LocalizedText } from "@/components/i18n/language-provider";


/**
 * Password change form.
 *
 * A client component because it posts to the API and reports the server's
 * answer. The previous version reused a generic settings section whose handler
 * could not cross the server/client boundary, which threw at request time.
 */
export function PasswordForm({
  idPrefix = "pw",
  title = "Change password",
}: {
  idPrefix?: string;
  title?: string;
}) {
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");

  const currentId = `${idPrefix}-current-password`;
  const newId = `${idPrefix}-new-password`;
  const confirmId = `${idPrefix}-confirm-password`;

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const form = event.currentTarget;
    const data = new FormData(form);
    const password = String(data.get(newId) ?? "");

    if (password !== String(data.get(confirmId) ?? "")) {
      setError("The two new passwords do not match.");
      return;
    }

    setState("saving");
    try {
      const res = await fetch("/api/account/password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          current: String(data.get(currentId) ?? ""),
          password,
          confirm: String(data.get(confirmId) ?? ""),
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Could not update the password.");
        setState("idle");
        return;
      }
      form.reset();
      setState("saved");
      window.setTimeout(() => setState("idle"), 6000);
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
      setState("idle");
    }
  }

  return (
    <form
      className="rounded-lg border border-border bg-surface shadow-xs"
      onSubmit={handleSubmit}
      noValidate
    >
      <div className="border-b border-border px-5 py-4">
        <h2 className="text-[15px] font-semibold text-text-primary"><LocalizedText>{title}</LocalizedText></h2>
        <p className="mt-0.5 text-[12.5px] text-text-muted">
          <LocalizedText>Changing the password signs other devices out.
        </LocalizedText></p>
      </div>

      <div className="space-y-4 p-5">
        <div>
          <Label htmlFor={currentId}><LocalizedText>Current password</LocalizedText></Label>
          <Input id={currentId} name={currentId} type="password" autoComplete="current-password" required />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <Label htmlFor={newId}><LocalizedText>New password</LocalizedText></Label>
            <Input id={newId} name={newId} type="password" autoComplete="new-password" minLength={10} required />
          </div>
          <div>
            <Label htmlFor={confirmId}><LocalizedText>Confirm new password</LocalizedText></Label>
            <Input id={confirmId} name={confirmId} type="password" autoComplete="new-password" minLength={10} required />
          </div>
        </div>
        <FieldHint><LocalizedText>At least 10 characters</LocalizedText></FieldHint>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-border px-5 py-4">
        {error && (
          <span role="alert" className="mr-auto text-[12.5px] text-[var(--danger-700)]">
            <LocalizedText>{error}</LocalizedText>
          </span>
        )}
        <span
          className={`text-[13px] text-brand-green ${state === "saved" ? "visible" : "invisible"}`}
          role="status"
          aria-live="polite"
        >
          {state === "saved" ? <LocalizedText>Password updated. Other devices signed out.</LocalizedText> : "\u00A0"}
        </span>
        <Button type="submit" size="sm" disabled={state === "saving"}>
          <LocalizedText>{state === "saving" ? "Updating…" : "Update Password"}</LocalizedText>
        </Button>
      </div>
    </form>
  );
}
