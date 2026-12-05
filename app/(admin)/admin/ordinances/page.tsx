import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getBarangays, getOrdinances } from "@/lib/repository";
import { getSession } from "@/lib/session-server";
import { OrdinanceManager } from "@/components/admin/ordinance-manager";

export const metadata: Metadata = {
  title: "Ordinances | BaraAction",
};

export const dynamic = "force-dynamic";

/**
 * Ordinance management, municipal office only.
 *
 * A barangay administrator reads the directory like any resident and may cite
 * it, but does not write it: a barangay cannot amend a municipal ordinance, and
 * the barangay's own ordinance is transmitted to the Sangguniang Bayan, not
 * edited in the complaint system. Redirecting rather than hiding the nav item
 * means the URL is not a way around the rule.
 */
export default async function AdminOrdinancesPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in?next=/admin/ordinances");
  if (session.role !== "super_admin") redirect("/admin/barangay");

  const [ordinances, barangays] = await Promise.all([
    getOrdinances(),
    getBarangays(),
  ]);

  return <OrdinanceManager initial={ordinances} barangays={barangays} />;
}
