"use client";

import { useState, type ReactNode } from "react";
import { Button } from "./button";

export function SettingsSection({
  title,
  children,
  saveLabel = "Save Changes",
  confirmation = "Saved.",
  onSave,
}: {
  title: string;
  children: ReactNode;
  saveLabel?: string;
  confirmation?: string;
  /** Persist the section. Without it the section is display-only. */
  onSave?: (data: FormData) => Promise<void> | void;
}) {
  const [saved, setSaved] = useState(false);
  const [saving, setSaving] = useState(false);

  return (
    <form
      className="rounded-lg border border-border bg-surface shadow-xs"
      onSubmit={async (event) => {
        event.preventDefault();
        if (onSave) {
          setSaving(true);
          try {
            await onSave(new FormData(event.currentTarget));
          } finally {
            setSaving(false);
          }
        }
        setSaved(true);
        window.setTimeout(() => setSaved(false), 5000);
      }}
    >
      <div className="px-5 py-4 border-b border-border">
        <h2 className="text-[15px] font-semibold text-text-primary">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
      <div className="px-5 py-4 border-t border-border flex items-center justify-end gap-3">
        <span
          className={`text-[13px] text-brand-green ${saved ? "visible" : "invisible"}`}
          role="status"
          aria-live="polite"
        >
          {saved ? confirmation : "\u00A0"}
        </span>
        <Button type="submit" size="sm" disabled={saving}>
          {saving ? "Saving…" : saveLabel}
        </Button>
      </div>
    </form>
  );
}