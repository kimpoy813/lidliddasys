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

export function SessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session>(defaultSession);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("baraaction-session");
      if (raw) setSession(JSON.parse(raw));
    } catch {
      /* ignore malformed session */
    }
  }, []);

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