import type { Metadata } from "next";
import { ComplaintsClientView } from "@/components/admin/complaints-client";
import { getBarangays, getComplaintRegister } from "@/lib/repository";
import { getSession } from "@/lib/session-server";
import { scopeBarangays, scopeFor } from "@/lib/scope";

export const metadata: Metadata = { title: "Complaint Management | BaraAction" };
export const dynamic = "force-dynamic";

type Params = { q?: string; barangay?: string; category?: string; status?: string; channel?: string; sort?: string; page?: string };
export default async function ComplaintManagementPage({ searchParams }: { searchParams: Promise<Params> }) {
  const scope = scopeFor(await getSession());
  const params = await searchParams;
  const barangays = scopeBarangays(scope, await getBarangays());
  const sortOptions = ["dateFiled:desc", "dateFiled:asc", "status:asc", "trackingNumber:asc", "title:asc", "category:asc", "barangay:asc"];
  const filters = {
    q: typeof params.q === "string" ? params.q.slice(0, 200) : "",
    barangay: barangays.some(b => b.id === params.barangay) ? params.barangay! : "All",
    category: typeof params.category === "string" ? params.category.slice(0, 100) : "All",
    status: typeof params.status === "string" ? params.status.slice(0, 100) : "All",
    channel: typeof params.channel === "string" ? params.channel.slice(0, 100) : "All",
    sort: sortOptions.includes(params.sort ?? "") ? params.sort! : "dateFiled:desc",
  };
  const parsedPage = Number(params.page);
  const result = await getComplaintRegister({
    scopeBarangayId: scope.kind === "barangay" ? scope.barangayId ?? "" : undefined,
    query: filters.q, category: filters.category, status: filters.status, channel: filters.channel,
    barangay: filters.barangay, sort: filters.sort,
    page: Number.isSafeInteger(parsedPage) && parsedPage > 0 ? Math.min(parsedPage, 1000000) : 1,
  });
  // Deletion is confirmed by toast in the component that performed it, not
  // by a banner keyed to a URL parameter (which would linger on reload and
  // on shared links long after the action).
  return (
    <ComplaintsClientView
      key={JSON.stringify({ filters, page: result.page })}
      {...result}
      barangays={barangays}
      filters={filters}
    />
  );
}
