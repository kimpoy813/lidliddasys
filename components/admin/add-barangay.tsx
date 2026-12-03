"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label, Select } from "@/components/ui/field";

const districts = ["Poblacion", "Northern", "Southern", "Eastern", "Western"];

export function AddBarangayButton() {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    name: "",
    district: "Poblacion",
    captain: "",
    contact: "",
  });

  return (
    <>
      <Button onClick={() => setOpen(true)}>
        <Plus size={15} aria-hidden="true" />
        Add Barangay
      </Button>
      {saved && (
        <p className="mt-1 text-[13px] text-brand-green" role="status">
          {saved}
        </p>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title="Add participating barangay">
        <form
          className="space-y-4"
          onSubmit={async (event) => {
            event.preventDefault();
            setError("");
            setSaving(true);
            try {
              const res = await fetch("/api/barangays", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(form),
              });
              const json = (await res.json()) as {
                ok?: boolean;
                persisted?: boolean;
                error?: string;
              };
              if (!res.ok || !json.ok) {
                setError(json.error ?? "Could not add the barangay.");
                return;
              }
              setSaved(
                json.persisted
                  ? "Barangay added to the participating list."
                  : "Barangay captured for this demonstration session only."
              );
              setOpen(false);
              setForm({ name: "", district: "Poblacion", captain: "", contact: "" });
              router.refresh();
            } catch {
              setError("Could not reach the server. Try again.");
            } finally {
              setSaving(false);
            }
          }}
        >
          <div>
            <Label htmlFor="brgy-name" required>
              Barangay name
            </Label>
            <Input
              id="brgy-name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>
          <div>
            <Label htmlFor="brgy-district" required>
              District
            </Label>
            <Select
              id="brgy-district"
              value={form.district}
              onChange={(e) => setForm({ ...form, district: e.target.value })}
            >
              {districts.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="brgy-captain" required>
              Barangay captain
            </Label>
            <Input
              id="brgy-captain"
              value={form.captain}
              onChange={(e) => setForm({ ...form, captain: e.target.value })}
              required
            />
          </div>
          <div>
            <Label htmlFor="brgy-contact" required>
              Contact number
            </Label>
            <Input
              id="brgy-contact"
              value={form.contact}
              onChange={(e) => setForm({ ...form, contact: e.target.value })}
              className="tnum"
              required
            />
          </div>
          {error && (
            <p className="text-[12.5px] text-[var(--danger-700)]" role="alert">
              {error}
            </p>
          )}
          <p className="text-[12.5px] text-text-muted">
            New barangays are saved to the database when one is connected, so
            they appear immediately in every barangay list.
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              {saving ? "Adding…" : "Add Barangay"}
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}