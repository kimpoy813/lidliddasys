/**
 * Process diagram: the four stages a complaint passes through, drawn as a
 * connected rail rather than four separate cards. Numbers are deliberately
 * small; the connector is what carries the eye.
 */
const steps = [
  {
    n: 1,
    title: "Submit",
    line: "Online, or at the barangay hall",
    color: "#2551B8",
  },
  {
    n: 2,
    title: "Validate",
    line: "Category and details confirmed",
    color: "#5925A8",
  },
  {
    n: 3,
    title: "Act",
    line: "Assigned, worked, documented",
    color: "#B54708",
  },
  {
    n: 4,
    title: "Confirm",
    line: "You close it, or reopen it",
    color: "#067647",
  },
];

export function ProcessDiagram() {
  return (
    <figure className="w-full">
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 720 132"
          role="img"
          aria-label="Four stages: submit, validate, act, confirm. Online and walk-in complaints enter the same record."
          className="h-auto w-full min-w-[380px]"
        >
          {/* The rail draws itself once, left to right, so the eye follows the
              order of the four stages rather than landing on all of them at once. */}
          <line
            x1="40"
            y1="30"
            x2="680"
            y2="30"
            stroke="#C9D8EE"
            strokeWidth="3"
            strokeLinecap="round"
            className="rail-fill"
          />
          {steps.map((step, i) => {
            const x = 40 + i * (640 / 3);
            return (
              <g key={step.n}>
                <circle cx={x} cy="30" r="13" fill="#FFFFFF" stroke="#C9D8EE" strokeWidth="2.5" />
                <circle cx={x} cy="30" r="6" fill={step.color} />
                <text
                  x={x}
                  y="72"
                  textAnchor="middle"
                  fontSize="14.5"
                  fontWeight="650"
                  fill="#101828"
                >
                  {step.title}
                </text>
                <text x={x} y="94" textAnchor="middle" fontSize="11.5" fill="#59677B">
                  {step.line}
                </text>
              </g>
            );
          })}
          <text x="360" y="124" textAnchor="middle" fontSize="11" fill="#8A97A8">
            One record, from the first message to the last action
          </text>
        </svg>
      </div>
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
  color = "#2551B8",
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
  color = "#2551B8",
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
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="#D3E0F3" strokeWidth="6" />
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
