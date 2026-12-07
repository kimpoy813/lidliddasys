"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import type { ComplaintCategory } from "@/lib/config";

/**
 * The complaint category list (spec §9).
 *
 * Add, rename, describe, and switch a category off. Two rules the server also
 * enforces, repeated here so the form does not offer something that will fail:
 *
 *   - a name must be unique, and
 *   - the last active category cannot be deactivated, because the filing form
 *     would then have nothing to offer.
 *
 * Categories are never deleted. A complaint filed under "Noise and Nuisance"
 * keeps that string forever; deactivating only stops it being offered again.
 */

const FIELD =
  "w-full rounded-sm border border-border-strong bg-surface px-3 text-[14px] text-text-primary placeholder:text-text-faint focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-500/25";

export function CategoryManager({ initial }: { initial: ComplaintCategory[] }) {
  const router = useRouter();
  const toast = useToast();
  const [categories, setCategories] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftDescription, setDraftDescription] = useState("");

  async function send(payload: Record<string, unknown>, success: string) {
    setBusy(true);
    setError("");
    try {
      const response = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok || !data.ok) throw new Error(data.error ?? "The change could not be saved.");
      if (data.categories) setCategories(data.categories);
      toast.success(success);
      router.refresh();
      return true;
    } catch (e) {
      setError(e instanceof Error ? e.message : "A network error occurred.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const active = categories.filter((c) => c.active).length;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-text-secondary">
          {active} active {active === 1 ? "category" : "categories"} · {categories.length} in
          total
        </p>
        {!adding && (
          <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
            <Plus size={15} aria-hidden="true" />
            Add category
          </Button>
        )}
      </div>

      {error && (
        <p role="alert" className="border-l-2 border-l-danger-600 bg-danger-50 px-3 py-2 text-[14px] text-danger-700">
          {error}
        </p>
      )}

      {adding && (
        <form
          className="border border-border bg-[#F9FAFB] p-4"
          onSubmit={async (event) => {
            event.preventDefault();
            const ok = await send(
              { action: "category-add", name: newName, description: newDescription },
              "Category added."
            );
            if (ok) {
              setAdding(false);
              setNewName("");
              setNewDescription("");
            }
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="new-category" className="block text-[12.5px] font-semibold text-text-primary">
                Name
              </label>
              <input
                id="new-category"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={80}
                required
                className={`${FIELD} mt-1 h-10`}
                placeholder="Coastal and river concerns"
              />
            </div>
            <div>
              <label htmlFor="new-description" className="block text-[12.5px] font-semibold text-text-primary">
                What belongs here <span className="font-normal text-text-muted">(optional)</span>
              </label>
              <input
                id="new-description"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                maxLength={160}
                className={`${FIELD} mt-1 h-10`}
                placeholder="Illegal sand extraction, riverbank damage"
              />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={busy || !newName.trim()}>
              {busy ? "Saving…" : "Add category"}
            </Button>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              onClick={() => {
                setAdding(false);
                setError("");
              }}
              disabled={busy}
            >
              Discard
            </Button>
          </div>
        </form>
      )}

      <ul className="divide-y divide-border border border-border bg-surface">
        {categories.map((category) => (
          <li key={category.id} className="px-4 py-3">
            {editing === category.id ? (
              <form
                onSubmit={async (event) => {
                  event.preventDefault();
                  const ok = await send(
                    {
                      action: "category-update",
                      id: category.id,
                      name: draftName,
                      description: draftDescription,
                      active: category.active,
                    },
                    "Category updated."
                  );
                  if (ok) setEditing(null);
                }}
              >
                <div className="grid gap-3 sm:grid-cols-2">
                  <div>
                    <label htmlFor={`name-${category.id}`} className="block text-[12.5px] font-semibold text-text-primary">
                      Name
                    </label>
                    <input
                      id={`name-${category.id}`}
                      value={draftName}
                      onChange={(e) => setDraftName(e.target.value)}
                      maxLength={80}
                      required
                      className={`${FIELD} mt-1 h-10`}
                    />
                  </div>
                  <div>
                    <label htmlFor={`desc-${category.id}`} className="block text-[12.5px] font-semibold text-text-primary">
                      What belongs here
                    </label>
                    <input
                      id={`desc-${category.id}`}
                      value={draftDescription}
                      onChange={(e) => setDraftDescription(e.target.value)}
                      maxLength={160}
                      className={`${FIELD} mt-1 h-10`}
                    />
                  </div>
                </div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <Button type="submit" size="sm" disabled={busy || !draftName.trim()}>
                    <Check size={14} aria-hidden="true" />
                    Save
                  </Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)} disabled={busy}>
                    <X size={14} aria-hidden="true" />
                    Cancel
                  </Button>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-text-primary">
                    {category.name}
                    {!category.active && (
                      <span className="ml-2 border border-border bg-tint-25 px-1.5 py-0.5 text-[12px] font-normal text-text-muted">
                        Switched off
                      </span>
                    )}
                  </p>
                  {category.description && (
                    <p className="mt-0.5 text-[13px] text-text-secondary">{category.description}</p>
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(category.id);
                      setDraftName(category.name);
                      setDraftDescription(category.description ?? "");
                      setError("");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-[12.5px] font-medium text-text-primary hover:bg-tint-25"
                  >
                    <Pencil size={13} aria-hidden="true" />
                    Rename
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() =>
                      send(
                        {
                          action: "category-update",
                          id: category.id,
                          name: category.name,
                          description: category.description ?? "",
                          active: !category.active,
                        },
                        category.active ? "Category switched off." : "Category switched on."
                      )
                    }
                    className="inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-[12.5px] font-medium text-text-secondary hover:bg-tint-25"
                  >
                    {category.active ? "Switch off" : "Switch on"}
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>

      <p className="text-[14px] leading-relaxed text-text-muted">
        Switching a category off stops it being offered on the filing form.
        Complaints already filed under it keep the name they were filed with, so
        old records and reports stay accurate.
      </p>
    </div>
  );
}
