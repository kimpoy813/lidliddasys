"use client";

import { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  UploadCloud,
  X,
  FileCheck2,
  AlertCircle,
  Printer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Label, Select, Textarea, FieldHint, Checkbox } from "@/components/ui/field";
import { barangays } from "@/lib/data";

const steps = [
  { number: 1, title: "Complaint Information", short: "Information" },
  { number: 2, title: "Incident Details", short: "Incident" },
  { number: 3, title: "Supporting Evidence", short: "Evidence" },
  { number: 4, title: "Review and Submit", short: "Review" },
];

const categories = [
  "Road and Drainage",
  "Waste Management",
  "Street Lighting",
  "Water Supply",
  "Public Safety",
  "Noise and Nuisance",
  "Sanitation",
  "Public Infrastructure",
  "Animal Control",
  "Other",
];

export function ComplaintForm({
  mode = "resident",
  backHref = "/resident",
  backLabel = "Back to My Complaints",
}: {
  mode?: "resident" | "walk-in";
  backHref?: string;
  backLabel?: string;
}) {
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("BA-2026-0013");
  const [files, setFiles] = useState<string[]>([]);
  const [form, setForm] = useState({
    complainantName: mode === "walk-in" ? "" : "Juan Dela Cruz",
    contact: mode === "walk-in" ? "" : "0917-555-2001",
    address: mode === "walk-in" ? "" : "Purok 2, Poblacion, Lidlidda",
    anonymous: false,
    category: "",
    title: "",
    description: "",
    incidentDate: "",
    barangayId: "brgy-poblacion",
    location: "",
    landmark: "",
    priority: "Normal",
  });

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((f) => ({ ...f, [key]: value }));
  }

  async function submitComplaint() {
    setSubmitting(true);
    setSubmitError("");
    try {
      const response = await fetch("/api/complaints", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          complainantName: form.complainantName,
          contact: form.contact,
          address: form.address,
          anonymous: form.anonymous,
          category: form.category,
          title: form.title,
          description: form.description,
          incidentDate: form.incidentDate,
          barangayId: form.barangayId,
          location: form.location,
          landmark: form.landmark,
          priority: form.priority,
          channel: mode === "walk-in" ? "Walk-in" : "Online",
          attachments: files,
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "The complaint could not be submitted.");
      }
      if (data.trackingNumber) setTrackingNumber(data.trackingNumber);
      setSubmitted(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "A network error occurred. Check your connection and try again."
      );
    } finally {
      setSubmitting(false);
    }
  }

  function next() {
    setStep((s) => Math.min(4, s + 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  function back() {
    setStep((s) => Math.max(1, s - 1));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  if (submitted) {
    return (
      <div className="max-w-2xl mx-auto">
        <div className="bg-surface border border-border rounded-sm px-6 py-10 text-center">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#EAF5EE]">
            <FileCheck2 size={28} className="text-brand-green" aria-hidden="true" />
          </div>
          <h1 className="mt-5 font-heading text-[22px] font-bold text-text-primary">
            {mode === "walk-in" ? "Walk-in complaint recorded" : "Complaint submitted successfully"}
          </h1>
          <p className="mt-2 text-[14.5px] text-text-secondary leading-relaxed">
            {mode === "walk-in"
              ? "The complaint has been recorded. Issue the printed acknowledgment with the tracking number to the complainant."
              : "Your complaint has been recorded. Keep your tracking number for monitoring and follow-up."}
          </p>
          <div className="mt-6 inline-block rounded-md border border-[#D7E0F1] bg-surface-muted px-6 py-4">
            <p className="text-[12.5px] font-medium uppercase tracking-wider text-text-muted">
              Tracking number
            </p>
            <p className="tnum mt-1 text-[24px] font-semibold text-brand-blue">
              {trackingNumber}
            </p>
          </div>
          <div className="mt-7 flex flex-wrap justify-center gap-2.5">
            <Link href={mode === "walk-in" ? "/admin/complaints/cmp-001" : "/resident/complaints/cmp-001"}>
              <Button>View Complaint Status</Button>
            </Link>
            <Link href="/print/complaint?id=cmp-001">
              <Button variant="secondary">
                <Printer size={15} aria-hidden="true" />
                Print Acknowledgment
              </Button>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const selectedBarangay = barangays.find((b) => b.id === form.barangayId);

  return (
    <div className="max-w-3xl mx-auto space-y-5">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-text-secondary hover:text-text-primary"
      >
        <ArrowLeft size={15} aria-hidden="true" />
        {backLabel}
      </Link>

      <div>
        <h1 className="font-heading text-[24px] font-bold tracking-tight text-text-primary">
          {mode === "walk-in" ? "Record Walk-in Complaint" : "File a Complaint"}
        </h1>
        <p className="mt-1 text-[14.5px] text-text-secondary">
          {mode === "walk-in"
            ? "Encode the complaint details provided by the resident. An acknowledgment will be generated after submission."
            : "Provide accurate information so your complaint can be reviewed and acted upon promptly."}
        </p>
      </div>

      <nav aria-label="Complaint filing progress" className="bg-surface border border-border rounded-sm px-4 py-3.5">
        <ol className="flex items-center">
          {steps.map((s, i) => (
            <li key={s.number} className="flex items-center flex-1 last:flex-none">
              <div className="flex items-center gap-2.5">
                <span
                  className={`flex h-7 w-7 items-center justify-center rounded-full text-[13px] font-semibold shrink-0 ${
                    step > s.number
                      ? "bg-brand-green text-white"
                      : step === s.number
                        ? "bg-primary text-white"
                        : "bg-[#EEF1F5] text-text-muted"
                  }`}
                  aria-current={step === s.number ? "step" : undefined}
                >
                  {step > s.number ? <Check size={14} /> : s.number}
                </span>
                <span
                  className={`hidden sm:block text-[13.5px] ${
                    step === s.number ? "font-semibold text-text-primary" : "text-text-muted"
                  }`}
                >
                  {s.short}
                </span>
              </div>
              {i < steps.length - 1 && (
                <span
                  className={`mx-3 h-px flex-1 ${step > s.number ? "bg-brand-green" : "bg-border"}`}
                  aria-hidden="true"
                />
              )}
            </li>
          ))}
        </ol>
      </nav>

      <div className="bg-surface border border-border rounded-sm p-5 sm:p-6">
        <h2 className="font-heading text-[17px] font-bold text-text-primary">
          {steps[step - 1].title}
        </h2>
        <hr className="section-rule mt-3" />

        {step === 1 && (
          <div className="mt-5 space-y-5">
            {mode === "resident" && (
              <Checkbox
                id="anonymous"
                checked={form.anonymous}
                onChange={(e) => update("anonymous", e.target.checked)}
                label="File this complaint anonymously"
                description="Your name and contact details will not be shown to barangay personnel."
              />
            )}

            {!form.anonymous && (
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="complainantName" required>
                    {mode === "walk-in" ? "Complainant full name" : "Full name"}
                  </Label>
                  <Input
                    id="complainantName"
                    value={form.complainantName}
                    onChange={(e) => update("complainantName", e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="contact" required={mode === "walk-in"}>
                    Contact number
                  </Label>
                  <Input
                    id="contact"
                    value={form.contact}
                    onChange={(e) => update("contact", e.target.value)}
                    className="tnum"
                    placeholder="09XX-XXX-XXXX"
                  />
                </div>
                <div className="sm:col-span-2">
                  <Label htmlFor="address" required>
                    Home address
                  </Label>
                  <Input
                    id="address"
                    value={form.address}
                    onChange={(e) => update("address", e.target.value)}
                    placeholder="Purok / Street / Sitio"
                  />
                </div>
              </div>
            )}

            <div>
              <Label htmlFor="category" required>
                Complaint category
              </Label>
              <Select
                id="category"
                value={form.category}
                onChange={(e) => update("category", e.target.value)}
              >
                <option value="">Select a category</option>
                {categories.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </Select>
              <FieldHint>Choose the category closest to the concern.</FieldHint>
            </div>

            <div>
              <Label htmlFor="title" required>
                Complaint title
              </Label>
              <Input
                id="title"
                value={form.title}
                onChange={(e) => update("title", e.target.value)}
                placeholder="Brief summary of the complaint"
                maxLength={120}
              />
              <FieldHint>
                <span className="tnum">{form.title.length}</span>/120 characters
              </FieldHint>
            </div>

            <div>
              <Label htmlFor="description" required>
                Describe the complaint
              </Label>
              <Textarea
                id="description"
                value={form.description}
                onChange={(e) => update("description", e.target.value)}
                placeholder="Explain what happened, when it started, and how it affects the household or community."
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="mt-5 space-y-5">
            <div className="grid sm:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="incidentDate" required>
                  Date of incident
                </Label>
                <Input
                  id="incidentDate"
                  type="date"
                  value={form.incidentDate}
                  onChange={(e) => update("incidentDate", e.target.value)}
                  className="tnum"
                />
              </div>
              <div>
                <Label htmlFor="barangayId" required>
                  Barangay where it happened
                </Label>
                <Select
                  id="barangayId"
                  value={form.barangayId}
                  onChange={(e) => update("barangayId", e.target.value)}
                >
                  {barangays.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name}
                    </option>
                  ))}
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="location" required>
                Where did the incident happen?
              </Label>
              <Input
                id="location"
                value={form.location}
                onChange={(e) => update("location", e.target.value)}
                placeholder="Street, purok, or specific place"
              />
            </div>

            <div>
              <Label htmlFor="landmark" optional>
                Nearest landmark
              </Label>
              <Input
                id="landmark"
                value={form.landmark}
                onChange={(e) => update("landmark", e.target.value)}
                placeholder="For example: in front of the public market"
              />
            </div>

            <div>
              <Label htmlFor="priority">Urgency</Label>
              <Select
                id="priority"
                value={form.priority}
                onChange={(e) => update("priority", e.target.value)}
              >
                <option value="Normal">Normal: does not require immediate action</option>
                <option value="Urgent">Urgent: poses a safety or health risk</option>
              </Select>
            </div>

            <div className="flex items-start gap-2.5 rounded-md border border-[#F0DFB0] bg-[#FFF3D6] px-3.5 py-3">
              <AlertCircle size={17} className="text-[#8A570F] mt-0.5 shrink-0" aria-hidden="true" />
              <p className="text-[13.5px] text-[#8A570F] leading-relaxed">
                For emergencies or immediate threats to life and property, contact
                the barangay office or emergency services directly.
              </p>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="mt-5 space-y-5">
            <div>
              <Label optional>Upload supporting evidence</Label>
              <p className="text-[13.5px] text-text-muted mb-3">
                Photographs or documents that support the complaint. Accepted
                formats: JPG, PNG, PDF. Maximum 5 MB per file.
              </p>
              <label
                htmlFor="evidence"
                className="flex flex-col items-center justify-center gap-2 rounded-sm border-2 border-dashed border-border bg-[#FAFBFC] px-6 py-10 cursor-pointer hover:border-brand-blue/50 hover:bg-surface-muted/40 transition-colors"
              >
                <UploadCloud size={26} className="text-text-muted" aria-hidden="true" />
                <span className="text-[14.5px] font-medium text-text-primary">
                  Select files to upload
                </span>
                <span className="text-[13px] text-text-muted">
                  or drag and drop files here
                </span>
                <input
                  id="evidence"
                  type="file"
                  multiple
                  accept=".jpg,.jpeg,.png,.pdf"
                  className="sr-only"
                  onChange={(e) => {
                    const names = Array.from(e.target.files ?? []).map((f) => f.name);
                    setFiles((prev) => [...prev, ...names]);
                  }}
                />
              </label>
            </div>

            {files.length > 0 && (
              <ul className="space-y-2">
                {files.map((name, i) => (
                  <li
                    key={`${name}-${i}`}
                    className="flex items-center justify-between gap-3 rounded-md border border-border bg-surface px-3.5 py-2.5"
                  >
                    <span className="text-[14px] text-text-primary truncate">{name}</span>
                    <button
                      type="button"
                      onClick={() => setFiles((prev) => prev.filter((_, idx) => idx !== i))}
                      className="text-text-muted hover:text-brand-red"
                      aria-label={`Remove ${name}`}
                    >
                      <X size={16} />
                    </button>
                  </li>
                ))}
              </ul>
            )}

            <p className="text-[13.5px] text-text-muted">
              Evidence is optional but helps the barangay assess the complaint.
              Do not upload documents containing sensitive information unrelated
              to the complaint.
            </p>
          </div>
        )}

        {step === 4 && (
          <div className="mt-5 space-y-5">
            <p className="text-[14px] text-text-secondary">
              Review the information before submitting. Go back to correct any
              section.
            </p>
            <dl className="divide-y divide-[#ECEFF3] border border-border rounded-sm">
              {[
                ["Complainant", form.anonymous ? "Anonymous" : form.complainantName || "Not set"],
                ["Contact", form.anonymous ? "Not provided" : form.contact || "Not set"],
                ["Category", form.category || "Not set"],
                ["Complaint title", form.title || "Not set"],
                ["Description", form.description || "Not set"],
                ["Date of incident", form.incidentDate || "Not set"],
                ["Barangay", selectedBarangay?.name ?? "Not set"],
                ["Location", form.location || "Not set"],
                ["Landmark", form.landmark || "Not set"],
                ["Urgency", form.priority],
                ["Attachments", files.length ? `${files.length} file(s)` : "None"],
              ].map(([label, value]) => (
                <div key={label} className="grid sm:grid-cols-[160px_1fr] gap-1 sm:gap-4 px-4 py-3">
                  <dt className="text-[13px] font-medium text-text-muted">{label}</dt>
                  <dd className="text-[14px] text-text-primary whitespace-pre-wrap">{value}</dd>
                </div>
              ))}
            </dl>

            <Checkbox
              id="confirm"
              required
              label={
                <span className="text-[13.5px]">
                  {mode === "walk-in"
                    ? "I confirm that the complaint details were provided by the complainant and recorded accurately."
                    : "I confirm that the information provided is true and correct to the best of my knowledge."}
                </span>
              }
            />
          </div>
        )}

        {submitError && (
          <div className="mt-5 flex items-start gap-2.5 rounded-md border border-[#F0C9CD] bg-[#FDEBEC] px-3.5 py-3">
            <AlertCircle size={17} className="text-brand-red mt-0.5 shrink-0" aria-hidden="true" />
            <p className="text-[14px] text-[#8C2229]">{submitError}</p>
          </div>
        )}

        <div className="mt-7 pt-5 border-t border-border flex items-center justify-between gap-3">
          <Button variant="secondary" onClick={back} disabled={step === 1}>
            <ArrowLeft size={15} aria-hidden="true" />
            Back
          </Button>
          {step < 4 ? (
            <Button onClick={next}>
              Continue
              <ArrowRight size={15} aria-hidden="true" />
            </Button>
          ) : (
            <Button onClick={submitComplaint} disabled={submitting}>
              <Check size={16} aria-hidden="true" />
              {submitting
                ? "Submitting…"
                : mode === "walk-in"
                  ? "Record Complaint"
                  : "Submit Complaint"}
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}