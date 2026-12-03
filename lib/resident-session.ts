import { cookies } from "next/headers";

export interface ResidentIdentity {
  name: string;
  email: string;
}

/** Demo persona used when nobody is signed in (and for the seeded samples). */
export const DEMO_RESIDENT: ResidentIdentity = {
  name: "Juan Dela Cruz",
  email: "juan.delacruz@example.com",
};

/**
 * Reads the resident identity written by `rememberResident()` at sign-in.
 * Server components cannot see localStorage, so the cookie is the only way the
 * dashboard knows whose complaints to show.
 */
export async function currentResident(): Promise<ResidentIdentity> {
  const store = await cookies();
  const raw = store.get("baraaction_resident")?.value;
  if (!raw) return DEMO_RESIDENT;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as Partial<ResidentIdentity>;
    if (parsed.name && parsed.email) {
      return { name: parsed.name, email: parsed.email };
    }
  } catch {
    /* fall through to the demo persona */
  }
  return DEMO_RESIDENT;
}
