import type { Metadata } from "next";
import { RegisterForm } from "@/components/auth/register-form";
import { getActiveBarangays } from "@/lib/repository";

export const metadata: Metadata = {
  title: "Create an account | BaraAction",
};

export const dynamic = "force-dynamic";

export default async function RegisterPage() {
  const barangays = await getActiveBarangays();

  return <RegisterForm barangays={barangays} />;
}
