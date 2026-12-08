"use client";

import { useEffect, type ReactNode } from "react";

/** Registers the offline fallback without putting install controls in the UI. */
export function ServiceWorkerProvider({ children }: { children: ReactNode }) {
  useEffect(() => {
    if ("serviceWorker" in navigator && window.isSecureContext) {
      navigator.serviceWorker.register("/sw.js").catch(() => {
        // The site remains usable without the offline fallback.
      });
    }
  }, []);

  return <>{children}</>;
}
