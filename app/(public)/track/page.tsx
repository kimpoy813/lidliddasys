"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Search,
  FileSearch,
  AlertCircle,
  CheckCircle2,
  Circle,
  ArrowRight,
  RotateCcw,
  Phone,
} from "lucide-react";
import { complaints, barangayName } from "@/lib/data";
import { StatusBadge } from "@/components/ui/status-badge";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";
import type { Complaint } from "@/lib/types";

const statusMeaning: Record<string, string> = {
  Submitted: "Received and waiting for review by the barangay.",
  "Under Review": "The Barangay Administrator is checking the details.",
  Assigned: "Assigned to personnel for action.",
  "In Progress": "Work is being done on the concern.",
  Resolved: "A resolution was recorded. You can confirm or reopen it.",
  Closed: "Completed and closed.",
  Rejected: "Not accepted. The reason is recorded on the complaint.",
  Reopened: "You reported that the concern persists.",
};

/** The four stages a complainant actually cares about. */
const journey = ["Submitted", "Under Review", "Assigned", "In Progress"];

function stageIndex(status: Complaint["status"]) {
  if (status === "Resolved" || status === "Closed") return 4;
  if (status === "Rejected") return -1;
  if (status === "Reopened") return 3;
  return Math.max(0, journey.indexOf(status));
}

export default function TrackPage() {
  const [tracking, setTracking] = useState("");
  const [searched, setSearched] = useState(false);
  const [result, setResult] = useState<Complaint | null>(null);
  const [error, setError] = useState("");

  const samples = useMemo(() => complaints.slice(0, 1), []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const value = tracking.trim();
    if (!value) {
      setError("Enter a tracking number to continue.");
      setResult(null);
      setSearched(false);
      return;
    }
    setError("");
    const normalised = value.toUpperCase().replace(/\s+/g, "");
    const found =
      complaints.find(
        (c) => c.trackingNumber.toUpperCase() === normalised
      ) ?? null;
    setResult(found);
    setSearched(true);
  }

  const stage = result ? stageIndex(result.status) : -1;
  const latest = result?.timeline[result.timeline.length - 1];
  const nextStep = result
    ? result.status === "Submitted"
      ? "The barangay will review the details and may contact you."
      : result.status === "Under Review"
        ? "Personnel will be assigned once the details are validated."
        : result.status === "Assigned"
          ? "The assigned personnel will begin work and log each action."
          : result.status === "In Progress"
            ? "Work continues. A resolution will be recorded when done."
            : result.status === "Resolved"
              ? "Confirm the resolution if the concern is fixed, or reopen it if not."
              : result.status === "Reopened"
                ? "The barangay will review your reopen request."
                : result.status === "Closed"
                  ? "No further action is needed. Contact the barangay to file again."
                  : "Contact the barangay office for the reason and next options."
    : "";

  return (
    <div className="mx-auto max-w-[1180px] px-5 py-10 sm:px-8 lg:py-12">
      <div className="max-w-2xl">
        <h1 className="mt-3 max-w-[24ch] text-[32px] font-semibold leading-[1.1] tracking-[-0.018em] text-brand-navy">
          Track a complaint
        </h1>
        <p className="mt-2.5 text-[15px] leading-relaxed text-text-secondary">
          Enter the tracking number you received after filing. The format is
          BA-YYYY-NNNN, for example BA-2026-0001.
        </p>
      </div>

      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
        <div>
          <form
            onSubmit={handleSearch}
            className="border border-border bg-surface p-5 sm:p-6"
            noValidate
          >
            <Label htmlFor="tracking" required>
              Tracking number
            </Label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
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
              <Button type="submit" size="lg" className="shrink-0 sm:w-auto">
                <Search size={17} aria-hidden="true" />
                Track
              </Button>
            </div>
            {error ? (
              <p
                id="tracking-error"
                role="alert"
                className="mt-2 flex items-center gap-1.5 text-[13px] font-medium text-brand-red"
              >
                <AlertCircle size={15} aria-hidden="true" />
                {error}
              </p>
            ) : (
              <p id="tracking-hint" className="mt-2 text-[12.5px] text-text-secondary">
                It is on your submission receipt and any acknowledgment printout.
              </p>
            )}

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-border pt-3">
              <span className="text-[12.5px] uppercase tracking-[0.06em] text-text-muted">
                Demonstration:
              </span>
              {samples.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => {
                    setTracking(s.trackingNumber);
                    setError("");
                  }}
                  className="tnum inline-flex min-h-9 items-center border border-border px-2.5 text-[13px] font-semibold text-brand-blue hover:border-brand-navy hover:bg-surface-muted"
                >
                  {s.trackingNumber}
                </button>
              ))}
            </div>
          </form>

          {searched && !result && (
            <div className="mt-5 border-l-[3px] border-brand-red bg-danger-surface px-4 py-3.5" role="status">
              <h2 className="font-heading text-[18px] font-semibold text-[#7C1D24]">
                No complaint found
              </h2>
              <p className="mt-1 text-[15px] leading-relaxed text-[#7C1D24]">
                We could not find a complaint with tracking number{" "}
                <strong className="tnum break-all">{tracking.trim() || "—"}</strong>. Check
                for typos, or use the number on your acknowledgment printout.
              </p>
              <ul className="mt-3 space-y-1.5 text-[14px] text-[#7C1D24]">
                <li>Tracking numbers look like BA-2026-0001.</li>
                <li>Walk-in complaints are searchable after the barangay records them.</li>
                <li>
                  Still stuck? Call{" "}
                  <a
                    href="tel:+63776330100"
                    className="tnum font-semibold underline underline-offset-4"
                  >
                    (077) 633-0100
                  </a>{" "}
                  or visit your barangay hall.
                </li>
              </ul>
            </div>
          )}

          {result && (
            <div className="mt-6 overflow-hidden border-2 border-brand-navy bg-surface">
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border px-6 py-5">
                <div>
                  <p className="tnum text-[14px] font-bold text-brand-blue">
                    {result.trackingNumber}
                  </p>
                  <h2 className="mt-1 font-heading text-[20px] font-semibold leading-snug text-brand-navy">
                    {result.title}
                  </h2>
                  <p className="mt-1 text-[14px] text-text-secondary">
                    {barangayName(result.barangayId)} · Filed{" "}
                    <span className="tnum">{result.dateFiled}</span>
                  </p>
                </div>
                <StatusBadge status={result.status} />
              </div>

              {/* Plain-language stage tracker */}
              <div className="border-b border-border px-6 py-5">
                <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
                  Where it stands
                </h3>
                <p className="mt-1.5 text-[16px] font-medium text-text-primary">
                  {statusMeaning[result.status]}
                </p>

                {stage >= 0 && (
                  <ol className="mt-5 grid gap-3 sm:grid-cols-4">
                    {journey.map((label, i) => {
                      const done = stage > i;
                      const current = stage === i;
                      return (
                        <li key={label} className="flex items-start gap-2 sm:block">
                          <span
                            className={`flex h-7 w-7 shrink-0 items-center justify-center ${
                              done
                                ? "bg-brand-green text-white"
                                : current
                                  ? "bg-brand-navy text-white"
                                  : "border border-border bg-surface text-text-muted"
                            }`}
                            aria-hidden="true"
                          >
                            {done ? (
                              <CheckCircle2 size={16} />
                            ) : (
                              <Circle size={14} />
                            )}
                          </span>
                          <span
                            className={`mt-0.5 block text-[13px] leading-snug sm:mt-2 ${
                              current
                                ? "font-semibold text-brand-navy"
                                : done
                                  ? "text-text-secondary"
                                  : "text-text-muted"
                            }`}
                          >
                            {label}
                          </span>
                        </li>
                      );
                    })}
                  </ol>
                )}

                <div className="mt-5 border-l-4 border-brand-gold bg-surface-muted px-4 py-3">
                  <p className="text-[13px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
                    What happens next
                  </p>
                  <p className="mt-1 text-[15px] leading-relaxed text-text-primary">
                    {nextStep}
                  </p>
                </div>
              </div>

              <dl className="grid gap-x-6 gap-y-4 px-6 py-5 text-[15px] sm:grid-cols-2">
                <div>
                  <dt className="text-text-secondary">Category</dt>
                  <dd className="mt-0.5 font-medium text-text-primary">
                    {result.category}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-secondary">Channel</dt>
                  <dd className="mt-0.5 font-medium text-text-primary">
                    {result.channel}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-secondary">Date filed</dt>
                  <dd className="tnum mt-0.5 font-medium text-text-primary">
                    {result.dateFiled}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-secondary">Last updated</dt>
                  <dd className="tnum mt-0.5 font-medium text-text-primary">
                    {result.updatedAt}
                  </dd>
                </div>
              </dl>

              {latest && (
                <div className="border-t border-border bg-surface-muted px-6 py-5">
                  <h3 className="text-[13px] font-semibold uppercase tracking-[0.08em] text-text-secondary">
                    Latest update
                  </h3>
                  <p className="mt-1.5 text-[16px] font-medium text-text-primary">
                    {latest.title}
                  </p>
                  <p className="mt-0.5 text-[15px] leading-relaxed text-text-secondary">
                    {latest.description}
                  </p>
                  <p className="tnum mt-1.5 text-[13px] text-text-muted">{latest.date}</p>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-6 py-4">
                <Link
                  href="/sign-in"
                  className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand-blue underline decoration-2 underline-offset-4 hover:text-primary-hover"
                >
                  Sign in to view the full history
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    setResult(null);
                    setSearched(false);
                    setTracking("");
                  }}
                  className="inline-flex items-center gap-1.5 text-[14px] text-text-secondary hover:text-brand-navy"
                >
                  <RotateCcw size={14} aria-hidden="true" />
                  Track another
                </button>
              </div>
            </div>
          )}
        </div>

        <aside className="border-t-4 border-brand-gold bg-surface-muted p-6">
          <FileSearch size={24} className="text-brand-navy" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-[20px] font-semibold text-brand-navy">
            Where to find your tracking number
          </h2>
          <ul className="mt-3 space-y-3 text-[15px] leading-relaxed text-text-secondary">
            <li>On the confirmation screen after filing online.</li>
            <li>On the printed acknowledgment for walk-in complaints.</li>
            <li>In any notification sent to your registered contact details.</li>
          </ul>
          <hr className="my-5 border-border" />
          <h3 className="font-heading text-[16px] font-semibold text-brand-navy">
            Lost your number?
          </h3>
          <p className="mt-1.5 text-[15px] leading-relaxed text-text-secondary">
            Contact your barangay office with the approximate date and details of
            the complaint. Staff can locate the record without the tracking
            number.
          </p>
          <a
            href="tel:+63776330100"
            className="mt-4 inline-flex min-h-11 items-center gap-2 border-2 border-brand-navy px-4 text-[15px] font-semibold text-brand-navy hover:bg-surface"
          >
            <Phone size={16} aria-hidden="true" />
            <span className="tnum">(077) 633-0100</span>
          </a>
        </aside>
      </div>
    </div>
  );
}
