"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { Pencil } from "lucide-react";
import type { Barangay } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label, Textarea } from "@/components/ui/field";
import { LocalizedText } from "@/components/i18n/language-provider";
import { RowActionButton } from "@/components/admin/row-action-button";
import { useToast } from "@/components/ui/toast";

type EditForm = Pick<Barangay, "district" | "captain" | "contact" | "address">;

function formFor(barangay: Barangay): EditForm {
  return {
    district: barangay.district,
    captain: barangay.captain,
    contact: barangay.contact,
    address: barangay.address,
  };
}

/** Edit office metadata without changing the barangay's identity or history. */
export function EditBarangayButton({ barangay }: { barangay: Barangay }) {
  const router = useRouter();
  const toast = useToast();
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [form, setForm] = useState<EditForm>(() => formFor(barangay));

  function openEditor() {
    setForm(formFor(barangay));
    setError("");
    setOpen(true);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    try {
      const response = await fetch(`/api/barangays/${encodeURIComponent(barangay.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = (await response.json()) as { ok?: boolean; error?: string };
      if (!response.ok || !json.ok) {
        setError(json.error ?? "Could not save the barangay details.");
        toast.error(json.error ?? "Could not save the barangay details.");
        return;
      }
      toast.success(`Details saved for ${barangay.name}.`);
      setOpen(false);
      router.refresh();
    } catch {
      setError("Could not reach the server. Try again.");
      toast.error("Could not reach the server. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      <RowActionButton
        label={`Edit office and contact details for ${barangay.name}`}
        icon={Pencil}
        tone="primary"
        onClick={openEditor}
      />
      <Dialog open={open} onClose={() => setOpen(false)} title={`Edit ${barangay.name}`}>
        <form className="space-y-4" onSubmit={save}>
          <p className="text-[12.5px] leading-5 text-text-muted">
            <LocalizedText>
              Update the office and contact details. The barangay name, population, and complaint
              links will not change. Use the status action in the directory to make it active or inactive.
            </LocalizedText>
          </p>
          <div>
            <Label htmlFor="edit-barangay-district" required>
              <LocalizedText>District</LocalizedText>
            </Label>
            <Input
              id="edit-barangay-district"
              value={form.district}
              onChange={(event) => setForm({ ...form, district: event.target.value })}
              required
              maxLength={80}
            />
          </div>
          <div>
            <Label htmlFor="edit-barangay-captain" required>
              <LocalizedText>Captain / office</LocalizedText>
            </Label>
            <Input
              id="edit-barangay-captain"
              value={form.captain}
              onChange={(event) => setForm({ ...form, captain: event.target.value })}
              required
              maxLength={160}
            />
          </div>
          <div>
            <Label htmlFor="edit-barangay-contact" required>
              <LocalizedText>Contact number</LocalizedText>
            </Label>
            <Input
              id="edit-barangay-contact"
              value={form.contact}
              onChange={(event) => setForm({ ...form, contact: event.target.value })}
              className="tnum"
              required
              maxLength={80}
            />
          </div>
          <div>
            <Label htmlFor="edit-barangay-address" required>
              <LocalizedText>Office address</LocalizedText>
            </Label>
            <Textarea
              id="edit-barangay-address"
              value={form.address}
              onChange={(event) => setForm({ ...form, address: event.target.value })}
              required
              maxLength={300}
              rows={3}
            />
          </div>
          {error && (
            <p className="text-[12.5px] text-[var(--danger-700)]" role="alert">
              <LocalizedText>{error}</LocalizedText>
            </p>
          )}
          <p className="text-[12.5px] text-text-muted">
            <LocalizedText>
              Keep Not recorded until verified office details are available.
            </LocalizedText>
          </p>
          <div className="flex justify-end gap-2">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setOpen(false)}
              disabled={saving}
            >
              <LocalizedText>Cancel</LocalizedText>
            </Button>
            <Button type="submit" size="sm" disabled={saving}>
              <LocalizedText>{saving ? "Saving…" : "Save changes"}</LocalizedText>
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}
