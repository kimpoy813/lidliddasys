"use client";

import { useState } from "react";
import { Dialog } from "@/components/ui/dialog";
import { LOCALES, translate, type Locale } from "@/lib/i18n";

const languageNames: Record<Locale, string> = {
  en: "English",
  tl: "Tagalog",
  ilo: "Iloko",
};

export function LanguageChoiceDialog({
  open,
  initialLocale,
  onChoose,
}: {
  open: boolean;
  initialLocale: Locale;
  onChoose: (locale: Locale) => void;
}) {
  const [selected, setSelected] = useState<Locale | null>(null);
  const activeLocale = selected ?? initialLocale;
  const t = (message: string) => translate(activeLocale, message);

  return (
    <Dialog
      open={open}
      onClose={() => undefined}
      title={selected
        ? t("Choose your language")
        : "Choose your language · Pumili ng wika · Agpili ti pagsasao"}
      showCloseButton={false}
    >
      <div className="space-y-4">
        <p className="text-[14px] leading-relaxed text-text-secondary">
          {selected ? t("Choose a language for BaraAction. You can change it later from the language menu.") : (
            <span>
              <span lang="en">Choose a language for BaraAction. You can change it later.</span>
              <span aria-hidden="true"> · </span>
              <span lang="tl">Pumili ng wika para sa BaraAction. Maaari mo itong palitan anumang oras.</span>
              <span aria-hidden="true"> · </span>
              <span lang="ilo">Agpili ti pagsasao para iti BaraAction. Mabalinmo a sukatan iti aniaman a tiempo.</span>
            </span>
          )}
        </p>
        <fieldset className="space-y-2">
          <legend className="sr-only">{selected ? t("Language") : "Language · Wika · Pagsasao"}</legend>
          {LOCALES.map((locale) => (
            <label
              key={locale}
              className={`flex min-h-12 cursor-pointer items-center gap-3 rounded-md border px-3.5 py-2.5 transition-colors ${
                selected === locale
                  ? "border-accent-500 bg-accent-50"
                  : "border-border bg-surface hover:bg-tint-25"
              }`}
            >
              <input
                type="radio"
                name="first-visit-language"
                value={locale}
                checked={selected === locale}
                onChange={() => setSelected(locale)}
                className="h-4 w-4 accent-[var(--accent-600)]"
              />
              <span className="text-[14px] font-medium text-text-primary">
                {languageNames[locale]}
              </span>
              <span className="ml-auto text-[12px] text-text-muted" lang={locale}>
                {locale === "tl" ? "Filipino" : locale === "ilo" ? "Pagsasao nga Iloko" : "English"}
              </span>
            </label>
          ))}
        </fieldset>
        <p className="rounded-md border border-border-tint bg-tint-25 px-3 py-2.5 text-[14px] leading-relaxed text-text-secondary">
          {selected ? t("Tagalog and Iloko translations are drafts for local municipal review. English is the source text.") : (
            <span>
              <span lang="en">Tagalog and Iloko are draft translations for local review.</span>
              <span aria-hidden="true"> · </span>
              <span lang="tl">Burador para sa lokal na pagsusuri ang mga salin sa Tagalog at Iloko.</span>
              <span aria-hidden="true"> · </span>
              <span lang="ilo">Draft para iti lokal a panagsukimat dagiti patarus iti Tagalog ken Iloko.</span>
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={() => selected && onChoose(selected)}
          disabled={!selected}
          className="inline-flex h-11 w-full items-center justify-center rounded-md bg-primary px-4 text-[14px] font-medium text-white transition-colors hover:bg-primary-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {selected ? t("Continue in this language") : "Choose a language · Pumili ng wika · Agpili ti pagsasao"}
        </button>
        <p className="text-center text-[11.5px] text-text-muted">
          {selected ? t("Language saved on this device") : "Your choice is saved on this device · Naka-save sa device na ito · Maidulin ti pilim iti daytoy nga aparato"}
        </p>
      </div>
    </Dialog>
  );
}
