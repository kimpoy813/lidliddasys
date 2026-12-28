import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { LocalizedText } from "@/components/i18n/language-provider";

/**
 * Numbered, responsive pagination.
 *
 * A small register fits a single row of links; a large one needs a windowed set
 * with ellipses so the list never overflows a phone. The current page is a
 * non-interactive marker, not a link, and carries `aria-current`. The result
 * line (`from`–`to` of `total`) is provided by the caller so it can describe
 * whatever the page is listing.
 *
 * Two navigation modes:
 * - URL mode (default): pass `hrefFor`, and every page is a `<Link>` — the
 *   register stays shareable and works without JavaScript.
 * - Client mode: pass `onNavigate` instead (client-filtered tables whose
 *   result set lives in component state), and every page is a `<button>`.
 */
export interface PaginationProps {
  page: number;
  pages: number;
  hrefFor?: (page: number) => string;
  onNavigate?: (page: number) => void;
  from?: number;
  to?: number;
  total?: number;
  className?: string;
}

function pageWindow(page: number, pages: number): (number | "…")[] {
  if (pages <= 7) {
    return Array.from({ length: pages }, (_, i) => i + 1);
  }
  const candidates = new Set<number>([1, 2, pages - 1, pages, page - 1, page, page + 1]);
  const sorted = [...candidates].filter((p) => p >= 1 && p <= pages).sort((a, b) => a - b);
  const out: (number | "…")[] = [];
  let prev = 0;
  for (const p of sorted) {
    if (p - prev > 1) out.push("…");
    out.push(p);
    prev = p;
  }
  return out;
}

export function Pagination({ page, pages, hrefFor, onNavigate, from, to, total, className = "" }: PaginationProps) {
  if (pages <= 1 && total === undefined) return null;
  if (pages <= 1) {
    // Still show the result line when the caller passed one.
    if (from === undefined) return null;
  }
  const items = pageWindow(page, pages);
  const client = Boolean(onNavigate);

  const baseItem =
    "inline-flex min-h-9 min-w-9 items-center justify-center rounded-md border px-2 text-[13px] font-medium transition-colors";
  const linkCls = `${baseItem} border-border bg-surface text-text-secondary hover:border-accent-300 hover:text-accent-700`;
  const currentCls = `${baseItem} border-accent-600 bg-accent-50 text-accent-800`;
  const disabledCls = `${baseItem} border-border bg-surface text-text-faint`;

  const pageControl = (target: number, label: string, children: React.ReactNode) =>
    client ? (
      <button type="button" onClick={() => onNavigate!(target)} className={linkCls} aria-label={label}>
        {children}
      </button>
    ) : (
      <Link href={hrefFor!(target)} className={linkCls} aria-label={label}>
        {children}
      </Link>
    );

  return (
    <nav
      aria-label="Pagination"
      className={`flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between ${className}`}
    >
      {from !== undefined && total !== undefined ? (
        <p className="text-[13px] text-text-secondary">
          <LocalizedText>Showing </LocalizedText>
          <span className="tnum font-semibold text-text-primary">{from}</span>
          <span aria-hidden="true">–</span>
          <span className="tnum font-semibold text-text-primary">{to}</span>{" "}
          <LocalizedText>of</LocalizedText> <span className="tnum">{total}</span>
          {/* The position in pages, for readers navigating by page rather
              than by record count. */}
          <span className="sr-only">
            {" — "}
            <LocalizedText>Page</LocalizedText> <span className="tnum">{page}</span>{" "}
            <LocalizedText>of</LocalizedText> <span className="tnum">{pages}</span>
          </span>
        </p>
      ) : (
        <span className="text-[13px] text-text-muted">
          <LocalizedText>Page</LocalizedText> <span className="tnum">{page}</span>{" "}
          <LocalizedText>of</LocalizedText> <span className="tnum">{pages}</span>
        </span>
      )}

      <div className="flex items-center gap-1.5">
        {page > 1 ? (
          pageControl(page - 1, "Previous page", <>
            <ChevronLeft size={15} aria-hidden="true" />
            <span className="hidden sm:inline"><LocalizedText>Prev</LocalizedText></span>
          </>)
        ) : (
          <span className={disabledCls} aria-disabled="true">
            <ChevronLeft size={15} aria-hidden="true" />
            <span className="hidden sm:inline"><LocalizedText>Prev</LocalizedText></span>
          </span>
        )}

        <ul className="flex items-center gap-1">
          {items.map((item, i) =>
            item === "…" ? (
              <li key={`gap-${i}`} className="px-1 text-[13px] text-text-faint" aria-hidden="true">
                …
              </li>
            ) : (
              <li key={item}>
                {item === page ? (
                  <span className={currentCls} aria-current="page">
                    {item}
                  </span>
                ) : client ? (
                  <button type="button" onClick={() => onNavigate!(item)} className={linkCls}>
                    {item}
                  </button>
                ) : (
                  <Link href={hrefFor!(item)} className={linkCls}>
                    {item}
                  </Link>
                )}
              </li>
            )
          )}
        </ul>

        {page < pages ? (
          pageControl(page + 1, "Next page", <>
            <span className="hidden sm:inline"><LocalizedText>Next</LocalizedText></span>
            <ChevronRight size={15} aria-hidden="true" />
          </>)
        ) : (
          <span className={disabledCls} aria-disabled="true">
            <span className="hidden sm:inline"><LocalizedText>Next</LocalizedText></span>
            <ChevronRight size={15} aria-hidden="true" />
          </span>
        )}
      </div>
    </nav>
  );
}
