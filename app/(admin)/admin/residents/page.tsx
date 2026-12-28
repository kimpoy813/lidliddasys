import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Search, UserRound } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/field";
import { Pagination } from "@/components/ui/pagination";
import { getBarangays, getResidentComplaintCounts, getUsers } from "@/lib/repository";
import { getSession } from "@/lib/session-server";
import { LocalizedText } from "@/components/i18n/language-provider";

const PAGE_SIZE = 25;


export const metadata: Metadata = {
  title: "Resident Records | BaraAction",
};

export const dynamic = "force-dynamic";

function AccountStatus({ active }: { active: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-sm border px-2 py-[3px] text-[12.5px] font-medium leading-4 whitespace-nowrap ${
        active
          ? "border-success-200 bg-success-50 text-success-700"
          : "border-border-tint bg-tint-50 text-text-secondary"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 shrink-0 rounded-full ${
          active ? "bg-success-600" : "bg-[var(--gray-400)]"
        }`}
        aria-hidden="true"
      />
      <LocalizedText>{active ? "Active" : "Deactivated"}</LocalizedText>
    </span>
  );
}

/**
 * Resident records (spec §10).
 *
 * A read-only register of the resident accounts in the municipality, with how
 * many complaints each has filed. This is a *record view*, not an account
 * editor: changing a password or deactivating an account happens in User
 * Management, and complaint access are controlled by account ownership or the
 * staff role and barangay scope, so the list deliberately offers no per-complaint links.
 *
 * What it is for: a clerk asked "who has been filing against Barangay Labut",
 * or "is this person actually registered", or "does this resident's count match
 * what the register shows".
 */
export default async function ResidentRecordsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; barangay?: string; status?: string; page?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.role !== "super_admin") redirect("/admin/barangay");

  const params = await searchParams;
  const searchTerm = (params.q ?? "").slice(0, 200);
  const query = searchTerm.trim().toLowerCase();
  const barangayFilter = params.barangay ?? "";
  const statusFilter = params.status === "inactive" ? "inactive" : params.status === "active" ? "active" : "";

  const [users, counts, barangays] = await Promise.all([
    getUsers(),
    getResidentComplaintCounts(),
    getBarangays(),
  ]);

  const residents = users.filter((user) => user.role === "resident");

  // Complaints per resident account, counted from the records rather than from a
  // stored counter that would drift after a deletion.
  const filedByResident = counts;

  const filtered = residents.filter((resident) => {
    if (barangayFilter && resident.barangayId !== barangayFilter) return false;
    if (statusFilter === "active" && !resident.active) return false;
    if (statusFilter === "inactive" && resident.active) return false;
    if (!query) return true;
    const haystack = `${resident.name} ${resident.email} ${resident.contact ?? ""} ${resident.address ?? ""}`.toLowerCase();
    return haystack.includes(query);
  });

  // Server-side pagination: a municipality register can hold thousands of
  // accounts, and a record view that renders all of them on one page is slow
  // to paint and impossible to scan. The barangay grouping is kept — it is
  // applied to the current page's slice.
  const pages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const parsedPage = Number(params.page);
  const page = Number.isSafeInteger(parsedPage) && parsedPage > 0 ? Math.min(parsedPage, pages) : 1;
  const pageRows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const byBarangay = new Map<string, typeof filtered>();
  for (const resident of pageRows) {
    const key = resident.barangayId ?? "";
    byBarangay.set(key, [...(byBarangay.get(key) ?? []), resident]);
  }

  const residentGroups = [...byBarangay.entries()].sort((a, b) => {
    const nameA = barangays.find((barangay) => barangay.id === a[0])?.name ?? "";
    const nameB = barangays.find((barangay) => barangay.id === b[0])?.name ?? "";
    return nameA.localeCompare(nameB);
  });

  const pageUrl = (targetPage: number) => {
    const search = new URLSearchParams();
    if (searchTerm) search.set("q", searchTerm);
    if (barangayFilter) search.set("barangay", barangayFilter);
    if (statusFilter) search.set("status", statusFilter);
    if (targetPage > 1) search.set("page", String(targetPage));
    const qs = search.toString();
    return qs ? `/admin/residents?${qs}` : "/admin/residents";
  };

  const totalFiled = filtered.reduce(
    (sum, resident) => sum + (filedByResident.get(resident.id) ?? 0),
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        icon={<UserRound size={26} aria-hidden="true" />}
        title="Resident Records"
        description={
          <LocalizedText
            message={
              residents.length === 1
                ? totalFiled === 1
                  ? "{shown} of {total} resident account · {filed} complaint filed by them"
                  : "{shown} of {total} resident account · {filed} complaints filed by them"
                : totalFiled === 1
                  ? "{shown} of {total} resident accounts · {filed} complaint filed by them"
                  : "{shown} of {total} resident accounts · {filed} complaints filed by them"
            }
            values={{ shown: filtered.length, total: residents.length, filed: totalFiled }}
          />
        }
      />

      <form className="flex flex-wrap items-end gap-3" action="/admin/residents">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="q" className="block text-[12.5px] font-semibold text-text-primary">
            <LocalizedText>Search
          </LocalizedText></label>
          <div className="relative mt-1">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <Input
              id="q"
              name="q"
              type="search"
              defaultValue={searchTerm}
              maxLength={200}
              placeholder="Name, email, contact, or address"
              className="h-10 w-full rounded-sm border border-border-strong bg-surface pl-8 pr-3 text-[14px] text-text-primary placeholder:text-text-faint focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-500/25"
            />
          </div>
        </div>
        <div>
          <label htmlFor="barangay" className="block text-[12.5px] font-semibold text-text-primary">
            <LocalizedText>Barangay
          </LocalizedText></label>
          <select
            id="barangay"
            name="barangay"
            defaultValue={barangayFilter}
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
        <div>
          <label htmlFor="status" className="block text-[12.5px] font-semibold text-text-primary">
            <LocalizedText>Account
          </LocalizedText></label>
          <select
            id="status"
            name="status"
            defaultValue={statusFilter}
            className="form-control-size form-control-text mt-1 rounded-sm border border-border-strong bg-surface px-3 text-text-primary focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-500/25"
          >
            <option value=""><LocalizedText>Any</LocalizedText></option>
            <option value="active"><LocalizedText>Active</LocalizedText></option>
            <option value="inactive"><LocalizedText>Deactivated</LocalizedText></option>
          </select>
        </div>
        <button
          type="submit"
          className="touch-target-compact h-10 rounded-sm border border-border-strong bg-surface px-3.5 text-[13.5px] font-medium text-text-primary hover:bg-tint-25"
        >
          <LocalizedText>Apply
        </LocalizedText></button>
        {(query || barangayFilter || statusFilter) && (
          <Link
            href="/admin/residents"
            className="touch-target-compact inline-flex h-10 items-center px-2 text-[13.5px] font-medium text-accent-700 hover:underline"
          >
            <LocalizedText>Clear
          </LocalizedText></Link>
        )}
      </form>

      {filtered.length === 0 ? (
        <div className="border border-border bg-surface px-4 py-12 text-center">
          <UserRound size={22} aria-hidden="true" className="mx-auto text-text-faint" />
          <p className="mt-2 text-[14px] font-semibold text-text-primary">
            {residents.length === 0 ? (
              <LocalizedText>No resident accounts yet</LocalizedText>
            ) : (
              <LocalizedText>No resident matches those filters</LocalizedText>
            )}
          </p>
          <p className="mt-1 text-[14px] text-text-secondary">
            {residents.length === 0 ? (
              <LocalizedText>Residents create their own account at /register, or an administrator invites them from User Management.</LocalizedText>
            ) : (
              <LocalizedText>Try a different barangay, or clear the search.</LocalizedText>
            )}
          </p>
        </div>
      ) : (
        <div className="hidden overflow-x-auto border border-border bg-surface lg:block">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only"><LocalizedText>Resident accounts and their complaint counts</LocalizedText></caption>
            <thead>
              <tr className="border-b border-border bg-[var(--gray-50)]">
                {["Resident", "Barangay", "Contact", "Registered", "Complaints", "Account"].map(
                  (heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="whitespace-nowrap px-4 py-2.5 text-[12.5px] font-semibold text-text-secondary"
                    >
                      <LocalizedText>{heading}</LocalizedText>
                    </th>
                  )
                )}
              </tr>
            </thead>
            {residentGroups.map(([barangayId, people]) => (
              <tbody key={barangayId || "unassigned"}>
                <tr className="border-b border-border">
                  <th
                    scope="rowgroup"
                    colSpan={6}
                    className="bg-tint-25 px-4 py-1.5 text-left text-[12.5px] font-semibold text-text-secondary"
                  >
                    {barangays.find((b) => b.id === barangayId)?.name ?? <LocalizedText>No barangay assigned</LocalizedText>}
                    <span className="ml-2 font-normal text-text-muted">
                      <LocalizedText
                        message={people.length === 1 ? "{count} resident" : "{count} residents"}
                        values={{ count: people.length }}
                      />
                    </span>
                  </th>
                </tr>
                {people.map((resident) => (
                  <tr key={resident.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">
                      <p className="text-[14px] font-semibold text-text-primary">{resident.name}</p>
                      <p className="text-[13px] text-text-muted">{resident.email}</p>
                    </td>
                    <td className="px-4 py-3 text-[13.5px] text-text-secondary">
                      {barangays.find((b) => b.id === resident.barangayId)?.name ?? "—"}
                    </td>
                    <td className="px-4 py-3 text-[13.5px] text-text-secondary">
                      {resident.contact ?? "—"}
                    </td>
                    <td className="tnum whitespace-nowrap px-4 py-3 text-[13.5px] text-text-secondary">
                      {resident.createdAt}
                    </td>
                    <td className="tnum px-4 py-3 text-[13.5px] text-text-primary">
                      {filedByResident.get(resident.id) ?? 0}
                    </td>
                    <td className="px-4 py-3">
                      <AccountStatus active={resident.active} />
                    </td>
                  </tr>
                ))}
              </tbody>
            ))}
          </table>
        </div>
      )}

      {/* Mobile: the same records as cards. A six-column table at 360px is a
          horizontal scroll with the account column off-screen, and "no
          overflow" is a spec requirement, not a preference. */}
      {pageRows.length > 0 && (
        <ul className="space-y-2 lg:hidden">
          {pageRows.map((resident) => (
            <li key={resident.id} className="border border-border bg-surface p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-text-primary">{resident.name}</p>
                  <p className="break-all text-[13px] text-text-muted">{resident.email}</p>
                </div>
                <AccountStatus active={resident.active} />
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[13px]">
                <div>
                  <dt className="text-text-muted"><LocalizedText>Barangay</LocalizedText></dt>
                  <dd className="text-text-primary">
                    {barangays.find((b) => b.id === resident.barangayId)?.name ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted"><LocalizedText>Complaints</LocalizedText></dt>
                  <dd className="tnum text-text-primary">{filedByResident.get(resident.id) ?? 0}</dd>
                </div>
                <div>
                  <dt className="text-text-muted"><LocalizedText>Contact</LocalizedText></dt>
                  <dd className="text-text-primary">{resident.contact ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-text-muted"><LocalizedText>Registered</LocalizedText></dt>
                  <dd className="tnum text-text-primary">{resident.createdAt}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}

      {filtered.length > 0 && (
        <Pagination
          page={page}
          pages={pages}
          hrefFor={pageUrl}
          from={(page - 1) * PAGE_SIZE + 1}
          to={Math.min(page * PAGE_SIZE, filtered.length)}
          total={filtered.length}
        />
      )}

      <p className="text-[14px] leading-relaxed text-text-muted">
        <LocalizedText>This is a record of accounts, not a shortcut to case files. Complaint access
        is checked against account ownership or staff role and barangay scope.
        Account details are personal information under RA 10173: view them when a
        case requires it, not routinely.
      </LocalizedText></p>
    </div>
  );
}
