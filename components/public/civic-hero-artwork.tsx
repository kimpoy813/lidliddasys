import type { ReactNode } from "react";

/**
 * Arena handoff: copy into components/public/civic-hero-artwork.tsx.
 * Decorative, static vector artwork. No client JS, fonts, filters, gradients,
 * fetched data, invented records, third-party assets or altered logos.
 * Coordinates and palette deliberately follow public/images/complaint-ledger.svg.
 */
export type CivicArtworkVariant = "track" | "ordinances" | "filing" | "privacy" | "about";
const ink = "var(--accent-600)";
const rule = "var(--accent-400)";
const white = "var(--surface)";
const light = "var(--accent-100)";
const gold = "var(--gold-500)";
const darkGold = "var(--gold-700)";

function Base() {
  return (
    <g stroke="var(--tint-300)" strokeWidth="1" strokeLinejoin="round">
      <path d="M52 239 322 83 588 237 318 393Z" fill="var(--tint-100)" />
      <path d="M52 239 318 393 318 400 52 246Z" fill="var(--tint-200)" />
      <path d="M318 393 588 237 588 244 318 400Z" fill="var(--accent-200)" />
      <path d="m119 201 267 154m-199-193 267 154m-199-193 267 154M119 278l270-156m-202 195 270-156m-202 195 270-156" opacity=".65" />
    </g>
  );
}

/** A small raised platform on the same ground plane as the home diagram. */
function Plinth({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={ink} strokeWidth="1.5" strokeLinejoin="round">
      <path d="M0 0 104 60 220 -7 116 -67Z" fill={white} />
      <path d="M0 0v13l104 60V60Z" fill={light} />
      <path d="M104 60v13L220 6V-7Z" fill="var(--accent-200)" />
    </g>
  );
}

/** Upright paper with a shallow extruded edge. */
function Sheet({ x, y, w = 84, h = 119, children }: { x: number; y: number; w?: number; h?: number; children?: ReactNode }) {
  const d = w * .58;
  return (
    <g transform={`translate(${x} ${y})`} stroke={ink} strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round">
      <path d={`M0 0 ${w} ${d} ${w} ${d+h} 0 ${h}Z`} fill={white} />
      <path d={`M0 0 9 -5 ${w+9} ${d-5} ${w} ${d}Z`} fill={light} />
      <path d={`M${w} ${d} ${w+9} ${d-5} ${w+9} ${d+h-5} ${w} ${d+h}Z`} fill="var(--accent-200)" />
      {children ?? (
        <g stroke={rule} strokeWidth="1.4">
          {[23, 39, 55, 71].map((v, i) => <path key={v} d={`M13 ${v+7.5}l${i === 3 ? 35 : w-29} ${(i === 3 ? 35 : w-29)*.58}`} />)}
        </g>
      )}
    </g>
  );
}

function Dashed({ d }: { d: string }) {
  return <path d={d} stroke={ink} strokeWidth="1.6" strokeDasharray="5 6" strokeLinecap="round" />;
}
function Magnifier({ x, y }: { x: number; y: number }) {
  return (
    <g transform={`translate(${x} ${y})`} stroke={ink} strokeLinecap="round" strokeLinejoin="round">
      <path d="M23 17 50 37" strokeWidth="9" />
      <path d="M23 17 50 37" stroke={light} strokeWidth="4" />
      <ellipse rx="33" ry="22" transform="rotate(30)" fill="var(--accent-50)" strokeWidth="3" />
      <ellipse rx="25" ry="14" transform="rotate(30)" stroke={rule} strokeWidth="1.3" />
      <path d="M-17 -12q11 -4 19 3" stroke={white} strokeWidth="3" />
    </g>
  );
}
function Check({ x, y }: { x: number; y: number }) {
  return <path transform={`translate(${x} ${y})`} d="m0 0 8 12 20 -23" stroke={darkGold} strokeWidth="4" strokeLinecap="round" strokeLinejoin="round" />;
}
function Filing() {
  return (
    <>
      <Plinth x={91} y={244} />
      <Plinth x={329} y={244} />
      <Sheet x={137} y={101} w={100} h={133}>
        <path d="M15 26l55 32M15 40l43 25" stroke={rule} />
        {[60, 82, 104].map(v => (
          <g key={v}>
            <path d={`M15 ${v}l11 6v11l-11 -6Z`} fill={light} strokeWidth="1.1" />
            <path d={`M35 ${v+12}l45 26`} stroke={rule} />
          </g>
        ))}
      </Sheet>
      <g stroke={ink} strokeWidth="1.6" strokeLinejoin="round" transform="translate(214 204) rotate(-46)">
        <path d="M0 -4h65v8H0l-12 -4Z" fill={gold} />
        <path d="M65 -4h8v8h-8" fill={light} />
        <path d="M-12 0l5 -1.7v3.4Z" fill={ink} />
      </g>
      <Dashed d="M279 262 323 288 357 268" />
      <path d="m348 268 9 0-4 8" stroke={ink} strokeWidth="1.5" strokeLinecap="round" />
      <Sheet x={395} y={146} w={78} h={96}>
        <path d="M13 26l48 28M13 40l40 23M13 54l33 19" stroke={rule} />
        <Check x={35} y={83} />
      </Sheet>
      <circle cx="500" cy="253" r="8" fill={gold} />
    </>
  );
}
function Track() {
  return (
    <>
      <Plinth x={90} y={242} />
      <Plinth x={330} y={242} />
      <Sheet x={140} y={91} w={104} h={137} />
      <Magnifier x={232} y={173} />
      <Dashed d="M280 245 326 218 368 242" />
      <path d="m359 234 9 8-11 1" stroke={ink} strokeWidth="1.6" strokeLinecap="round" />
      <Sheet x={391} y={115} w={100} h={128}>
        <path d="M22 28l59 34" stroke={rule} />
        <path d="M21 51v62" stroke={rule} strokeWidth="1.5" />
        {[53, 79, 105].map((v, i) => (
          <g key={v}>
            <circle cx="21" cy={v} r="4.5" fill={i === 1 ? gold : white} stroke={i === 1 ? darkGold : ink} />
            <path d={`M35 ${v+7}l42 24`} stroke={rule} />
          </g>
        ))}
      </Sheet>
    </>
  );
}
function Ordinances() {
  return (
    <>
      <Plinth x={92} y={242} />
      <Plinth x={329} y={242} />
      <Sheet x={118} y={123} w={83} h={119} />
      <Sheet x={152} y={101} w={83} h={119} />
      <Sheet x={187} y={78} w={83} h={119}>
        <path d="M12 24l55 32M12 38l38 22M12 59l55 32M12 73l46 27" stroke={rule} />
        <path d="M62 36v36l7 -3 7 11V44Z" fill={gold} stroke={darkGold} strokeWidth="1" />
      </Sheet>
      <Dashed d="M282 244 324 220 360 241" />
      <g stroke={ink} strokeWidth="1.65" strokeLinejoin="round" strokeLinecap="round">
        <path d="M370 194 432 211 499 190 533 239 453 278 386 253Z" fill="var(--accent-200)" />
        <path d="M370 184 432 201 499 180 533 229 453 268 386 243Z" fill={white} />
        <path d="M432 201 453 268M370 184v10l16 59 67 25 80-39v-10" />
        <path d="m389 202 39 12m-35 1 40 12m-36 1 40 13m9 -31 42 -17m-36 30 43 -18m-37 31 42 -18" stroke={rule} />
        <path d="m478 230 13 -6 7 11-6 0-3 6Z" fill={gold} stroke={darkGold} strokeWidth="1" />
      </g>
    </>
  );
}
function Privacy() {
  return (
    <>
      <Plinth x={91} y={242} />
      <Plinth x={330} y={242} />
      <Sheet x={137} y={103} w={98} h={133}>
        <path d="M15 29l66 38M15 44l58 34" stroke={rule} />
        <path d="M15 64l65 38v7l-65-38Z M15 79l52 30v7l-52-30Z" fill={ink} stroke="none" opacity=".8" />
        <path d="M15 103l32 19" stroke={rule} />
      </Sheet>
      <Dashed d="M279 261 321 285 355 265" />
      <Sheet x={390} y={106} w={103} h={133}>
        <path d="M14 27l69 40M14 41l57 33" stroke={rule} />
        <path d="M14 62l62 36M14 76l62 36" stroke={rule} strokeDasharray="5 5" />
      </Sheet>
      <g transform="translate(448 212)" stroke={ink} strokeWidth="2.2" strokeLinejoin="round">
        <path d="M-12 -6v-13a12 12 0 0 1 24 0V-6" fill="none" />
        <rect x="-20" y="-6" width="40" height="32" rx="4" fill={white} />
        <circle cx="0" cy="7" r="3.5" fill={gold} stroke={darkGold} />
        <path d="M0 11v6" stroke={darkGold} strokeLinecap="round" />
      </g>
    </>
  );
}

/** Quiet institutional ground for separate, unchanged official brand assets. */
function About() {
  return (
    <>
      <Plinth x={88} y={252} />
      <Plinth x={332} y={252} />
      <Dashed d="M271 274 321 303 365 278" />
      <circle cx="321" cy="303" r="4" fill={gold} />
    </>
  );
}
export function CivicHeroArtwork({ variant, className = "" }: { variant: CivicArtworkVariant; className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 410" fill="none" aria-hidden="true" focusable="false" className={`block h-auto w-full ${className}`}>
      <Base />
      {variant === "filing" ? <Filing /> : variant === "track" ? <Track /> : variant === "ordinances" ? <Ordinances /> : variant === "privacy" ? <Privacy /> : <About />}
    </svg>
  );
}
