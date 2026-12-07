"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type SessionRole = "super_admin" | "barangay_admin" | "resident";

interface Session {
  role: SessionRole;
  name: string;
  email: string;
  barangayId?: string;
  workspace: string;
}

const defaultSession: Session = {
  role: "super_admin",
  name: "DILG Municipal Office",
  email: "admin@lidlidda.gov.ph",
  workspace: "DILG Municipal Office",
};

const SessionContext = createContext<Session>(defaultSession);

/**
 * The resident pages are server components, so they cannot read localStorage.
 * Sign-in also writes a lightweight cookie the server can read to scope the
 * dashboard to the account that is actually signed in.
 */
export function rememberResident(name: string, email: string) {
  if (typeof document === "undefined") return;
  const value = encodeURIComponent(JSON.stringify({ name, email }));
  document.cookie = `baraaction_resident=${value}; path=/; max-age=2592000; samesite=lax`;
}

export function forgetResident() {
  if (typeof document === "undefined") return;
  document.cookie = "baraaction_resident=; path=/; max-age=0; samesite=lax";
}

/** Clears the client mirror and revokes the server session. */
export async function signOut() {
  if (typeof document === "undefined") return;
  try {
    await fetch("/api/auth/sign-out", { method: "POST" });
  } catch {
    /* the cookie is cleared locally regardless */
  }
  try {
    localStorage.removeItem("baraaction-session");
  } catch {
    /* storage may be unavailable */
  }
  forgetResident();
}

function toSession(identity: {
  role: SessionRole;
  name: string;
  email: string;
  barangayId?: string;
}): Session {
  return {
    ...identity,
    workspace: identity.barangayId
      ? "Barangay Workspace"
      : identity.role === "resident"
        ? "Resident Portal"
        : "DILG Municipal Office",
  };
}

/**
 * The server has already resolved the session before this renders, so there is
 * no unauthenticated window where the UI shows the wrong role. The localStorage
 * mirror is kept only so client-side chrome survives a hard refresh; it is
 * never the source of truth and grants nothing on its own.
 */
export function SessionProvider({
  children,
  initialSession,
}: {
  children: ReactNode;
  initialSession?: {
    role: SessionRole;
    name: string;
    email: string;
    barangayId?: string;
  };
}) {
  const [session, setSession] = useState<Session>(
    initialSession ? toSession(initialSession) : defaultSession
  );

  useEffect(() => {
    if (initialSession) {
      try {
        localStorage.setItem("baraaction-session", JSON.stringify(toSession(initialSession)));
      } catch {
        /* storage may be unavailable */
      }
      return;
    }
    try {
      const raw = localStorage.getItem("baraaction-session");
      // Local storage is only available after hydration.
      // eslint-disable-next-line react-hooks/set-state-in-effect
      if (raw) setSession(JSON.parse(raw));
    } catch {
      /* ignore malformed session */
    }
  }, [initialSession]);

  return <SessionContext.Provider value={session}>{children}</SessionContext.Provider>;
}

export function useSession() {
  return useContext(SessionContext);
}

export function setSessionForRole(
  role: SessionRole,
  identity?: { name?: string; email?: string }
) {
  const sessions: Record<SessionRole, Session> = {
    super_admin: {
      role: "super_admin",
      name: "DILG Municipal Office",
      email: "admin@lidlidda.gov.ph",
      workspace: "DILG Municipal Office",
    },
    barangay_admin: {
      role: "barangay_admin",
      name: "Nena S. Agustin",
      email: "poblacion@lidlidda.gov.ph",
      barangayId: "brgy-poblacion",
      workspace: "Barangay Poblacion",
    },
    resident: {
      role: "resident",
      name: "Juan Dela Cruz",
      email: "juan.delacruz@example.com",
      barangayId: "brgy-poblacion",
      workspace: "Resident Portal",
    },
  };
  const next = sessions[role];
  if (identity?.name) next.name = identity.name;
  if (identity?.email) next.email = identity.email;
  localStorage.setItem("baraaction-session", JSON.stringify(next));
  if (role === "resident") rememberResident(next.name, next.email);
  else forgetResident();
}