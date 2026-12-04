"use client";

import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";
import { signOut } from "@/lib/session";

/**
 * Signs out for real: revokes the session row on the server, clears the cookies
 * and the client mirror, then returns to the public site. Rendered as a button
 * because signing out is a state change, not a page you can link to.
 */
export function SignOutButton({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);

  return (
    <button
      type="button"
      disabled={pending}
      onClick={async () => {
        setPending(true);
        await signOut();
        router.push("/");
        router.refresh();
      }}
      className={className}
    >
      {children}
    </button>
  );
}
