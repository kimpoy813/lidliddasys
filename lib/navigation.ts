/**
 * Canonical, segment-aware route matching for workspace and public navigation.
 * Root routes match exactly unless a caller supplies an explicit contextual
 * route. A slash boundary prevents `/admin/complaints` from matching a sibling
 * such as `/admin/complaints-archive`.
 */
export interface RouteMatchOptions {
  /** Match slash-delimited child routes. Defaults to true, except for `/`. */
  includeDescendants?: boolean;
  /** Other, explicitly related paths that may select this destination. */
  contextualPaths?: readonly string[];
}

export function normalizePathname(pathname: string | null | undefined): string {
  if (!pathname) return "";
  const pathOnly = pathname.split(/[?#]/, 1)[0] ?? "";
  if (!pathOnly.startsWith("/") || pathOnly.startsWith("//")) return "";
  const collapsed = pathOnly.replace(/\/{2,}/g, "/");
  return collapsed.length > 1 ? collapsed.replace(/\/+$/, "") : "/";
}

export function isPathAtOrBelow(pathname: string | null | undefined, basePath: string): boolean {
  const current = normalizePathname(pathname);
  const base = normalizePathname(basePath);
  if (!current || !base) return false;
  if (base === "/") return current === "/";
  return current === base || current.startsWith(`${base}/`);
}

export function isRouteActive(
  pathname: string | null | undefined,
  href: string,
  options: RouteMatchOptions = {},
): boolean {
  const current = normalizePathname(pathname);
  const target = normalizePathname(href);
  if (!current || !target) return false;
  if (current === target) return true;

  const contextual = options.contextualPaths?.some((path) => isPathAtOrBelow(current, path));
  if (contextual) return true;

  const includeDescendants = options.includeDescendants ?? target !== "/";
  return includeDescendants && target !== "/" && current.startsWith(`${target}/`);
}

/**
 * Resident navigation has four destinations, but complaint-detail pages remain
 * part of My complaints. The verification page is contextual only when its
 * validated local `next` target points back to the complaints list or a record;
 * other destinations (for example profile or file) never get a false active
 * state. The caller passes the query value, which is not used for navigation.
 */
export function isResidentNavItemActive(
  pathname: string | null | undefined,
  href: string,
  returnTarget?: string | null,
): boolean {
  if (href !== "/resident") return isRouteActive(pathname, href);

  const current = normalizePathname(pathname);
  if (current === "/resident") return true;
  if (isPathAtOrBelow(current, "/resident/complaints")) return true;
  if (current !== "/resident/verify" || !returnTarget) return false;

  // Resolve only a local URL. The browser URL parser normalizes dot segments,
  // including percent-encoded ones, so a forged `/resident/complaints/../profile`
  // cannot make a profile verification page look like the complaint list.
  if (!returnTarget.startsWith("/") || returnTarget.startsWith("//") || returnTarget.includes("\\")) {
    return false;
  }
  let target: string;
  try {
    const local = new URL(returnTarget, "https://baraaction.invalid");
    if (local.origin !== "https://baraaction.invalid") return false;
    target = normalizePathname(local.pathname);
  } catch {
    return false;
  }
  return target === "/resident" || isPathAtOrBelow(target, "/resident/complaints");
}
