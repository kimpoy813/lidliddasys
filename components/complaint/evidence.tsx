"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Attachment } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/field";
import { LocalizedText } from "@/components/i18n/language-provider";


export function Evidence({ complaintId, files }: { complaintId: string; files: Attachment[] }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  async function upload(e: React.FormEvent) {
    e.preventDefault(); setError(""); setMessage("");
    const file = input.current?.files?.[0];
    if (!file) { setError("Choose a file first."); return; }
    if (file.size > 2 * 1024 * 1024) { setError("The maximum file size is 2 MB."); return; }
    const form = new FormData(); form.set("file", file); setPending(true);
    try {
      const response = await fetch(`/api/complaints/${complaintId}/evidence`, { method: "POST", body: form });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Upload failed.");
      if (input.current) input.current.value = "";
      setMessage("Evidence uploaded."); router.refresh();
    } catch (e) { setError(e instanceof Error ? e.message : "Upload failed."); }
    finally { setPending(false); }
  }
  return (
    <div className="space-y-4">
      {files.length === 0 ? <p className="text-[14px] text-text-muted"><LocalizedText>No evidence has been uploaded.</LocalizedText></p> : (
        <ul className="space-y-2">
          {files.map((file) => <li key={file.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-border p-3 text-[14px]">
            <span className="min-w-0 break-all">{file.name} <span className="text-text-muted"><LocalizedText>· </LocalizedText>{file.size}</span></span>
            {file.available ? <a className="font-semibold text-brand-blue underline" href={`/api/complaints/${complaintId}/evidence/${file.id}`}><LocalizedText>Download</LocalizedText></a> : <span className="text-text-muted"><LocalizedText>File unavailable (older record)</LocalizedText></span>}
          </li>)}
        </ul>
      )}
      <form onSubmit={upload} className="space-y-2">
        <Label htmlFor="evidence-file"><LocalizedText>Add evidence</LocalizedText></Label>
        <p className="text-[13px] text-text-secondary"><LocalizedText>JPEG, PNG or PDF, up to 2 MB per file and five files per complaint. Files are not virus-scanned; only open files you trust.</LocalizedText></p>
        <input ref={input} id="evidence-file" type="file" accept=".jpg,.jpeg,.png,.pdf" className="form-control-size form-control-text block max-w-full text-text-primary" required />
        <Button type="submit" variant="secondary" disabled={pending}><LocalizedText>{pending ? "Uploading…" : "Upload file"}</LocalizedText></Button>
        {message && <p role="status" className="text-[13px] text-brand-green"><LocalizedText>{message}</LocalizedText></p>}
        {error && <p role="alert" className="text-[13px] text-brand-red"><LocalizedText>{error}</LocalizedText></p>}
      </form>
    </div>
  );
}
