import type { Metadata } from "next";
import Link from "next/link";
import { CalendarDays, ChevronLeft, ChevronRight, MapPin } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { BrandGraphicIcon } from "@/components/brand/artwork";
import { StatusBadge } from "@/components/ui/status-badge";
import { Tooltip } from "@/components/ui/tooltip";
import { IconRow } from "@/components/ui/page";
import { getBarangays, getComplaints } from "@/lib/repository";
import { getHearingsInRange } from "@/lib/hearings";
import { formatHearingDate, formatHearingTime, manilaDayKey } from "@/lib/hearing-format";
import { getSession } from "@/lib/session-server";
import { scopeFor, scopeComplaints } from "@/lib/scope";
import { LocalizedText } from "@/components/i18n/language-provider";
import { LocalizedLink } from "@/components/i18n/localized-link";


export const metadata: Metadata = {
  title: "Hearing Calendar | BaraAction",
};

export const dynamic = "force-dynamic";

const MONTHS = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

/**
 * The hearing calendar (spec §7).
 *
 * A month grid of sittings, not of statuses. The things a clerk needs from it:
 * what is on today, what is coming, which cases collide, and what was called
 * off. Cancelled hearings stay on their original date with a Cancelled mark,
 * because the fact that a slot was given up matters when the office is booking
 * the next one.
 *
 * Read-only by design: scheduling happens on the case page, where the complaint,
 * the parties and the hearing details are in front of authorized staff.
 */
export default async function HearingCalendarPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string; barangay?: string }>;
}) {
  const params = await searchParams;
  const session = await getSession();
  const scope = scopeFor(session);

  // Month in Philippine time. `?month=2027-01` is the only accepted shape; a
  // bad value falls back to the current month rather than erroring.
  // Captured once per request: the server component must not read the clock
  // again mid-render, and a hearing list that shifts between two expressions is
  // how "today" ends up in two different months.
  const now = new Date();
  const nowMs = now.getTime();
  // "Today" in Philippine time, not UTC: at 00:30 on 1 January in Lidlidda the
  // UTC clock still reads 31 December, and the calendar opened on last month.
  const current = manilaDayKey(now.toISOString()).slice(0, 7);
  const selected = /^\d{4}-(?:0[1-9]|1[0-2])$/.test(params.month ?? "")
    ? (params.month as string)
    : current;
  const [year, monthIndex] = selected.split("-").map(Number);
  const month = monthIndex - 1;

  const pad2 = (value: number) => String(value).padStart(2, "0");
  const monthKeyFor = (y: number, m: number) => `${y}-${pad2(m + 1)}`;
  const previousKey = month === 0 ? monthKeyFor(year - 1, 11) : monthKeyFor(year, month - 1);
  const nextKey = month === 11 ? monthKeyFor(year + 1, 0) : monthKeyFor(year, month + 1);

  // Month bounds in Philippine time, end exclusive. A sitting belongs to the
  // month a clerk in Lidlidda would file it under, so the window opens at
  // midnight Manila time on the 1st. UTC midnight is 08:00 here: a hearing at
  // 07:00 on the 1st used to drop into the previous month, and the first
  // eight hours of the following month leaked into this one.
  const monthStart = new Date(`${selected}-01T00:00:00+08:00`).toISOString();
  const monthEnd = new Date(`${nextKey}-01T00:00:00+08:00`).toISOString();

  // A barangay administrator's calendar is their own barangay, always. A
  // municipal account may narrow to one barangay with the filter.
  const requestedBarangay =
    scope.kind === "barangay" ? scope.barangayId ?? "" : params.barangay ?? "";

  const [hearings, complaints, barangays] = await Promise.all([
    getHearingsInRange(
      monthStart,
      monthEnd,
      requestedBarangay || undefined
    ),
    getComplaints(scope.kind === "barangay" ? { barangayId: scope.barangayId ?? "", strict: true } : { strict: true }),
    getBarangays(),
  ]);

  const visibleComplaints = scopeComplaints(scope, complaints);
  const byId = new Map(visibleComplaints.map((c) => [c.id, c]));
  // Only hearings whose complaint this account may see. The scope is applied
  // again here rather than trusted from the query.
  const rows = hearings.filter((hearing) => byId.has(hearing.complaintId));

  // The grid starts on the Monday of the week holding the 1st, so the columns
  // are always Monday–Sunday and the weeks line up.
  // The 1st's weekday is the calendar day's, read from the date-only string
  // (which parses as UTC midnight). Reading it off the +08 midnight instant
  // above would land on the previous day in UTC and shift the whole grid.
  const firstWeekday = (new Date(`${selected}-01`).getUTCDay() + 6) % 7;
  // Day 0 of the next month is the last day of this one. `getUTCDate()` on
  // monthEnd would return 1 — the first of the following month — and print a
  // one-day calendar.
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const cells: Array<{ day: number; iso: string } | null> = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, i) => ({
      day: i + 1,
      iso: `${selected}-${String(i + 1).padStart(2, "0")}`,
    })),
  ];
  while (cells.length % 7 !== 0) cells.push(null);

  const todayKey = manilaDayKey(now.toISOString());

  const byDay = new Map<string, typeof rows>();
  for (const hearing of rows) {
    const key = manilaDayKey(hearing.hearingAt);
    byDay.set(key, [...(byDay.get(key) ?? []), hearing]);
  }
  for (const list of byDay.values()) {
    list.sort((a, b) => a.hearingAt.localeCompare(b.hearingAt));
  }

  const live = rows.filter((h) => h.status === "Scheduled" || h.status === "Rescheduled");
  const upcoming = live
    .filter((h) => new Date(h.hearingAt).getTime() >= nowMs)
    .sort((a, b) => a.hearingAt.localeCompare(b.hearingAt));

  const monthParam = (value: string) =>
    `/admin/hearings?month=${value}${requestedBarangay ? `&barangay=${requestedBarangay}` : ""}`;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<BrandGraphicIcon name="hearings" size={28} />}
        title="Hearing Calendar"
        description={
          <LocalizedText
            message={
              rows.length === 1
                ? "{month} {year} · {count} hearing this month"
                : "{month} {year} · {count} hearings this month"
            }
            values={{ month: MONTHS[month], year, count: rows.length }}
            translateValueKeys={["month"]}
          />
        }
      >
        <div className="flex items-center gap-1">
          <Tooltip label="Previous month">
            <LocalizedLink
              href={monthParam(previousKey)}
              label="Previous month"
              className="touch-target-square-compact inline-flex h-9 w-9 items-center justify-center rounded-sm border border-border-strong bg-surface text-text-secondary hover:bg-tint-25"
            >
              <ChevronLeft size={16} aria-hidden="true" />
            </LocalizedLink>
          </Tooltip>
          <span className="tnum min-w-[132px] text-center text-[13px] font-semibold text-text-primary">
            <LocalizedText
              message="{month} {year}"
              values={{ month: MONTHS[month], year }}
              translateValueKeys={["month"]}
            />
          </span>
          <Tooltip label="Next month">
            <LocalizedLink
              href={monthParam(nextKey)}
              label="Next month"
              className="touch-target-square-compact inline-flex h-9 w-9 items-center justify-center rounded-sm border border-border-strong bg-surface text-text-secondary hover:bg-tint-25"
            >
              <ChevronRight size={16} aria-hidden="true" />
            </LocalizedLink>
          </Tooltip>
        </div>
      </PageHeader>

      {scope.kind !== "barangay" && (
        <form className="flex flex-wrap items-end gap-3 surface-panel p-3 shadow-xs" action="/admin/hearings">
          <input type="hidden" name="month" value={selected} />
          <div>
            <label htmlFor="barangay" className="block text-[12.5px] font-semibold text-text-primary">
              <LocalizedText>Barangay
            </LocalizedText></label>
            <select
              id="barangay"
              name="barangay"
              defaultValue={requestedBarangay}
              className="form-control-size form-control-text mt-1 rounded-sm border border-border-strong bg-surface px-3 text-text-primary focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-500/25"
            >
              <option value=""><LocalizedText>All barangays</LocalizedText></option>
              {barangays.map((barangay) => (
                <option key={barangay.id} value={barangay.id}>
                  {barangay.name}
                </option>
              ))}
            </select>
          </div>
          <button
            type="submit"
            className="touch-target-compact h-10 rounded-sm border border-border-strong bg-surface px-3.5 text-[13.5px] font-medium text-text-primary hover:bg-tint-25"
          >
            <LocalizedText>Apply
          </LocalizedText></button>
        </form>
      )}

      {/* What is on today, before what is coming: the clerk opening this page
          mid-morning wants the sitting that starts in an hour, not the month
          ahead. Only rendered when there is something today, so the calendar's
          quiet days stay quiet. */}
      {byDay.get(todayKey)?.length ? (
        <section className="overflow-hidden rounded-lg border border-accent-200 bg-accent-50/60">
          <div className="border-b border-[var(--accent-100)] px-4 py-3">
            <h2 className="text-[15px] font-semibold text-accent-800">
              <LocalizedText>Today’s sittings</LocalizedText>
            </h2>
            <p className="mt-0.5 text-[13px] text-accent-700">
              <LocalizedText message="{count} sitting(s) scheduled for today." values={{ count: byDay.get(todayKey)!.length }} />
            </p>
          </div>
          <ul className="divide-y divide-[var(--accent-100)]">
            {byDay.get(todayKey)!.map((hearing) => {
              const complaint = byId.get(hearing.complaintId);
              return (
                <li key={hearing.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                  <p className="tnum min-w-[150px] text-[13.5px] font-semibold text-text-primary">
                    <time dateTime={hearing.hearingAt}>{formatHearingTime(hearing.hearingAt)}</time>
                  </p>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] text-text-primary">
                      {complaint?.title ?? "Complaint"}
                      {complaint ? ` · ${complaint.trackingNumber}` : ""}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[12.5px] text-text-muted">
                      <MapPin size={12} aria-hidden="true" />
                      {hearing.venue}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {hearing.status === "Cancelled" && <StatusBadge status={hearing.status} />}
                    <Link
                      href={`/admin/complaints/${hearing.complaintId}`}
                      className="touch-target-compact inline-flex items-center text-[12.5px] font-medium text-accent-700 hover:underline"
                    >
                      <LocalizedText>Open case
                    </LocalizedText></Link>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ) : null}

      <section className="overflow-hidden border border-border bg-surface">
        <div className="border-b border-border px-4 py-3">
          <h2 className="text-[15px] font-semibold text-text-primary">
            <LocalizedText>Upcoming hearings
          </LocalizedText></h2>
          <p className="mt-0.5 text-[13px] text-text-muted">
            <LocalizedText
              message="Scheduled and rescheduled sittings in {month} {year}, nearest first."
              values={{ month: MONTHS[month], year }}
              translateValueKeys={["month"]}
            />
          </p>
        </div>
        {upcoming.length === 0 ? (
          <div className="px-4 py-6">
            <p className="text-[14px] font-semibold text-text-primary">
              <LocalizedText>No upcoming hearings
            </LocalizedText></p>
            <p className="mt-1 text-[14px] leading-relaxed text-text-secondary">
              <LocalizedText>Schedule a hearing from the complaint record when one is needed.
            </LocalizedText></p>
            <Link
              href="/admin/complaints"
              className="mt-2 inline-flex min-h-11 items-center text-[13px] font-medium text-brand-blue underline underline-offset-4"
            >
              <LocalizedText>Open the complaint register
            </LocalizedText></Link>
          </div>
        ) : (
          <ul className="divide-y divide-border">
            {upcoming.map((hearing) => {
              const complaint = byId.get(hearing.complaintId);
              return (
                <li key={hearing.id} className="flex flex-wrap items-start gap-3 px-4 py-3">
                  <div className="min-w-0 flex-1">
                    <IconRow
                      icon={<CalendarDays size={14} aria-hidden="true" className="text-text-muted" />}
                    >
                      <p className="tnum text-[13.5px] font-semibold text-text-primary">
                        <time dateTime={hearing.hearingAt}>
                          {formatHearingDate(hearing.hearingAt)} · {formatHearingTime(hearing.hearingAt)}
                        </time>
                      </p>
                    </IconRow>
                    <p className="mt-0.5 text-[13px] text-text-secondary">
                      {complaint?.title ?? "Complaint"}
                      {complaint ? ` · ${complaint.trackingNumber}` : ""}
                    </p>
                    <p className="mt-0.5 flex items-center gap-1 text-[12.5px] text-text-muted">
                      <MapPin size={12} aria-hidden="true" />
                      {hearing.venue}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {complaint && <StatusBadge status={complaint.status} />}
                    <Link
                      href={`/admin/complaints/${hearing.complaintId}`}
                      className="touch-target-compact inline-flex items-center text-[12.5px] font-medium text-accent-700 hover:underline"
                    >
                      <LocalizedText>Open case
                    </LocalizedText></Link>
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </section>

      {/* `data-format-cue` marks the weekday header row as a calendar key, not
          a tracked-capitals section label. On narrow screens the grid scrolls
          sideways as one object — a calendar squeezed to 360px stops being a
          calendar, and the list above already covers "what is coming". */}
      <section data-format-cue className="overflow-hidden border border-border bg-surface">
        {/* With hearings, their links let the keyboard scroll the grid; an empty month needs its own tab stop. */}
        <div className="overflow-x-auto" tabIndex={rows.length ? undefined : 0} role="region" aria-label="Hearing month calendar">
          <div className="min-w-[672px]">
        <div className="grid grid-cols-7 border-b border-border bg-[var(--gray-50)]">
          {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((label) => (
            <div
              key={label}
              className="px-2 py-2 text-[12px] font-semibold text-text-muted"
            >
              <LocalizedText>{label}</LocalizedText>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-7">
          {cells.map((cell, index) => {
            if (!cell) {
              return <div key={`empty-${index}`} className="min-h-[88px] border-b border-r border-border bg-[var(--gray-25)]" />;
            }
            const dayRows = byDay.get(cell.iso) ?? [];
            const isToday = cell.iso === todayKey;
            return (
              <div
                key={cell.iso}
                className={`min-h-[88px] border-b border-r border-border p-1.5 ${
                  isToday ? "bg-accent-50/40" : "bg-surface"
                }`}
              >
                <p
                  className={`tnum text-[12px] ${
                    isToday ? "font-bold text-accent-700" : "text-text-muted"
                  }`}
                >
                  {cell.day}
                </p>
                <ul className="mt-1 space-y-1">
                  {dayRows.slice(0, 3).map((hearing) => {
                    const complaint = byId.get(hearing.complaintId);
                    const cancelled = hearing.status === "Cancelled";
                    return (
                      <li key={hearing.id}>
                        <Link
                          href={`/admin/complaints/${hearing.complaintId}`}
                          title={`${complaint?.trackingNumber ?? ""} · ${hearing.purpose} · ${hearing.status}`}
                          className={`block truncate border-l-2 px-1.5 py-1 text-[11.5px] leading-tight ${
                            cancelled
                              ? "border-l-danger-600 bg-danger-50 text-danger-700 line-through"
                              : hearing.status === "Conducted"
                                ? "border-l-success-600 bg-success-50 text-success-700"
                                : "border-l-accent-500 bg-accent-50 text-accent-800"
                          }`}
                        >
                          {formatHearingTime(hearing.hearingAt)}{" "}
                          {complaint?.trackingNumber ?? "—"}
                        </Link>
                      </li>
                    );
                  })}
                  {dayRows.length > 3 && (
                    <li className="px-1.5 text-[11px] text-text-muted">
                      <LocalizedText>+</LocalizedText>{dayRows.length - 3} <LocalizedText>more
                    </LocalizedText></li>
                  )}
                </ul>
              </div>
            );
          })}
          </div>
        </div>
        </div>
      </section>


    </div>
  );
}
