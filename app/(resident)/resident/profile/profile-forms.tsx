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
 * and PATCH it through the users API.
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
      className="rounded-sm border border-border bg-surface"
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
            defaultValue={user.contact ?? ""}
            className="tnum"
            readOnly
          />
        </div>
        <div>
          <Label htmlFor="profile-barangay">Barangay</Label>
          <Select
            id="profile-barangay"
            defaultValue={user.barangayId ?? ""}
            disabled
          >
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
            defaultValue={user.address ?? ""}
            readOnly
          />
        </div>
      </div>
      <p className="mt-3 text-[12.5px] text-text-muted">
        Contact number, barangay, and address are changed by your barangay
        office so complaints stay matched to the right record.
      </p>
      </div>
      <div className="flex items-center justify-end gap-3 border-t border-border px-5 py-4">
        {error && (
          <span role="alert" className="mr-auto text-[12.5px] text-[var(--danger-700)]">
            {error}
          </span>
        )}
        <span
          className={`text-[13.5px] text-[var(--success-700)] ${saved ? "visible" : "invisible"}`}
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
