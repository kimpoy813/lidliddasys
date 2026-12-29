"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Plus, Pencil, Check, X, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/components/ui/toast";
import type { ComplaintCategory } from "@/lib/config";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";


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
  "form-control-size form-control-text w-full rounded-sm border border-border-strong bg-surface px-3 text-[14px] text-text-primary placeholder:text-text-faint focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-500/25";

export function CategoryManager({ initial }: { initial: ComplaintCategory[] }) {
  const router = useRouter();
  const toast = useToast();
  const t = useTranslation();
  const [categories, setCategories] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [adding, setAdding] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [draftName, setDraftName] = useState("");
  const [draftDescription, setDraftDescription] = useState("");
  const [query, setQuery] = useState("");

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
      toast.error(e instanceof Error ? e.message : "A network error occurred.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  const active = categories.filter((c) => c.active).length;
  // A live filter for the list: the directory is short today, but it grows
  // every year a municipality keeps filing, and scanning for a name is the
  // first thing a clerk does before adding a duplicate.
  const visibleCategories = categories.filter(
    (c) =>
      !query.trim() ||
      c.name.toLowerCase().includes(query.trim().toLowerCase()) ||
      (c.description ?? "").toLowerCase().includes(query.trim().toLowerCase())
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-text-secondary">
          <LocalizedText
            message={active === 1
              ? "{count} active category · {total} in total"
              : "{count} active categories · {total} in total"}
            values={{ count: active, total: categories.length }}
          />
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={14}
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-faint"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t("Filter by name or description")}
              aria-label={t("Filter categories")}
              className={`${FIELD} h-10 w-full pl-8 sm:w-[260px]`}
            />
          </div>
          {!adding && (
            <Button size="sm" variant="secondary" onClick={() => setAdding(true)}>
              <Plus size={15} aria-hidden="true" />
              <LocalizedText>Add category
            </LocalizedText></Button>
          )}
        </div>
      </div>

      {error && (
        <p role="alert" className="border-l-2 border-l-danger-600 bg-danger-50 px-3 py-2 text-[14px] text-danger-700">
          <LocalizedText>{error}</LocalizedText>
        </p>
      )}

      {adding && (
        <form
          className="border border-border bg-[var(--gray-50)] p-4"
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
                <LocalizedText>Name
              </LocalizedText></label>
              <input
                id="new-category"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                maxLength={80}
                required
                className={`${FIELD} mt-1 h-10`}
                placeholder={t("Coastal and river concerns")}
              />
            </div>
            <div>
              <label htmlFor="new-description" className="block text-[12.5px] font-semibold text-text-primary">
                <LocalizedText>What belongs here </LocalizedText><span className="font-normal text-text-muted"><LocalizedText>(optional)</LocalizedText></span>
              </label>
              <input
                id="new-description"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                maxLength={160}
                className={`${FIELD} mt-1 h-10`}
                placeholder={t("Illegal sand extraction, riverbank damage")}
              />
            </div>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <Button type="submit" size="sm" disabled={busy || !newName.trim()}>
              <LocalizedText>{busy ? "Saving…" : "Add category"}</LocalizedText>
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
              <LocalizedText>Discard
            </LocalizedText></Button>
          </div>
        </form>
      )}

      {visibleCategories.length === 0 && categories.length > 0 && (
        <p className="rounded-lg border border-dashed border-border-strong bg-surface px-4 py-6 text-center text-[13.5px] text-text-muted">
          <LocalizedText message="No category matches that filter. Clear the search to see all {total}." values={{ total: categories.length }} />
        </p>
      )}

      <ul className="divide-y divide-border border border-border bg-surface shadow-xs">
        {visibleCategories.map((category) => (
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
                      <LocalizedText>Name
                    </LocalizedText></label>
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
                      <LocalizedText>What belongs here
                    </LocalizedText></label>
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
                    <LocalizedText>Save
                  </LocalizedText></Button>
                  <Button type="button" size="sm" variant="ghost" onClick={() => setEditing(null)} disabled={busy}>
                    <X size={14} aria-hidden="true" />
                    <LocalizedText>Cancel
                  </LocalizedText></Button>
                </div>
              </form>
            ) : (
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-text-primary">
                    {category.name}
                    {!category.active && (
                      <span className="ml-2 border border-border bg-tint-25 px-1.5 py-0.5 text-[12px] font-normal text-text-muted">
                        <LocalizedText>Switched off
                      </LocalizedText></span>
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
                    className="touch-target-compact inline-flex items-center gap-1.5 rounded-sm border border-border-strong bg-surface px-2.5 py-1.5 text-[12.5px] font-medium text-text-primary hover:bg-tint-25"
                  >
                    <Pencil size={13} aria-hidden="true" />
                    <LocalizedText>Rename
                  </LocalizedText></button>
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
                    className="touch-target-compact inline-flex items-center gap-1.5 rounded-sm px-2.5 py-1.5 text-[12.5px] font-medium text-text-secondary hover:bg-tint-25"
                  >
                    <LocalizedText>{category.active ? "Switch off" : "Switch on"}</LocalizedText>
                  </button>
                </div>
              </div>
            )}
          </li>
        ))}
      </ul>

      <p className="text-[14px] leading-relaxed text-text-muted">
        <LocalizedText>Switching a category off stops it being offered on the filing form.
        Complaints already filed under it keep the name they were filed with, so
        old records and reports stay accurate.
      </LocalizedText></p>
    </div>
  );
}
