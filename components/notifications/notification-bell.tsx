"use client";

import { useCallback, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { ArrowRight, Bell, CheckCheck } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { NotificationRow, notificationHref } from "@/components/notifications/notification-row";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";
import { useToast } from "@/components/ui/toast";
import { useDismissable } from "@/lib/use-dismissable";
import type { NotificationItem } from "@/lib/types";

/** The panel is a preview, not a second inbox: the newest handful, then the feed. */
const PREVIEW_SIZE = 6;

/**
 * The notification bell.
 *
 * It used to be a link with a dot on it: the dot said "something happened" and
 * the click left whatever page you were reading, so checking a notice cost you
 * your place. It now opens the newest notices in place — the same row the feed
 * uses, six of them — and the full feed stays one click further on. Marking a
 * notice read or deleting it updates the count in the header immediately.
 */
export function NotificationBell({
  workspace,
  unread: initialUnread,
}: {
  workspace: "admin" | "resident";
  unread: number;
}) {
  const t = useTranslation();
  const toast = useToast();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unread, setUnread] = useState(initialUnread);
  const [loading, setLoading] = useState(false);
  const [pendingId, setPendingId] = useState("");
  const [error, setError] = useState("");

  const wrapperRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const close = useCallback(() => setOpen(false), []);
  useDismissable(open, close, wrapperRef, triggerRef);

  const feedHref = workspace === "resident" ? "/resident/notifications" : "/admin/notifications";

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch(`/api/notifications?pageSize=${PREVIEW_SIZE}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Notifications could not be read.");
      setItems(Array.isArray(data.notifications) ? data.notifications : []);
      setUnread(typeof data.unread === "number" ? data.unread : 0);
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Notifications could not be read.");
      toast.error(caught instanceof Error ? caught.message : "Notifications could not be read.");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  // Every open re-reads the newest notices: a popover that shows yesterday's
  // list is a popover that lies about the badge next to it. The read happens on
  // the click that opens it, not in an effect, so opening is one render.
  function toggle() {
    if (open) {
      setOpen(false);
      return;
    }
    setOpen(true);
    void load();
  }

  const label =
    unread > 0
      ? `${t("Notifications")}, ${unread} ${t("unread")}`
      : t("Notifications");

  async function markAll() {
    setError("");
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ all: true }),
      });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error ?? "Could not mark notifications as read. Please try again.");
      }
      await load();
      router.refresh();
      toast.success("All notifications marked as read.");
    } catch (caught) {
      setError(
        caught instanceof Error ? caught.message : "Could not mark notifications as read. Please try again."
      );
      toast.error(caught instanceof Error ? caught.message : "Could not mark notifications as read. Please try again.");
    }
  }

  async function markRead(notification: NotificationItem) {
    setPendingId(notification.id);
    setError("");
    try {
      const response = await fetch("/api/notifications", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: [notification.id] }),
      });
      if (!response.ok) throw new Error("Could not mark the notification as read. Please try again.");
      await load();
      router.refresh();
      toast.success("Notification marked as read.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not mark the notification as read.");
      toast.error(caught instanceof Error ? caught.message : "Could not mark the notification as read.");
    } finally {
      setPendingId("");
    }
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
      await load();
      router.refresh();
      toast.success("Notification deleted.");
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : "Could not delete the notification.");
      toast.error(caught instanceof Error ? caught.message : "Could not delete the notification.");
    } finally {
      setPendingId("");
    }
  }

  /** Opening a notice in the panel reads it, then goes where it points. */
  async function openNotice(notification: NotificationItem) {
    const href = notificationHref(notification, workspace);
    close();
    if (!notification.read) void markRead(notification);
    if (href) router.push(href);
  }

  return (
    <div ref={wrapperRef} className="relative">
      <Tooltip label={label} side="bottom-end">
        <button
          ref={triggerRef}
          type="button"
          onClick={toggle}
          aria-label={label}
          aria-expanded={open}
          aria-haspopup="dialog"
          aria-controls="notification-panel"
          className={`relative inline-flex h-11 w-11 items-center justify-center rounded-md border text-text-secondary sm:h-9 sm:w-9 ${
            open
              ? "border-border-strong bg-[var(--gray-50)] text-text-primary"
              : "border-border hover:bg-[var(--gray-50)]"
          }`}
        >
          <Bell size={16} aria-hidden="true" />
          {unread > 0 && (
            <span
              className="absolute right-1 top-1 h-3.5 min-w-3.5 rounded-full bg-brand-red px-0.5 text-center text-[9.5px] font-semibold leading-3.5 text-white ring-2 ring-white"
              aria-hidden="true"
            >
              {unread > 9 ? "9+" : unread}
            </span>
          )}
        </button>
      </Tooltip>

      {open && (
        <div
          id="notification-panel"
          role="dialog"
          aria-label={t("Notifications")}
          className="absolute right-0 top-[calc(100%+8px)] z-50 w-[min(22rem,calc(100vw-1.5rem))] overflow-hidden rounded-lg border border-border bg-surface shadow-lg"
        >
          <div className="flex items-center justify-between gap-3 border-b border-border px-4 py-2.5">
            <p className="text-[14px] font-semibold text-text-primary">
              <LocalizedText>Notifications</LocalizedText>
            </p>
            {unread > 0 && (
              <button
                type="button"
                onClick={markAll}
                className="touch-target-compact inline-flex items-center gap-1.5 text-[13px] font-medium text-text-muted hover:text-text-primary"
              >
                <CheckCheck size={14} aria-hidden="true" />
                <LocalizedText>Mark all as read</LocalizedText>
              </button>
            )}
          </div>

          {error && (
            <p role="alert" className="border-b border-danger-200 bg-danger-50 px-4 py-2 text-[13px] text-text-primary">
              <LocalizedText>{error}</LocalizedText>
            </p>
          )}

          {loading && items.length === 0 ? (
            <p role="status" className="px-4 py-6 text-center text-[13.5px] text-text-muted">
              <LocalizedText>Reading notifications…</LocalizedText>
            </p>
          ) : items.length === 0 && error ? null : items.length === 0 ? (
            <div className="px-4 py-6 text-center">
              <p className="text-[14px] font-medium text-text-primary">
                <LocalizedText>No notifications yet</LocalizedText>
              </p>
              <p className="mt-1 text-[13px] text-text-muted">
                <LocalizedText>
                  BaraAction creates notices for selected complaint events.
                </LocalizedText>
              </p>
            </div>
          ) : (
            <ul className="max-h-[19rem] divide-y divide-border overflow-y-auto">
              {items.map((notification) => (
                <NotificationRow
                  key={notification.id}
                  notification={notification}
                  workspace={workspace}
                  compact
                  pending={pendingId === notification.id}
                  onOpen={openNotice}
                  onMarkRead={markRead}
                  onDelete={remove}
                />
              ))}
            </ul>
          )}

          <Link
            href={feedHref}
            onClick={close}
            className="flex min-h-11 items-center justify-center gap-1.5 border-t border-border bg-[var(--gray-50)] px-4 text-[13px] font-medium text-brand-blue hover:bg-tint-50"
          >
            <LocalizedText>View all notifications</LocalizedText>
            <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
      )}
    </div>
  );
}
