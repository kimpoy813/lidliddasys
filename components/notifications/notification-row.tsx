"use client";

import Link from "next/link";
import { CalendarClock, FileText, MessageSquare, Settings, Trash2, UserPlus } from "lucide-react";
import { Tooltip } from "@/components/ui/tooltip";
import { LocalizedText, useTranslation } from "@/components/i18n/language-provider";
import type { NotificationItem } from "@/lib/types";

/**
 * Where a notice points, when it points anywhere.
 *
 * A notice stores the complaint it concerns and nothing else — the destination
 * is derived from that id and the workspace reading the notice, so staff and
 * residents never receive a link into the other one's pages.
 */
export function notificationHref(
  notification: NotificationItem,
  workspace: "admin" | "resident"
): string | null {
  if (!notification.complaintId) return null;
  return workspace === "resident"
    ? `/resident/complaints/${notification.complaintId}`
    : `/admin/complaints/${notification.complaintId}`;
}

const icons = {
  status: FileText,
  assignment: UserPlus,
  system: Settings,
  feedback: MessageSquare,
  hearing: CalendarClock,
} as const;

/**
 * One notification, as it appears in the feed and in the bell panel.
 *
 * Both places used to carry their own markup, so the same notice had two
 * different heights, two different unread treatments and two different sets of
 * actions. They share this row instead: a type chip, the title with the unread
 * marker inline, the date on a tabular baseline, the message in the secondary
 * text tone, and the actions written as text — with the destructive one kept
 * icon-only, labelled, and last.
 */
export function NotificationRow({
  notification,
  workspace,
  compact = false,
  pending = false,
  onOpen,
  onMarkRead,
  onDelete,
}: {
  notification: NotificationItem;
  workspace: "admin" | "resident";
  compact?: boolean;
  pending?: boolean;
  /** Makes the title block open the notice; the bell needs this, the feed has links. */
  onOpen?: (notification: NotificationItem) => void;
  onMarkRead?: (notification: NotificationItem) => void;
  onDelete?: (notification: NotificationItem) => void;
}) {
  const t = useTranslation();
  const Icon = icons[notification.type] ?? FileText;
  const unread = !notification.read;
  const href = notificationHref(notification, workspace);

  const heading = (
    <>
      <span className="flex flex-wrap items-baseline justify-between gap-x-3">
        <span
          className={`min-w-0 ${compact ? "text-[13.5px]" : "text-[14px]"} ${
            unread ? "font-semibold text-text-primary" : "font-medium text-text-primary"
          }`}
        >
          {notification.title}
          {unread && (
            <span
              className="ml-2 inline-block h-1.5 w-1.5 rounded-full bg-brand-blue align-middle"
              role="img"
              aria-label={t("Unread")}
            />
          )}
        </span>
        <span className="tnum shrink-0 text-[12.5px] text-text-muted">{notification.date}</span>
      </span>
      <span
        className={`mt-0.5 block text-text-secondary ${compact ? "line-clamp-2 text-[13px]" : "text-[14px]"}`}
      >
        {notification.message}
      </span>
    </>
  );

  return (
    <li
      className={`flex gap-3 ${compact ? "px-4 py-3" : "gap-3.5 px-5 py-4"} ${
        unread ? "bg-surface-muted/50" : ""
      }`}
    >
      <span
        aria-hidden="true"
        className={`flex shrink-0 items-center justify-center rounded-md bg-tint-50 ${
          compact ? "h-7 w-7" : "h-8 w-8"
        }`}
      >
        <Icon size={compact ? 14 : 16} className="text-text-secondary" aria-hidden="true" />
      </span>

      <div className="min-w-0 flex-1">
        {onOpen ? (
          <button
            type="button"
            onClick={() => onOpen(notification)}
            className="block w-full text-left"
          >
            {heading}
          </button>
        ) : (
          <div>{heading}</div>
        )}

        {!compact && (
          <div className="mt-1.5 flex flex-wrap items-center gap-x-4 gap-y-1">
            {href && (
              <Link
                href={href}
                className="touch-target-compact inline-flex items-center text-[13px] font-medium text-brand-blue underline underline-offset-4"
              >
                <LocalizedText>View complaint</LocalizedText>
              </Link>
            )}
            {unread && onMarkRead && (
              <button
                type="button"
                disabled={pending}
                onClick={() => onMarkRead(notification)}
                className="touch-target-compact inline-flex items-center text-[13px] text-text-muted hover:text-text-secondary disabled:opacity-60"
              >
                <LocalizedText>Mark as read</LocalizedText>
              </button>
            )}
          </div>
        )}
      </div>

      {onDelete && (
        <Tooltip label={t("Delete notification")} side="end">
          <button
            type="button"
            disabled={pending}
            onClick={() => onDelete(notification)}
            aria-label={t("Delete notification")}
            className="inline-flex h-11 w-11 self-start items-center justify-center rounded-md text-text-muted transition-colors hover:bg-[var(--gray-100)] hover:text-brand-red disabled:opacity-60"
          >
            <Trash2 size={compact ? 13 : 14} aria-hidden="true" />
          </button>
        </Tooltip>
      )}
    </li>
  );
}
