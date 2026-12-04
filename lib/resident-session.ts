import { cookies } from "next/headers";

export interface ResidentIdentity {
  name: string;
  email: string;
}

/**
 * Returned when no resident cookie is present. The workspace is behind a
 * sign-in guard, so this should be unreachable in normal use — it exists so the
 * helper has a total return type, not to invent a person. A blank identity
 * matches no complaints, which is the safe failure.
 */
export const ANONYMOUS_RESIDENT: ResidentIdentity = {
  name: "",
  email: "",
};

/**
 * Reads the resident identity written by `rememberResident()` at sign-in.
 * Server components cannot see localStorage, so the cookie is the only way the
 * dashboard knows whose complaints to show.
 */
export async function currentResident(): Promise<ResidentIdentity> {
  const store = await cookies();
  const raw = store.get("baraaction_resident")?.value;
  if (!raw) return ANONYMOUS_RESIDENT;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as Partial<ResidentIdentity>;
    if (parsed.name && parsed.email) {
      return { name: parsed.name, email: parsed.email };
    }
  } catch {
    /* fall through to the blank identity */
  }
  return ANONYMOUS_RESIDENT;
}
