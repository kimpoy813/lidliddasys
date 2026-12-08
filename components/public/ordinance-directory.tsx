"use client";

import { useId, useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { Select } from "@/components/ui/field";
import { OrdinanceRow } from "@/components/ordinance/ordinance-card";
import type { Barangay, Ordinance } from "@/lib/types";
import { LocalizedText } from "@/components/i18n/language-provider";


/**
 * The public ordinance directory.
 *
 * Two questions a visitor actually has: "what applies where I live" and "what
 * happens if I break it". The filters answer the first by barangay; the table
 * answers the second in two columns — the cost of a first offense and the
 * highest the ordinance can go.
 *
 * Filtering happens in the browser because the whole directory is public and a
 * page of ordinances is a few kilobytes — a server round trip per filter would
 * make a slow connection feel like a broken control.
 */
export function OrdinanceDirectory({
  ordinances,
  barangays,
}: {
  ordinances: Ordinance[];
  barangays: Barangay[];
}) {
  const [barangayId, setBarangayId] = useState<string>("all");
  const [subject, setSubject] = useState<string>("all");
  const [showRepealed, setShowRepealed] = useState(false);
  // A single control for "I want the detail on all of them", so nobody has to
  // click eight toggles. `null` means each row keeps its own state.
  const [expandAll, setExpandAll] = useState<boolean | null>(null);
  const subjectId = useId();
  const placeId = useId();

  const residentsOf = useMemo(
    () => barangays.filter((b) => b.active).sort((a, b) => a.name.localeCompare(b.name)),
    [barangays]
  );

  const subjects = useMemo(
    () =>
      Array.from(new Set(ordinances.map((o) => o.category))).sort((a, b) =>
        a.localeCompare(b)
      ),
    [ordinances]
  );

  const visible = useMemo(() => {
    const inBarangay = (o: Ordinance) =>
      o.enactingBody === "Sangguniang Bayan" || o.barangayId === barangayId;

    return ordinances
      .filter((o) => showRepealed || o.status !== "Repealed")
      .filter((o) => barangayId === "all" || inBarangay(o))
      .filter((o) => subject === "all" || o.category === subject)
      // The ordinance that governs the selected barangay ranks above a
      // municipal ordinance on the same subject: it is the more specific rule
      // and usually the one with the smaller fine.
      .sort((a, b) => {
        if (barangayId !== "all") {
          const aLocal = a.enactingBody === "Sangguniang Barangay" ? 0 : 1;
          const bLocal = b.enactingBody === "Sangguniang Barangay" ? 0 : 1;
          if (aLocal !== bLocal) return aLocal - bLocal;
        }
        if (a.category !== b.category) return a.category.localeCompare(b.category);
        return a.number.localeCompare(b.number);
      });
  }, [ordinances, barangayId, subject, showRepealed]);

  const scopeFor = (o: Ordinance) =>
    o.enactingBody === "Sangguniang Bayan"
      ? "All barangays"
      : `Barangay ${barangays.find((b) => b.id === o.barangayId)?.name ?? "not set"}`;

  const selected = barangays.find((b) => b.id === barangayId);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="w-full sm:w-[240px]">
          <label htmlFor={placeId} className="mb-1.5 block text-[12.5px] font-medium text-text-muted">
            <LocalizedText>Your barangay
          </LocalizedText></label>
          <Select
            id={placeId}
            value={barangayId}
            onChange={(e) => setBarangayId(e.target.value)}
          >
            <option value="all" data-localize-option="true">All barangays</option>
            {residentsOf.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-full sm:w-[220px]">
          <label htmlFor={subjectId} className="mb-1.5 block text-[12.5px] font-medium text-text-muted">
            <LocalizedText>Subject
          </LocalizedText></label>
          <Select
            id={subjectId}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          >
            <option value="all" data-localize-option="true">All subjects</option>
            {subjects.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
          </Select>
        </div>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 pb-1 text-[13px] text-text-secondary sm:min-h-9">
          <input
            type="checkbox"
            checked={showRepealed}
            onChange={(e) => setShowRepealed(e.target.checked)}
            className="h-4 w-4 rounded-[4px] border-border-strong accent-[var(--accent-600)]"
          />
          <LocalizedText>Include repealed
        </LocalizedText></label>
        <p className="text-[12.5px] text-text-muted sm:ml-auto sm:pb-2" aria-live="polite">
          {visible.length} <LocalizedText>{visible.length === 1 ? "ordinance" : "ordinances"}</LocalizedText>
          {selected ? <> <LocalizedText>in Barangay </LocalizedText>{selected.name}</> : null}
        </p>
      </div>

      {selected && (
        <div className="mt-4 flex items-start gap-2.5 rounded-md border border-border-tint bg-tint-50 px-3.5 py-2.5">
          <span className="flex h-[1.55em] shrink-0 items-center text-text-muted" aria-hidden="true">
            <MapPin size={14} />
          </span>
          <p className="text-[14px] leading-relaxed text-text-secondary">
            <LocalizedText>In </LocalizedText><span className="font-medium text-text-primary"><LocalizedText>Barangay </LocalizedText>{selected.name}</span><LocalizedText>, the
            barangay&rsquo;s own ordinances come first, then the municipal ordinances that cover
            every barangay. Where both cover the same act, the barangay ordinance is the more
            specific rule.
          </LocalizedText></p>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="mt-6 rounded-lg border border-border bg-surface px-5 py-10 text-center shadow-xs">
          <p className="text-[14px] font-medium text-text-primary">
            <LocalizedText>No ordinance matches this filter
          </LocalizedText></p>
          <p className="mx-auto mt-1 max-w-[42ch] text-[14px] leading-relaxed text-text-muted">
            <LocalizedText>Try another subject, or choose all barangays. The municipal ordinances apply everywhere
            in Lidlidda.
          </LocalizedText></p>
        </div>
      ) : (
        <>
          <div className="mt-5 flex items-center justify-between gap-3">
            <p className="text-[12.5px] text-text-muted">
              <LocalizedText>Each row shows what a first offense costs. Open one for the full text.
            </LocalizedText></p>
            <button
              type="button"
              onClick={() => setExpandAll(expandAll === true ? false : true)}
              className="inline-flex min-h-9 shrink-0 items-center rounded-md px-2.5 text-[13px] font-medium text-brand-blue transition-colors hover:bg-[var(--gray-100)] hover:text-accent-700"
            >
              <LocalizedText>{expandAll === true ? "Hide all" : "Read everything"}</LocalizedText>
            </button>
          </div>

          <div className="mt-2 overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-border bg-[var(--gray-50)]">
                    <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-text-muted">
                      <LocalizedText>Ordinance
                    </LocalizedText></th>
                    <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-text-muted">
                      <LocalizedText>Applies to
                    </LocalizedText></th>
                    <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-text-muted">
                      <LocalizedText>First offense
                    </LocalizedText></th>
                    <th scope="col" className="px-4 py-2.5 text-[12px] font-medium text-text-muted">
                      <LocalizedText>Highest
                    </LocalizedText></th>
                    <th scope="col" className="px-4 py-2.5 text-right text-[12px] font-medium text-text-muted">
                      <span className="sr-only"><LocalizedText>Full text</LocalizedText></span>
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {visible.map((o) => (
                    <OrdinanceRow
                      key={`${o.id}-${expandAll}`}
                      ordinance={o}
                      scope={scopeFor(o)}
                      defaultOpen={expandAll === true}
                    />
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
