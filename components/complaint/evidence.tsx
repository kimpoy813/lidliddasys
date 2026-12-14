"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Download, FileText, Paperclip, Upload } from "lucide-react";
import type { Attachment } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { FieldHint, Label } from "@/components/ui/field";
import { InsetNotice } from "@/components/ui/surface";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";

/**
 * Evidence attachments.
 *
 * The list was an unstyled set of bordered lines with a bare `input[type=file]`
 * and a single line of error text below it, so the file control looked like a
 * field that had lost its frame and the uploaded files looked like plain text.
 * Both sides now use the shared record language: a ruled list of files with a
 * download control, and one labelled upload field with its own hint.
 */
export function Evidence({ complaintId, files }: { complaintId: string; files: Attachment[] }) {
  const router = useRouter();
  const t = useTranslation();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function upload(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    const file = input.current?.files?.[0];
    if (!file) {
      setError("Choose a file first.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setError("The maximum file size is 2 MB.");
      return;
    }
    const form = new FormData();
    form.set("file", file);
    setPending(true);
    try {
      const response = await fetch(`/api/complaints/${complaintId}/evidence`, {
        method: "POST",
        body: form,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Upload failed.");
      if (input.current) input.current.value = "";
      setMessage("Evidence uploaded.");
      router.refresh();
    } catch (e) {
      setError(e instanceof Error ? e.message : "Upload failed.");
    } finally {
      setPending(false);
    }
  }

  return (
    <div className="space-y-4">
      {files.length === 0 ? (
        <p className="rounded-md border border-dashed border-border-strong px-4 py-4 text-center text-[13.5px] text-text-muted">
          <LocalizedText>No evidence has been uploaded.</LocalizedText>
        </p>
      ) : (
        <ul className="divide-y divide-border rounded-md border border-border">
          {files.map((file) => (
            <li
              key={file.id}
              className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5"
            >
              <span className="flex min-w-0 items-center gap-2.5">
                <FileText size={16} className="shrink-0 text-text-muted" aria-hidden="true" />
                <span className="min-w-0">
                  <span className="block break-all text-[13.5px] font-medium text-text-primary">
                    {file.name}
                  </span>
                  <span className="tnum block text-[12px] text-text-muted">{file.size}</span>
                </span>
              </span>
              {file.available ? (
                <a
                  href={`/api/complaints/${complaintId}/evidence/${file.id}`}
                  className="touch-target-compact inline-flex items-center gap-1.5 rounded-md px-2 text-[13px] font-semibold text-brand-blue hover:bg-tint-50 hover:underline"
                >
                  <Download size={14} aria-hidden="true" />
                  <LocalizedText>Download</LocalizedText>
                </a>
              ) : (
                <span className="text-[12.5px] text-text-muted">
                  <LocalizedText>File unavailable (older record)</LocalizedText>
                </span>
              )}
            </li>
          ))}
        </ul>
      )}

      <form onSubmit={upload} className="space-y-2.5">
        <Label htmlFor="evidence-file">
          <span className="inline-flex items-center gap-1.5">
            <Paperclip size={13} aria-hidden="true" />
            <LocalizedText>Add evidence</LocalizedText>
          </span>
        </Label>
        <input
          ref={input}
          id="evidence-file"
          type="file"
          accept=".jpg,.jpeg,.png,.pdf"
          aria-describedby="evidence-file-hint"
          className="form-control-size form-control-text block w-full min-w-0 cursor-pointer rounded-md border border-border-strong bg-surface px-2.5 text-text-primary file:mr-3 file:cursor-pointer file:rounded-sm file:border-0 file:bg-primary file:px-3 file:py-1.5 file:text-[12.5px] file:font-semibold file:text-white hover:file:bg-primary-hover disabled:cursor-not-allowed"
          required
        />
        <FieldHint>
          <span id="evidence-file-hint">
            <LocalizedText>JPEG, PNG or PDF, up to 2 MB per file and five files per complaint.
            Files are not virus-scanned, so only open files you trust.</LocalizedText>
          </span>
        </FieldHint>
        <Button type="submit" variant="secondary" size="sm" disabled={pending}>
          <Upload size={14} aria-hidden="true" />
          <LocalizedText>{pending ? "Uploading…" : "Upload file"}</LocalizedText>
        </Button>
        {message && (
          <p role="status" aria-live="polite" className="text-[13px] font-medium text-brand-green">
            <LocalizedText>{t(message)}</LocalizedText>
          </p>
        )}
        {error && (
          <InsetNotice tone="danger" className="px-3 py-2">
            <p role="alert" className="text-[13px] font-medium text-[var(--danger-700)]">
              <LocalizedText>{error}</LocalizedText>
            </p>
          </InsetNotice>
        )}
      </form>
    </div>
  );
}
