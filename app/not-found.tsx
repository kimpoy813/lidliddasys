import Link from "next/link";
import { MunicipalSeal } from "@/components/brand/seal";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-5">
      <div className="text-center max-w-md">
        <MunicipalSeal size={54} className="mx-auto" />
        <p className="tnum mt-5 text-[13px] font-semibold text-brand-blue">Error 404</p>
        <h1 className="mt-1.5 text-[23px] font-semibold text-text-primary">
          Page not found
        </h1>
        <p className="mt-2 text-[13.5px] text-text-secondary leading-relaxed">
          The page you are looking for may have been moved or does not exist.
          Return to the homepage or sign in to your account.
        </p>
        <div className="mt-6 flex justify-center gap-2.5">
          <Link href="/">
            <Button variant="secondary">Go to Homepage</Button>
          </Link>
          <Link href="/sign-in">
            <Button>Sign In</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}