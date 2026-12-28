import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { LogbookView } from "@/components/admin/logbook-view";
import { buildLogbook } from "@/lib/logbook";
import { getBarangays } from "@/lib/repository";
import { getSession } from "@/lib/session-server";
import { scopeFor, scopeBarangayName } from "@/lib/scope";
import { LocalizedText } from "@/components/i18n/language-provider";

export const metadata: Metadata = { title: "Complaint Logbook | BaraAction" };
export const dynamic = "force-dynamic";

/**
 * The official Barangay Complaint Logbook (spec part 3).
 *
 * A barangay administrator sees only their own barangay's records; the
 * municipal (DILG) office sees every barangay with a Barangay column. Both read
 * the same derived rows, so the logbook and the register can never disagree.
 */
export default async function LogbookPage() {
  const session = await getSession();
  const scope = scopeFor(session);
  const barangays = await getBarangays();
  const barangayName = scopeBarangayName(scope, barangays);
  const isMunicipal = scope.kind === "municipal";

  const entries = await buildLogbook(scope.kind === "barangay" ? scope.barangayId : undefined, barangayName ?? undefined);

  return (
    <div className="space-y-5">
      <PageHeader
        icon={<BrandGraphicIcon name="reports" size={28} />}
        eyebrow="Barangay Records"
        title="Complaint Logbook"
        description={
          isMunicipal ? (
            <LocalizedText>The official digital record of every complaint received and handled across all participating barangays.</LocalizedText>
          ) : (
            <LocalizedText message={"The official digital record of every complaint received and handled by Barangay {barangay}."} values={{ barangay: barangayName ?? "—" }} />
          )
        }
      />

      {entries.length === 0 ? (
        <div className="rounded-lg border border-dashed border-border-strong bg-surface p-10 text-center">
          <p className="text-[14px] font-medium text-text-primary"><LocalizedText>No complaints recorded yet</LocalizedText></p>
          <p className="mt-1 text-[13px] text-text-muted"><LocalizedText>Submitted complaints appear here automatically as the official logbook record.</LocalizedText></p>
        </div>
      ) : (
        <LogbookView entries={entries} barangayName={barangayName} isMunicipal={isMunicipal} />
      )}
    </div>
  );
}
