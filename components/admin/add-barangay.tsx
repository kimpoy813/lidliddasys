"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog } from "@/components/ui/dialog";
import { Input, Label, Select } from "@/components/ui/field";

const districts = ["Poblacion", "Northern", "Southern", "Eastern", "Western"];

export function AddBarangayButton() {
  const [open, setOpen] = useState(false);
  const [saved, setSaved] = useState(false);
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
        <p className="mt-1 text-[12px] text-brand-green" role="status">
          Barangay details captured for this session.
        </p>
      )}
      <Dialog open={open} onClose={() => setOpen(false)} title="Add participating barangay">
        <form
          className="space-y-4"
          onSubmit={(event) => {
            event.preventDefault();
            setSaved(true);
            setOpen(false);
            setForm({ name: "", district: "Poblacion", captain: "", contact: "" });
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
          <p className="text-[11.5px] text-text-muted">
            Demonstration mode: new barangays are not persisted to the database.
          </p>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="secondary" size="sm" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" size="sm">
              Add Barangay
            </Button>
          </div>
        </form>
      </Dialog>
    </>
  );
}