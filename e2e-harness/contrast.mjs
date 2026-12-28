/**
 * Contrast audit for the shipped palette.
 *
 * Values are read from `app/globals.css` rather than copied into the test, so
 * changing a token changes the value this gate actually measures. The matrix
 * covers the text, action, status, focus, and structural-field combinations
 * documented in DESIGN.md. It is a token-level check, not a browser audit of
 * every component; visual review is still required for new foreground/background
 * combinations.
 *
 *   node e2e-harness/contrast.mjs
 */
import { readFileSync } from "node:fs";

const ROOT = new URL("..", import.meta.url).pathname;
const css = readFileSync(`${ROOT}app/globals.css`, "utf8");
const definitions = new Map();
for (const line of css.split("\n")) {
  const match = line.match(/^\s*(--[a-z0-9-]+):\s*([^;]+);/i);
  // First definition wins: later scoped overrides (.theme-ink) are not :root.
  if (match && !definitions.has(match[1])) definitions.set(match[1], match[2].trim());
}

function resolveColor(value, trail = new Set()) {
  if (value.startsWith("#")) return value.toUpperCase();
  const reference = value.startsWith("--")
    ? value
    : value.match(/var\((--[a-z0-9-]+)/i)?.[1];
  if (!reference || trail.has(reference) || !definitions.has(reference)) {
    throw new Error(`Cannot resolve palette color: ${value}`);
  }
  const nextTrail = new Set(trail);
  nextTrail.add(reference);
  return resolveColor(definitions.get(reference), nextTrail);
}

function color(spec) {
  if (spec.startsWith("--")) return resolveColor(spec);
  if (/^#[0-9a-f]{6}$/i.test(spec)) return spec.toUpperCase();
  throw new Error(`Invalid color reference: ${spec}`);
}

function luminance(hex) {
  const values = [0, 2, 4].map((offset) => parseInt(hex.slice(offset + 1, offset + 3), 16) / 255);
  const linear = (value) =>
    value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  const [red, green, blue] = values.map(linear);
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

function contrast(foreground, background) {
  const [light, dark] = [luminance(foreground), luminance(background)].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

function composite(foreground, background, alpha) {
  const fg = [0, 2, 4].map((offset) => parseInt(foreground.slice(offset + 1, offset + 3), 16));
  const bg = [0, 2, 4].map((offset) => parseInt(background.slice(offset + 1, offset + 3), 16));
  return `#${fg
    .map((value, index) => Math.round(value * alpha + bg[index] * (1 - alpha)).toString(16).padStart(2, "0"))
    .join("")}`.toUpperCase();
}

const pairs = [
  // Body text on neutral and tinted reading surfaces.
  ["primary text on page background", "--text-primary", "--background", 4.5],
  ["primary text on white surface", "--text-primary", "--surface", 4.5],
  ["secondary text on white surface", "--text-secondary", "--surface", 4.5],
  ["secondary text on tint-50", "--text-secondary", "--tint-50", 4.5],
  ["muted text on white surface", "--text-muted", "--surface", 4.5],
  ["muted text on tint-50", "--text-muted", "--tint-50", 4.5],
  ["muted text on tint-100", "--text-muted", "--tint-100", 4.5],
  ["faint text on white surface", "--text-faint", "--surface", 4.5],
  ["on-tint muted copy", "--text-secondary", "--tint-50", 4.5],
  ["on-tint secondary copy", "--gray-700", "--tint-50", 4.5],

  // Actions and selected navigation.
  ["action text on white", "--accent-600", "--surface", 4.5],
  ["action text on tint-50", "--accent-700", "--tint-50", 4.5],
  ["white label on primary action", "--primary-foreground", "--primary", 4.5],
  ["white label on primary hover", "--primary-foreground", "--primary-hover", 4.5],
  ["focus ring on white", "--focus-ring", "--surface", 3.0],
  ["selected navigation text", "--accent-700", "--nav-selected", 4.5],

  // Structural field: sidebar, public heroes and footers are navy ink.
  ["white on municipal navy", "#FFFFFF", "--navy-800", 4.5],
  ["municipal navy on white", "--navy-800", "--surface", 4.5],
  ["white at 70 percent on ink field", composite("#FFFFFF", color("--navy-800"), 0.7), "--navy-800", 4.5],
  ["white at 85 percent on ink field", composite("#FFFFFF", color("--navy-800"), 0.85), "--navy-800", 4.5],

  // Ink scope (.theme-ink): sidebar, public heroes and footers.
  ["white on ink field", "#FFFFFF", "--navy-800", 4.5],
  ["ink secondary text", "#C3CCE3", "--navy-800", 4.5],
  ["ink muted text", "#9BA7C6", "--navy-800", 4.5],
  ["white on selected ink navigation", "#FFFFFF", "--accent-600", 4.5],

  // Semantic and informational text.
  ["success text on success surface", "--success-700", "--success-50", 4.5],
  ["warning text on warning surface", "--warning-700", "--warning-50", 4.5],
  ["danger text on danger surface", "--danger-700", "--danger-50", 4.5],
  ["information text on information surface", "--info-700", "--info-50", 4.5],
  ["information text on white", "--info-700", "--surface", 4.5],

  // Non-text marks and borders only need 3:1 when they communicate a state.
  ["accent status mark on white", "--accent-600", "--surface", 3.0],
  ["steel chart mark on white", "--steel-500", "--surface", 3.0],
  ["steel text on white", "--steel-600", "--surface", 4.5],
];

let failures = 0;
for (const [label, foregroundSpec, backgroundSpec, minimum] of pairs) {
  const foreground = color(foregroundSpec);
  const background = color(backgroundSpec);
  const ratio = contrast(foreground, background);
  const ok = ratio >= minimum;
  if (!ok) failures++;
  console.log(
    `${ok ? "PASS" : "FAIL"}  ${ratio.toFixed(2).padStart(5)}:1  (min ${minimum})  ${label}  ${foreground} on ${background}`
  );
}

console.log(`\n${pairs.length - failures}/${pairs.length} palette contrast checks passed`);
process.exit(failures ? 1 : 0);
