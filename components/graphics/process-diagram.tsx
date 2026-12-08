import { LocalizedText } from "@/components/i18n/language-provider";
/**
 * Process diagram: the four stages a complaint passes through, drawn as a
 * connected rail rather than four separate cards. Numbers are deliberately
 * small; the connector is what carries the eye.
 *
 * Two layouts, because one cannot serve both screens. The horizontal rail
 * needs about 640px to place four legible labels side by side; scaled into a
 * phone's 340px content column the old SVG rendered its text near 5.8px and
 * cut the two end labels off at the viewBox edge. So the four stages are built
 * in HTML: stacked below `sm`, on one rail from `sm` up. Text keeps its real
 * size at every width, and no label can be clipped because none of them is
 * positioned absolutely.
 */
const steps = [
  {
    n: 1,
    title: "Submit",
    line: "Online, or at the barangay hall",
    color: "var(--accent-600)",
  },
  {
    n: 2,
    title: "Validate",
    line: "Marked for barangay review",
    color: "var(--accent-700)",
  },
  {
    n: 3,
    title: "Act",
    line: "Case marked in progress",
    color: "var(--warning-600)",
  },
  {
    n: 4,
    title: "Confirm",
    line: "A linked resident can confirm or reopen",
    color: "var(--success-600)",
  },
];

/**
 * A rail node. Below `sm` the four stages stack; from `sm` up they sit on one
 * rail with a hairline running through the numbers. Both are HTML rather than
 * SVG so the detail text stays at 12.5px whatever width the container gives.
 */
function ProcessRail() {
  return (
    <ol className="mt-1 grid gap-0 sm:grid-cols-4 sm:gap-4">
      {steps.map((step, i) => (
        <li
          key={step.n}
          className="relative flex gap-3 pb-4 last:pb-0 sm:block sm:pb-0"
        >
          {/* Vertical connector, phone only. */}
          {i < steps.length - 1 && (
            <span
              className="absolute left-[11px] top-7 bottom-0 w-px bg-[var(--border-tint)] sm:hidden"
              aria-hidden="true"
            />
          )}
          {/* Horizontal connector, sm and up: from this node to the next. */}
          {i < steps.length - 1 && (
            <span
              className="absolute left-[30px] right-[-16px] top-[11px] hidden h-px bg-[var(--border-tint)] sm:block"
              aria-hidden="true"
            />
          )}
          <span
            className="relative z-10 flex h-[23px] w-[23px] shrink-0 items-center justify-center rounded-full border border-[var(--border-tint)] bg-surface"
            aria-hidden="true"
          >
            <span className="absolute inset-[5px] rounded-full" style={{ background: step.color }} />
          </span>
          <div className="min-w-0 sm:mt-3">
            <p className="text-[13.5px] font-semibold leading-snug text-text-primary sm:text-[13px]">
              <LocalizedText>{step.title}</LocalizedText>
            </p>
            <p className="mt-0.5 text-[12.5px] leading-snug text-text-muted">
              <LocalizedText>{step.line}</LocalizedText>
            </p>
          </div>
        </li>
      ))}
    </ol>
  );
}

export function ProcessDiagram() {
  return (
    <figure className="w-full">
      <ProcessRail />
      <p className="mt-4 border-t border-border-tint pt-3 text-[12px] text-text-muted">
        <LocalizedText>One complaint record, with dated status changes
      </LocalizedText></p>
    </figure>
  );
}

/**
 * Small horizontal volume bar used beside a category or a status. Uses a
 * single accent so a list of them reads as one column of values, not confetti.
 */
export function VolumeBar({
  value,
  max,
  color = "var(--accent-600)",
  label,
}: {
  value: number;
  max: number;
  color?: string;
  label: string;
}) {
  const pct = max > 0 ? Math.max(2, Math.round((value / max) * 100)) : 0;
  return (
    <div>
      <div className="flex items-baseline justify-between gap-3">
        <span className="truncate text-[13px] text-text-secondary">{label}</span>
        <span className="tnum shrink-0 text-[13px] font-semibold text-text-primary">{value}</span>
      </div>
      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-tint-200" aria-hidden="true">
        <div className="h-full rounded-full" style={{ width: `${pct}%`, background: color }} />
      </div>
    </div>
  );
}

/**
 * A single figure with a caption and an optional share ring. Used where a
 * number needs emphasis without a whole card around it.
 */
export function FigureRing({
  value,
  total,
  caption,
  color = "var(--accent-600)",
  size = 76,
}: {
  value: number;
  total: number;
  caption: string;
  color?: string;
  size?: number;
}) {
  const r = (size - 10) / 2;
  const circumference = 2 * Math.PI * r;
  const share = total > 0 ? Math.min(1, value / total) : 0;
  return (
    <div className="flex items-center gap-4">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" className="shrink-0">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--tint-200)" strokeWidth="6" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth="6"
          strokeLinecap="round"
          strokeDasharray={`${circumference * share} ${circumference}`}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
        />
      </svg>
      <div>
        <p className="figure text-[26px] text-text-primary">{value}</p>
        <p className="mt-1 text-[12.5px] leading-snug text-text-muted">{caption}</p>
      </div>
    </div>
  );
}
