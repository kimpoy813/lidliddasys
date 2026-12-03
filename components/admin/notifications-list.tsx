"use client";

import { useState } from "react";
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

export function NotificationsList({ initial }: { initial: NotificationItem[] }) {
  const [items, setItems] = useState(initial);
  const unread = items.filter((n) => !n.read).length;

  async function persist(payload: { ids?: string[]; all?: boolean }) {
    try {
      await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch {
      /* the optimistic update below keeps the UI responsive offline */
    }
  }

  function markAllRead() {
    setItems((prev) => prev.map((n) => ({ ...n, read: true })));
    void persist({ all: true });
  }

  function markRead(id: string) {
    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
    void persist({ ids: [id] });
  }

  return (
    <>
      <div className="flex items-center justify-between gap-4">
        <p className="text-[14px] text-text-secondary">
          {unread > 0
            ? `${unread} unread notification${unread === 1 ? "" : "s"}`
            : "All notifications have been read"}
        </p>
        <Button variant="secondary" size="sm" onClick={markAllRead} disabled={unread === 0}>
          <CheckCheck size={15} aria-hidden="true" />
          Mark all as read
        </Button>
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
        <ul className="divide-y divide-[#F2F4F7]">
          {items.map((n) => {
            const Icon = iconMap[n.type];
            return (
              <li
                key={n.id}
                className={`flex gap-3.5 px-5 py-4 ${n.read ? "" : "bg-surface-muted/50"}`}
              >
                <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-md bg-[#EEF1F5] shrink-0">
                  <Icon size={16} className="text-text-secondary" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <p className="text-[14px] font-semibold text-text-primary">
                      {n.title}
                      {!n.read && (
                        <span
                          className="ml-2 inline-block h-1.5 w-1.5 rounded-full bg-brand-blue align-middle"
                          aria-label="Unread"
                        />
                      )}
                    </p>
                    <span className="tnum text-[12.5px] text-text-muted">{n.date}</span>
                  </div>
                  <p className="mt-0.5 text-[14px] text-text-secondary">{n.message}</p>
                  <div className="mt-1.5 flex items-center gap-3">
                    {n.complaintId && (
                      <Link
                        href={`/admin/complaints/${n.complaintId}`}
                        className="text-[13px] font-medium text-brand-blue underline underline-offset-4"
                      >
                        View complaint
                      </Link>
                    )}
                    {!n.read && (
                      <button
                        type="button"
                        onClick={() => markRead(n.id)}
                        className="text-[13px] text-text-muted hover:text-text-secondary"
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