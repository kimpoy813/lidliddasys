import { InsetNotice } from "@/components/ui/surface";
import { LocalizedText } from "@/components/i18n/language-provider";
import { KP_REPORT_COLUMNS, type KpComplianceReport, type KpComplianceRow } from "@/lib/kp";

function value(row: KpComplianceRow, key: keyof KpComplianceRow): string | number {
  const result = row[key];
  return result === null || result === undefined ? "—" : result as string | number;
}

export function KpComplianceTable({ report, rows }: { report: KpComplianceReport; rows: KpComplianceRow[] }) {
  return <div className="space-y-4">
    <div className="overflow-x-auto surface-panel" tabIndex={0} role="region" aria-label="KP compliance figures">
      <table className="w-full min-w-[1180px] border-collapse text-[11px]">
        <thead><tr className="bg-brand-navy text-white">{KP_REPORT_COLUMNS.map((column) => <th key={column} scope="col" className="border border-brand-navy px-2 py-2 text-left font-semibold">{column}</th>)}</tr></thead>
        <tbody>{rows.map((row) => <tr key={row.id} className="even:bg-tint-25">
          <td className="border border-border px-2 py-2 font-medium">{row.label}</td>
          {(["criminal", "civil", "others", "totalDisputes", "mediation", "conciliation", "arbitration", "totalSettled", "repudiated", "withdrawn", "pending", "dismissed", "certified", "referred", "totalUnsettled"] as const).map((key) => <td key={key} className="tnum border border-border px-2 py-2 text-right">{value(row, key)}</td>)}
          <td className="tnum border border-border px-2 py-2 text-right">{value(row, "estimatedSavings")}</td>
          <td className="border border-border px-2 py-2">{row.barangays || "—"}</td>
          <td className={`tnum border border-border px-2 py-2 text-right ${row.validation === 0 ? "" : "text-[var(--danger-700)] font-semibold"}`}>{row.validation}</td>
          <td className="tnum border border-border px-2 py-2 text-right">{row.barangayCount}</td>
        </tr>)}</tbody>
      </table>
    </div>
    <section className="surface-panel p-4">
      <h2 className="text-[14px] font-semibold"><LocalizedText>Validation checks</LocalizedText></h2>
      <ul className="mt-2 space-y-2">{report.validations.map((check) => <li key={check.key} className="flex flex-wrap gap-x-3 gap-y-1 text-[12.5px]"><span className={check.valid ? "text-[var(--success-700)]" : "text-[var(--danger-700)] font-semibold"}>{check.valid ? "PASS" : "MISMATCH"}</span><span>{check.label}</span><span className="tnum text-text-secondary">actual {check.actual}; expected {check.expected}</span></li>)}</ul>
      {report.issues.length > 0 && <InsetNotice tone="warning" className="mt-3 px-3 py-2"><ul className="space-y-1 text-[12.5px]">{report.issues.map((issue) => <li key={issue}>{issue}</li>)}</ul></InsetNotice>}
      <p className="mt-3 text-[12px] text-text-muted"><LocalizedText>Estimated savings is a manual entry, not a formula. All other figures come from KP case records.</LocalizedText></p>
    </section>
  </div>;
}
