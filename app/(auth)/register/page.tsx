import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";
import { getBarangays } from "@/lib/repository";

export const metadata: Metadata = {
  title: "Create an account | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const barangays = await getBarangays();

  return <RegisterForm barangays={barangays} />;
}
