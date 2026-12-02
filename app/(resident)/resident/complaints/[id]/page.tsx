import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  Paperclip,
  CheckCircle2,
  MapPin,
  Calendar,
  Download,
  RotateCcw,
  ThumbsUp,
  FileText,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { StatusBadge } from "@/components/ui/status-badge";
import { complaints, getBarangay } from "@/lib/data";

export const metadata: Metadata = {
  title: "Complaint Details — BaraAction",
};

export function generateStaticParams() {
  return complaints.map((c) => ({ id: c.id }));
}

export default async function ResidentComplaintDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const complaint = complaints.find((c) => c.id === id);
  if (!complaint) notFound();
  const barangay = getBarangay(complaint.barangayId);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <Link
        href="/resident"
        className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        Back to My Complaints
      </Link>

      <div className="bg-surface border border-border rounded-lg px-5 py-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <span className="tnum text-[13px] font-semibold text-brand-blue">
            {complaint.trackingNumber}
          </span>
          <StatusBadge status={complaint.status} />
        </div>
        <h1 className="mt-2.5 text-[20px] font-semibold tracking-tight text-text-primary leading-snug">
          {complaint.title}
        </h1>
        <div className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-[12.5px] text-text-secondary">
          <span className="inline-flex items-center gap-1.5">
            <Calendar size={14} className="text-text-muted" aria-hidden="true" />
            Filed <span className="tnum">{complaint.dateFiled}</span>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <MapPin size={14} className="text-text-muted" aria-hidden="true" />
            Barangay {barangay?.name}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <FileText size={14} className="text-text-muted" aria-hidden="true" />
            {complaint.category}
          </span>
        </div>
      </div>

      {complaint.status === "Resolved" && (
        <div className="rounded-lg border border-[#CDE5D7] bg-[#EAF5EE] px-5 py-4">
          <div className="flex items-center gap-2">
            <CheckCircle2 size={18} className="text-brand-green" aria-hidden="true" />
            <h2 className="text-[14.5px] font-semibold text-brand-green">
              This complaint has been resolved
            </h2>
          </div>
          <p className="mt-2 text-[13px] leading-relaxed text-[#1F5C3B]">
            {complaint.resolution}
          </p>
          <div className="mt-4 flex flex-wrap gap-2.5">
            <Button size="sm">
              <ThumbsUp size={14} aria-hidden="true" />
              Confirm Resolution
            </Button>
            <Button size="sm" variant="secondary">
              <RotateCcw size={14} aria-hidden="true" />
              Reopen Complaint
            </Button>
          </div>
        </div>
      )}

      <div className="bg-surface border border-border rounded-lg px-5 py-5">
        <h2 className="text-[15px] font-semibold text-text-primary">
          Complaint details
        </h2>
        <p className="mt-2.5 text-[13.5px] leading-relaxed text-text-secondary">
          {complaint.description}
        </p>
        <dl className="mt-5 grid sm:grid-cols-2 gap-4 pt-4 border-t border-border">
          <div>
            <dt className="text-[11.5px] font-medium uppercase tracking-wide text-text-muted">
              Date of incident
            </dt>
            <dd className="tnum mt-1 text-[13px] text-text-primary">
              {complaint.incidentDate}
            </dd>
          </div>
          <div>
            <dt className="text-[11.5px] font-medium uppercase tracking-wide text-text-muted">
              Location
            </dt>
            <dd className="mt-1 text-[13px] text-text-primary">
              {complaint.incidentLocation}
            </dd>
          </div>
          <div>
            <dt className="text-[11.5px] font-medium uppercase tracking-wide text-text-muted">
              Submission channel
            </dt>
            <dd className="mt-1 text-[13px] text-text-primary">{complaint.channel}</dd>
          </div>
          <div>
            <dt className="text-[11.5px] font-medium uppercase tracking-wide text-text-muted">
              Last updated
            </dt>
            <dd className="tnum mt-1 text-[13px] text-text-primary">
              {complaint.updatedAt}
            </dd>
          </div>
        </dl>
      </div>

      {complaint.evidence.length > 0 && (
        <div className="bg-surface border border-border rounded-lg px-5 py-5">
          <h2 className="text-[15px] font-semibold text-text-primary">
            Supporting evidence
          </h2>
          <ul className="mt-3.5 space-y-2">
            {complaint.evidence.map((file) => (
              <li
                key={file.id}
                className="flex items-center justify-between gap-3 rounded-md border border-border bg-[#FAFBFC] px-3.5 py-2.5"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <Paperclip size={15} className="text-text-muted shrink-0" aria-hidden="true" />
                  <span className="text-[13px] text-text-primary truncate">
                    {file.name}
                  </span>
                </div>
                <span className="tnum text-[11.5px] text-text-muted shrink-0">
                  {file.size}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="bg-surface border border-border rounded-lg px-5 py-5">
        <h2 className="text-[15px] font-semibold text-text-primary">
          Complaint timeline
        </h2>
        <p className="mt-0.5 text-[12.5px] text-text-muted">
          Status changes and actions taken on your complaint
        </p>
        <ol className="mt-5">
          {complaint.timeline.map((entry, i) => (
            <li key={entry.id} className="relative flex gap-3.5 pb-6 last:pb-0">
              {i < complaint.timeline.length - 1 && (
                <span
                  className="absolute left-[5px] top-3.5 bottom-0 w-px bg-border"
                  aria-hidden="true"
                />
              )}
              <span
                className={`relative mt-1.5 h-[11px] w-[11px] rounded-full border-2 shrink-0 ${
                  i === complaint.timeline.length - 1
                    ? "border-brand-blue bg-brand-blue"
                    : "border-[#B8C0CC] bg-surface"
                }`}
                aria-hidden="true"
              />
              <div>
                <div className="flex flex-wrap items-center gap-2">
                  <p className="text-[13.5px] font-semibold text-text-primary">
                    {entry.title}
                  </p>
                  <StatusBadge status={entry.status} />
                </div>
                <p className="mt-1 text-[12.5px] text-text-secondary leading-relaxed">
                  {entry.description}
                </p>
                <p className="mt-1 tnum text-[11.5px] text-text-muted">
                  {entry.date}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>

      <div className="flex flex-wrap gap-2.5">
        <Link href={`/print/complaint?id=${complaint.id}`}>
          <Button variant="secondary">
            <Download size={15} aria-hidden="true" />
            Download Acknowledgment
          </Button>
        </Link>
      </div>
    </div>
  );
}