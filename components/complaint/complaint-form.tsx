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
import { Button, ButtonLink } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { IconRow } from "@/components/ui/page";
import { Input, Label, Select, Textarea, FieldHint, Checkbox } from "@/components/ui/field";
import { ErrorSummary, type SummaryError } from "@/components/ui/error-summary";
import { InsetNotice } from "@/components/ui/surface";
import type { Barangay } from "@/lib/types";
import {
  PersonsInvolved,
  type InvolvementAnswer,
  type PersonInvolved,
} from "@/components/complaint/persons-involved";
import { useSession } from "@/lib/session";
import { usePathname } from "next/navigation";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";
import { useToast } from "@/components/ui/toast";
import { manilaToday } from "@/lib/manila-date";


const steps = [
  { number: 1, title: "Complaint information", short: "Information" },
  { number: 2, title: "Incident details", short: "Incident" },
  { number: 3, title: "Review and submit", short: "Review" },
];

/**
 * One line per step, so the heading says what the page is asking for.
 *
 * A step called "Incident details" told a resident nothing about why there were
 * three screens; the line under it now does.
 */
const stepHints = [
  "Who is complaining, and what the concern is",
  "When and where it happened, who else is involved, and how urgent it is",
  "Check the details, then confirm and submit",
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
  // Philippine calendar day, whatever timezone the device is set to: the
  // incident-date check must agree with the server's date_filed.
  return manilaToday();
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
   * `barangayId` used to default to one hard-coded barangay, which filed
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
  const t = useTranslation();
  const toast = useToast();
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
   * so the select is locked. The location field collects the street or sitio;
   * the selected barangay is combined with it when the record is saved, so the
   * clerk does not have to type the same barangay into two controls.
   */
  const lockedBarangay = walkInBarangayId
    ? barangays.find((b) => b.id === walkInBarangayId)
    : undefined;
  const selectedBarangay = barangays.find((b) => b.id === form.barangayId);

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
  const translatedPrefilledFields = prefilledFields.map((field) => t(field));

  /** Store the selected barangay with the incident place; do not ask for it twice. */
  const composedLocation = selectedBarangay
    ? `Barangay ${selectedBarangay.name}${form.location.trim() ? `, ${form.location.trim()}` : ""}`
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
    toast.error("Please complete the highlighted fields, then try again.");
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
        toast.error("Please complete the highlighted fields, then try again.");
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
      toast.success("Complaint submitted. Keep the tracking number shown here safe — you need it to follow up.");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      setSubmitError(
        error instanceof Error
          ? error.message
          : "A network error occurred. Check your connection and try again."
      );
      toast.error(error instanceof Error ? error.message : "A network error occurred. Check your connection and try again.");
    } finally {
      setSubmitting(false);
    }
  }

  if (submitted) {
    // What a person does next depends on who filed: a resident wants the case
    // page and their number; a clerk at the counter wants the acknowledgment in
    // the complainant's hands. The primary action used to be the same for both,
    // so a walk-in ended on "View complaint status" while the paper the
    // complainant came for sat third in the row.
    const walkIn = mode === "walk-in";
    const caseHref = walkIn ? `/admin/complaints/${savedId}` : `/resident/complaints/${savedId}`;
    return (
      <div className="mx-auto max-w-2xl">
        <div className="overflow-hidden rounded-lg border border-[var(--success-200)] bg-surface">
          <div className="border-b border-[var(--success-200)] bg-[var(--success-50)] px-5 py-5 sm:px-6">
            <div className="flex items-start gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-surface">
                <FileCheck2 size={24} className="text-brand-green" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <Heading as="h1" variant="workspace">
                  {t(walkIn ? "Walk-in complaint recorded" : "Complaint submitted")}
                </Heading>
                <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
                  {t(
                    walkIn
                      ? "The complaint is now in the record. Print the acknowledgment and hand it to the complainant with the tracking number."
                      : "Your complaint is now in the record. Keep the tracking number below so you can follow its progress."
                  )}
                </p>
              </div>
            </div>
          </div>

          <div className="px-5 py-5 sm:px-6">
            <div className="rounded-md border border-border-strong bg-[var(--gray-50)] px-4 py-4">
              <p className="text-[12px] font-medium text-text-secondary">
                <LocalizedText>Tracking number</LocalizedText>
              </p>
              <p className="tnum mt-1 break-all font-heading text-[24px] font-bold leading-snug text-brand-navy sm:text-[28px]">
                {trackingNumber || "—"}
              </p>
              <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
                <LocalizedText>Keep this number private. Anyone with it can see a limited public
                status summary, and you need it to track the complaint without signing in.</LocalizedText>
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2.5">
                <Button
                  type="button"
                  variant="secondary"
                  size="regular"
                  onClick={async () => {
                    try {
                      await navigator.clipboard.writeText(trackingNumber);
                      setCopyMessage("");
                      toast.success("Tracking number copied.");
                    } catch {
                      setCopyMessage("Could not copy. Please select and copy the number above.");
                      toast.error("Could not copy. Please select and copy the number above.");
                    }
                  }}
                >
                  <Copy size={14} aria-hidden="true" />
                  <LocalizedText>Copy tracking number</LocalizedText>
                </Button>
                {copyMessage && (
                  <p role="status" aria-live="polite" className="text-[12.5px] text-text-secondary">
                    <LocalizedText>{copyMessage}</LocalizedText>
                  </p>
                )}
              </div>
            </div>

            <div className="mt-5 flex flex-wrap gap-2.5">
              {walkIn && (
                <ButtonLink
                  href={savedId ? `/print/complaint?id=${savedId}` : "/track"}
                  variant="primary"
                  size="regular"
                >
                  <Printer size={16} aria-hidden="true" />
                  <LocalizedText>Print acknowledgment</LocalizedText>
                </ButtonLink>
              )}
              <ButtonLink
                href={!savedId ? "/track" : caseHref}
                variant={walkIn ? "secondary" : "primary"}
                size="regular"
              >
                <LocalizedText>View complaint status</LocalizedText>
              </ButtonLink>
              {savedId && (
                <ButtonLink
                  href={`${caseHref}#supporting-evidence`}
                  variant="secondary"
                  size="regular"
                >
                  <LocalizedText>Add supporting evidence</LocalizedText>
                </ButtonLink>
              )}
              {!walkIn && savedId && (
                <ButtonLink
                  href={`/print/complaint?id=${savedId}`}
                  variant="secondary"
                  size="regular"
                >
                  <Printer size={16} aria-hidden="true" />
                  <LocalizedText>Print acknowledgment</LocalizedText>
                </ButtonLink>
              )}
              {!savedId && (
                <ButtonLink href="/track" variant="secondary" size="regular">
                  <LocalizedText>Track a complaint</LocalizedText>
                </ButtonLink>
              )}
            </div>

            <p className="mt-4 border-t border-border pt-3.5 text-[14px] leading-relaxed text-text-secondary">
              <LocalizedText>
                {walkIn
                  ? "Evidence can be attached later from the case record, and every status change is recorded on its timeline."
                  : "You can add photos or documents now or later from the complaint page. The barangay records every status change, and you will see it on your complaint timeline."}
              </LocalizedText>
            </p>
          </div>
        </div>
      </div>
    );
  }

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
        className="touch-target-compact inline-flex items-center gap-1.5 text-[14px] font-medium text-text-secondary hover:text-brand-navy"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        <LocalizedText>{backLabel}</LocalizedText>
      </Link>

      <div>
        <p className="inline-flex rounded-full bg-accent-100 px-2.5 py-0.5 text-[12px] font-semibold text-accent-800">{t(mode === "walk-in" ? "Walk-in intake" : "Resident portal")}</p>
        <div className="mt-2 flex items-center gap-3">
          <Heading as="h1" variant="workspace" className="min-w-0">
            {t(mode === "walk-in" ? "Record a walk-in complaint" : "File a complaint")}
          </Heading>
        </div>
        <p className="mt-2 text-[14px] leading-relaxed text-text-secondary">
          {t(mode === "walk-in"
            ? "Encode the details given by the resident. An acknowledgment with a tracking number is generated after submission."
            : "Provide accurate details so your barangay can review and act on the concern. You can move back and forth between steps before submitting.")}
        </p>
      </div>

      {/* Filing progress. A compact stepper rather than three full-width
          rows: the list was taller than the first step's fields on a phone, so
          the form itself started below the fold. Each step stays a real button
          — jumping back to fix an answer is the point of a stepper — and the
          short label is used below `sm`, where the full title would wrap to
          three lines in a third of the width. */}
      <nav
        aria-label={t("Filing progress")}
        className="surface-panel p-2 sm:p-3"
      >
        <ol className="grid grid-cols-3 gap-1 sm:gap-2">
          {steps.map((s) => {
            const isCurrent = step === s.number;
            const isDone = s.number < 3 && completed[s.number] && s.number < step;
            const state = isDone ? "Completed" : isCurrent ? "In progress" : "Not started";
            return (
              <li key={s.number} className="min-w-0">
                <button
                  type="button"
                  onClick={() => goTo(s.number)}
                  aria-current={isCurrent ? "step" : undefined}
                  className={`flex w-full flex-col items-center gap-1.5 rounded-md px-1 py-2 text-center sm:flex-row sm:items-start sm:gap-2 sm:px-2 sm:text-left transition-colors hover:bg-tint-50 ${
                    isCurrent ? "bg-tint-50" : ""
                  }`}
                >
                  <span
                    className={`tnum flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold ${
                      isDone
                        ? "bg-[var(--success-600)] text-white"
                        : isCurrent
                          ? "bg-primary text-white"
                          : "border border-border-strong bg-surface text-text-faint"
                    }`}
                    aria-hidden="true"
                  >
                    {isDone ? <Check size={13} strokeWidth={3} /> : s.number}
                  </span>
                  <span className="w-full min-w-0 break-words sm:w-auto">
                    <span
                      className={`block text-[12.5px] font-semibold leading-snug sm:text-[13.5px] ${
                        isCurrent ? "text-brand-navy" : "text-text-primary"
                      }`}
                    >
                      <span className="sm:hidden">
                        <LocalizedText>{s.short}</LocalizedText>
                      </span>
                      <span className="hidden sm:inline">
                        <LocalizedText>{s.title}</LocalizedText>
                      </span>
                    </span>
                    <span
                      className={`mt-0.5 block text-[11px] font-medium leading-snug sm:text-[11.5px] ${
                        isDone
                          ? "text-[var(--success-700)]"
                          : isCurrent
                            ? "text-accent-700"
                            : "text-text-muted"
                      }`}
                    >
                      <LocalizedText>{state}</LocalizedText>
                    </span>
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
        className="surface-panel p-5 sm:p-6"
      >
        <h2 id="filing-step-heading" tabIndex={-1} className="text-[18px] font-semibold text-text-primary">
          <LocalizedText>{steps[step - 1].title}</LocalizedText>
        </h2>
        <p className="mt-1 text-[13.5px] text-text-secondary">
          <LocalizedText>Step </LocalizedText>{step} <LocalizedText>of </LocalizedText>{steps.length}{" — "}
          <LocalizedText>{stepHints[step - 1]}</LocalizedText>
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
                <InsetNotice tone="info" className="inline-block px-3.5 py-2.5 text-[13.5px] leading-relaxed text-text-secondary">
                  <LocalizedText>Your</LocalizedText>{" "}
                  {translatedPrefilledFields.length === 1
                    ? translatedPrefilledFields[0]
                    : `${translatedPrefilledFields.slice(0, -1).join(", ")} ${t("and")} ${
                        translatedPrefilledFields[translatedPrefilledFields.length - 1]
                      }`}{" "}
                  <LocalizedText>came from your profile. Change anything that is different for
                  this complaint — it is saved back to your profile when you
                  submit.</LocalizedText>{" "}
                  <Link
                    href="/resident/profile"
                    className="font-medium text-brand-blue hover:underline"
                  >
                    <LocalizedText>Edit profile</LocalizedText>
                  </Link>
                </InsetNotice>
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
                      <span id="complainantName-hint"><LocalizedText>As written on a valid ID.</LocalizedText></span>
                    </FieldHint>
                  </div>
                  <div>
                    <Label htmlFor="contact" required>
                      <LocalizedText>Contact number
                    </LocalizedText></Label>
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
                      <span id="contact-hint"><LocalizedText>Used only for complaint updates.</LocalizedText></span>
                    </FieldHint>
                  </div>
                  <div className="sm:col-span-2">
                    <Label htmlFor="address" required>
                      <LocalizedText>Complainant&apos;s home address
                    </LocalizedText></Label>
                    <Input
                      id="address"
                      value={form.address}
                      onChange={(e) => update("address", e.target.value)}
                      aria-invalid={errors.some((e) => e.field === "address")}
                      aria-describedby="address-hint"
                      placeholder="Purok, street, or sitio"
                      autoComplete="street-address"
                    />
                    <FieldHint>
                      <span id="address-hint">
                        <LocalizedText>The complainant&apos;s residence, not necessarily where the
                        incident happened. The incident location is entered in
                        Step 2.
                      </LocalizedText></span>
                    </FieldHint>
                  </div>
                </div>
              )}

              <div>
                <Label htmlFor="category" required>
                  <LocalizedText>Complaint category
                </LocalizedText></Label>
                <Select
                  id="category"
                  value={form.category}
                  onChange={(e) => update("category", e.target.value)}
                  aria-invalid={errors.some((e) => e.field === "category")}
                >
                  <option value="" data-localize-option="true">Select a category</option>
                  {(configuredCategories?.length ? configuredCategories : categories).map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </Select>
                <FieldHint>
                  <LocalizedText>Choose the closest match. The barangay may recategorize it
                  during review.
                </LocalizedText></FieldHint>
              </div>

              <div>
                <Label htmlFor="title" required>
                  <LocalizedText>Complaint title
                </LocalizedText></Label>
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
                    <span className="tnum">{form.title.length}</span><LocalizedText>/120 characters.
                    For example: Clogged drainage along the national road.
                  </LocalizedText></span>
                </FieldHint>
              </div>

              <div>
                <Label htmlFor="description" required>
                  <LocalizedText>Describe the complaint
                </LocalizedText></Label>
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
                    <LocalizedText>Include what you have already reported to the barangay, if
                    anything. </LocalizedText><span className="tnum">{form.description.length}</span>{" "}
                    <LocalizedText>characters.
                  </LocalizedText></span>
                </FieldHint>
              </div>
            </>
          )}

          {step === 2 && (
            <>
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <Label htmlFor="incidentDate" required>
                    <LocalizedText>Date of incident
                  </LocalizedText></Label>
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
                    <span id="incidentDate-hint"><LocalizedText>The date cannot be in the future.</LocalizedText></span>
                  </FieldHint>
                </div>
                <div>
                  <Label htmlFor="barangayId" required>
                    <LocalizedText>Barangay where it happened
                  </LocalizedText></Label>
                  <Select
                    id="barangayId"
                    value={form.barangayId}
                    onChange={(e) => update("barangayId", e.target.value)}
                    aria-invalid={errors.some((e) => e.field === "barangayId")}
                    disabled={Boolean(walkInBarangayId)}
                  >
                    {!walkInBarangayId && (
                      <option value="" data-localize-option="true">Select a barangay</option>
                    )}
                    {barangays.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name}
                      </option>
                    ))}
                  </Select>
                  {walkInBarangayId && (
                    <FieldHint>
                      <LocalizedText>Your account is assigned to this barangay, so walk-ins are
                      recorded here. The municipal office can file for any
                      barangay.
                    </LocalizedText></FieldHint>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="location" required>
                  <LocalizedText>Where did the incident happen?
                </LocalizedText></Label>
                {/* The barangay is selected above. This field collects only the
                    street, purok, sitio, or specific place within it; the
                    selected barangay is added to the saved location. */}
                <Input
                  id="location"
                  value={form.location}
                  onChange={(e) => update("location", e.target.value)}
                  aria-invalid={errors.some((e) => e.field === "location")}
                  aria-describedby="location-hint"
                  placeholder="Street, purok, or sitio"
                />
                <FieldHint>
                  <span id="location-hint">
                    <LocalizedText>{lockedBarangay
                      ? "The barangay is already set by your account. Enter only the incident place; it may differ from the complainant’s home address in Step 1"
                      : selectedBarangay
                        ? "The selected barangay is included in the record. Enter only the incident place; it may differ from the complainant’s home address in Step 1"
                        : "Select the barangay above, then enter the incident place. It may differ from the complainant’s home address in Step 1"}</LocalizedText>
                  </span>
                </FieldHint>
              </div>

              <div>
                <Label htmlFor="landmark" optional>
                  <LocalizedText>Nearest landmark
                </LocalizedText></Label>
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
                  <LocalizedText>Urgency
                </LocalizedText></legend>
                <div className="grid gap-2.5 sm:grid-cols-2">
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
                  ].map((option) => {
                    const chosen = form.priority === option.value;
                    return (
                      <label
                        key={option.value}
                        htmlFor={`priority-${option.value}`}
                        className={`flex cursor-pointer items-start gap-3 rounded-md border px-3.5 py-3 transition-[background-color,border-color] duration-100 ${
                          chosen
                            ? "border-primary bg-accent-50"
                            : "border-border-strong bg-surface hover:bg-tint-25"
                        }`}
                      >
                        <input
                          id={`priority-${option.value}`}
                          type="radio"
                          name="priority"
                          value={option.value}
                          checked={chosen}
                          onChange={(e) => update("priority", e.target.value)}
                          className="mt-[0.15em] h-5 w-5 shrink-0 accent-[var(--accent-600)]"
                        />
                        <span className="min-w-0">
                          <span className="block text-[14px] font-semibold text-text-primary">
                            {t(option.label)}
                          </span>
                          <span className="mt-0.5 block text-[13px] leading-relaxed text-text-secondary">
                            {t(option.hint)}
                          </span>
                        </span>
                      </label>
                    );
                  })}
                </div>
              </fieldset>

              <InsetNotice tone="warning" className="px-3.5 py-3">
                <IconRow icon={<AlertCircle size={17} aria-hidden="true" />}>
                  <p className="text-[14px] leading-relaxed text-[var(--warning-700)]">
                    <LocalizedText>For emergencies or immediate threats to life and property,
                    contact your barangay office or emergency services directly.
                    BaraAction is not an emergency response system.</LocalizedText>
                  </p>
                </IconRow>
              </InsetNotice>
            </>
          )}

          {step === 3 && (
            <>
              <InsetNotice tone="info" className="px-4 py-3.5">
                <IconRow icon={<Info size={17} aria-hidden="true" className="text-info-700" />}>
                  <h3 className="text-[14px] font-semibold text-text-primary">
                    <LocalizedText>Share evidence with your barangay</LocalizedText>
                  </h3>
                  <p className="mt-1 text-[14px] leading-relaxed text-text-secondary">
                    <LocalizedText>After submitting, open the complaint to add optional JPEG, PNG, or PDF files (up to 2 MB each). You can also bring evidence to your barangay office.</LocalizedText>
                  </p>
                </IconRow>
              </InsetNotice>

              {outstanding.length > 0 && (
                <InsetNotice tone="warning" className="px-3.5 py-3">
                  <IconRow icon={<AlertCircle size={16} aria-hidden="true" />}>
                    <p className="text-[14px] font-semibold leading-relaxed text-[var(--warning-700)]">
                      {t("Items still need attention before you can submit: {count}.", {
                        count: outstanding.length,
                      })}
                    </p>
                  </IconRow>
                </InsetNotice>
              )}

              <div className="divide-y divide-border border-y border-border">
                {[
                  {
                    step: 1,
                    label: "Complainant",
                    value: form.anonymous ? t("Anonymous") : form.complainantName || t("Not provided"),
                  },
                  {
                    step: 1,
                    label: "Contact",
                    value: form.anonymous ? t("Not provided") : form.contact || t("Not provided"),
                  },
                  { step: 1, label: "Category", value: form.category || t("Not selected") },
                  { step: 1, label: "Title", value: form.title || t("Not provided") },
                  {
                    step: 1,
                    label: "Description",
                    value: form.description || t("Not provided"),
                  },
                  {
                    step: 2,
                    label: "Date of incident",
                    value: form.incidentDate || t("Not provided"),
                  },
                  {
                    step: 2,
                    label: "Barangay",
                    value: selectedBarangay?.name ?? t("Not selected"),
                  },
                  {
                    step: 2,
                    label: "Location",
                    value: composedLocation || t("Not provided"),
                  },
                  { step: 2, label: "Landmark", value: form.landmark || t("None") },
                  {
                    step: 2,
                    label: "Persons involved",
                    value:
                      involvesOthers === "No"
                        ? t("No other person involved")
                        : involvesOthers === "Unknown"
                          ? t("Not known yet")
                          : persons.length
                            ? persons
                                .map(
                                  (person, index) =>
                                    `${index + 1}. ${person.name || t("Unnamed")}${
                                      person.involvement ? ` — ${person.involvement}` : ""
                                    }`,
                                )
                                .join("; ")
                            : t("Yes, but no names given yet"),
                  },
                  { step: 2, label: "Urgency", value: t(form.priority) },
                ].map((row) => (
                  <div
                    key={row.label}
                    className="grid gap-1 px-1 py-3 sm:grid-cols-[180px_1fr_auto] sm:items-start sm:gap-4"
                  >
                    <dt className="text-[14px] font-semibold text-text-secondary">
                      <LocalizedText>{row.label}</LocalizedText>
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
                      <LocalizedText>Change
                      </LocalizedText><span className="sr-only"> {t(row.label)}</span>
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
                    <LocalizedText>{mode === "walk-in"
                      ? "I confirm that these details were provided by the complainant and recorded accurately."
                      : "I confirm that the information provided is true and correct to the best of my knowledge."}</LocalizedText>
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
            <InsetNotice tone="danger" className="px-3.5 py-3" role="alert">
              <IconRow icon={<AlertCircle size={17} aria-hidden="true" />}>
                <p className="text-[14px] font-semibold text-[var(--danger-700)]">
                  <LocalizedText>The complaint was not submitted</LocalizedText>
                </p>
                <p className="mt-0.5 text-[14px] leading-relaxed text-[var(--danger-700)]">
                  <LocalizedText>{submitError}</LocalizedText>{" "}
                  <LocalizedText>Your answers are still here. Try again.</LocalizedText>
                </p>
              </IconRow>
            </InsetNotice>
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
            <LocalizedText>Back
          </LocalizedText></Button>
          {!lastStep ? (
            <Button type="button" onClick={next} size="lg" className="min-h-11">
              <LocalizedText>Continue
              </LocalizedText><ArrowRight size={16} aria-hidden="true" />
            </Button>
          ) : (
            <Button
              type="button"
              onClick={submitComplaint}
              disabled={submitting || !confirmed}
              size="lg"
              className="min-h-11 min-w-[200px]"
            >
              <Check size={17} aria-hidden="true" />
              {t(submitting
                ? "Submitting..."
                : mode === "walk-in"
                  ? "Record complaint"
                  : "Submit complaint")}
            </Button>
          )}
        </div>
      </form>
    </div>
  );
}
