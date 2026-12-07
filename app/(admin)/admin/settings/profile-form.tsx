"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";

/**
 * Edits the signed-in administrator's own name and email.
 *
 * The server route re-reads the session and only ever writes to that user's
 * row, so a crafted request cannot change somebody else's account.
 */
export function AdminProfileForm({
  id,
  name: initialName,
  email: initialEmail,
  roleLabel,
}: {
  id: string;
  name: string;
  email: string;
  roleLabel: string;
}) {
  const [state, setState] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState("");

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);
    setState("saving");
    try {
      const res = await fetch("/api/account/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: String(data.get("name") ?? ""),
          email: String(data.get("email") ?? ""),
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Could not save your details.");
        setState("idle");
        return;
      }
      setState("saved");
      window.setTimeout(() => setState("idle"), 6000);
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
      setState("idle");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-sm border border-border bg-surface"
      noValidate
    >
      <div className="border-b border-border px-5 py-4">
        <h2 className="text-[15px] font-semibold text-text-primary">Profile information</h2>
        <p className="mt-0.5 text-[12.5px] text-text-muted">
          These details appear on the records you sign.
        </p>
      </div>

      <div className="grid gap-4 p-5 sm:grid-cols-2">
        <div>
          <Label htmlFor="settings-name">Full name</Label>
          <Input id="settings-name" name="name" defaultValue={initialName} required />
        </div>
        <div>
          <Label htmlFor="settings-email">Email address</Label>
          <Input id="settings-email" name="email" type="email" defaultValue={initialEmail} required />
          <input type="hidden" name="id" value={id} />
        </div>
        <div>
          <Label htmlFor="settings-contact">Contact number</Label>
          <Input id="settings-contact" defaultValue="(077) 633-0100" className="tnum" readOnly />
        </div>
        <div>
          <Label htmlFor="settings-role">Role</Label>
          <Input id="settings-role" defaultValue={roleLabel} disabled />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3 border-t border-border px-5 py-4">
        {error && (
          <span role="alert" className="mr-auto text-[12.5px] text-[var(--danger-700)]">
            {error}
          </span>
        )}
        <span
          className={`text-[13.5px] text-[var(--success-700)] ${state === "saved" ? "visible" : "invisible"}`}
          role="status"
          aria-live="polite"
        >
          {state === "saved" ? "Profile details updated." : "\u00A0"}
        </span>
        <Button type="submit" size="sm" disabled={state === "saving"}>
          {state === "saving" ? "Saving…" : "Save Changes"}
        </Button>
      </div>
    </form>
  );
}
