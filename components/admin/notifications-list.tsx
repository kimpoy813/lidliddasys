"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { CheckCheck, FileText, UserPlus, Settings, MessageSquare } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyTrayIllustration } from "@/components/graphics/illustrations";
import type { NotificationItem } from "@/lib/types";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";


const iconMap = {
  status: FileText,
  assignment: UserPlus,
  system: Settings,
  feedback: MessageSquare,
};

export function NotificationsList({
  initial,
  workspace = "admin",
}: {
  initial: NotificationItem[];
  workspace?: "admin" | "resident";
}) {
  const router = useRouter();
  const t = useTranslation();
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const items = initial;
  const unread = items.filter((notification) => !notification.read).length;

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
      {items.length > 0 && (
        <div className="flex items-center justify-between gap-4">
          <p className="text-[14px] text-text-secondary">
            {unread > 0 ? (
              <LocalizedText
                message={unread === 1 ? "{count} unread notification" : "{count} unread notifications"}
                values={{ count: unread }}
              />
            ) : (
              <LocalizedText>All notifications have been read</LocalizedText>
            )}
          </p>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => persist({ all: true })}
            disabled={unread === 0 || pending}
          >
            <CheckCheck size={15} aria-hidden="true" />
            <LocalizedText>Mark all as read
          </LocalizedText></Button>
        </div>
      )}

      {error && <p role="alert" className="text-[14px] text-brand-red"><LocalizedText>{error}</LocalizedText></p>}

      {items.length === 0 ? (
        <section className="border-y border-border bg-surface px-5 py-7" aria-labelledby="notifications-empty-heading">
          <div className="mx-auto max-w-[420px] text-center">
            <EmptyTrayIllustration className="mx-auto w-[128px]" />
            <h2 id="notifications-empty-heading" className="mt-3 text-[16px] font-semibold text-text-primary">
              <LocalizedText>No notifications yet
            </LocalizedText></h2>
            <p className="mt-1.5 text-[14px] leading-relaxed text-text-secondary">
              <LocalizedText>BaraAction creates notices for selected complaint events. Use Refresh
              to check again; email, SMS, and browser push alerts are not sent.
            </LocalizedText></p>
            <Link
              href={workspace === "resident" ? "/resident" : "/admin/complaints"}
              className="mt-3 inline-flex min-h-11 items-center text-[13px] font-medium text-brand-blue underline underline-offset-4"
            >
              <LocalizedText>{workspace === "resident" ? "View your complaints" : "Open the complaint register"}</LocalizedText>
            </Link>
          </div>
        </section>
      ) : (
        <div className="overflow-hidden rounded-lg border border-border bg-surface shadow-xs">
          <ul className="divide-y divide-border">
            {items.map((notification) => {
              const Icon = iconMap[notification.type];
              return (
                <li
                  key={notification.id}
                  className={`flex gap-3.5 px-5 py-4 ${notification.read ? "" : "bg-surface-muted/50"}`}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-tint-50">
                    <Icon size={16} className="text-text-secondary" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <p className="text-[14px] font-semibold text-text-primary">
                        {notification.title}
                        {!notification.read && (
                          <span
                            className="ml-2 inline-block h-1.5 w-1.5 rounded-full bg-brand-blue align-middle"
                            aria-label={t("Unread")}
                          />
                        )}
                      </p>
                      <span className="tnum text-[12.5px] text-text-muted">{notification.date}</span>
                    </div>
                    <p className="mt-0.5 text-[14px] text-text-secondary">{notification.message}</p>
                    <div className="mt-1.5 flex items-center gap-3">
                      {notification.complaintId && (
                        <Link
                          href={`/${workspace === "resident" ? "resident" : "admin/complaints"}/verify?next=${encodeURIComponent(`/${workspace}/complaints/${notification.complaintId}`)}`}
                          className="text-[13px] font-medium text-brand-blue underline underline-offset-4"
                        >
                          <LocalizedText>View complaint
                        </LocalizedText></Link>
                      )}
                      {!notification.read && (
                        <button
                          type="button"
                          disabled={pending}
                          onClick={() => persist({ ids: [notification.id] })}
                          className="text-[13px] text-text-muted hover:text-text-secondary"
                        >
                          <LocalizedText>Mark as read
                        </LocalizedText></button>
                      )}
                    </div>
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </>
  );
}
