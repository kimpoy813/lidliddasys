"use client";

import { useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  FileCheck2,
  AlertCircle,
  Printer,
  Pencil,
  Copy,
  Info,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { IconRow } from "@/components/ui/page";
import { Input, Label, Select, Textarea, FieldHint, Checkbox } from "@/components/ui/field";
import { ErrorSummary, type SummaryError } from "@/components/ui/error-summary";
import type { Barangay } from "@/lib/types";
import {
  PersonsInvolved,
  type InvolvementAnswer,
  type PersonInvolved,
} from "@/components/complaint/persons-involved";
import { useSession } from "@/lib/session";
import { usePathname } from "next/navigation";

const steps = [
  { number: 1, title: "Complaint information", short: "Information" },
  { number: 2, title: "Incident details", short: "Incident" },
  { number: 3, title: "Review and submit", short: "Review" },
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

type FormState = {
  complainantName: string;
  contact: string;
  address: string;
  anonymous: boolean;
  category: string;
  title: string;
  description: string;
  incidentDate: string;
  barangayId: string;
  location: string;
  landmark: string;
  priority: string;
};

function localToday() {
  const date = new Date();
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

/**
 * Remount the form when the page changes.
 *
 * This is a stateful multi-step form, and its internal state is keyed by
 * nothing, so navigating from "file a complaint" to "record a walk-in" reused
 * the mounted component: the resident was still standing on step 2 with a
 * half-filled form, and the mode-dependent copy was stale. Keying the export
 * by pathname gives each entry point its own clean form without touching the
 * form's own logic.
 */
export function ComplaintForm(props: {
  barangays: Barangay[];
  mode?: "resident" | "walk-in";
  backHref?: string;
  backLabel?: string;
  /**
   * The barangay a walk-in is recorded for. A barangay administrator may only
   * file for their own barangay, so the page passes it and the field is locked;
   * `barangayId` used to default to a hardcoded "brgy-poblacion", which filed
   * every walk-in — whoever took it — against Poblacion.
   */
  walkInBarangayId?: string;
  /** Pre-selected but still editable (the municipal office). */
  defaultBarangayId?: string;
  /**
   * The category names currently offered, read from the configuration table by
   * the page. Optional so an older caller keeps the built-in list rather than
   * rendering an empty select.
   */
  categories?: string[];
  /**
   * The signed-in resident's own details, so the form starts filled in.
   *
   * Only ever passed in resident mode: a walk-in is somebody standing at the
   * counter, and pre-filling the clerk's own number into a resident's record
   * would be worse than an empty field.
   */
  resident?: {
    name: string;
    contact: string;
    address: string;
    barangayId: string;
  };
}) {
  const pathname = usePathname();
  return <ComplaintFormState key={pathname} {...props} />;
}

function ComplaintFormState({
  barangays,
  mode = "resident",
  backHref = "/resident",
  backLabel = "Back to My Complaints",
  walkInBarangayId,
  defaultBarangayId,
  categories: configuredCategories,
  resident,
}: {
  /** Participating barangays, loaded live by the page that renders the form. */
  barangays: Barangay[];
  mode?: "resident" | "walk-in";
  backHref?: string;
  backLabel?: string;
  walkInBarangayId?: string;
  defaultBarangayId?: string;
  categories?: string[];
  resident?: {
    name: string;
    contact: string;
    address: string;
    barangayId: string;
  };
}) {
  const [step, setStep] = useState(1);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const [trackingNumber, setTrackingNumber] = useState("");
  const [copyMessage, setCopyMessage] = useState("");
  const [savedId, setSavedId] = useState("");
  const session = useSession();
  const today = localToday();
  const [confirmed, setConfirmed] = useState(false);
  const [errors, setErrors] = useState<SummaryError[]>([]);
  const formRef = useRef<HTMLFormElement>(null);
  const [form, setForm] = useState<FormState>({
    // A signed-in resident should not retype what the system already knows:
    // their name, contact number and address come from their profile, and the
    // barangay defaults to their home barangay (still changeable, because the
    // incident itself can be anywhere).
    complainantName:
      mode === "walk-in" ? "" : (resident?.name || session.name || ""),
    contact: mode === "walk-in" ? "" : (resident?.contact ?? ""),
    address: mode === "walk-in" ? "" : (resident?.address ?? ""),
    anonymous: false,
    category: "",
    title: "",
    description: "",
    incidentDate: "",
    // A locked barangay (barangay administrator) or none until chosen (municipal
    // staff, resident). Never a guessed default.
    barangayId:
      walkInBarangayId ?? defaultBarangayId ?? (mode === "walk-in" ? "" : (resident?.barangayId ?? "")),
    location: "",
    landmark: "",
    priority: "Normal",
  });
  // The persons-involved answer and its list live outside FormState because
  // they are a list, not a field: keeping them beside the flat state avoids
  // spreading and re-keying the whole form on every keystroke in a name box.
  const [involvesOthers, setInvolvesOthers] = useState<InvolvementAnswer>("No");
  const [persons, setPersons] = useState<PersonInvolved[]>([]);

  /**
   * The barangay this form records for, when it is fixed.
   *
   * A barangay administrator's walk-in can only be filed in their own barangay,
   * so the select is locked and the incident location is written as
   * "Barangay <name>, <the street they type>". The location field used to be a
   * bare free-text box even though the barangay above it was already decided:
   * the clerk had to retype the barangay name into it, and a clerk who typed
   * nothing but "near the hall" produced a record whose location could not be
   * placed in any barangay. The office that owns the record is now the first
   * half of its location, and cannot be edited away.
   */
  const lockedBarangay = walkInBarangayId
    ? barangays.find((b) => b.id === walkInBarangayId)
    : undefined;

  /**
   * Whether the form actually opened with details from the resident's profile.
   * Drives the "filled in from your profile" note — which is withheld when
   * there was nothing to fill in, rather than promising a convenience the
   * resident did not get.
   */
  const prefilledFields = (
    [
      resident?.contact ? "contact number" : "",
      resident?.address ? "address" : "",
      resident?.barangayId ? "barangay" : "",
    ].filter(Boolean) as string[]
  );
  const prefilledAny = prefilledFields.length > 0;

  /** What is stored as the incident location: the barangay, then the place. */
  const composedLocation = lockedBarangay
    ? `Barangay ${lockedBarangay.name}${form.location.trim() ? `, ${form.location.trim()}` : ""}`
    : form.location.trim();

  function update<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((f) => ({ ...f, [key]: value }));
    if (errors.length) {
      setErrors((prev) => prev.filter((e) => e.field !== key));
    }
  }

  /** Validation per step. Returns the summary errors for that step. */
  function validateStep(target: number): SummaryError[] {
    const found: SummaryError[] = [];
    const push = (field: string, message: string) =>
      found.push({ field, message, href: `#${field}` });

    if (target === 1) {
      if (!form.anonymous) {
        if (!form.complainantName.trim())
          push("complainantName", "Enter the complainant's full name");
        if (!form.contact.trim())
          push("contact", "Enter a contact number");
        if (!form.address.trim()) push("address", "Enter the home address");
      }
      if (!form.category) push("category", "Select a complaint category");
      if (!form.title.trim()) push("title", "Enter a complaint title");
      if (form.title.trim().length > 0 && form.title.trim().length < 8)
        push("title", "Make the complaint title more descriptive");
      if (!form.description.trim())
        push("description", "Describe the complaint");
      if (form.description.trim().length > 0 && form.description.trim().length < 20)
        push("description", "Add at least 20 characters so the concern is clear");
    }

    if (target === 2) {
      if (!form.incidentDate) push("incidentDate", "Enter the date of the incident");
      if (form.incidentDate && form.incidentDate > today)
        push("incidentDate", "The date of the incident cannot be in the future");
      if (!form.barangayId) push("barangayId", "Select the barangay where it happened");
      if (!form.location.trim())
        push("location", "Enter where the incident happened");
    }

    if (target === 3) {
      if (!confirmed)
        push("confirm", "Confirm that the information provided is correct");
    }

    return found;
  }

  function goTo(target: number) {
    setStep(target);
    setErrors([]);
    setSubmitError("");
    requestAnimationFrame(() => document.getElementById("filing-step-heading")?.focus());
  }

  function next() {
    const found = validateStep(step);
    if (found.length === 0) {
      goTo(Math.min(3, step + 1));
      return;
    }
    setErrors(found);
    // The summary autofocuses itself; scroll it into view where supported.
    requestAnimationFrame(() => {
      const heading = formRef.current?.querySelector<HTMLElement>("#error-summary-title");
      if (heading && typeof heading.scrollIntoView === "function") {
        heading.scrollIntoView({ block: "center", behavior: "smooth" });
      }
    });
  }

  function back() {
    if (step === 1) return;
    goTo(step - 1);
  }

  /** Which steps are actually complete, for the task list. */
  const completed = useMemo(() => {
    return {
      1: validateStep(1).length === 0,
      2: validateStep(2).length === 0,
    } as Record<number, boolean>;
  }, [form]); // eslint-disable-line react-hooks/exhaustive-deps

  async function submitComplaint() {
    if (submitting) return;
    // The progress list allows jumping directly to review. Validate every
    // required step again before sending, not just the confirmation checkbox.
    for (const target of [1, 2, 3]) {
      const found = validateStep(target);
      if (found.length > 0) {
        setStep(target);
        setErrors(found);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
    }
    setErrors([]);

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
          location: composedLocation,
          landmark: form.landmark,
          // Kept as a readable summary for search, the printed slip, and any
          // consumer that predates the structured table. The structured rows
          // are the source of truth.
          personsInvolved:
            involvesOthers === "Yes"
              ? persons
                  .map((person) =>
                    [person.name, person.address, person.involvement, person.details]
                      .filter(Boolean)
                      .join(" — "),
                  )
                  .filter(Boolean)
                  .join("\n")
              : "",
          involvesOthers,
          persons:
            involvesOthers === "Yes"
              ? persons.map(({ name, address, involvement, details }) => ({
                  name,
                  address,
                  involvement,
                  details,
                }))
              : [],
          priority: form.priority,
          channel: mode === "walk-in" ? "Walk-in" : "Online",
        }),
      });
      const data = await response.json();
      if (!response.ok || !data.ok) {
        throw new Error(data.error ?? "The complaint could not be submitted.");
      }
      if (data.trackingNumber) setTrackingNumber(data.trackingNumber);
      // Remember the record we just created so "View complaint status" and
      // "Print acknowledgment" open THIS complaint instead of a fixed sample.
      if (data.id) setSavedId(data.id);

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

  if (submitted) {
    return (
      <div className="mx-auto max-w-2xl">
        <div className="rounded-lg border border-[var(--success-200)] bg-surface px-6 py-10 shadow-sm">
          <div className="flex items-start gap-4">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#ECFDF3]">
              <FileCheck2 size={26} className="text-brand-green" aria-hidden="true" />
            </span>
            <div>
              <h1 className="font-heading text-[28px] font-bold leading-tight text-brand-navy">
                {mode === "walk-in" ? "Walk-in complaint recorded" : "Complaint submitted"}
              </h1>
              <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
                {mode === "walk-in"
                  ? "The complaint is now in the record. Issue the printed acknowledgment with the tracking number to the complainant."
                  : "Your complaint is now in the record. Keep the tracking number below to follow its progress."}
              </p>
            </div>
          </div>

          <div className="mt-7 rounded-md border border-border bg-[var(--gray-50)] px-5 py-4">
            <p className="text-[13px] font-medium text-text-secondary">
              Tracking number
            </p>
            <p className="tnum mt-1 break-all font-heading text-[22px] font-bold leading-snug text-brand-navy sm:text-[26px]">
              {trackingNumber}
            </p>
            <p className="mt-2 text-[14px] text-text-secondary">
              Keep this number private and save it somewhere safe. Anyone with it can see a limited public status summary.
            </p>
            <Button
              type="button"
              variant="secondary"
              className="mt-3"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(trackingNumber);
                  setCopyMessage("Tracking number copied.");
                } catch {
                  setCopyMessage("Could not copy. Please select and copy the number above.");
                }
              }}
            >
              <Copy size={15} aria-hidden="true" /> Copy tracking number
            </Button>
            {copyMessage && <p role="status" className="mt-2 text-[13px] text-text-secondary">{copyMessage}</p>}
          </div>

          {savedId && <p className="mt-6 text-[14px] text-text-secondary">You can add supporting evidence now or later from the complaint details page.</p>}
          <div className="mt-6 flex flex-wrap gap-2.5">
            {savedId && <Link href={`${mode === "walk-in" ? "/admin" : "/resident"}/complaints/${savedId}#supporting-evidence`} className="inline-flex min-h-10 items-center rounded-md border border-border-strong bg-surface px-4 text-[14px] font-medium text-text-primary hover:bg-surface-muted">Add supporting evidence</Link>}
            <Link
              href={
                !savedId
                  ? "/track"
                  : mode === "walk-in"
                    ? `/admin/complaints/verify?next=${encodeURIComponent(`/admin/complaints/${savedId}`)}`
                    : `/resident/complaints/${savedId}`
              }
              className="inline-flex min-h-10 items-center justify-center rounded-md border border-primary bg-primary px-4 text-[14px] font-medium text-white hover:bg-primary-hover"
            >
              View complaint status
            </Link>
            <Link
              href={
                savedId
                  ? mode === "walk-in"
                    ? `/print/complaint?id=${savedId}`
                    : `/resident/verify?next=${encodeURIComponent(`/print/complaint?id=${savedId}`)}`
                  : "/track"
              }
            /* A resident's acknowledgment is unlocked by the tracking number
               they were just given, so they are sent through verification with
               the number already on screen. Staff printing a walk-in form are
               already inside a verified workspace. */ className="inline-flex min-h-10 items-center gap-2 rounded-md border border-border-strong bg-surface px-4 text-[14px] font-medium hover:bg-surface-muted">
              <Printer size={16} aria-hidden="true" /> Print acknowledgment
            </Link>
            <Link href="/track" className="inline-flex min-h-10 items-center rounded-md border border-border-strong bg-surface px-4 text-[14px] font-medium hover:bg-surface-muted">
              Track later
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const selectedBarangay = barangays.find((b) => b.id === form.barangayId);
  const lastStep = step === steps.length;

  // Fields that still need attention, shown on the review step
  const outstanding = [
    ...validateStep(1).map((e) => ({ ...e, step: 1 })),
    ...validateStep(2).map((e) => ({ ...e, step: 2 })),
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link
        href={backHref}
        className="inline-flex items-center gap-1.5 text-[14px] font-medium text-text-secondary hover:text-brand-navy"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        {backLabel}
      </Link>

      <div>
        <p className="eyebrow">{mode === "walk-in" ? "Walk-in intake" : "Resident portal"}</p>
        <h1 className="mt-2 font-heading text-[32px] font-bold tracking-tight text-brand-navy">
          {mode === "walk-in" ? "Record a walk-in complaint" : "File a complaint"}
        </h1>
        <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
          {mode === "walk-in"
            ? "Encode the details given by the resident. An acknowledgment with a tracking number is generated after submission."
            : "Provide accurate details so your barangay can review and act on the concern. You can move back and forth between steps before submitting."}
        </p>
      </div>

      {/* Task list: GOV.UK pattern. Shows position, completion and what is left. */}
      <nav aria-label="Filing progress" className="rounded-lg border border-border bg-surface shadow-sm">
        <ol>
          {steps.map((s) => {
            const isCurrent = step === s.number;
            const isDone = s.number < 3 && completed[s.number] && s.number < step;
            return (
              <li key={s.number} className="border-b border-border last:border-b-0">
                <button
                  type="button"
                  onClick={() => goTo(s.number)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[var(--gray-50)] ${
                    isCurrent ? "bg-[var(--gray-50)]" : ""
                  }`}
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span
                      className={`tnum flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${
                        isDone
                          ? "bg-[var(--success-600)] text-white"
                          : isCurrent
                            ? "bg-accent-600 text-white"
                            : "border border-border bg-surface text-text-faint"
                      }`}
                      aria-hidden="true"
                    >
                      {isDone ? <Check size={15} /> : s.number}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`block text-[15px] font-semibold ${
                          isCurrent ? "text-brand-navy" : "text-text-primary"
                        }`}
                      >
                        {s.title}
                      </span>
                      {isCurrent && (
                        <span className="block text-[13px] text-text-secondary">
                          You are on this step
                        </span>
                      )}
                    </span>
                  </span>
                  <span className="shrink-0 text-[12px] font-medium">
                    {isDone ? (
                      <span className="inline-flex items-center gap-1 rounded-md border border-[var(--success-200)] bg-success-50 px-1.5 py-0.5 text-[var(--success-700)]">
                        <Check size={11} strokeWidth={3} aria-hidden="true" />
                        Completed
                      </span>
                    ) : isCurrent ? (
                      <span className="rounded-md border border-[var(--accent-200)] bg-accent-50 px-1.5 py-0.5 text-accent-700">
                        In progress
                      </span>
                    ) : (
                      <span className="text-text-secondary">Not started</span>
                    )}
                  </span>
                </button>
              </li>
            );
          })}
        </ol>
      </nav>

      <form
        ref={formRef}
        onSubmit={(e) => e.preventDefault()}
        noValidate
        className="rounded-lg border border-border bg-surface p-5 shadow-xs sm:p-6"
      >
        <h2 id="filing-step-heading" tabIndex={-1} className="text-[18px] font-semibold text-text-primary">
          {steps[step - 1].title}
        </h2>
        <p className="mt-1 text-[14px] text-text-secondary">
          Step {step} of {steps.length}
        </p>
        <hr className="mt-4 border-border" />

        <div className="mt-5 space-y-5">
          <ErrorSummary errors={errors} />

          {step === 1 && (
            <>
              {mode === "resident" && (
                <Checkbox
                  id="anonymous"
                  checked={form.anonymous}
                  onChange={(e) => update("anonymous", e.target.checked)}
                  label="File this complaint anonymously"
                  description="Your name, contact number, and address are not included in the complaint shown to staff. This complaint remains linked to your account so you can view it and receive in-system updates. Details you enter may still identify you."
                />
              )}

              {/* Say where the details came from. A form that arrives already
                  filled in is confusing unless it explains itself, and it also
                  has to be clear that the fields are editable. */}
              {!form.anonymous && mode === "resident" && prefilledAny && (
                <p className="rounded-md border border-[var(--info-200)] bg-[var(--info-50)] px-3 py-2.5 text-[14px] leading-relaxed text-text-secondary">
                  Your{" "}
                  {prefilledFields.length === 1
                    ? prefilledFields[0]
                    : `${prefilledFields.slice(0, -1).join(", ")} and ${
                        prefilledFields[prefilledFields.length - 1]
                      }`}{" "}
                  came from your profile. Change anything that is different for
                  this complaint — it is saved back to your profile when you
                  submit.{" "}
                  <Link
                    href="/resident/profile"
                    className="font-medium text-brand-blue hover:underline"
                  >
                    Edit profile
                  </Link>
                </p>
              )}

              {!form.anonymous && (
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label htmlFor="complainantName" required>
                      {mode === "walk-in" ? "Complainant full name" : "Full name"}
                    </Label>
                    <Input
                      id="complainantName"
                      value={form.complainantName}
                      onChange={(e) => update("complainantName", e.target.value)}
                      aria-invalid={errors.some((e) => e.field === "complainantName")}
                      aria-describedby="complainantName-hint"
                      autoComplete="name"
                    />
                    <FieldHint>
                      <span id="complainantName-hint">As written on a valid ID.</span>
                    </FieldHint>
                  </div>
                  <div>
                    <Label htmlFor="contact" required>
                      Contact number
                    </Label>
                    <Input
                      id="contact"
                      type="tel"
                      inputMode="tel"
                      value={form.contact}
                      onChange={(e) => update("contact", e.target.value)}
                      aria-invalid={errors.some((e) => e.field === "contact")}
                      aria-describedby="contact-hint"
                      className="tnum"
                      placeholder="09XX XXX XXXX"
                      autoComplete="tel"
                    />
                    <FieldHint>
                      <span id="contact-hint">Used only for complaint updates.</span>
                    </FieldHint>
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="address" required>
                      Home address
                    </Label>
                    <Input
                      id="address"
                      value={form.address}
                      onChange={(e) => update("address", e.target.value)}
                      aria-invalid={errors.some((e) => e.field === "address")}
                      placeholder="Purok, street, or sitio"
                      autoComplete="street-address"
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
                  aria-invalid={errors.some((e) => e.field === "category")}
                >
                  <option value="">Select a category</option>
                  {(configuredCategories?.length ? configuredCategories : categories).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
                <FieldHint>
                  Choose the closest match. The barangay may recategorize it
                  during review.
                </FieldHint>
              </div>

              <div>
                <Label htmlFor="title" required>
                  Complaint title
                </Label>
                <Input
                  id="title"
                  value={form.title}
                  onChange={(e) => update("title", e.target.value)}
                  aria-invalid={errors.some((e) => e.field === "title")}
                  aria-describedby="title-hint"
                  placeholder="One line that summarises the concern"
                  maxLength={120}
                />
                <FieldHint>
                  <span id="title-hint">
                    <span className="tnum">{form.title.length}</span>/120 characters.
                    For example: Clogged drainage along the national road.
                  </span>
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
                  aria-invalid={errors.some((e) => e.field === "description")}
                  aria-describedby="description-hint"
                  placeholder="What happened, when it started, and how it affects the household or community."
                />
                <FieldHint>
                  <span id="description-hint">
                    Include what you have already reported to the barangay, if
                    anything. <span className="tnum">{form.description.length}</span>{" "}
                    characters.
                  </span>
                </FieldHint>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="incidentDate" required>
                    Date of incident
                  </Label>
                  <Input
                    id="incidentDate"
                    type="date"
                    max={today}
                    value={form.incidentDate}
                    onChange={(e) => update("incidentDate", e.target.value)}
                    aria-invalid={errors.some((e) => e.field === "incidentDate")}
                    aria-describedby="incidentDate-hint"
                    className="tnum"
                  />
                  <FieldHint>
                    <span id="incidentDate-hint">The date cannot be in the future.</span>
                  </FieldHint>
                </div>
                <div>
                  <Label htmlFor="barangayId" required>
                    Barangay where it happened
                  </Label>
                  <Select
                    id="barangayId"
                    value={form.barangayId}
                    onChange={(e) => update("barangayId", e.target.value)}
                    aria-invalid={errors.some((e) => e.field === "barangayId")}
                    disabled={Boolean(walkInBarangayId)}
                  >
                    {!walkInBarangayId && (
                      <option value="">Select a barangay</option>
                    )}
                    {barangays.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </Select>
                  {walkInBarangayId && (
                    <FieldHint>
                      Your account is assigned to this barangay, so walk-ins are
                      recorded here. The municipal office can file for any
                      barangay.
                    </FieldHint>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="location" required={!lockedBarangay}>
                  Where did the incident happen?
                </Label>
                {/*
                  The barangay is part of the answer, not a separate question.
                  When it is locked by the account, it is shown as a fixed
                  prefix on the field itself, so the clerk can see that the
                  record will be located in their barangay and only fills in the
                  street or sitio.

                  The prefix is a label, not a value: a clerk who leaves the
                  field empty would otherwise see a box that already looks
                  filled in and step past a required question. "Barangay
                  Poblacion," is what the record will say; "Street or sitio" is
                  what is still missing.
                */}
                <div className="flex">
                  {lockedBarangay && (
                    <span className="inline-flex shrink-0 items-center rounded-l-md border border-r-0 border-border-strong bg-surface-muted px-3 text-[14px] font-medium text-text-secondary">
                      Barangay {lockedBarangay.name},
                    </span>
                  )}
                  <Input
                    id="location"
                    value={form.location}
                    onChange={(e) => update("location", e.target.value)}
                    aria-invalid={errors.some((e) => e.field === "location")}
                    aria-describedby="location-hint"
                    placeholder={
                      lockedBarangay
                        ? "Street, purok, or sitio"
                        : "Barangay, street, purok, or specific place"
                    }
                    className={lockedBarangay ? "rounded-l-none" : ""}
                  />
                </div>
                <FieldHint>
                  <span id="location-hint">
                    {lockedBarangay
                      ? "The barangay is already set by your account. Be specific enough for personnel to find the place"
                      : "Include the barangay, and be specific enough for personnel to find the place"}
                  </span>
                </FieldHint>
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

              {/*
                Named people, separate from the location. A clogged canal has no
                "person involved"; a dispute with a neighbour does, and the
                office cannot investigate one without knowing who is being
                complained about. Optional on purpose: the majority of records
                do not need it, and requiring it would put a name-shaped hole in
                every street-lighting complaint.
              */}
              <PersonsInvolved
                answer={involvesOthers}
                onAnswerChange={setInvolvesOthers}
                people={persons}
                onChange={setPersons}
              />

              <fieldset>
                <legend className="mb-2 block text-[15px] font-semibold text-text-primary">
                  Urgency
                </legend>
                <div className="space-y-2.5">
                  {[
                    {
                      value: "Normal",
                      label: "Normal",
                      hint: "The concern does not require immediate action.",
                    },
                    {
                      value: "Urgent",
                      label: "Urgent",
                      hint: "There is a risk to safety or health.",
                    },
                  ].map((option) => (
                    <label
                      key={option.value}
                      htmlFor={`priority-${option.value}`}
                      className={`flex cursor-pointer items-start gap-3 border-2 px-4 py-3 transition-colors ${
                        form.priority === option.value
                          ? "border-brand-navy bg-surface-muted"
                          : "border-border hover:border-[#98A2B3]"
                      }`}
                    >
                      <input
                        id={`priority-${option.value}`}
                        type="radio"
                        name="priority"
                        value={option.value}
                        checked={form.priority === option.value}
                        onChange={(e) => update("priority", e.target.value)}
                        className="mt-0.5 h-5 w-5 accent-[var(--accent-600)]"
                      />
                      <span>
                        <span className="block text-[15px] font-semibold text-text-primary">
                          {option.label}
                        </span>
                        <span className="block text-[14px] text-text-secondary">
                          {option.hint}
                        </span>
                      </span>
                    </label>
                  ))}
                </div>
              </fieldset>

              <div className="flex items-start gap-2.5 rounded-md border border-[var(--warning-200)] bg-warning-50 px-3 py-2.5">
                <span className="flex h-[1.625em] shrink-0 items-center text-[#93370D]">
                  <AlertCircle size={18} aria-hidden="true" />
                </span>
                <p className="text-[14px] leading-relaxed text-[#93370D]">
                  For emergencies or immediate threats to life and property,
                  contact your barangay office or emergency services directly.
                  BaraAction is not an emergency response system.
                </p>
              </div>
            </>
          )}

          {step === 3 && (
            <>
              <div className="rounded-md border border-[var(--info-200)] bg-info-50 p-4">
                <IconRow icon={<Info size={18} aria-hidden="true" className="text-info-700" />}>
                  <h3 className="font-semibold text-text-primary">Share evidence with your barangay</h3>
                  <p className="mt-1 text-[14px] leading-relaxed text-text-secondary">
                    After submitting, open the complaint to add optional JPEG, PNG, or PDF files (up to 2 MB each). You can also bring evidence to your barangay office.
                  </p>
                </IconRow>
              </div>

              {outstanding.length > 0 && (
                <div className="rounded-md border border-[var(--warning-200)] bg-warning-50 px-3 py-2.5">
                  <p className="text-[15px] font-semibold text-[#93370D]">
                    {outstanding.length} item{outstanding.length === 1 ? "" : "s"} still{" "}
                    {outstanding.length === 1 ? "needs" : "need"} attention before you
                    can submit.
                  </p>
                </div>
              )}

              <div className="divide-y divide-border border-y border-border">
                {[
                  {
                    step: 1,
                    label: "Complainant",
                    value: form.anonymous ? "Anonymous" : form.complainantName || "Not provided",
                  },
                  {
                    step: 1,
                    label: "Contact",
                    value: form.anonymous ? "Not provided" : form.contact || "Not provided",
                  },
                  { step: 1, label: "Category", value: form.category || "Not selected" },
                  { step: 1, label: "Title", value: form.title || "Not provided" },
                  {
                    step: 1,
                    label: "Description",
                    value: form.description || "Not provided",
                  },
                  {
                    step: 2,
                    label: "Date of incident",
                    value: form.incidentDate || "Not provided",
                  },
                  {
                    step: 2,
                    label: "Barangay",
                    value: selectedBarangay?.name ?? "Not selected",
                  },
                  {
                    step: 2,
                    label: "Location",
                    value: composedLocation || "Not provided",
                  },
                  { step: 2, label: "Landmark", value: form.landmark || "None" },
                  {
                    step: 2,
                    label: "Persons involved",
                    value:
                      involvesOthers === "No"
                        ? "No other person involved"
                        : involvesOthers === "Unknown"
                          ? "Not known yet"
                          : persons.length
                            ? persons
                                .map(
                                  (person, index) =>
                                    `${index + 1}. ${person.name || "Unnamed"}${
                                      person.involvement ? ` — ${person.involvement}` : ""
                                    }`,
                                )
                                .join("; ")
                            : "Yes, but no names given yet",
                  },
                  { step: 2, label: "Urgency", value: form.priority },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="grid gap-1 px-1 py-3 sm:grid-cols-[180px_1fr_auto] sm:items-start sm:gap-4"
                  >
                    <dt className="text-[14px] font-semibold text-text-secondary">
                      {row.label}
                    </dt>
                    <dd className="whitespace-pre-wrap text-[15px] text-text-primary">
                      {row.value}
                    </dd>
                    <button
                      type="button"
                      onClick={() => goTo(row.step)}
                      className="inline-flex items-center gap-1 justify-self-start text-[14px] font-semibold text-brand-blue underline underline-offset-4 hover:text-primary-hover sm:justify-self-end"
                    >
                      <Pencil size={13} aria-hidden="true" />
                      Change
                      <span className="sr-only"> {row.label}</span>
                    </button>
                  </div>
                ))}
              </div>

              <Checkbox
                id="confirm"
                checked={confirmed}
                onChange={(e) => {
                  setConfirmed(e.target.checked);
                  if (e.target.checked)
                    setErrors((prev) => prev.filter((x) => x.field !== "confirm"));
                }}
                label={
                  <span className="text-[15px]">
                    {mode === "walk-in"
                      ? "I confirm that these details were provided by the complainant and recorded accurately."
                      : "I confirm that the information provided is true and correct to the best of my knowledge."}
                  </span>
                }
                description={
                  mode === "walk-in"
                    ? undefined
                    : "Knowingly filing a false complaint may be subject to disciplinary action."
                }
              />
            </>
          )}

          {submitError && (
            <div className="flex items-start gap-2.5 rounded-md border border-[var(--danger-200)] bg-danger-50 px-3 py-2.5" role="alert">
              <span className="flex h-[1.625em] shrink-0 items-center text-brand-red">
                <AlertCircle size={18} aria-hidden="true" />
              </span>
              <div>
                <p className="text-[15px] font-semibold text-[#912018]">
                  The complaint was not submitted
                </p>
                <p className="mt-0.5 text-[14px] text-[#912018]">
                  {submitError} Your answers are still here. Try again.
                </p>
              </div>
            </div>
          )}
        </div>

        <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-5">
          <Button
            type="button"
            variant="secondary"
            onClick={back}
            disabled={step === 1}
            size="lg"
            className="min-h-11"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            Back
          </Button>
          {!lastStep ? (
            <Button type="button" onClick={next} size="lg" className="min-h-11">
              Continue
              <ArrowRight size={16} aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={submitComplaint}
              disabled={submitting}
              size="lg"
              className="min-h-11 min-w-[200px]"
            >
              <Check size={17} aria-hidden="true" />
              {submitting
                ? "Submitting..."
                : mode === "walk-in"
                  ? "Record complaint"
                  : "Submit complaint"}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
