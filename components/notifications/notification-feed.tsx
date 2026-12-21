"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { useToast } from "@/components/ui/toast";
import { InsetNotice } from "@/components/ui/surface";
import { NotificationRow } from "@/components/notifications/notification-row";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";
import { NOTIFICATION_PAGE_SIZE, type NotificationItem } from "@/lib/types";

const PAGE_SIZE = NOTIFICATION_PAGE_SIZE;

/**
 * The notification feed: one page at a time, with an unread filter.
 *
 * Everything used to arrive in one response and be marked read one row at a
 * time, which meant the page grew without bound and the badge only cleared if
 * you clicked each line. The feed now asks for a page, keeps its own totals, and
 * lets a notice be cleared; deleting a notice removes the notice, never the
 * complaint it points at.
 */
export function NotificationFeed({
  initial,
  initialTotal,
  initialUnread,
  workspace = "admin",
}: {
  initial: NotificationItem[];
  initialTotal: number;
  initialUnread: number;
  workspace?: "admin" | "resident";
}) {
  const router = useRouter();
  const t = useTranslation();
  const toast = useToast();
  const [items, setItems] = useState(initial);
  const [total, setTotal] = useState(initialTotal);
  const [unread, setUnread] = useState(initialUnread);
  const [page, setPage] = useState(1);
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const [pendingId, setPendingId] = useState("");
  const [error, setError] = useState("");

  const pages = Math.max(Math.ceil(total / PAGE_SIZE), 1);

  async function load(next: { page?: number; unreadOnly?: boolean }) {
    const nextPage = next.page ?? page;
    const nextUnread = next.unreadOnly ?? unreadOnly;
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({
        page: String(nextPage),
        pageSize: String(PAGE_SIZE),
      });
      if (nextUnread) params.set("unread", "1");
      const response = await fetch(`/api/notifications?${params}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Notifications could not be read.");
      setItems(data.notifications ?? []);
      setTotal(data.total ?? 0);
      setUnread(data.unread ?? 0);
      setPage(nextPage);
      setUnreadOnly(nextUnread);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Notifications could not be read.");
      toast.error(caught instanceof Error ? caught.message : "Notifications could not be read.");
    } finally {
      setLoading(false);
    }
  }

  /** Re-reads the current slice after a write, so the totals never drift. */
  async function refresh() {
    await load({ page, unreadOnly });
    router.refresh();
  }

  async function mark(payload: { ids?: string[]; all?: boolean }) {
    setError("");
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Could not mark notifications as read. Please try again.");
      }
      await refresh();
      // Both paths confirm: marking everything read via one button and
      // exactly one notice via another is the same state change, and the
      // single-row action previously landed as a silent dot disappearing.
      toast.success(
        payload.all
          ? "All notifications marked as read."
          : "Notification marked as read."
      );
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not mark notifications as read. Please try again."
      );
      toast.error(caught instanceof Error ? caught.message : "Could not mark notifications as read. Please try again.");
    }
  }

  async function markOne(notification: NotificationItem) {
    setPendingId(notification.id);
    await mark({ ids: [notification.id] });
    setPendingId("");
  }

  async function remove(notification: NotificationItem) {
    setPendingId(notification.id);
    setError("");
    try {
      const response = await fetch(`/api/notifications?id=${encodeURIComponent(notification.id)}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Could not delete the notification. Please try again.");
      }
      toast.success("Notification deleted.");
      // The last row of a page leaves with the page, not with an empty page.
      const nextPage = items.length === 1 && page > 1 ? page - 1 : page;
      await load({ page: nextPage });
      router.refresh();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not delete the notification. Please try again.");
      toast.error(caught instanceof Error ? caught.message : "Could not delete the notification. Please try again.");
    } finally {
      setPendingId("");
    }
  }

  const firstShown = total === 0 ? 0 : (page - 1) * PAGE_SIZE + 1;
  const lastShown = Math.min((page - 1) * PAGE_SIZE + items.length, total);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <p role="status" aria-live="polite" className="text-[14px] text-text-secondary">
            {unread > 0 ? (
              <LocalizedText
                message={unread === 1 ? "{count} unread notification" : "{count} unread notifications"}
                values={{ count: unread }}
              />
            ) : (
              <LocalizedText>All notifications have been read</LocalizedText>
            )}
          </p>
          <div className="flex items-center gap-1" role="group" aria-label={t("Show")}>
            {[
              { label: "All", value: false },
              { label: "Unread", value: true },
            ].map((option) => (
              <button
                key={option.label}
                type="button"
                aria-pressed={unreadOnly === option.value}
                onClick={() => load({ page: 1, unreadOnly: option.value })}
                className={`touch-target-compact inline-flex items-center rounded-md border px-2.5 text-[13px] font-medium transition-colors ${
                  unreadOnly === option.value
                    ? "border-primary bg-accent-50 text-accent-800"
                    : "border-border text-text-secondary hover:bg-tint-25"
                }`}
              >
                <LocalizedText>{option.label}</LocalizedText>
              </button>
            ))}
          </div>
        </div>
        <Button variant="secondary" size="sm" onClick={() => mark({ all: true })} disabled={unread === 0 || loading}>
          <CheckCheck size={15} aria-hidden="true" />
          <LocalizedText>Mark all as read</LocalizedText>
        </Button>
      </div>

      {error && (
        <InsetNotice tone="danger" role="alert">
          <p className="text-[14px] leading-relaxed text-text-primary">
            <LocalizedText>{error}</LocalizedText>
          </p>
        </InsetNotice>
      )}

      {items.length > 0 ? (
        <div className="overflow-hidden rounded-lg border border-border bg-surface">
          <ul className="divide-y divide-border">
            {items.map((notification) => (
              <NotificationRow
                key={notification.id}
                notification={notification}
                workspace={workspace}
                pending={pendingId === notification.id}
                onMarkRead={markOne}
                onDelete={remove}
              />
            ))}
          </ul>
        </div>
      ) : error ? null : (
        <EmptyState
          illustration="notifications"
          title={
            unreadOnly ? (
              <LocalizedText>Nothing unread</LocalizedText>
            ) : (
              <LocalizedText>No notifications yet</LocalizedText>
            )
          }
          action={
            unreadOnly ? (
              <Button variant="secondary" size="sm" onClick={() => load({ page: 1, unreadOnly: false })}>
                <LocalizedText>Show all notifications</LocalizedText>
              </Button>
            ) : (
              <Link
                href={workspace === "resident" ? "/resident" : "/admin/complaints"}
                className="inline-flex min-h-11 items-center text-[13px] font-medium text-brand-blue underline underline-offset-4"
              >
                <LocalizedText>
                  {workspace === "resident" ? "View your complaints" : "Open the complaint register"}
                </LocalizedText>
              </Link>
            )
          }
        >
          {unreadOnly ? (
            <LocalizedText>Everything in the feed has been read.</LocalizedText>
          ) : (
            <LocalizedText>
              BaraAction creates notices for selected complaint events. Use Refresh to check again;
              email, SMS, and browser push alerts are not sent.
            </LocalizedText>
          )}
        </EmptyState>
      )}

      {total > PAGE_SIZE && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border pt-3">
          <p className="tnum text-[13px] text-text-muted">
            <LocalizedText
              message="Showing {first}–{last} of {total}"
              values={{ first: firstShown, last: lastShown, total }}
            />
          </p>
          <div className="flex items-center gap-2">
            <Button
              variant="secondary"
              size="xs"
              onClick={() => load({ page: page - 1 })}
              disabled={page <= 1 || loading}
            >
              <ArrowLeft size={14} aria-hidden="true" />
              <LocalizedText>Previous</LocalizedText>
            </Button>
            <Button
              variant="secondary"
              size="xs"
              onClick={() => load({ page: page + 1 })}
              disabled={page >= pages || loading}
            >
              <LocalizedText>Next</LocalizedText>
              <ArrowRight size={14} aria-hidden="true" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}
