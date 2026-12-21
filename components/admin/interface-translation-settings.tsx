"use client";

import { useState } from "react";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";
import { useToast } from "@/components/ui/toast";

/** Municipality-wide switch for the Tagalog and Iloko interface drafts. */
export function InterfaceTranslationSettings({
  initialEnabled,
}: {
  initialEnabled: boolean;
}) {
  const t = useTranslation();
  const toast = useToast();
  const [enabled, setEnabled] = useState(initialEnabled);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function save(next: boolean) {
    if (saving) return;
    const previous = enabled;
    setEnabled(next);
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/admin/config", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "interface-translations", enabled: next }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
      };
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "The change could not be saved. Please try again.");
      }

      // The setting is read by the root server layout. A full reload ensures
      // this tab immediately applies the new global state; other visitors pick
      // it up on their next page load.
      // The reload below is the confirmation mechanism for this global
      // setting; a toast fired here would die with the page before it could
      // be read. The switch state itself (now settled) is the visible result,
      // and the reload applies the change everywhere at once.
      window.location.reload();
    } catch (cause) {
      setEnabled(previous);
      setError(cause instanceof Error ? cause.message : "Could not reach the server. Check your connection and retry.");
      toast.error("The translation setting could not be saved.");
      setSaving(false);
    }
  }

  return (
    <section
      aria-busy={saving}
      className="rounded-lg border border-border bg-surface p-5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <h2 className="text-[15px] font-semibold text-text-primary">
            <LocalizedText>Interface translations</LocalizedText>
          </h2>
          <p className="mt-1 text-[14px] leading-relaxed text-text-secondary">
            <LocalizedText>Enable or disable Tagalog and Iloko interface translations for everyone.</LocalizedText>
          </p>
        </div>
        <div className="flex shrink-0 items-center gap-3">
          <span
            id="interface-translation-state"
            className="text-[13px] font-medium text-text-secondary"
            aria-live="polite"
          >
            <LocalizedText>{enabled ? "Translations are enabled" : "Translations are disabled"}</LocalizedText>
          </span>
          <label className="touch-target-square-compact inline-flex shrink-0 cursor-pointer items-center justify-center">
            <input
              type="checkbox"
              role="switch"
              checked={enabled}
              disabled={saving}
              aria-label={t(enabled ? "Disable interface translations" : "Enable interface translations")}
              aria-describedby="interface-translation-explanation"
              onChange={(event) => void save(event.currentTarget.checked)}
              className="h-5 w-5 cursor-pointer accent-[var(--accent-600)] disabled:cursor-wait"
            />
          </label>
        </div>
      </div>

      <p
        id="interface-translation-explanation"
        className="mt-3 text-[14px] leading-relaxed text-text-muted"
      >
        <LocalizedText>When disabled, BaraAction is displayed in English and the language selector and first-visit prompt are hidden. User-entered complaint and ordinance content remains unchanged.</LocalizedText>
      </p>
      <p className="mt-2 text-[14px] leading-relaxed text-text-muted">
        <LocalizedText>Changes apply on the next page load; open pages may need to be refreshed.</LocalizedText>
      </p>

      {saving && (
        <p role="status" className="mt-3 text-[13px] text-text-muted">
          <LocalizedText>Saving…</LocalizedText>
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 border-l-2 border-l-danger-600 bg-danger-50 px-3 py-2 text-[14px] text-danger-700">
          <LocalizedText>{error}</LocalizedText>
        </p>
      )}
    </section>
  );
}
