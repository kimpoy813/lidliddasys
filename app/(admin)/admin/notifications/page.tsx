import type { Metadata } from "next";
import Link from "next/link";
import { CheckCheck, FileText, UserPlus, Settings, MessageSquare } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { notifications } from "@/lib/data";

export const metadata: Metadata = {
  title: "Notifications — BaraAction",
};

const iconMap = {
  status: FileText,
  assignment: UserPlus,
  system: Settings,
  feedback: MessageSquare,
};

export default function NotificationsPage() {
  return (
    <div className="space-y-5 max-w-4xl">
      <PageHeader
        title="Notifications"
        description="Updates on complaint status changes, assignments, and system advisories."
      >
        <Button variant="secondary" size="sm">
          <CheckCheck size={15} aria-hidden="true" />
          Mark all as read
        </Button>
      </PageHeader>

      <div className="bg-surface border border-border rounded-lg overflow-hidden">
        <ul className="divide-y divide-[#ECEFF3]">
          {notifications.map((n) => {
            const Icon = iconMap[n.type];
            return (
              <li
                key={n.id}
                className={`flex gap-3.5 px-5 py-4 ${
                  n.read ? "" : "bg-surface-muted/50"
                }`}
              >
                <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-md bg-[#EEF1F5] shrink-0">
                  <Icon size={16} className="text-text-secondary" aria-hidden="true" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <p className="text-[13.5px] font-semibold text-text-primary">
                      {n.title}
                      {!n.read && (
                        <span className="ml-2 inline-block h-1.5 w-1.5 rounded-full bg-brand-blue align-middle" aria-label="Unread" />
                      )}
                    </p>
                    <span className="tnum text-[11.5px] text-text-muted">{n.date}</span>
                  </div>
                  <p className="mt-0.5 text-[13px] text-text-secondary">{n.message}</p>
                  {n.complaintId && (
                    <Link
                      href={`/admin/complaints/${n.complaintId}`}
                      className="mt-1.5 inline-flex items-center gap-1 text-[12.5px] font-medium text-brand-blue hover:underline"
                    >
                      View complaint
                    </Link>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <p className="text-[12px] text-text-muted">
        Notification preferences can be managed in{" "}
        <Link href="/admin/settings" className="text-brand-blue hover:underline">
          Account Settings
        </Link>
        .
      </p>
    </div>
  );
}