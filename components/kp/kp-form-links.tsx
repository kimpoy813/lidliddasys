import Link from "next/link";
import { FileText } from "lucide-react";
import { getKpFormDefinition, KP_FORM_NUMBERS } from "@/lib/kp-forms";
import { LocalizedText } from "@/components/i18n/language-provider";

export function KpFormLinks({ caseId }: { caseId: string }) {
  const available = KP_FORM_NUMBERS.map(getKpFormDefinition).filter((form) => form.status === "verbatim" || form.status === "letterhead-only");
  const unavailable = KP_FORM_NUMBERS.map(getKpFormDefinition).filter((form) => form.status !== "verbatim" && form.status !== "letterhead-only");
  return (
    <div className="space-y-3">
      <p className="text-[13px] text-text-secondary"><LocalizedText>Forms 07–09 are provisional transcriptions and require controlled-source approval before official use. Stubs contain letterhead only.</LocalizedText></p>
      <ul className="grid gap-2 sm:grid-cols-2">
        {available.map((form) => <li key={form.number}><Link href={`/print/kp-form?form=${form.number}&caseId=${encodeURIComponent(caseId)}`} className="flex items-center gap-2 rounded-md border border-border px-3 py-2 text-[13px] text-brand-blue hover:bg-tint-25"><FileText size={14} aria-hidden="true" /><span>Form {form.number} · {form.title}</span>{form.status === "letterhead-only" && <span className="text-[11px] text-text-muted"><LocalizedText>Letterhead only</LocalizedText></span>}</Link></li>)}
      </ul>
      <details className="rounded-md border border-border p-3">
        <summary className="cursor-pointer text-[13px] font-medium"><LocalizedText>Forms pending source verification</LocalizedText></summary>
        <ul className="mt-2 space-y-1 text-[12.5px] text-text-secondary">{unavailable.map((form) => <li key={form.number}><strong>Form {form.number}:</strong> {form.reason}</li>)}</ul>
      </details>
    </div>
  );
}
