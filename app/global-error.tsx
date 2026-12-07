"use client";

import { useEffect } from "react";

/**
 * Last-resort boundary. Reached only when the root layout itself fails, so it
 * has to supply its own <html> and <body> and cannot rely on any component
 * library, font, or global stylesheet.
 */
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("Root layout error:", error);
  }, [error]);

  return (
    <html lang="en">
      <body
        style={{
          fontFamily: "system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif",
          background: "var(--ground)",
          color: "var(--text-primary)",
          margin: 0,
          display: "flex",
          minHeight: "100vh",
          alignItems: "center",
          justifyContent: "center",
          padding: "24px",
        }}
      >
        <div
          style={{
            maxWidth: 440,
            width: "100%",
            background: "var(--surface)",
            border: "1px solid var(--border)",
            borderRadius: 12,
            padding: "32px 28px",
            textAlign: "center",
          }}
        >
          <h1 style={{ fontSize: 20, margin: 0, letterSpacing: "-0.02em" }}>
            BaraAction could not start
          </h1>
          <p
            style={{
              fontSize: 14,
              lineHeight: 1.6,
              color: "var(--text-secondary)",
              margin: "10px 0 0",
            }}
          >
            The page failed before it could load. Your complaint records are
            held on the server and are not affected. Please try again.
          </p>
          <button
            type="button"
            onClick={() => reset()}
            style={{
              marginTop: 20,
              height: 40,
              padding: "0 18px",
              borderRadius: 8,
              border: "none",
              background: "var(--accent-600)",
              color: "var(--surface)",
              fontSize: 14,
              fontWeight: 500,
              cursor: "pointer",
            }}
          >
            Try again
          </button>
          {error.digest && (
            <p style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 24 }}>
              Reference: {error.digest}
            </p>
          )}
        </div>
      </body>
    </html>
  );
}
