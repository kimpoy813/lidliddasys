"use client";

import { useState } from "react";
import Link from "next/link";
import { Search, FileSearch, ArrowRight, AlertCircle } from "lucide-react";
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
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 py-10">
      <div className="max-w-2xl">
        <h1 className="text-[28px] font-semibold tracking-tight text-text-primary">
          Track a complaint
        </h1>
        <p className="mt-2 text-[14.5px] text-text-secondary">
          Enter the tracking number provided when your complaint was filed. The
          format is BA-YYYY-NNNN (for example, BA-2026-0001).
        </p>
      </div>

      <div className="mt-7 grid lg:grid-cols-[1.3fr_1fr] gap-8 items-start">
        <div>
          <form
            onSubmit={handleSearch}
            className="bg-surface border border-border rounded-lg p-5"
          >
            <Label htmlFor="tracking" required>
              Tracking number
            </Label>
            <div className="flex flex-col sm:flex-row gap-2.5">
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
            <div className="mt-5 flex items-start gap-3 rounded-lg border border-[#F0C9CD] bg-[#FDEBEC] px-4 py-4">
              <AlertCircle size={19} className="text-brand-red mt-0.5 shrink-0" aria-hidden="true" />
              <div>
                <h2 className="text-[14px] font-semibold text-brand-red">
                  No complaint found
                </h2>
                <p className="mt-1 text-[13px] text-[#8C2229] leading-relaxed">
                  We could not find a complaint with tracking number “{tracking}”.
                  Check the number and try again, or contact your barangay office
                  for assistance.
                </p>
              </div>
            </div>
          )}

          {result && (
            <div className="mt-5 bg-surface border border-border rounded-lg overflow-hidden">
              <div className="px-5 py-4 border-b border-border flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="tnum text-[12.5px] font-semibold text-brand-blue">
                    {result.trackingNumber}
                  </p>
                  <h2 className="mt-0.5 text-[16px] font-semibold text-text-primary">
                    {result.title}
                  </h2>
                </div>
                <StatusBadge status={result.status} />
              </div>
              <dl className="px-5 py-4 grid sm:grid-cols-2 gap-x-6 gap-y-3 text-[13px]">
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
                <div className="px-5 py-4 border-t border-border bg-[#FAFBFC]">
                  <h3 className="text-[12px] font-semibold uppercase tracking-wider text-text-muted">
                    Latest update
                  </h3>
                  <p className="mt-1.5 text-[13px] text-text-primary">
                    {result.timeline[result.timeline.length - 1].title}
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-text-secondary">
                    {result.timeline[result.timeline.length - 1].description}
                  </p>
                  <p className="mt-1.5 tnum text-[11.5px] text-text-muted">
                    {result.timeline[result.timeline.length - 1].date}
                  </p>
                </div>
              )}
              <div className="px-5 py-4 border-t border-border">
                <Link
                  href="/sign-in"
                  className="inline-flex items-center gap-1.5 text-[13px] font-medium text-brand-blue hover:underline"
                >
                  Sign in to view complete details
                  <ArrowRight size={14} aria-hidden="true" />
                </Link>
              </div>
            </div>
          )}
        </div>

        <aside className="bg-surface-muted border border-[#D7E0F1] rounded-lg p-5">
          <FileSearch size={21} className="text-brand-blue" aria-hidden="true" />
          <h2 className="mt-3 text-[15px] font-semibold text-text-primary">
            Where to find your tracking number
          </h2>
          <ul className="mt-3 space-y-2.5 text-[13px] text-text-secondary">
            <li>On the confirmation screen after filing online.</li>
            <li>In the notification sent to your registered contact details.</li>
            <li>On the printed acknowledgment for walk-in complaints.</li>
          </ul>
          <hr className="section-rule my-4" />
          <p className="text-[12.5px] text-text-secondary">
            If you have lost your tracking number, contact your barangay office
            with the approximate date and details of your complaint.
          </p>
          <p className="mt-3 text-[12.5px] text-text-muted">
            Try a sample: <button type="button" onClick={() => setTracking("BA-2026-0001")} className="tnum text-brand-blue hover:underline">BA-2026-0001</button>
          </p>
        </aside>
      </div>
    </div>
  );
}