import { isDatabaseConfigured } from "@/lib/db";

/**
 * Storage notice.
 *
 * It reports a deployment fault, not the quality of the data: there is no
 * sample content in this system to label.
 *
 * It renders in exactly one situation: the deployment has no database, so a
 * filing would be accepted and then lost. Silently losing a resident's
 * complaint is the one failure this system must never hide, so in that state a
 * plain, factual line appears above the workspace. When storage is configured
 * the component renders nothing, so a working deployment carries no disclaimer
 * anywhere.
 */
export function StorageNotice({ className = "" }: { className?: string }) {
  if (isDatabaseConfigured()) return null;

  return (
    <div
      className={`flex items-start gap-2 rounded-md border border-[var(--danger-200)] bg-danger-50 px-3 py-2 text-[12.5px] text-[var(--danger-700)] ${className}`}
      role="alert"
    >
      <span className="flex h-[1.55em] shrink-0 items-center" aria-hidden="true">
        <span className="h-1.5 w-1.5 rounded-full bg-[var(--danger-600)]" />
      </span>
      <p>
        <span className="font-semibold">Storage is not configured.</span> This
        deployment cannot save records. Set <code className="font-mono text-[11.5px]">DATABASE_URL</code>{" "}
        before accepting complaints.
      </p>
    </div>
  );
}
