import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Search, UserRound } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { StatusBadge } from "@/components/ui/status-badge";
import { getBarangays, getResidentComplaintCounts, getUsers } from "@/lib/repository";
import { getSession } from "@/lib/session-server";

export const metadata: Metadata = {
  title: "Resident Records | BaraAction",
};

export const dynamic = "force-dynamic";

/**
 * Resident records (spec §10).
 *
 * A read-only register of the resident accounts in the municipality, with how
 * many complaints each has filed. This is a *record view*, not an account
 * editor: changing a password or deactivating an account happens in User
 * Management, and opening an individual complaint still requires its tracking
 * number (spec §5), so the list deliberately offers no per-complaint links.
 *
 * What it is for: a clerk asked "who has been filing against Barangay Labut",
 * or "is this person actually registered", or "does this resident's count match
 * what the register shows".
 */
export default async function ResidentRecordsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; barangay?: string; status?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.role !== "super_admin") redirect("/admin/barangay");

  const params = await searchParams;
  const query = (params.q ?? "").trim().toLowerCase();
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

  const byBarangay = new Map<string, typeof filtered>();
  for (const resident of filtered) {
    const key = resident.barangayId ?? "";
    byBarangay.set(key, [...(byBarangay.get(key) ?? []), resident]);
  }

  const totalFiled = filtered.reduce(
    (sum, resident) => sum + (filedByResident.get(resident.id) ?? 0),
    0
  );

  return (
    <div className="space-y-6">
      <PageHeader
        title="Resident Records"
        description={`${filtered.length} of ${residents.length} resident ${
          residents.length === 1 ? "account" : "accounts"
        } · ${totalFiled} ${totalFiled === 1 ? "complaint" : "complaints"} filed by them`}
      />

      <form className="flex flex-wrap items-end gap-3" action="/admin/residents">
        <div className="min-w-[220px] flex-1">
          <label htmlFor="q" className="block text-[12.5px] font-semibold text-text-primary">
            Search
          </label>
          <div className="relative mt-1">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-text-muted"
            />
            <input
              id="q"
              name="q"
              defaultValue={params.q ?? ""}
              placeholder="Name, email, or address"
              className="h-10 w-full rounded-sm border border-border-strong bg-surface pl-8 pr-3 text-[14px] text-text-primary placeholder:text-text-faint focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-500/25"
            />
          </div>
        </div>
        <div>
          <label htmlFor="barangay" className="block text-[12.5px] font-semibold text-text-primary">
            Barangay
          </label>
          <select
            id="barangay"
            name="barangay"
            defaultValue={barangayFilter}
            className="mt-1 h-10 rounded-sm border border-border-strong bg-surface px-3 text-[14px] text-text-primary focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-500/25"
          >
            <option value="">All barangays</option>
            {barangays.map((barangay) => (
              <option key={barangay.id} value={barangay.id}>
                {barangay.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="status" className="block text-[12.5px] font-semibold text-text-primary">
            Account
          </label>
          <select
            id="status"
            name="status"
            defaultValue={statusFilter}
            className="mt-1 h-10 rounded-sm border border-border-strong bg-surface px-3 text-[14px] text-text-primary focus:border-accent-600 focus:outline-none focus:ring-2 focus:ring-accent-500/25"
          >
            <option value="">Any</option>
            <option value="active">Active</option>
            <option value="inactive">Deactivated</option>
          </select>
        </div>
        <button
          type="submit"
          className="h-10 rounded-sm border border-border-strong bg-surface px-3.5 text-[13.5px] font-medium text-text-primary hover:bg-tint-25"
        >
          Apply
        </button>
        {(query || barangayFilter || statusFilter) && (
          <Link
            href="/admin/residents"
            className="inline-flex h-10 items-center px-2 text-[13.5px] font-medium text-accent-700 hover:underline"
          >
            Clear
          </Link>
        )}
      </form>

      {filtered.length === 0 ? (
        <div className="border border-border bg-surface px-4 py-12 text-center">
          <UserRound size={22} aria-hidden="true" className="mx-auto text-text-faint" />
          <p className="mt-2 text-[14px] font-semibold text-text-primary">
            {residents.length === 0
              ? "No resident accounts yet"
              : "No resident matches those filters"}
          </p>
          <p className="mt-1 text-[14px] text-text-secondary">
            {residents.length === 0
              ? "Residents create their own account at /register, or an administrator invites them from User Management."
              : "Try a different barangay, or clear the search."}
          </p>
        </div>
      ) : (
        <div className="hidden overflow-x-auto border border-border bg-surface lg:block">
          <table className="w-full border-collapse text-left">
            <caption className="sr-only">Resident accounts and their complaint counts</caption>
            <thead>
              <tr className="border-b border-border bg-[#F9FAFB]">
                {["Resident", "Barangay", "Contact", "Registered", "Complaints", "Account"].map(
                  (heading) => (
                    <th
                      key={heading}
                      scope="col"
                      className="whitespace-nowrap px-4 py-2.5 text-[12.5px] font-semibold text-text-secondary"
                    >
                      {heading}
                    </th>
                  )
                )}
              </tr>
            </thead>
            <tbody>
              {[...byBarangay.entries()]
                .sort((a, b) => {
                  const nameA = barangays.find((b2) => b2.id === a[0])?.name ?? "";
                  const nameB = barangays.find((b2) => b2.id === b[0])?.name ?? "";
                  return nameA.localeCompare(nameB);
                })
                .map(([barangayId, people]) => (
                  <tr key={barangayId || "unassigned"} className="border-b border-border last:border-0">
                    <th
                      scope="rowgroup"
                      colSpan={6}
                      className="bg-tint-25 px-4 py-1.5 text-left text-[12.5px] font-semibold text-text-secondary"
                    >
                      {barangays.find((b) => b.id === barangayId)?.name ?? "No barangay assigned"}
                      <span className="ml-2 font-normal text-text-muted">
                        {people.length} {people.length === 1 ? "resident" : "residents"}
                      </span>
                    </th>
                  </tr>
                ))}
              {filtered.map((resident) => (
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
                    <StatusBadge status={resident.active ? "Resolved" : "Submitted"} />
                    <span className="sr-only">{resident.active ? "Active" : "Deactivated"}</span>
                    <span className="ml-2 text-[13px] text-text-muted">
                      {resident.active ? "Active" : "Deactivated"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Mobile: the same records as cards. A six-column table at 360px is a
          horizontal scroll with the account column off-screen, and "no
          overflow" is a spec requirement, not a preference. */}
      {filtered.length > 0 && (
        <ul className="space-y-2 lg:hidden">
          {filtered.map((resident) => (
            <li key={resident.id} className="border border-border bg-surface p-3.5">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-text-primary">{resident.name}</p>
                  <p className="break-all text-[13px] text-text-muted">{resident.email}</p>
                </div>
                <span className="shrink-0 text-[12.5px] text-text-muted">
                  {resident.active ? "Active" : "Deactivated"}
                </span>
              </div>
              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-[13px]">
                <div>
                  <dt className="text-text-muted">Barangay</dt>
                  <dd className="text-text-primary">
                    {barangays.find((b) => b.id === resident.barangayId)?.name ?? "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-text-muted">Complaints</dt>
                  <dd className="tnum text-text-primary">{filedByResident.get(resident.id) ?? 0}</dd>
                </div>
                <div>
                  <dt className="text-text-muted">Contact</dt>
                  <dd className="text-text-primary">{resident.contact ?? "—"}</dd>
                </div>
                <div>
                  <dt className="text-text-muted">Registered</dt>
                  <dd className="tnum text-text-primary">{resident.createdAt}</dd>
                </div>
              </dl>
            </li>
          ))}
        </ul>
      )}

      <p className="text-[14px] leading-relaxed text-text-muted">
        This is a record of accounts, not a way into their complaints. Opening an
        individual complaint still requires its tracking number, and doing so is
        recorded. Account details are personal information under RA 10173: view
        them when a case requires it, not routinely.
      </p>
    </div>
  );
}
