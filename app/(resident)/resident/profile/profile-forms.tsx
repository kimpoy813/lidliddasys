"use client";

import { useRouter } from "next/navigation";
import { Input, Label, Select } from "@/components/ui/field";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import type { Barangay, User } from "@/lib/types";

/**
 * Resident profile editor.
 *
 * The fields used to be static defaults inside a server component, so "Save
 * Changes" only flashed a message. They are now bound to the signed-in account
 * and POST it through the account API.
 *
 * Contact, address and barangay are editable by the resident because they are
 * what the complaint form fills in for them. While they were office-managed and
 * read-only, a resident who signed up themselves had no way to tell the system
 * their number, so every complaint asked for it again.
 */
export function ProfileForm({
  user,
  barangays,
}: {
  user: User;
  barangays: Barangay[];
}) {
  const router = useRouter();
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  async function save(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const data = new FormData(event.currentTarget);
    try {
      const res = await fetch("/api/account/profile", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: `${data.get("firstName") ?? ""} ${data.get("lastName") ?? ""}`.trim(),
          email: String(data.get("email") ?? user.email),
          contact: String(data.get("contact") ?? ""),
          address: String(data.get("address") ?? ""),
          // The resident's home barangay. Sent for residents only; the API
          // ignores it for staff accounts.
          ...(user.role === "resident"
            ? { barangayId: String(data.get("barangayId") ?? "") }
            : {}),
        }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !json.ok) {
        setError(json.error ?? "Could not save your details.");
        return;
      }
      setSaved(true);
      window.setTimeout(() => setSaved(false), 5000);
      router.refresh();
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
    }
  }

  return (
    <form
      onSubmit={save}
      className="rounded-lg border border-border bg-surface shadow-xs"
      noValidate
    >
      <div className="border-b border-border px-5 py-4">
        <h2 className="text-[15px] font-semibold text-text-primary">Personal information</h2>
        <p className="mt-0.5 text-[12.5px] text-text-muted">
          These details are used when the barangay office contacts you.
        </p>
      </div>
      <div className="p-5">
      <div className="grid sm:grid-cols-2 gap-4">
        <div>
          <Label htmlFor="profile-first">First name</Label>
          <Input
            id="profile-first"
            name="firstName"
            defaultValue={user.name.split(" ")[0] ?? ""}
          />
        </div>
        <div>
          <Label htmlFor="profile-last">Last name</Label>
          <Input
            id="profile-last"
            name="lastName"
            defaultValue={user.name.split(" ").slice(1).join(" ")}
          />
        </div>
        <div>
          <Label htmlFor="profile-email">Email address</Label>
          <Input
            id="profile-email"
            name="email"
            type="email"
            defaultValue={user.email}
          />
        </div>
        <div>
          <Label htmlFor="profile-contact">Mobile number</Label>
          <Input
            id="profile-contact"
            name="contact"
            type="tel"
            inputMode="tel"
            defaultValue={user.contact ?? ""}
            className="tnum"
            placeholder="09XX XXX XXXX"
            autoComplete="tel"
          />
        </div>
        <div>
          <Label htmlFor="profile-barangay">Barangay</Label>
          <Select
            id="profile-barangay"
            name="barangayId"
            defaultValue={user.barangayId ?? ""}
            disabled={user.role !== "resident"}
          >
            <option value="">Not set</option>
            {barangays.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label htmlFor="profile-address">Home address</Label>
          <Input
            id="profile-address"
            name="address"
            defaultValue={user.address ?? ""}
            placeholder="Purok, street, or sitio"
            autoComplete="street-address"
          />
        </div>
      </div>
      <p className="mt-3 text-[12.5px] text-text-muted">
        Your name, contact number, address and barangay are filled in
        automatically when you file a complaint, so you do not have to type them
        again. Keep them current.
      </p>
      </div>
      <div className="flex items-center justify-end gap-3 border-t border-border px-5 py-4">
        {error && (
          <span role="alert" className="mr-auto text-[12.5px] text-[var(--danger-700)]">
            {error}
          </span>
        )}
        <span
          className={`text-[13px] text-brand-green ${saved ? "visible" : "invisible"}`}
          role="status"
          aria-live="polite"
        >
          {saved ? "Profile saved." : "\u00A0"}
        </span>
        <Button type="submit" size="sm">Save Changes</Button>
      </div>
    </form>
  );
}
