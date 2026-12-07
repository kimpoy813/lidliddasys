"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Search,
  AlertCircle,
  Check,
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
  Assigned: "Assigned to personnel for action.",
  "Hearing Scheduled":
    "Both parties were asked to appear at the barangay. The date is on the complaint record.",
  "In Progress": "Work is being done on the concern.",
  Resolved: "A resolution was recorded. You can confirm or reopen it.",
  Closed: "Completed and closed.",
  Rejected: "Not accepted. The reason is recorded on the complaint.",
  Reopened: "You reported that the concern persists.",
};

/** The five stages a complainant actually cares about. */
const journey = [
  "Submitted",
  "Under Review",
  "Assigned",
  "Hearing Scheduled",
  "In Progress",
];

function stageIndex(status: string) {
  if (status === "Resolved" || status === "Closed") return journey.length;
  if (status === "Rejected") return -1;
  if (status === "Reopened") return 3;
  return Math.max(0, journey.indexOf(status));
}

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
    setBusy(true);
    try {
      const res = await fetch(`/api/track?number=${encodeURIComponent(value)}`);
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

  const stage = result ? stageIndex(result.status) : -1;
  const latest = result?.latestUpdate;
  const nextStep = result
    ? result.status === "Submitted"
      ? "The barangay will review the details and may contact you."
      : result.status === "Under Review"
        ? "The barangay will confirm the details and decide who handles the case."
        : result.status === "Assigned"
          ? "The barangay office is handling the case and logs each action it takes."
          : result.status === "Hearing Scheduled"
            ? "Both parties are asked to appear. Bring any evidence and the notice below."
            : result.status === "In Progress"
            ? "Work continues. A resolution will be recorded when done."
            : result.status === "Resolved"
              ? "Confirm the resolution, or reopen the complaint if the problem remains."
              : result.status === "Closed"
                ? "No further action is needed. Contact the barangay to file again."
                : "Contact the barangay office for the reason and next options."
    : "";

  return (
    <>
      <PageIntro
        eyebrow="Monitoring"
        title="Track a complaint"
        description="Enter the tracking number you received after filing. The format is BA-YYYY-NNNN, for example BA-2026-0001."
      />

      <PageBody>
        <div className="grid items-start gap-8 lg:grid-cols-[1.4fr_1fr] lg:gap-12">
          <div>
            <Panel>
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
                    placeholder="BA-2026-0001"
                    className="tnum uppercase"
                    autoComplete="off"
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
                    className="mt-2 flex items-center gap-1.5 text-[12.5px] font-medium text-brand-red"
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
            </Panel>

            {searched && !result && (
              <div
                className="mt-4 rounded-lg border border-[var(--danger-200)] bg-danger-50 p-4"
                role="status"
              >
                <div className="flex items-start gap-2.5">
                  <span className="flex h-5 shrink-0 items-center text-brand-red">
                    <AlertCircle size={16} aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-[14px] font-semibold text-[var(--danger-700)]">
                      No complaint found
                    </h2>
                    <p className="mt-1 text-[14px] leading-relaxed text-[var(--danger-700)]">
                      We could not find a complaint with tracking number{" "}
                      <strong className="tnum break-all">
                        {tracking.trim() || "—"}
                      </strong>
                      . Check for typos, or use the number on your acknowledgment
                      printout.
                    </p>
                    <ul className="mt-2.5 space-y-1 text-[12.5px] leading-relaxed text-[var(--danger-700)]">
                      <li>Tracking numbers look like BA-2026-0001.</li>
                      <li>
                        Walk-in complaints are searchable after the barangay
                        records them.
                      </li>
                      <li>
                        Still stuck? Call{" "}
                        <a
                          href="tel:+63776330100"
                          className="tnum font-semibold underline underline-offset-2"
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
              <div className="mt-5 overflow-hidden rounded-lg border border-border bg-surface shadow-md">
                {/* Record header */}
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-5 py-4">
                  <div className="min-w-0">
                    <p className="tnum text-[12.5px] font-semibold text-brand-blue">
                      {result.trackingNumber}
                    </p>
                    <h2 className="mt-1 text-[19px] font-semibold leading-snug tracking-[-0.02em] text-text-primary">
                      {result.title}
                    </h2>
                    <p className="mt-1 text-[12.5px] text-text-muted">
                      {result.barangayName} · Filed{" "}
                      <span className="tnum">{result.dateFiled}</span>
                    </p>
                  </div>
                  <StatusBadge status={result.status} />
                </div>

                {/* Stage tracker */}
                <div className="border-b border-border-tint px-5 py-5">
                  <h3 className="text-[12px] font-medium text-text-muted">
                    Where it stands
                  </h3>
                  <p className="mt-1.5 text-[14.5px] font-medium leading-snug text-text-primary">
                    {statusMeaning[result.status]}
                  </p>

                  {result.hearing && (
                    <div className="mt-4 border-l-2 border-[var(--steel-500)] bg-tint-25 px-4 py-3">
                      <h4 className="text-[12px] font-medium text-text-muted">
                        Hearing called
                      </h4>
                      <p className="tnum mt-1 text-[15px] font-semibold text-text-primary">
                        {result.hearing.at}
                      </p>
                      <p className="mt-0.5 text-[13.5px] text-text-secondary">
                        {result.hearing.where}
                      </p>
                      <p className="mt-2 text-[13px] leading-relaxed text-text-secondary">
                        The barangay calls the complainant and the person
                        complained about to the same meeting, so both sides are
                        heard before a decision is written.
                      </p>
                    </div>
                  )}

                  {stage >= 0 && (
                    <ol className="mt-5 grid gap-x-2 gap-y-4 sm:grid-cols-3 lg:grid-cols-5">
                      {journey.map((label, i) => {
                        const done = stage > i;
                        const current = stage === i;
                        return (
                          <li key={label} className="flex flex-col gap-2">
                            <div className="flex items-center gap-2">
                              <span
                                className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold ${
                                  done
                                    ? "bg-[var(--success-600)] text-white"
                                    : current
                                      ? "bg-accent-600 text-white"
                                      : "border border-border-strong bg-surface text-text-faint"
                                }`}
                                aria-hidden="true"
                              >
                                {done ? <Check size={12} strokeWidth={3} /> : i + 1}
                              </span>
                              <span
                                className={`h-0.5 flex-1 rounded-full ${
                                  done ? "bg-[var(--success-600)]" : "bg-[var(--gray-200)]"
                                } ${i === journey.length - 1 ? "hidden" : ""}`}
                                aria-hidden="true"
                              />
                            </div>
                            <span
                              className={`text-[12.5px] leading-snug ${
                                current
                                  ? "font-semibold text-text-primary"
                                  : done
                                    ? "text-text-secondary"
                                    : "text-text-faint"
                              }`}
                            >
                              {label}
                            </span>
                          </li>
                        );
                      })}
                    </ol>
                  )}

                  <div className="mt-5 rounded-md border border-border bg-[var(--gray-50)] px-3.5 py-3">
                    <p className="text-[12px] font-medium text-text-muted">
                      What happens next
                    </p>
                    <p className="mt-1 text-[14px] leading-relaxed text-text-primary">
                      {nextStep}
                    </p>
                  </div>
                </div>

                {/* Facts */}
                <dl className="grid gap-x-6 gap-y-3 px-5 py-4 text-[13px] sm:grid-cols-2">
                  {[
                    ["Category", result.category],
                    ["Channel", result.channel],
                    ["Date filed", result.dateFiled],
                    ["Last updated", result.updatedAt],
                  ].map(([label, value]) => (
                    <div key={label} className="flex items-baseline justify-between gap-3">
                      <dt className="text-text-muted">{label}</dt>
                      <dd
                        className={`text-right font-medium text-text-primary ${
                          label.includes("Date") || label.includes("updated")
                            ? "tnum"
                            : ""
                        }`}
                      >
                        {value}
                      </dd>
                    </div>
                  ))}
                </dl>

                {latest && (
                  <div className="border-t border-border-tint bg-tint-50 px-5 py-4">
                    <h3 className="text-[12px] font-medium text-text-muted">
                      Latest update
                    </h3>
                    <p className="mt-1.5 text-[13.5px] font-medium text-text-primary">
                      {latest.title}
                    </p>
                    <p className="mt-0.5 text-[14px] leading-relaxed text-text-secondary">
                      {latest.description}
                    </p>
                    <p className="tnum mt-1.5 text-[12px] text-text-faint">
                      {latest.date}
                    </p>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-tint px-5 py-3">
                  <ArrowLink href="/sign-in">
                    Sign in to view the full history
                  </ArrowLink>
                  <button
                    type="button"
                    onClick={() => {
                      setResult(null);
                      setSearched(false);
                      setTracking("");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[12.5px] text-text-secondary transition-colors hover:bg-tint-100 hover:text-text-primary"
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    Track another
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* Aside */}
          <div className="space-y-4 lg:sticky lg:top-24">
            <Panel tint="soft">
              <RouteIllustration className="mb-3 w-full max-w-[210px]" />
              <span className="flex h-8 w-8 items-center justify-center rounded-md bg-surface">
                <FileSearch size={15} className="text-accent-700" aria-hidden="true" />
              </span>
              <h2 className="mt-3 text-[15px] font-semibold text-text-primary">
                Where to find your number
              </h2>
              <ul className="on-tint-secondary mt-3 space-y-2.5 text-[14px] leading-relaxed">
                {[
                  "On the confirmation screen after filing online.",
                  "On the printed acknowledgment for walk-in complaints.",
                  "In any notification sent to your registered contact details.",
                ].map((item) => (
                  <li key={item} className="flex gap-2">
                    <span className="flex h-[1.6em] shrink-0 items-center" aria-hidden="true">
                      <span className="h-1 w-1 rounded-full bg-[var(--tint-400)]" />
                    </span>
                    {item}
                  </li>
                ))}
              </ul>
            </Panel>

            <Panel>
              <h2 className="text-[15px] font-semibold text-text-primary">
                Lost your number?
              </h2>
              <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
                Contact your barangay office with the approximate date and
                details of the complaint. Staff can locate the record without the
                tracking number.
              </p>
              <a
                href="tel:+63776330100"
                className="mt-3 inline-flex h-9 items-center gap-2 rounded-md border border-border-strong bg-surface px-3 text-[13px] font-medium text-text-primary shadow-xs transition-colors hover:bg-tint-50"
              >
                <Phone size={14} aria-hidden="true" />
                <span className="tnum">(077) 633-0100</span>
              </a>
              <Link
                href="/help"
                className="mt-3 flex items-center gap-1 border-t border-border-tint pt-3 text-[12.5px] font-medium text-brand-blue hover:underline"
              >
                More help topics
                <ArrowRight size={13} aria-hidden="true" />
              </Link>
            </Panel>
          </div>
        </div>
      </PageBody>
    </>
  );
}
