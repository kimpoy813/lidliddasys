import type { ComplaintStatus } from "@/lib/types";

/**
 * Status flow diagram.
 *
 * Shows the real state machine of a complaint record, because a resident needs
 * to know where their complaint can go next. Drawn as a branching rail rather
 * than a straight line: a record can end closed, or be reopened.
 *
 * Every state name here is one the database actually uses.
 */
const tint = {
  line: "#C9D8EE",
  rail: "#2551B8",
  railSoft: "#A9C2E8",
  node: "#2551B8",
  nodeSoft: "#8FAFD6",
  text: "#101828",
  textMuted: "#59677B",
  success: "#067647",
  warning: "#B54708",
  danger: "#B42318",
};

type Stage = {
  status: ComplaintStatus;
  short: string;
  caption: string;
  color: string;
};

const live: Stage[] = [
  { status: "Submitted", short: "Submitted", caption: "You filed it", color: tint.rail },
  { status: "Under Review", short: "Under Review", caption: "Barangay validates", color: "#5925A8" },
  { status: "Assigned", short: "Assigned", caption: "Personnel named", color: "#0E5C72" },
  { status: "In Progress", short: "In Progress", caption: "Work is done", color: tint.warning },
  { status: "Resolved", short: "Resolved", caption: "You are asked", color: tint.success },
  { status: "Closed", short: "Closed", caption: "You confirmed", color: "#475467" },
];

export function StatusFlow({
  current,
  className = "",
}: {
  /** Optional: highlight where a particular record sits. */
  current?: ComplaintStatus;
  className?: string;
}) {
  const currentIndex = current ? live.findIndex((s) => s.status === current) : -1;

  return (
    <figure className={`w-full ${className}`}>
      <div className="overflow-x-auto">
        <svg
          viewBox="0 0 720 250"
          role="img"
          aria-label="Complaint status flow: submitted, under review, assigned, in progress, resolved and closed, with a reopening path back to review or a rejection that ends the record."
          className="h-auto w-full min-w-[560px]"
        >
          {/* Main rail */}
          <line x1="52" y1="72" x2="668" y2="72" stroke={tint.line} strokeWidth="3" strokeLinecap="round" />

          {live.map((stage, i) => {
            const x = 52 + i * 123.2;
            const isCurrent = i === currentIndex;
            const isPast = currentIndex >= 0 && i < currentIndex;
            const filled = isCurrent || isPast;
            return (
              <g key={stage.status}>
                {isCurrent && (
                  <circle cx={x} cy="72" r="17" fill={stage.color} opacity="0.12" />
                )}
                <circle
                  cx={x}
                  cy="72"
                  r="9"
                  fill={filled ? stage.color : "#FFFFFF"}
                  stroke={filled ? stage.color : tint.nodeSoft}
                  strokeWidth={filled ? 0 : 2.5}
                />
                {isCurrent && <circle cx={x} cy="72" r="3.5" fill="#FFFFFF" />}

                <text
                  x={x}
                  y="108"
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight={isCurrent ? 700 : 600}
                  fill={isCurrent ? stage.color : tint.text}
                >
                  {stage.short}
                </text>
                <text
                  x={x}
                  y="126"
                  textAnchor="middle"
                  fontSize="11.5"
                  fill={tint.textMuted}
                >
                  {stage.caption}
                </text>
              </g>
            );
          })}

          {/* Reopening path: from resolved back to review */}
          <path
            d="M 544 90 C 544 132, 360 132, 292 96"
            fill="none"
            stroke="#B54708"
            strokeWidth="2"
            strokeDasharray="5 4"
            markerEnd="url(#arrow-reopen)"
          />
          <text x="352" y="152" textAnchor="middle" fontSize="11.5" fontWeight="600" fill="#93370D">
            Reopened if the fix is not there
          </text>

          {/* Rejection path: ends the record */}
          <path
            d="M 544 90 C 566 132, 640 136, 646 176"
            fill="none"
            stroke={tint.danger}
            strokeWidth="2"
            strokeDasharray="5 4"
            markerEnd="url(#arrow-reject)"
          />
          <g>
            <rect x="600" y="184" width="94" height="30" rx="15" fill="#FEF0EF" stroke="#FECDCA" />
            <text x="647" y="203" textAnchor="middle" fontSize="12" fontWeight="600" fill="#912018">
              Rejected
            </text>
          </g>
          <text x="647" y="232" textAnchor="middle" fontSize="11" fill={tint.textMuted}>
            With a written reason
          </text>

          <defs>
            <marker id="arrow-reopen" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
              <path d="M0,0 L0,7 L6,3.5 z" fill="#B54708" />
            </marker>
            <marker id="arrow-reject" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
              <path d="M0,0 L0,7 L6,3.5 z" fill={tint.danger} />
            </marker>
          </defs>
        </svg>
      </div>
      <figcaption className="mt-2 text-[12px] text-text-muted">
        Each step is stamped with a time and the person who took it.
      </figcaption>
    </figure>
  );
}

/**
 * A compact version for tight spaces (sidebars, cards): a single segmented rail
 * with no labels, plus the current stage named underneath.
 */
export function StatusRail({ current }: { current: ComplaintStatus }) {
  const index = live.findIndex((s) => s.status === current);
  return (
    <div>
      <div className="flex items-center gap-1" aria-hidden="true">
        {live.map((stage, i) => (
          <span
            key={stage.status}
            className="h-1.5 flex-1 rounded-full"
            style={{
              background:
                index >= 0 && i <= index ? stage.color : "var(--tint-300)",
            }}
          />
        ))}
      </div>
      <p className="mt-2 text-[12.5px] text-text-muted">
        {index >= 0 ? (
          <>
            Stage <span className="tnum font-semibold text-text-primary">{index + 1}</span> of{" "}
            {live.length} · {live[index].short}
          </>
        ) : (
          "This record is outside the normal flow"
        )}
      </p>
    </div>
  );
}
