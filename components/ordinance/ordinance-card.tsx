import type { Ordinance, OrdinanceStatus } from "@/lib/types";
import {
  formatCommunityService,
  formatFine,
  formatImprisonment,
  offenseLabels,
} from "@/lib/ordinances";
import { PenaltyLadder, penaltyHeadline } from "@/components/ordinance/penalty-summary";

/**
 * Ordinance surfaces shared by the public directory, the complaint record, and
 * the admin editor.
 *
 * Server-safe on purpose: no "use client" here, no state, no handlers. The
 * public directory and the admin editor both render these, and the admin page
 * is a server component that hands only serialisable data to the client form.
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
    dot: "#12A45C",
  },
  Repealed: {
    text: "var(--danger-700)",
    bg: "var(--danger-50)",
    border: "var(--danger-200)",
    dot: "var(--danger-600)",
  },
};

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
      {status}
    </span>
  );
}

/**
 * The penalty table: one row per offense level, one column per consequence.
 *
 * Written as a table because that is the form the ordinance itself takes, and
 * because a resident checking "how much is the third offense" is scanning a
 * table, not reading a paragraph. A consequence the ordinance does not impose
 * shows an em dash rather than a blank cell, so "no imprisonment" is visibly a
 * decision and not a missing value.
 */
export function PenaltyTable({
  ordinance,
  dense = false,
}: {
  ordinance: Ordinance;
  dense?: boolean;
}) {
  const cell = dense ? "px-3 py-2" : "px-4 py-2.5";
  return (
    <div className="overflow-x-auto">
      <table className={`w-full border-collapse text-left ${dense ? "text-[12.5px]" : "text-[13.5px]"}`}>
        <caption className="sr-only">
          Penalties for {ordinance.number}, by offense
        </caption>
        <thead>
          <tr className="border-b border-border">
            <th scope="col" className={`${cell} text-[11.5px] font-medium text-text-muted`}>
              Offense
            </th>
            <th scope="col" className={`${cell} text-[11.5px] font-medium text-text-muted`}>
              Fine
            </th>
            <th scope="col" className={`${cell} text-[11.5px] font-medium text-text-muted`}>
              Imprisonment
            </th>
            <th scope="col" className={`${cell} text-[11.5px] font-medium text-text-muted`}>
              Community service
            </th>
          </tr>
        </thead>
        <tbody>
          {ordinance.penalties.map((p) => (
            <tr key={p.offense} className="border-b border-[var(--gray-100)] last:border-b-0 align-top">
              <th scope="row" className={`${cell} text-left font-medium text-text-primary`}>
                {offenseLabels[p.offense]}
              </th>
              <td className={`${cell} tnum font-medium text-text-primary`}>
                {formatFine(p.fineCentavos)}
              </td>
              <td className={`${cell} tnum text-text-secondary`}>
                {formatImprisonment(p.imprisonmentDays)}
              </td>
              <td className={`${cell} tnum text-text-secondary`}>
                {formatCommunityService(p.communityServiceHours)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {ordinance.penalties.some((p) => p.additional) && (
        <dl className="mt-3 space-y-1.5">
          {ordinance.penalties
            .filter((p) => p.additional)
            .map((p) => (
              <div key={p.offense} className="grid grid-cols-[auto_1fr] gap-2 text-[12.5px] leading-relaxed">
                <dt className="font-medium text-text-muted">{offenseLabels[p.offense]}:</dt>
                <dd className="text-text-secondary">{p.additional}</dd>
              </div>
            ))}
        </dl>
      )}
      <p className="mt-3 text-[14px] leading-relaxed text-text-muted">
        Imprisonment is imposed only by the court, upon conviction. Community
        service is an alternative the court may allow in place of a fine.
      </p>
    </div>
  );
}

/**
 * One ordinance in the public directory: number, scope, status, summary, the
 * penalty table, and the legal basis.
 *
 * The legal basis is shown, not buried: it is what tells a reader the fine is
 * inside the ceiling the Code sets, and it is the first thing a barangay
 * official is asked when a resident contests a citation.
 */
export function OrdinanceCard({
  ordinance,
  scope,
  className = "",
}: {
  ordinance: Ordinance;
  scope: string;
  className?: string;
}) {
  const repealed = ordinance.status === "Repealed";
  return (
    <article
      className={`rounded-lg border border-border bg-surface shadow-xs ${className}`}
    >
      <header className="border-b border-border px-5 py-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <span className="tnum text-[12.5px] font-semibold text-brand-blue">
            {ordinance.number}
          </span>
          <OrdinanceStatusBadge status={ordinance.status} />
          <span className="text-[12px] text-text-muted">·</span>
          <span className="text-[12.5px] font-medium text-text-secondary">{scope}</span>
        </div>
        <h3 className="mt-2 text-[16px] font-semibold leading-snug tracking-[-0.012em] text-text-primary">
          {ordinance.title}
        </h3>
        <p className="mt-1.5 text-[13px] text-text-muted">
          Subject: {ordinance.category} · Enacted <span className="tnum">{ordinance.dateEnacted}</span>{" "}
          · {repealed ? "Repealed" : "Effective"}{" "}
          <span className="tnum">{ordinance.effectivityDate}</span>
        </p>
      </header>

      <div className="space-y-5 px-5 py-4">
        {/*
          The answer first. Someone who reads nothing else should leave knowing
          what a first violation costs, so it is stated as a sentence before
          any table or legal citation.
        */}
        <p className="rounded-md border border-border-tint bg-tint-50 px-3.5 py-3 text-[14.5px] font-medium leading-relaxed text-text-primary">
          {penaltyHeadline(ordinance)}
        </p>

        <p className="text-[14.5px] leading-relaxed text-text-secondary">{ordinance.summary}</p>

        <div>
          <h4 className="text-[13px] font-medium text-text-primary">What each offense costs</h4>
          <div className="mt-2.5">
            <PenaltyLadder ordinance={ordinance} />
          </div>
        </div>

        {/*
          The full schedule stays on the page but stops competing with the
          plain-language list above. A resident checking one line does not need
          four columns; someone contesting a citation does.
        */}
        <details className="group rounded-md border border-border-tint">
          <summary className="flex cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 text-[13px] font-medium text-text-secondary transition-colors hover:text-text-primary">
            <span>Full penalty table</span>
            <span className="text-[12.5px] text-text-muted group-open:hidden">
              Fine, imprisonment, community service
            </span>
          </summary>
          <div className="border-t border-border-tint">
            <PenaltyTable ordinance={ordinance} dense />
          </div>
        </details>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h4 className="text-[13px] font-medium text-text-primary">Who enforces it</h4>
            <p className="mt-1 text-[14px] leading-relaxed text-text-secondary">
              {ordinance.enforcement}
            </p>
          </div>
          <div>
            <h4 className="text-[13px] font-medium text-text-primary">Where it comes from</h4>
            <p className="mt-1 text-[14px] leading-relaxed text-text-secondary">
              {ordinance.legalBasis}
            </p>
          </div>
        </div>

        {repealed && (
          <p className="rounded-md border border-[var(--danger-200)] bg-danger-50 px-3.5 py-2.5 text-[14px] leading-relaxed text-[var(--danger-700)]">
            This ordinance has been repealed. It is kept on file so that a
            violation committed while it was in force can still be checked
            against the penalty that applied at the time. The barangay cannot
            cite it today.
          </p>
        )}
        {ordinance.status === "Approved" && (
          <p className="rounded-md border border-[var(--warning-200)] bg-warning-50 px-3.5 py-2.5 text-[14px] leading-relaxed text-[var(--warning-700)]">
            Approved and posted, but not yet in force. A violation cannot be
            cited under this ordinance before its effectivity date.
          </p>
        )}
        {ordinance.status === "Draft" && (
          <p className="rounded-md border border-border-tint bg-tint-50 px-3.5 py-2.5 text-[14px] leading-relaxed text-text-secondary">
            Draft. Listed for reference only; it has no effect until the
            sanggunian passes it.
          </p>
        )}
      </div>
    </article>
  );
}
