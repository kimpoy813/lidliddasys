"use client";

import { useId, useMemo, useState } from "react";
import { MapPin } from "lucide-react";
import { Select } from "@/components/ui/field";
import { OrdinanceCard } from "@/components/ordinance/ordinance-card";
import type { Barangay, Ordinance } from "@/lib/types";

/**
 * The public ordinance directory.
 *
 * Two questions a visitor actually has: "what applies where I live" and "what
 * happens if I break it". The filter answers the first by barangay, and the
 * cards answer the second with the penalty table.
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
      ? "Applies to all barangays"
      : `Barangay ${barangays.find((b) => b.id === o.barangayId)?.name ?? "not set"}`;

  const selected = barangays.find((b) => b.id === barangayId);

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
        <div className="w-full sm:w-[260px]">
          <label htmlFor={placeId} className="mb-1.5 block text-[12.5px] font-medium text-text-muted">
            Your barangay
          </label>
          <Select
            id={placeId}
            value={barangayId}
            onChange={(e) => setBarangayId(e.target.value)}
          >
            <option value="all">All barangays</option>
            {residentsOf.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </Select>
        </div>
        <div className="w-full sm:w-[230px]">
          <label htmlFor={subjectId} className="mb-1.5 block text-[12.5px] font-medium text-text-muted">
            Subject
          </label>
          <Select
            id={subjectId}
            value={subject}
            onChange={(e) => setSubject(e.target.value)}
          >
            <option value="all">All subjects</option>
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
            className="h-4 w-4 rounded-[4px] border-border-strong accent-[#2551B8]"
          />
          Include repealed ordinances
        </label>
        <p className="text-[12.5px] text-text-muted sm:ml-auto sm:pb-2" aria-live="polite">
          {visible.length} {visible.length === 1 ? "ordinance" : "ordinances"}
          {selected ? <> in Barangay {selected.name}</> : null}
        </p>
      </div>

      {selected && (
        <div className="mt-4 flex items-start gap-2.5 rounded-md border border-border-tint bg-tint-50 px-3.5 py-3">
          <span className="flex h-[1.55em] shrink-0 items-center text-text-muted" aria-hidden="true">
            <MapPin size={14} />
          </span>
          <p className="text-[12.5px] leading-relaxed text-text-secondary">
            These are the ordinances that apply in{" "}
            <span className="font-medium text-text-primary">Barangay {selected.name}</span>:
            the barangay&rsquo;s own ordinances first, then the municipal
            ordinances that cover every barangay in Lidlidda. Where both cover
            the same act, the barangay ordinance is the more specific rule and
            the municipal ordinance still applies if the barangay one is silent.
          </p>
        </div>
      )}

      {visible.length === 0 ? (
        <div className="mt-6 rounded-lg border border-border bg-surface px-5 py-10 text-center shadow-xs">
          <p className="text-[14px] font-medium text-text-primary">
            No ordinance matches this filter
          </p>
          <p className="mx-auto mt-1 max-w-[42ch] text-[13px] leading-relaxed text-text-muted">
            Try another subject, or choose all barangays. The municipal
            ordinances apply everywhere in Lidlidda.
          </p>
        </div>
      ) : (
        <div className="mt-6 grid gap-4">
          {visible.map((o) => (
            <OrdinanceCard key={o.id} ordinance={o} scope={scopeFor(o)} />
          ))}
        </div>
      )}
    </div>
  );
}
