"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, FileSearch, AlertCircle } from "lucide-react";
import { complaints } from "@/lib/data";
import { StatusBadge } from "@/components/ui/status-badge";
import { barangayName } from "@/lib/data";
import { Button } from "@/components/ui/button";
import { Input, Label } from "@/components/ui/field";

export default function TrackPage() {
  const [tracking, setTracking] = useState("");
  const [searched, setSearched] = useState(false);
  const [result, setResult] = useState<(typeof complaints)[number] | null>(null);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const found =
      complaints.find(
        (c) => c.trackingNumber.toLowerCase() === tracking.trim().toLowerCase()
      ) ?? null;
    setResult(found);
    setSearched(true);
  }

  return (
    <div className="mx-auto max-w-[1240px] px-4 py-10 sm:px-6 lg:py-12">
      <div className="max-w-2xl">
        <p className="eyebrow">Monitoring</p>
        <h1 className="mt-2 font-heading text-[36px] font-bold leading-tight tracking-tight text-brand-navy">
          Track a complaint
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-text-secondary">
          Enter the tracking number provided when your complaint was filed. The
          format is BA-YYYY-NNNN, for example BA-2026-0001.
        </p>
      </div>

      <div className="mt-8 grid items-start gap-10 lg:grid-cols-[1.35fr_1fr] lg:gap-14">
        <div>
          <form
            onSubmit={handleSearch}
            className="border-t-2 border-brand-navy bg-surface p-6"
          >
            <Label htmlFor="tracking" required>
              Tracking number
            </Label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Input
                id="tracking"
                value={tracking}
                onChange={(e) => setTracking(e.target.value)}
                placeholder="BA-2026-0001"
                className="tnum uppercase"
                autoComplete="off"
                required
              />
              <Button type="submit" className="shrink-0">
                <Search size={16} aria-hidden="true" />
                Track complaint
              </Button>
            </div>
          </form>

          {searched && !result && (
            <div className="mt-5 flex items-start gap-3 border-l-4 border-brand-red bg-[#FDEBEC] px-4 py-4">
              <AlertCircle size={19} className="text-brand-red mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="font-heading text-[18px] font-bold text-brand-red">
                  No complaint found
                </h2>
                <p className="mt-1 text-[15px] leading-relaxed text-[#7C1D24]">
                  We could not find a complaint with tracking number “{tracking}”.
                  Check the number and try again, or contact your barangay office
                  for assistance.
                </p>
              </div>
            </div>
          )}

          {result && (
            <div className="mt-6 overflow-hidden border-2 border-brand-navy bg-surface">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border px-6 py-5">
                <div>
                  <p className="tnum text-[14px] font-bold text-brand-blue">
                    {result.trackingNumber}
                  </p>
                  <h2 className="mt-1 font-heading text-[21px] font-bold leading-snug text-brand-navy">
                    {result.title}
                  </h2>
                </div>
                <StatusBadge status={result.status} />
              </div>
              <dl className="grid gap-x-6 gap-y-4 px-6 py-5 text-[15px] sm:grid-cols-2">
                <div>
                  <dt className="text-text-muted">Barangay</dt>
                  <dd className="mt-0.5 text-text-primary font-medium">
                    {barangayName(result.barangayId)}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Category</dt>
                  <dd className="mt-0.5 text-text-primary font-medium">{result.category}</dd>
                </div>
                <div>
                  <dt className="text-text-muted">Date filed</dt>
                  <dd className="mt-0.5 text-text-primary font-medium tnum">
                    {result.dateFiled}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Last updated</dt>
                  <dd className="mt-0.5 text-text-primary font-medium tnum">
                    {result.updatedAt}
                  </dd>
                </div>
              </dl>
              {result.timeline.length > 0 && (
                <div className="border-t border-border bg-surface-muted px-6 py-5">
                  <h3 className="eyebrow">
                    Latest update
                  </h3>
                  <p className="mt-1.5 text-[16px] font-medium text-text-primary">
                    {result.timeline[result.timeline.length - 1].title}
                  </p>
                  <p className="mt-0.5 text-[15px] leading-relaxed text-text-secondary">
                    {result.timeline[result.timeline.length - 1].description}
                  </p>
                  <p className="mt-1.5 tnum text-[13px] text-text-muted">
                    {result.timeline[result.timeline.length - 1].date}
                  </p>
                </div>
              )}
              <div className="border-t border-border px-6 py-4">
                <Link
                  href="/sign-in"
                  className="inline-flex items-center gap-1.5 text-[15px] font-semibold text-brand-blue underline decoration-2 underline-offset-4 hover:text-primary-hover"
                >
                  Sign in to view complete details
                </Link>
              </div>
            </div>
          )}
        </div>

        <aside className="border-t-4 border-brand-gold bg-surface-muted p-6">
          <FileSearch size={24} className="text-brand-navy" aria-hidden="true" />
          <h2 className="mt-3 font-heading text-[21px] font-bold text-brand-navy">
            Where to find your tracking number
          </h2>
          <ul className="mt-3 space-y-2.5 text-[15px] leading-relaxed text-text-secondary">
            <li>On the confirmation screen after filing online.</li>
            <li>In the notification sent to your registered contact details.</li>
            <li>On the printed acknowledgment for walk-in complaints.</li>
          </ul>
          <hr className="section-rule my-4" />
          <p className="text-[15px] leading-relaxed text-text-secondary">
            If you have lost your tracking number, contact your barangay office
            with the approximate date and details of your complaint.
          </p>
          <p className="mt-4 text-[15px] text-text-secondary">
            Try a sample:{" "}
            <button
              type="button"
              onClick={() => setTracking("BA-2026-0001")}
              className="tnum font-semibold text-brand-blue underline underline-offset-4 hover:text-primary-hover"
            >
              BA-2026-0001
            </button>
          </p>
        </aside>
      </div>
    </div>
  );
}