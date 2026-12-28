"use client";

import { IconRow } from "@/components/ui/page";
import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import {
  Search,
  AlertCircle,
  CheckCircle2,
  Clock3,
  ClipboardList,
  MapPin,
  ShieldCheck,
  ArrowRight,
  RotateCcw,
  Phone,
  FileSearch,
} from "lucide-react";
import type { TrackedComplaint } from "@/app/api/track/route";
import { StatusBadge } from "@/components/ui/status-badge";
import { StatusJourney } from "@/components/complaint/status-journey";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { PageBody, Panel, ArrowLink } from "@/components/ui/page";
import { EmptyState } from "@/components/ui/empty-state";
import { LocalizedText } from "@/components/i18n/language-provider";


const statusMeaning: Record<string, string> = {
  Submitted: "The complaint is recorded as received.",
  "Under Review": "The complaint is marked for review by the barangay.",
  Assigned: "This label is from an earlier version of the system; contact the barangay to confirm current handling.",
  "Hearing Scheduled": "A hearing is recorded. The public summary does not include its date or venue.",
  "In Progress": "The case is marked in progress; this status does not include a completion estimate.",
  Resolved: "The case is marked resolved. Resolution details are not shown in public tracking.",
  Closed: "The case is marked closed. Contact the barangay office for details.",
  Rejected: "The case is marked as not accepted. The reason is not shown in public tracking.",
  Reopened: "The case is marked reopened for further review.",
};

// Descriptions explain the recorded status only; they do not expose case notes or actors.
const eventMeaning: Record<string, string> = {
  Submitted: "A submitted status was recorded.",
  "Under Review": "A review status was recorded.",
  Assigned: "A legacy status was recorded.",
  "Hearing Scheduled": "A hearing-related status was recorded.",
  "In Progress": "An in-progress status was recorded.",
  Resolved: "A resolved status was recorded.",
  Closed: "A closed status was recorded.",
  Rejected: "A not-accepted status was recorded.",
  Reopened: "A reopened status was recorded.",
};

const nextStepMeaning: Record<string, string> = {
  Submitted: "Check again for a status change, or contact the barangay office if you need help.",
  "Under Review": "No completion date is shown here. Contact the barangay office for case-specific questions.",
  Assigned: "This is a legacy label. Contact the barangay office to confirm the current handling of the case.",
  "Hearing Scheduled": "Contact the barangay office for the hearing date and venue.",
  "In Progress": "No completion date is available in public tracking.",
  Resolved: "A linked resident can sign in, open the complaint, and confirm or reopen the resolution.",
  Closed: "Contact the barangay office if you need details about the closure.",
  Rejected: "Contact the barangay office for the recorded reason.",
  Reopened: "Check again for a status change or contact the barangay office for an update.",
};

/**
 * Public tracking.
 *
 * The lookup happens on the server so the browser never receives the complaint
 * register. Only the one matched record is returned, and it carries no
 * complainant name, contact number, or address.
 */
export function TrackClientView({
  signedInAs = null,
}: {
  /**
   * The signed-in role, decided on the server. A resident looking up a number
   * already has a faster route to the same record, and telling them to "sign
   * in for case access" when they are signed in was the page forgetting who
   * had asked.
   */
  signedInAs?: "resident" | "barangay_admin" | "super_admin" | null;
} = {}) {
  const [tracking, setTracking] = useState("");
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<TrackedComplaint | null>(null);
  const toast = useToast();
  const [error, setError] = useState("");
  const resultRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (result) resultRef.current?.focus();
  }, [result]);

  async function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const value = tracking.trim();
    if (!value) {
      setError("Enter a tracking number to continue.");
      toast.error("Enter a tracking number to continue.");
      setResult(null);
      setSearched(false);
      return;
    }
    setError("");
    setResult(null);
    setSearched(false);
    setBusy(true);
    try {
      const res = await fetch("/api/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ number: value }),
        cache: "no-store",
      });
      const json = (await res.json()) as {
        found?: boolean;
        complaint?: TrackedComplaint;
        error?: string;
      };
      if (!res.ok) {
        setError(json.error ?? "Could not check that tracking number. Try again.");
        toast.error(json.error ?? "Could not check that tracking number. Try again.");
        setResult(null);
        setSearched(false);
        return;
      }
      setResult(json.found && json.complaint ? json.complaint : null);
      setSearched(true);
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
      toast.error("Could not reach the server. Check your connection and retry.");
      setResult(null);
      setSearched(false);
    } finally {
      setBusy(false);
    }
  }

  const nextStep = result
    ? nextStepMeaning[result.status] ?? "Contact the barangay office for case-specific information."
    : "";

  return (
    <>
      <PageBody>
        <div className="grid items-start gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-12">
          <div>
            <Panel>
              <form onSubmit={handleSearch} noValidate>
                <Label htmlFor="tracking" required>
                  <LocalizedText>Tracking number
                </LocalizedText></Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id="tracking"
                    value={tracking}
                    onChange={(e) => {
                      setTracking(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="Enter your tracking number"
                    className="tnum uppercase tracking-[0.08em]"
                    data-format-cue="tracking-number"
                    autoComplete="off"
                    spellCheck={false}
                    autoCapitalize="characters"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "tracking-error" : "tracking-hint"}
                  />
                  <Button type="submit" size="md" className="shrink-0" disabled={busy}>
                    <Search size={15} aria-hidden="true" />
                    <LocalizedText>{busy ? "Checking…" : "Track"}</LocalizedText>
                  </Button>
                </div>

                {error ? (
                  <p
                    id="tracking-error"
                    role="alert"
                    className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-brand-red"
                  >
                    <AlertCircle size={14} aria-hidden="true" />
                    <LocalizedText>{error}</LocalizedText>
                  </p>
                ) : (
                  <p id="tracking-hint" className="mt-2 text-[12.5px] text-text-muted">
                    <LocalizedText>Find it on the confirmation screen or printed acknowledgment.
                    Current numbers look like BA-XXXX-XXXX; dashes and capitals are optional.</LocalizedText></p>
                )}
              </form>
            </Panel>

            {searched && !result && (
              <EmptyState
                illustration="track-complaint"
                title={<LocalizedText>No public tracking result</LocalizedText>}
                className="mt-4"
                action={
                  <a
                    href="tel:+63776330100"
                    className="inline-flex min-h-11 items-center gap-1.5 text-[13px] font-medium text-brand-blue underline underline-offset-4"
                  >
                    <LocalizedText>Get tracking help</LocalizedText>
                    <ArrowRight size={14} aria-hidden="true" />
                  </a>
                }
              >
                <LocalizedText>Check the number as printed on your acknowledgment. Public tracking only shows records enabled for lookup, so a missing result does not confirm that no complaint exists. Walk-in records appear after staff enter them.</LocalizedText>
              </EmptyState>
            )}

            {result && (
              <section ref={resultRef} tabIndex={-1} aria-labelledby="tracking-result-heading" aria-live="polite" className="mt-5 scroll-mt-20 overflow-hidden rounded-lg border border-border-tint bg-surface">
                <div className="bg-brand-navy px-5 py-5 text-white sm:px-6 sm:py-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[12px] font-medium text-white/85"><LocalizedText>Complaint status summary</LocalizedText></p>
                      <h2 id="tracking-result-heading" className="mt-1 text-[21px] font-semibold leading-tight sm:text-[24px]"><LocalizedText>Status summary</LocalizedText></h2>
                      <p className="mt-2 flex items-center gap-1.5 text-[13px] text-white/80"><MapPin size={14} className="shrink-0" aria-hidden="true" />{result.barangayName}</p>
                    </div>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/15"><ClipboardList size={20} aria-hidden="true" /></span>
                  </div>
                  <div className="mt-5 border-t border-white/20 pt-4">
                    <p className="text-[12px] font-medium text-white/85"><LocalizedText>Tracking number</LocalizedText></p>
                    <p className="tnum mt-1 break-all text-[14px] font-semibold leading-relaxed">{result.trackingNumber}</p>
                  </div>
                </div>

                <div className="border-b border-border-tint bg-tint-25 px-5 py-5 sm:px-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-[13px] font-semibold text-text-primary"><LocalizedText>Current status</LocalizedText></p>
                    <StatusBadge status={result.status} />
                  </div>
                  {/* Where the record sits between filing and resolution: the
                      chip names the state, the stepper shows the distance. */}
                  <div className="mt-3">
                    <StatusJourney status={result.status} />
                  </div>
                  <p className="mt-3 text-[16px] font-semibold leading-snug text-text-primary">
                    <LocalizedText>{statusMeaning[result.status]}</LocalizedText>
                  </p>
                  <p className="mt-1.5 text-[13px] text-text-secondary"><LocalizedText>Last updated </LocalizedText><span className="tnum font-medium">{result.updatedAt}</span></p>
                  <div className="mt-4 rounded-lg border border-border-tint bg-surface px-4 py-3">
                    <p className="text-[12px] font-semibold text-accent-700"><LocalizedText>What happens next</LocalizedText></p>
                    <p className="mt-1 text-[14px] leading-relaxed text-text-primary">
                      <LocalizedText>{nextStep}</LocalizedText>
                    </p>
                  </div>
                </div>

                <div className="px-5 py-5 sm:px-6 sm:py-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 id="recorded-status-heading" className="text-[16px] font-semibold text-text-primary"><LocalizedText>Recorded status entries</LocalizedText></h3>
                      <p className="mt-1 text-[13px] text-text-secondary"><LocalizedText>Status and date only, newest recorded first. Same-time entries retain their recorded order.</LocalizedText></p>
                    </div>
                    <Clock3 size={18} className="shrink-0 text-text-muted" aria-hidden="true" />
                  </div>
                  {result.updates.length > 0 ? (
                    <ol className="mt-5" aria-labelledby="recorded-status-heading">
                      {result.updates.map((update, i) => (
                        <li key={`${update.date}-${update.status}-${i}`} className="relative flex gap-3.5 pb-6 last:pb-0">
                          {i < result.updates.length - 1 && <span className="absolute left-[13px] top-7 bottom-0 w-px bg-border-tint" aria-hidden="true" />}
                          <span className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full ${i === 0 ? "bg-primary text-white" : "border border-border-tint bg-tint-50 text-accent-700"}`} aria-hidden="true">
                            {i === 0 ? <CheckCircle2 size={15} /> : <span className="h-2 w-2 rounded-full bg-current" />}
                          </span>
                          <div className="min-w-0 pt-0.5">
                            <p className="text-[14px] font-semibold leading-snug text-text-primary">
                              <LocalizedText>{update.status === "Assigned" ? "Assigned (legacy)" : update.status}</LocalizedText>
                            </p>
                            <p className="mt-1 text-[14px] leading-relaxed text-text-secondary">
                              <LocalizedText>{eventMeaning[update.status]}</LocalizedText>
                            </p>
                            <p className="tnum mt-1.5 text-[12px] text-text-muted"><LocalizedText>Recorded </LocalizedText>{update.date}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="mt-4 rounded-lg bg-tint-25 p-4 text-[14px] leading-relaxed text-text-secondary"><LocalizedText>No status updates are available yet. The current status is shown above.</LocalizedText></p>
                  )}
                  <div className="mt-5 border-t border-border-tint pt-4">
                    <IconRow icon={<ShieldCheck size={15} aria-hidden="true" />}>
                      <p className="text-[14px] leading-relaxed text-text-muted"><LocalizedText>Public tracking does not show contact details, complaint descriptions, evidence, internal notes, or staff names. Full details are available to the linked resident account or staff within their role and barangay scope.</LocalizedText></p>
                    </IconRow>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-tint px-5 py-3 sm:px-6">
                  <ArrowLink
                    href={
                      signedInAs === "resident"
                        ? "/resident"
                        : signedInAs
                          ? "/admin/complaints"
                          : "/sign-in"
                    }
                  >
                    <LocalizedText>
                      {signedInAs === "resident"
                        ? "Open my complaints"
                        : signedInAs
                          ? "Open the complaint register"
                          : "Sign in for case access"}
                    </LocalizedText>
                  </ArrowLink>
                  <button type="button" onClick={() => { setResult(null); setSearched(false); setTracking(""); }} className="inline-flex min-h-11 items-center gap-1.5 rounded-md px-2 text-[13px] font-medium text-text-secondary transition-colors hover:bg-tint-100 hover:text-text-primary">
                    <RotateCcw size={14} aria-hidden="true" /> <LocalizedText>Track another
                  </LocalizedText></button>
                </div>
              </section>
            )}
          </div>

          {/* Aside */}
          <div className="space-y-4 lg:sticky lg:top-24">
            <Panel tint="soft">
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-surface">
                <FileSearch size={15} className="text-accent-700" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-[15px] font-semibold text-text-primary">
                <LocalizedText>Where to find your number
              </LocalizedText></h2>
              <ul className="on-tint-secondary mt-3 space-y-2.5 text-[14px] leading-relaxed">
                {[
                  "On the confirmation screen after filing online.",
                  "On the printed acknowledgment for walk-in complaints.",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="flex h-[1.6em] shrink-0 items-center" aria-hidden="true">
                      <span className="h-1 w-1 rounded-full bg-[var(--tint-400)]" />
                    </span>
                    <LocalizedText>{item}</LocalizedText>
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel>
              <h2 className="text-[15px] font-semibold text-text-primary">
                <LocalizedText>Lost your number?
              </LocalizedText></h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
                <LocalizedText>Contact your barangay office with the approximate date and
                details of the complaint. Staff can locate the record without the
                tracking number.
              </LocalizedText></p>
              <a
                href="tel:+63776330100"
                className="mt-3 touch-target-compact inline-flex h-9 items-center gap-2 rounded-md border border-border-strong bg-surface px-3 text-[13px] font-medium text-text-primary transition-colors hover:bg-tint-50"
              >
                <Phone size={14} aria-hidden="true" />
                <span className="tnum"><LocalizedText>(077) 633-0100</LocalizedText></span>
              </a>
            </Panel>
          </div>
        </div>
      </PageBody>
    </>
  );
}
