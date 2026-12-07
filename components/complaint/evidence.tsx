"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import type { Attachment } from "@/lib/types";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/field";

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
      {files.length === 0 ? <p className="text-[14px] text-text-muted">No evidence has been uploaded.</p> : (
        <ul className="space-y-2">
          {files.map((file) => <li key={file.id} className="flex flex-wrap items-center justify-between gap-2 rounded-sm border border-border p-3 text-[14px]">
            <span className="min-w-0 break-all">{file.name} <span className="text-text-muted">· {file.size}</span></span>
            {file.available ? <a className="font-semibold text-accent-700 underline" href={`/api/complaints/${complaintId}/evidence/${file.id}`}>Download</a> : <span className="text-text-muted">File unavailable (older record)</span>}
          </li>)}
        </ul>
      )}
      <form onSubmit={upload} className="space-y-2">
        <Label htmlFor="evidence-file">Add evidence</Label>
        <p className="text-[13.5px] text-text-secondary">JPEG, PNG or PDF, up to 2 MB per file and five files per complaint. Files are not virus-scanned; only open files you trust.</p>
        <input ref={input} id="evidence-file" type="file" accept=".jpg,.jpeg,.png,.pdf" className="block max-w-full text-[14px]" required />
        <Button type="submit" variant="secondary" disabled={pending}>{pending ? "Uploading..." : "Upload file"}</Button>
        {message && <p role="status" className="text-[13.5px] text-[var(--success-700)]">{message}</p>}
        {error && <p role="alert" className="text-[13.5px] text-[var(--stamp-600)]">{error}</p>}
      </form>
    </div>
  );
}
