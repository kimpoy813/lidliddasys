"use client";

import { useEffect, useRef, useState } from "react";
import { useToast } from "@/components/ui/toast";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { IconRow } from "@/components/ui/page";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { Button } from "@/components/ui/button";
import { Heading } from "@/components/ui/heading";
import { FieldHint, Input, Label } from "@/components/ui/field";
import { InsetNotice } from "@/components/ui/surface";
import { LocalizedText } from "@/components/i18n/language-provider";

/**
 * Optional legacy tracking-number verification form.
 *
 * Current resident and staff complaint routes authorize with server-side
 * ownership or role/barangay scope checks and do not require this form. It is
 * retained for compatibility with older links and the optional audit endpoint.
 *
 * Notes on the implementation:
 *
 * - The field is a `text` input with `autoCapitalize`, not a password input.
 *   Masking would make a tracking number hard to compare with the printed
 *   acknowledgment. A POST keeps it out of URL histories; optional
 *   verifications and attempted numbers are stored in server-side records.
 * - `autocomplete="off"` avoids offering the number as a saved form value.
 * - Errors are announced politely and focus returns to the field, so a keyboard
 *   or screen-reader user is not stranded after a failure.
 * - The number is never echoed back on error: repeating a mistyped secret on
 *   screen is how it ends up in a screenshot.
 * - It was the last complaint surface drawing its own input, border radius and
 *   focus ring. It now uses the shared field and panel, so the box a person
 *   types a tracking number into looks like every other box in the product.
 */
type VerifyError = {
  message: string;
  values?: Record<string, string | number>;
};

function localizeVerifyError(message: string): VerifyError {
  const lockout = message.match(/^Too many attempts\. Try again in (\d+) minutes?\.$/);
  if (lockout) {
    const minutes = Number(lockout[1]);
    return minutes === 1
      ? { message: "Too many attempts. Try again in one minute." }
      : { message: "Too many attempts. Try again in {minutes} minutes.", values: { minutes } };
  }
  return { message };
}

export function VerifyForm({
  next,
  purpose = "view",
  title = "Verify the tracking number",
  description,
}: {
  next: string;
  purpose?: "view" | "manage";
  title?: string;
  description?: string;
}) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState("");
  const toast = useToast();
  const [error, setError] = useState<VerifyError | null>(null);
  const [busy, setBusy] = useState(false);
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (busy) return;
    setError(null);
    setBusy(true);
    try {
      const response = await fetch("/api/complaints/verify", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ trackingNumber: value, purpose }),
      });
      const data = (await response.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: string;
        complaintId?: string;
      };
      if (response.ok && data.ok) {
        // Preserve the legacy destination flow. The destination independently
        // enforces account ownership or staff role/barangay scope.
        router.replace(next);
        router.refresh();
        return;
      }
      setAttempts((n) => n + 1);
      setError(localizeVerifyError(data.error ?? "That tracking number could not be verified."));
      toast.error(data.error ?? "That tracking number could not be verified.");
      setValue("");
      inputRef.current?.focus();
    } catch {
      setError({ message: "The system could not be reached. Check your connection and try again." });
      toast.error("The system could not be reached. Check your connection and try again.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto w-full max-w-[440px]">
      <div className="overflow-hidden rounded-lg border border-border bg-surface">
        <div className="flex items-center gap-2.5 border-b border-border bg-[var(--gray-50)] px-5 py-3.5">
          <BrandGraphicIcon name="verification" size={24} />
          <Heading as="h2" variant="panel">
            <LocalizedText>{title}</LocalizedText>
          </Heading>
        </div>

        <div className="px-5 py-5">
          <p className="text-[14px] leading-relaxed text-text-secondary">
            <LocalizedText>
              {description ??
                "Enter the tracking number printed on the acknowledgment. Current numbers look like BA-XXXX-XXXX; supported older formats are accepted as printed."}
            </LocalizedText>
          </p>

          <div className="mt-4">
            <Label htmlFor="tracking-number" required>
              <LocalizedText>Tracking number</LocalizedText>
            </Label>
            <Input
              ref={inputRef}
              id="tracking-number"
              name="trackingNumber"
              type="text"
              inputMode="text"
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              maxLength={16}
              value={value}
              onChange={(e) => setValue(e.target.value.toUpperCase())}
              aria-describedby="tracking-help"
              aria-invalid={error ? true : undefined}
              aria-errormessage={error ? "tracking-error" : undefined}
              placeholder="BA-XXXX-XXXX"
              className="font-mono tracking-[0.06em]"
            />
            <FieldHint>
              <span id="tracking-help">
                <LocalizedText>Current-format dashes are optional. Enter supported older numbers as
                printed.</LocalizedText>
              </span>
            </FieldHint>
          </div>

          {error && (
            <div id="tracking-error" role="alert">
              <InsetNotice tone="danger" className="mt-3 px-3.5 py-2.5">
                <IconRow icon={<Lock size={14} aria-hidden="true" />}>
                  <span className="text-[13px] leading-relaxed text-[var(--danger-700)]">
                    <LocalizedText message={error.message} values={error.values} />
                    {attempts >= 3 && (
                      <LocalizedText> Check the acknowledgment, or contact the barangay office.</LocalizedText>
                    )}
                  </span>
                </IconRow>
              </InsetNotice>
            </div>
          )}

          <Button type="submit" size="lg" disabled={busy || !value.trim()} className="mt-4 w-full">
            <LocalizedText>{busy ? "Verifying…" : "Verify and open"}</LocalizedText>
          </Button>
        </div>

        <div className="border-t border-border bg-tint-25 px-5 py-3.5">
          <IconRow icon={<ShieldCheck size={14} aria-hidden="true" className="text-accent-600" />}>
            <p className="text-[14px] leading-relaxed text-text-muted">
              <LocalizedText>Linked residents can open their own complaints, and staff can open
              records within role and barangay scope. Keep the tracking number private; public
              tracking shows only a limited status summary.</LocalizedText>
            </p>
          </IconRow>
        </div>
      </div>
    </form>
  );
}
