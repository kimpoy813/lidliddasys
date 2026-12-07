"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCheck, FileText, UserPlus, Settings, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import type { NotificationItem } from "@/lib/types";

const iconMap = {
  status: FileText,
  assignment: UserPlus,
  system: Settings,
  feedback: MessageSquare,
};

export function NotificationsList({ initial, workspace = "admin" }: { initial: NotificationItem[]; workspace?: "admin" | "resident" }) {
  const router = useRouter();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const items = initial;
  const unread = items.filter((n) => !n.read).length;

  async function persist(payload: { ids?: string[]; all?: boolean }) {
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) throw new Error("Could not mark notifications as read. Please try again.");
      router.refresh();
    } catch {
      setError("Could not mark notifications as read. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3 border border-border bg-surface px-4 py-2.5">
        <p className="text-[12.5px] text-text-secondary">
          {unread > 0 ? (
            <>
              <span className="num font-semibold text-text-primary">{unread}</span> unread
              notification{unread === 1 ? "" : "s"}
            </>
          ) : (
            "Everything here has been read"
          )}
        </p>
        <Button
          variant="secondary"
          size="sm"
          onClick={() => persist({ all: true })}
          disabled={unread === 0 || pending}
        >
          <CheckCheck size={15} aria-hidden="true" />
          Mark all as read
        </Button>
      </div>

      {error && (
        <p role="alert" className="text-[13px] text-[var(--stamp-700)]">
          {error}
        </p>
      )}
      {items.length === 0 && (
        <div className="border border-border bg-surface px-4 py-12 text-center">
          <p className="text-[13.5px] font-semibold text-text-primary">Nothing has arrived yet</p>
          <p className="mx-auto mt-1 max-w-[48ch] text-[12.5px] leading-relaxed text-text-muted">
            A notification is written when a complaint you can see changes status, is
            assigned, or needs an action from you.
          </p>
        </div>
      )}
      <div className="overflow-hidden border border-border bg-surface">
        <ul className="divide-y divide-[var(--border)]">
          {items.map((n) => {
            const Icon = iconMap[n.type];
            return (
              <li
                key={n.id}
                className={`flex gap-3.5 px-4 py-3.5 ${
                  n.read ? "" : "bg-accent-50/60"
                }`}
              >
                <div
                  className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-[2px] border ${
                    n.read ? "border-border bg-tint-25" : "border-accent-200 bg-surface"
                  }`}
                >
                  <Icon
                    size={14}
                    className={n.read ? "text-text-muted" : "text-accent-700"}
                    aria-hidden="true"
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <p className="text-[13.5px] font-semibold text-text-primary">
                      {n.title}
                      {!n.read && (
                        <span
                          className="ml-2 inline-block h-1.5 w-1.5 rounded-[2px] bg-accent-600 align-middle"
                          aria-label="Unread"
                        />
                      )}
                    </p>
                    <span className="num text-[12.5px] text-text-faint">{n.date}</span>
                  </div>
                  <p className="mt-0.5 text-[13px] leading-relaxed text-text-secondary">{n.message}</p>
                  <div className="mt-1.5 flex items-center gap-3">
                    {n.complaintId && (
                      <Link
                        href={`/${workspace}/complaints/${n.complaintId}`}
                        className="text-[12.5px] font-semibold text-accent-700 underline decoration-1 underline-offset-[3px]"
                      >
                        View complaint
                      </Link>
                    )}
                    {!n.read && (
                      <button
                        type="button"
                        disabled={pending}
                        onClick={() => persist({ ids: [n.id] })}
                        className="text-[12.5px] text-text-muted transition-colors hover:text-text-secondary"
                      >
                        Mark as read
                      </button>
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </>
  );
}