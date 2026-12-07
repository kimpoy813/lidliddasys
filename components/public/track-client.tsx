"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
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
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import { PageIntro, PageBody, Panel, ArrowLink } from "@/components/ui/page";
import { RouteIllustration } from "@/components/graphics/illustrations";

const statusMeaning: Record<string, string> = {
  Submitted: "Received and waiting for review by the barangay.",
  "Under Review": "The Barangay Administrator is checking the details.",
  Assigned: "This complaint has a legacy status. Contact the barangay office for an update.",
  "Hearing Scheduled":
    "Both parties were asked to appear at the barangay. Contact the barangay office for the date.",
  "In Progress": "Work is being done on the concern.",
  Resolved: "A resolution was recorded. You can confirm or reopen it.",
  Closed: "Completed and closed.",
  Rejected: "Not accepted. The reason is recorded on the complaint.",
  Reopened: "You reported that the concern persists.",
};

// Neutral descriptions describe the recorded event, not the complaint's current state.
const eventMeaning: Record<string, string> = {
  Submitted: "Complaint received by the barangay.",
  "Under Review": "The barangay recorded a review update.",
  Assigned: "A status used by an earlier version of the system.",
  "Hearing Scheduled": "A hearing was recorded. Contact the barangay for details.",
  "In Progress": "The barangay recorded work on the concern.",
  Resolved: "A resolution was recorded.",
  Closed: "The complaint was marked closed.",
  Rejected: "The complaint was marked as not accepted.",
  Reopened: "The complaint was reopened for further review.",
};

/**
 * Public tracking.
 *
 * The lookup happens on the server so the browser never receives the complaint
 * register. Only the one matched record is returned, and it carries no
 * complainant name, contact number, or address.
 */
export function TrackClientView() {
  const [tracking, setTracking] = useState("");
  const [searched, setSearched] = useState(false);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<TrackedComplaint | null>(null);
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
        setResult(null);
        setSearched(false);
        return;
      }
      setResult(json.found && json.complaint ? json.complaint : null);
      setSearched(true);
    } catch {
      setError("Could not reach the server. Check your connection and retry.");
      setResult(null);
      setSearched(false);
    } finally {
      setBusy(false);
    }
  }

  const nextStep = result
    ? result.status === "Submitted"
      ? "The barangay will review the details and may contact you."
      : result.status === "Under Review"
        ? "The barangay will confirm the details and decide who handles the case."
        : result.status === "Assigned"
          ? "The barangay office is handling the case and logs each action it takes."
          : result.status === "Hearing Scheduled"
            ? "Contact your barangay office for the hearing details, or sign in to view your complaint."
            : result.status === "In Progress"
            ? "Work continues. A resolution will be recorded when done."
            : result.status === "Resolved"
              ? "Confirm the resolution, or reopen the complaint if the problem remains."
              : result.status === "Closed"
                ? "No further action is needed. Contact the barangay to file again."
                : result.status === "Reopened"
                  ? "The barangay will review the concern again and record the next update."
                  : "Contact the barangay office for the reason and next options."
    : "";

  return (
    <>
      <PageIntro
        eyebrow="Monitoring"
        title="Track a complaint"
        description="Enter the tracking number on your acknowledgment. Keep it private: anyone with the number can check the status."
      />

      <PageBody>
        <div className="grid items-start gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-12">
          <div>
            <div className="border border-border border-t-2 border-t-[var(--accent-600)] bg-surface p-5 sm:p-6">
              <form onSubmit={handleSearch} noValidate>
                <Label htmlFor="tracking" required>
                  Tracking number
                </Label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <Input
                    id="tracking"
                    value={tracking}
                    onChange={(e) => {
                      setTracking(e.target.value);
                      if (error) setError("");
                    }}
                    placeholder="Enter your tracking number"
                    className="ref uppercase"
                    autoComplete="off"
                    spellCheck={false}
                    autoCapitalize="characters"
                    aria-invalid={Boolean(error)}
                    aria-describedby={error ? "tracking-error" : "tracking-hint"}
                  />
                  <Button type="submit" size="md" className="shrink-0" disabled={busy}>
                    <Search size={15} aria-hidden="true" />
                    {busy ? "Checking…" : "Track"}
                  </Button>
                </div>

                {error ? (
                  <p
                    id="tracking-error"
                    role="alert"
                    className="mt-2 flex items-center gap-1.5 text-[12px] font-medium text-[var(--stamp-700)]"
                  >
                    <AlertCircle size={14} aria-hidden="true" />
                    {error}
                  </p>
                ) : (
                  <p id="tracking-hint" className="mt-2 text-[12.5px] text-text-muted">
                    On your receipt and any acknowledgment printout.
                  </p>
                )}

              </form>
              <p className="mt-4 border-t border-border pt-3.5 text-[13px] leading-relaxed text-text-secondary">
                Older, shorter tracking numbers cannot be checked here for privacy. Sign in to view a linked complaint or contact your barangay office.
              </p>
            </div>

            {searched && !result && (
              <div
                className="mt-4 rounded-sm border border-[var(--danger-200)] bg-danger-50 p-4"
                role="status"
              >
                <div className="flex items-start gap-2.5">
                  <span className="flex h-5 shrink-0 items-center text-[var(--stamp-600)]">
                    <AlertCircle size={16} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-[14px] font-semibold text-[var(--danger-700)]">
                      No complaint found
                    </h2>
                    <p className="mt-1 text-[14px] leading-relaxed text-[var(--danger-700)]">
                      We could not find a complaint with tracking number{" "}
                      <strong className="ref break-all">
                        {tracking.trim() || "—"}
                      </strong>
                      . Check for typos, or use the number on your acknowledgment
                      printout.
                    </p>
                    <ul className="mt-2.5 space-y-1 text-[12.5px] leading-relaxed text-[var(--danger-700)]">
                      <li>Older tracking numbers cannot be checked online. Sign in or contact your barangay office for help.</li>
                      <li>
                        Walk-in complaints are searchable after the barangay
                        records them.
                      </li>
                      <li>
                        Still stuck? Call{" "}
                        <a
                          href="tel:+63776330100"
                          className="num font-semibold underline underline-offset-2"
                        >
                          (077) 633-0100
                        </a>{" "}
                        or visit your barangay hall.
                      </li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {result && (
              <section ref={resultRef} tabIndex={-1} aria-labelledby="tracking-result-heading" aria-live="polite" className="mt-5 scroll-mt-20 overflow-hidden border border-border bg-surface">
                <div className="on-field bg-field px-5 py-5 text-[var(--paper-50)] sm:px-6 sm:py-6">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="font-mono text-[10px] tracking-[0.06em] text-[var(--accent-200)]">Complaint tracking</p>
                      <h2 id="tracking-result-heading" className="mt-2 text-[21px] font-semibold leading-tight tracking-[-0.02em] sm:text-[24px]">Your complaint journey</h2>
                      <p className="mt-2 flex items-center gap-1.5 text-[13px] text-[var(--paper-200)]"><MapPin size={14} className="shrink-0" aria-hidden="true" />{result.barangayName}</p>
                    </div>
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center border border-field-line bg-field-inset"><ClipboardList size={20} strokeWidth={1.75} aria-hidden="true" /></span>
                  </div>
                  <div className="mt-5 border-t border-field-line pt-4">
                    <p className="font-mono text-[10px] tracking-[0.05em] text-[var(--accent-200)]">Tracking number</p>
                    <p className="ref mt-1 break-all text-[13px] font-semibold leading-relaxed text-[var(--paper-50)]">{result.trackingNumber}</p>
                  </div>
                </div>

                <div className="border-b border-border bg-tint-25 px-5 py-5 sm:px-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="font-mono text-[10.5px] tracking-[0.05em] text-text-muted">Current status</p>
                    <StatusBadge status={result.status} />
                  </div>
                  <p className="mt-3 text-[16px] font-semibold leading-snug text-text-primary">{statusMeaning[result.status]}</p>
                  <p className="mt-1.5 text-[12.5px] text-text-secondary">Last updated <span className="num font-medium">{result.updatedAt}</span></p>
                  <div className="mt-4 border-l-2 border-l-[var(--gold-500)] bg-surface px-4 py-3">
                    <p className="font-mono text-[10.5px] tracking-[0.04em] text-text-muted">What happens next</p>
                    <p className="mt-1 text-[14px] leading-relaxed text-text-primary">{nextStep}</p>
                  </div>
                </div>

                <div className="px-5 py-5 sm:px-6 sm:py-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-[15px] font-semibold tracking-[-0.01em] text-text-primary">Status updates</h3>
                      <p className="mt-1 text-[13px] leading-relaxed text-text-secondary">Recorded updates, newest timestamp first. Updates in the same minute may appear in any order.</p>
                    </div>
                    <span className="flex h-[1.55em] items-center"><Clock3 size={18} className="shrink-0 text-text-muted" aria-hidden="true" /></span>
                  </div>
                  {result.updates.length > 0 ? (
                    <ol className="mt-5" aria-label="Recorded complaint status updates">
                      {result.updates.map((update, i) => (
                        <li key={`${update.date}-${update.status}-${i}`} className="relative flex gap-3.5 pb-6 last:pb-0">
                          {i < result.updates.length - 1 && <span className="absolute left-[13px] top-7 bottom-0 w-px bg-border-strong" aria-hidden="true" />}
                          <span className={`relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] ${i === 0 ? "bg-[var(--stamp-600)] text-[var(--paper-25)]" : "border border-border-strong bg-surface text-accent-700"}`} aria-hidden="true">
                            {i === 0 ? <CheckCircle2 size={15} /> : <span className="h-1.5 w-1.5 rounded-[2px] bg-current" />}
                          </span>
                          <div className="min-w-0 pt-0.5">
                            <p className="text-[14px] font-semibold leading-snug text-text-primary">{update.status === "Assigned" ? "Assigned (legacy)" : update.status}</p>
                            <p className="mt-1 text-[13.5px] leading-relaxed text-text-secondary">{eventMeaning[update.status]}</p>
                            <p className="num mt-1.5 text-[11.5px] text-text-muted">Recorded {update.date}</p>
                          </div>
                        </li>
                      ))}
                    </ol>
                  ) : (
                    <p className="mt-4 border border-border bg-tint-25 p-4 text-[13px] leading-relaxed text-text-secondary">No status updates are available yet. The current status is shown above.</p>
                  )}
                  <p className="mt-5 flex items-start gap-2 border-t border-border-tint pt-4 text-[12px] leading-relaxed text-text-muted"><span className="flex h-[1.55em] items-center"><ShieldCheck size={15} className="shrink-0" aria-hidden="true" /></span>Only status updates are shown here. Sign in for full complaint details.</p>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-tint px-5 py-3 sm:px-6">
                  <ArrowLink href="/sign-in">Sign in for full details</ArrowLink>
                  <button type="button" onClick={() => { setResult(null); setSearched(false); setTracking(""); }} className="inline-flex min-h-11 items-center gap-1.5 rounded-sm px-2 text-[13.5px] font-medium text-text-secondary transition-colors hover:bg-tint-50 hover:text-text-primary">
                    <RotateCcw size={14} aria-hidden="true" /> Track another
                  </button>
                </div>
              </section>
            )}
          </div>

          {/* Aside */}
          <div className="space-y-4 lg:sticky lg:top-24">
            <div className="border border-border bg-tint-25 p-5">
              <RouteIllustration className="mb-4 w-full max-w-[210px]" />
              <h2 className="font-mono text-[10.5px] tracking-[0.04em] text-text-muted">
                Where to find your number
              </h2>
              <ul className="mt-3 space-y-2.5 text-[13.5px] leading-relaxed text-text-secondary">
                {[
                  "On the confirmation screen after filing online.",
                  "On the printed acknowledgment for walk-in complaints.",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="flex h-[1.6em] shrink-0 items-center" aria-hidden="true">
                      <span className="h-1.5 w-1.5 bg-[var(--gold-500)]" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </div>

            <div className="border border-border bg-surface p-5">
              <h2 className="font-mono text-[10.5px] tracking-[0.04em] text-text-muted">
                Lost your number
              </h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
                Contact your barangay office with the approximate date and
                details of the complaint. Staff can locate the record without the
                tracking number.
              </p>
              <a
                href="tel:+63776330100"
                className="mt-3 inline-flex h-9 items-center gap-2 rounded-sm border border-border-strong bg-surface px-3 text-[13.5px] font-medium text-text-primary transition-colors hover:bg-tint-25"
              >
                <Phone size={14} aria-hidden="true" />
                <span className="tnum">(077) 633-0100</span>
              </a>
              <Link
                href="/help"
                className="mt-3 flex items-center gap-1 border-t border-border pt-3 text-[12.5px] font-semibold text-accent-700 hover:underline"
              >
                More help topics
                <ArrowRight size={13} strokeWidth={2} aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </PageBody>
    </>
  );
}
