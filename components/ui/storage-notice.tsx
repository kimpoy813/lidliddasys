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
 *
 * **This must only ever be rendered from a server component, with `configured`
 * evaluated on the server.** The check reads `process.env`, which exists on the
 * server and does not exist in the browser. It used to be rendered from
 * `AdminFrame`, a `"use client"` component wrapping every admin page — so on a
 * correctly configured production deployment the client bundle read
 * `process.env.DATABASE_URL` as `undefined`, decided storage was missing, and
 * showed this warning to every administrator while the pages below it were
 * displaying live records from Neon. The banner was inverted: it appeared
 * exactly where storage was working. `e2e-harness/craft.mjs` checks 13 and 14
 * now fail the build if this component is rendered from client code.
 */
export function StorageNotice({
  configured,
  className = "",
}: {
  /**
   * The result of `isDatabaseConfigured()`, evaluated on the server. Passing it
   * in rather than reading the environment here is what keeps the decision on
   * the server; see the note above.
   */
  configured: boolean;
  className?: string;
}) {
  if (configured) return null;

  return (
    <div
      className={`flex items-start gap-2 rounded-sm border border-[var(--danger-200)] bg-danger-50 px-3 py-2 text-[12.5px] text-[var(--danger-700)] ${className}`}
      role="alert"
    >
      <span className="flex h-[1.55em] shrink-0 items-center" aria-hidden="true">
        <span className="h-1.5 w-1.5 rounded-[2px] bg-[var(--danger-600)]" />
      </span>
      <p>
        <span className="font-semibold">Storage is not configured.</span> This
        deployment cannot save records. Set <code className="font-mono text-[11.5px]">DATABASE_URL</code>{" "}
        before accepting complaints.
      </p>
    </div>
  );
}
