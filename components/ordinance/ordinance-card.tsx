"use client";

import { useId, useState } from "react";
import { ChevronDown } from "lucide-react";
import type { Ordinance, OrdinanceStatus } from "@/lib/types";
import {
  formatCommunityService,
  formatFine,
  formatImprisonment,
  offenseLabels,
} from "@/lib/ordinances";
import { firstOffense, highestFine } from "@/components/ordinance/penalty-summary";
import { LocalizedText } from "@/components/i18n/language-provider";


/**
 * Ordinance surfaces shared by the public directory, the complaint record, and
 * the admin editor.
 *
 * Client-side because the directory is one table with a per-row "Read
 * everything" toggle. Nothing here needs a server round trip: the whole
 * directory is public and a few kilobytes, so expanding a row is the cheapest
 * possible state change.
 */

const statusStyles: Record<OrdinanceStatus, { text: string; bg: string; border: string; dot: string }> = {
  Draft: {
    text: "var(--gray-600)",
    bg: "var(--gray-100)",
    border: "var(--gray-200)",
    dot: "var(--gray-400)",
  },
  Approved: {
    text: "var(--accent-700)",
    bg: "var(--accent-50)",
    border: "var(--accent-100)",
    dot: "var(--accent-500)",
  },
  "In force": {
    text: "var(--success-700)",
    bg: "var(--success-50)",
    border: "var(--success-200)",
    dot: "var(--success-600)",
  },
  Repealed: {
    text: "var(--danger-700)",
    bg: "var(--danger-50)",
    border: "var(--danger-200)",
    dot: "var(--danger-600)",
  },
};

function ScopeText({ scope }: { scope: string }) {
  if (scope === "All barangays") return <LocalizedText>All barangays</LocalizedText>;
  if (scope === "Barangay not set") {
    return <><LocalizedText>Barangay </LocalizedText><LocalizedText>not set</LocalizedText></>;
  }
  if (scope.startsWith("Barangay ")) {
    return <><LocalizedText>Barangay </LocalizedText>{scope.slice("Barangay ".length)}</>;
  }
  return scope;
}

export function OrdinanceStatusBadge({ status }: { status: OrdinanceStatus }) {
  const style = statusStyles[status];
  return (
    <span
      className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-[3px] text-[12.5px] font-medium leading-4"
      style={{
        color: style.text,
        backgroundColor: style.bg,
        borderColor: style.border,
      }}
    >
      <span
        className="h-1.5 w-1.5 shrink-0 rounded-full"
        style={{ backgroundColor: style.dot }}
        aria-hidden="true"
      />
      <LocalizedText>{status}</LocalizedText>
    </span>
  );
}

/**
 * The exact schedule: one row per offense level, one column per consequence.
 * Shown inside the expanded row for anyone contesting a citation, where the
 * precise figure and the absence of a penalty both matter.
 */
export function PenaltyTable({ ordinance }: { ordinance: Ordinance }) {
  return (
    <div className="overflow-x-auto rounded-md border border-border-tint">
      <table className="w-full border-collapse text-left text-[13px]">
        <caption className="sr-only"><LocalizedText>Penalties for </LocalizedText>{ordinance.number}<LocalizedText>, by offense</LocalizedText></caption>
        <thead>
          <tr className="border-b border-border bg-[var(--gray-50)]">
            <th scope="col" className="px-3 py-2 text-[11.5px] font-medium text-text-muted"><LocalizedText>Offense</LocalizedText></th>
            <th scope="col" className="px-3 py-2 text-[11.5px] font-medium text-text-muted"><LocalizedText>Fine</LocalizedText></th>
            <th scope="col" className="px-3 py-2 text-[11.5px] font-medium text-text-muted"><LocalizedText>Imprisonment</LocalizedText></th>
            <th scope="col" className="px-3 py-2 text-[11.5px] font-medium text-text-muted"><LocalizedText>Community service</LocalizedText></th>
          </tr>
        </thead>
        <tbody>
          {ordinance.penalties.map((p) => (
            <tr key={p.offense} className="border-b border-[var(--gray-100)] align-top last:border-b-0">
              <th scope="row" className="px-3 py-2 text-left font-medium text-text-primary">
                {offenseLabels[p.offense as 1 | 2 | 3] ?? `Offense ${p.offense}`}
              </th>
              <td className="px-3 py-2 tnum font-medium text-text-primary">{formatFine(p.fineCentavos)}</td>
              <td className="px-3 py-2 tnum text-text-secondary">{formatImprisonment(p.imprisonmentDays)}</td>
              <td className="px-3 py-2 tnum text-text-secondary">{formatCommunityService(p.communityServiceHours)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/**
 * Everything the ordinance says, for the reader who wants it: the summary in
 * full, every offense, the exact schedule, who enforces it, and the legal basis
 * the fine is measured against.
 *
 * This is not a lesser version of the row above — it is the same facts the page
 * used to print for all eight ordinances at once, now printed for one.
 */
function FullOrdinance({ ordinance, scope }: { ordinance: Ordinance; scope: string }) {
  const repealed = ordinance.status === "Repealed";
  return (
    <div className="space-y-4">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <dt className="text-[12px] font-medium text-text-muted"><LocalizedText>Applies to</LocalizedText></dt>
          <dd className="mt-0.5 text-[14px] text-text-primary"><ScopeText scope={scope} /></dd>
        </div>
        <div>
          <dt className="text-[12px] font-medium text-text-muted"><LocalizedText>Subject</LocalizedText></dt>
          <dd className="mt-0.5 text-[14px] text-text-primary">{ordinance.category}</dd>
        </div>
        <div>
          <dt className="text-[12px] font-medium text-text-muted"><LocalizedText>Enacted</LocalizedText></dt>
          <dd className="mt-0.5 text-[14px] tnum text-text-primary">{ordinance.dateEnacted}</dd>
        </div>
        <div>
          <dt className="text-[12px] font-medium text-text-muted">
            <LocalizedText>{repealed ? "Repealed" : "Effective"}</LocalizedText>
          </dt>
          <dd className="mt-0.5 text-[14px] tnum text-text-primary">{ordinance.effectivityDate}</dd>
        </div>
      </div>

      <div>
        <dt className="text-[12px] font-medium text-text-muted"><LocalizedText>What it requires</LocalizedText></dt>
        <dd className="mt-1 text-[14px] leading-relaxed text-text-secondary">{ordinance.summary}</dd>
      </div>

      <div>
        <dt className="text-[12px] font-medium text-text-muted"><LocalizedText>Penalty by offense</LocalizedText></dt>
        <dd className="mt-1.5">
          <PenaltyTable ordinance={ordinance} />
        </dd>
        <p className="mt-2 text-[14px] leading-relaxed text-text-muted">
          <LocalizedText>Only a court imposes imprisonment; community service may replace a fine.
        </LocalizedText></p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <dt className="text-[12px] font-medium text-text-muted"><LocalizedText>Who enforces it</LocalizedText></dt>
          <dd className="mt-1 text-[14px] leading-relaxed text-text-secondary">{ordinance.enforcement}</dd>
        </div>
        <div>
          <dt className="text-[12px] font-medium text-text-muted"><LocalizedText>Where it comes from</LocalizedText></dt>
          <dd className="mt-1 text-[14px] leading-relaxed text-text-secondary">{ordinance.legalBasis}</dd>
        </div>
      </div>

      {repealed && (
        <p className="rounded-md border border-[var(--danger-200)] bg-danger-50 px-3.5 py-2.5 text-[14px] leading-relaxed text-[var(--danger-700)]">
          <LocalizedText>This ordinance has been repealed. It is kept on file so that a violation committed while
          it was in force can still be checked against the penalty that applied at the time. The
          barangay cannot cite it today.
        </LocalizedText></p>
      )}
      {ordinance.status === "Approved" && (
        <p className="rounded-md border border-[var(--warning-200)] bg-warning-50 px-3.5 py-2.5 text-[14px] leading-relaxed text-[var(--warning-700)]">
          <LocalizedText>Approved and posted, but not yet in force. A violation cannot be cited under this
          ordinance before its effectivity date.
        </LocalizedText></p>
      )}
      {ordinance.status === "Draft" && (
        <p className="rounded-md border border-border-tint bg-tint-50 px-3.5 py-2.5 text-[14px] leading-relaxed text-text-secondary">
          <LocalizedText>Draft. Listed for reference only; it has no effect until the sanggunian passes it.
        </LocalizedText></p>
      )}
    </div>
  );
}

/**
 * One ordinance, as a row in the directory table plus its optional expanded
 * detail.
 *
 * The row answers the two questions people arrive with — does this apply to me,
 * and what does it cost — in four short cells. The expanded panel is the whole
 * ordinance for the reader who needs to cite it.
 */
export function OrdinanceRow({
  ordinance,
  scope,
  defaultOpen = false,
}: {
  ordinance: Ordinance;
  scope: string;
  defaultOpen?: boolean;
}) {
  const [open, setOpen] = useState(defaultOpen);
  const panelId = useId();

  /*
   * A control that advertises `aria-expanded` must be closable from the
   * keyboard without hunting for the button again: once the panel is open the
   * toggle can be far below the fold. Escape closes it from anywhere in the
   * row.
   */
  const onKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape" && open) {
      event.stopPropagation();
      setOpen(false);
    }
  };

  return (
    <>
      <tr className={open ? "bg-[var(--gray-50)]" : undefined} onKeyDown={onKeyDown}>
        <th scope="row" className="px-4 py-3 text-left align-top font-normal">
          <span className="tnum block text-[12.5px] font-semibold text-brand-blue">
            {ordinance.number}
          </span>
          <span className="mt-0.5 block text-[14px] font-medium leading-snug text-text-primary">
            {ordinance.title}
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-2">
            <OrdinanceStatusBadge status={ordinance.status} />
            <span className="text-[12.5px] text-text-muted">{ordinance.category}</span>
          </span>
        </th>
        <td className="px-4 py-3 align-top text-[13.5px] text-text-secondary"><ScopeText scope={scope} /></td>
        <td className="whitespace-nowrap px-4 py-3 align-top text-[13.5px]">
          <span className="tnum font-medium text-text-primary"><LocalizedText>{firstOffense(ordinance)}</LocalizedText></span>
        </td>
        <td className="whitespace-nowrap px-4 py-3 align-top text-[13.5px]">
          <span className="tnum text-text-secondary"><LocalizedText>{highestFine(ordinance)}</LocalizedText></span>
        </td>
        <td className="px-4 py-3 text-right align-top">
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-controls={panelId}
            className="touch-target-compact inline-flex min-h-9 items-center gap-1 rounded-md px-2 text-[13px] font-medium text-brand-blue transition-colors hover:bg-[var(--gray-100)] hover:text-accent-700"
          >
            <LocalizedText>{open ? "Hide" : "Read everything"}</LocalizedText>
            <ChevronDown
              size={14}
              strokeWidth={2}
              aria-hidden="true"
              className={`transition-transform duration-150 ${open ? "rotate-180" : ""}`}
            />
          </button>
        </td>
      </tr>
      {open && (
        <tr>
          <td colSpan={5} className="px-4 pb-5 pt-1" id={panelId}>
            <div className="rounded-md border border-border-tint bg-surface p-4">
              <FullOrdinance ordinance={ordinance} scope={scope} />
            </div>
          </td>
        </tr>
      )}
    </>
  );
}
