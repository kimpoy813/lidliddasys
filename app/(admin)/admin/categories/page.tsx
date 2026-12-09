import type { Metadata } from "next";
import { Tags } from "lucide-react";
import { PageHeader } from "@/components/ui/card";
import { CategoryManager } from "@/components/admin/category-manager";
import { getCategories } from "@/lib/config";
import { getSession } from "@/lib/session-server";
import { redirect } from "next/navigation";

export const metadata: Metadata = {
  title: "Complaint Categories | BaraAction",
};

export const dynamic = "force-dynamic";

/**
 * Complaint categories (spec §9).
 *
 * Super-administrator only. A category list is municipal-wide: the barangay
 * administrator in Labut filing a walk-in complaint picks from the same list as
 * the office in Poblacion, so one office renaming a category renames it for all
 * twelve.
 */
export default async function CategoriesPage() {
  const session = await getSession();
  if (!session) redirect("/sign-in");
  if (session.role !== "super_admin") redirect("/admin/barangay");

  const categories = await getCategories(true);

  return (
    <div className="max-w-3xl space-y-6">
      <PageHeader
        icon={<Tags size={26} aria-hidden="true" />}
        title="Complaint Categories"
        description="The categories a complaint can be filed under, across all barangays."
      />
      <CategoryManager initial={categories} />
    </div>
  );
}
