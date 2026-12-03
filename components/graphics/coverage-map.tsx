/**
 * Participation grid: one cell per participating barangay, sized and tinted by
 * how many records it holds. A municipal page needs a way to read twelve
 * barangays at a glance without a second axis chart, and a treemap-ish grid
 * does that where a pie chart would not.
 *
 * Cells step through the tint ramp, so the whole graphic stays in the 30%
 * field colour rather than introducing a new hue.
 */
const ramp = ["#E2EAF7", "#C9D8EE", "#A9C2E8", "#7EA6DC", "#4E7CC9", "#2551B8"];

export function CoverageMap({
  barangays,
  counts,
}: {
  /** Any object with a stable id and a display name works. */
  barangays: { id: string; name: string; district?: string }[];
  /** Keyed by barangay **name**, which is what countByBarangay returns. */
  counts: Record<string, number>;
}) {
  const max = Math.max(1, ...Object.values(counts));

  const stepFor = (n: number) => {
    if (n === 0) return 0;
    const idx = Math.ceil((n / max) * (ramp.length - 1));
    return Math.min(ramp.length - 1, Math.max(1, idx));
  };

  return (
    <figure>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {barangays.map((b) => {
          const count = counts[b.name] ?? 0;
          const step = stepFor(count);
          const strong = step >= 4;
          return (
            <li
              key={b.id}
              className="rounded-md border border-border-tint px-3 py-2.5"
              style={{ background: ramp[step] }}
            >
              <p
                className={`truncate text-[12.5px] font-semibold leading-tight ${
                  strong ? "text-white" : "text-text-primary"
                }`}
                title={b.name}
              >
                {b.name}
              </p>
              <p
                className={`mt-1 flex items-baseline gap-1 text-[11px] ${
                  strong ? "text-white/80" : "text-text-muted"
                }`}
              >
                <span className={`tnum text-[15px] font-semibold ${strong ? "text-white" : "text-text-primary"}`}>
                  {count}
                </span>
                {count === 1 ? "record" : "records"}
              </p>
            </li>
          );
        })}
      </ul>
      <figcaption className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11.5px] text-text-muted">
        <span>Records per barangay</span>
        <span className="flex items-center gap-1" aria-hidden="true">
          {ramp.map((c) => (
            <span key={c} className="h-2.5 w-5 rounded-[2px]" style={{ background: c }} />
          ))}
        </span>
        <span>
          none to <span className="tnum">{max}</span>
        </span>
      </figcaption>
    </figure>
  );
}
