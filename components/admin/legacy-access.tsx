"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Checkbox, Input, Label, Textarea } from "@/components/ui/field";
import { InsetNotice } from "@/components/ui/surface";
import { LocalizedText } from "@/components/i18n/language-provider";
import { useToast } from "@/components/ui/toast";

type AccessAction = "link" | "reissue";

const ACTIONS: Array<{ value: AccessAction; label: string }> = [
  { value: "link", label: "Link an unlinked complaint to a resident account" },
  { value: "reissue", label: "Reissue the tracking number" },
];

/**
 * Staff tools for a record the complainant cannot open: attach it to the
 * resident account it belongs to, or replace a lost tracking number. Both
 * actions change someone's access, so the verification step is required and the
 * consequence is stated before anything is written.
 */
export function LegacyAccess({ complaintId }: { complaintId: string }) {
  const router = useRouter();
  const toast = useToast();
  const [action, setAction] = useState<AccessAction>("link");
  const [email, setEmail] = useState("");
  const [reason, setReason] = useState("");
  const [verified, setVerified] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [confirmReissue, setConfirmReissue] = useState(false);
  const [trackingNumber, setTrackingNumber] = useState("");
  const [copyMessage, setCopyMessage] = useState("");

  function chooseAction(next: AccessAction) {
    setAction(next);
    setError("");
    setConfirmReissue(false);
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (action === "reissue" && !confirmReissue) {
      setConfirmReissue(true);
      return;
    }
    setPending(true);
    setError("");
    try {
      const response = await fetch(`/api/complaints/${complaintId}/legacy-access`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, email, reason, verified }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not update access.");
      setTrackingNumber(data.trackingNumber ?? "");
      setCopyMessage("");
      toast.success(
        data.trackingNumber
          ? "Tracking number reissued. The previous number no longer works."
          : data.message ?? "The complaint is now linked to that account."
      );
      setConfirmReissue(false);
      setVerified(false);
      setReason("");
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not update access.");
      toast.error(caught instanceof Error ? caught.message : "Could not update access.");
    } finally {
      setPending(false);
    }
  }

  async function copyNumber() {
    try {
      await navigator.clipboard.writeText(trackingNumber);
      setCopyMessage("Tracking number copied.");
      toast.success("Tracking number copied.");
    } catch {
      setCopyMessage("Select and copy the number above.");
      toast.error("Select and copy the number above.");
    }
  }

  return (
    <details className="rounded-lg border border-border bg-surface px-4 py-3.5 sm:px-5">
      <summary className="cursor-pointer text-[15px] font-semibold text-text-primary">
        <LocalizedText>Help a complainant access this record</LocalizedText>
      </summary>

      <div className="mt-3 space-y-4">
        <InsetNotice tone="neutral">
          <p className="text-[14px] leading-relaxed text-text-secondary">
            <LocalizedText>Verify the complainant&rsquo;s identity and authority through your
            office&rsquo;s approved process before using either action. A name or an old tracking
            number alone is not proof. Record the verification method, not identity-document
            numbers.</LocalizedText>
          </p>
        </InsetNotice>

        <form onSubmit={submit} className="space-y-4">
          <fieldset>
            <legend className="block text-[14px] font-semibold text-text-primary">
              <LocalizedText>What do you need to do?</LocalizedText>
            </legend>
            <div className="mt-2 space-y-2">
              {ACTIONS.map((option) => {
                const chosen = action === option.value;
                return (
                  <label
                    key={option.value}
                    className={`flex min-h-11 cursor-pointer items-start gap-2.5 rounded-md border p-3 transition-[background-color,border-color] duration-100 ${
                      chosen
                        ? "border-primary bg-accent-50"
                        : "border-border-strong bg-surface hover:bg-tint-25"
                    }`}
                  >
                    <input
                      type="radio"
                      name="legacy-action"
                      value={option.value}
                      checked={chosen}
                      onChange={() => chooseAction(option.value)}
                      className="mt-[0.15em] h-4 w-4 shrink-0 accent-[var(--accent-600)]"
                    />
                    <span
                      className={`text-[14px] leading-relaxed ${
                        chosen ? "font-medium text-accent-800" : "text-text-secondary"
                      }`}
                    >
                      <LocalizedText>{option.label}</LocalizedText>
                    </span>
                  </label>
                );
              })}
            </div>
          </fieldset>

          {action === "link" && (
            <div>
              <Label htmlFor="legacy-email" required>
                <LocalizedText>Resident account email</LocalizedText>
              </Label>
              <Input
                id="legacy-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                required
              />
            </div>
          )}

          <div>
            <Label htmlFor="verification-method" required>
              <LocalizedText>How was identity verified?</LocalizedText>
            </Label>
            <Textarea
              id="verification-method"
              value={reason}
              onChange={(event) => {
                setReason(event.target.value);
                setConfirmReissue(false);
              }}
              minLength={10}
              maxLength={500}
              required
            />
            <p className="mt-1 text-[14px] leading-relaxed text-text-muted">
              <LocalizedText>Example: the complainant appeared at the barangay hall and was
              recognised by the barangay secretary.</LocalizedText>
            </p>
          </div>

          <Checkbox
            id="verified-identity"
            label="I verified the complainant’s identity and authority to access this record."
            checked={verified}
            onChange={(event) => {
              setVerified(event.target.checked);
              setConfirmReissue(false);
            }}
            required
          />

          {action === "reissue" && (
            <>
              <p className="text-[14px] leading-relaxed text-text-secondary">
                <LocalizedText>Reissuing invalidates the previous tracking number but keeps this
                record&rsquo;s public-tracking setting unchanged. The original reference remains
                searchable by staff.</LocalizedText>
              </p>
              {confirmReissue && (
                <InsetNotice tone="warning" role="alert">
                  <p className="text-[14px] leading-relaxed text-text-primary">
                    <LocalizedText>Are you sure? The current tracking number will stop working
                    immediately. Confirm below to issue a replacement.</LocalizedText>
                  </p>
                </InsetNotice>
              )}
            </>
          )}

          <div className="flex flex-wrap gap-2">
            <Button type="submit" disabled={pending}>
              <LocalizedText>
                {pending
                  ? "Saving…"
                  : action === "link"
                    ? "Link account"
                    : confirmReissue
                      ? "Confirm reissue"
                      : "Reissue tracking number"}
              </LocalizedText>
            </Button>
            {confirmReissue && (
              <Button type="button" variant="secondary" onClick={() => setConfirmReissue(false)}>
                <LocalizedText>Cancel</LocalizedText>
              </Button>
            )}
          </div>

          {trackingNumber && (
            <InsetNotice tone="success">
              <p className="text-[14px] text-text-primary">
                <LocalizedText>New tracking number: </LocalizedText>
                <strong className="tnum break-all">{trackingNumber}</strong>
              </p>
              <p className="mt-1 text-[14px] leading-relaxed text-text-secondary">
                <LocalizedText>Give this number securely to the verified complainant before
                leaving this page.</LocalizedText>
              </p>
              <Button type="button" variant="secondary" className="mt-2" onClick={copyNumber}>
                <LocalizedText>Copy tracking number</LocalizedText>
              </Button>
              {copyMessage && (
                <p role="status" aria-live="polite" className="mt-2 text-[14px] text-text-secondary">
                  <LocalizedText>{copyMessage}</LocalizedText>
                </p>
              )}
            </InsetNotice>
          )}

          {error && (
            <p role="alert" className="text-[14px] text-brand-red">
              <LocalizedText>{error}</LocalizedText>
            </p>
          )}
        </form>
      </div>
    </details>
  );
}
