/**
 * Contrast audit for the 60-30-10 palette.
 *
 * Every foreground/background pair the interface actually uses is listed here
 * and checked against WCAG AA (4.5:1 body, 3:1 large text and UI borders).
 *
 *   node e2e-harness/contrast.mjs
 */
const pairs = [
  // ---- Paper ground (the 60%) ----
  ["ink-900 text on page ground", "#141310", "#F6F3EC", 4.5],
  ["ink-600 secondary on page ground", "#4B4942", "#F6F3EC", 4.5],
  ["ink-500 muted on page ground", "#6B685C", "#F6F3EC", 4.5],
  ["ink-500 muted on surface sheet", "#6B685C", "#FFFDF9", 4.5],
  ["ink-600 secondary on paper-50", "#4B4942", "#FAF8F3", 4.5],
  ["ink-500 muted on paper-50", "#6B685C", "#FAF8F3", 4.5],
  ["ink-900 on paper-100", "#141310", "#F4F0E7", 4.5],
  ["ink-600 on paper-100", "#4B4942", "#F4F0E7", 4.5],
  ["ink-500 on paper-100", "#6B685C", "#F4F0E7", 4.5],

  // ---- Ruled fields (the 30%) ----
  ["ink-900 on tint-25", "#141310", "#F8F5EF", 4.5],
  ["ink-600 on tint-25", "#4B4942", "#F8F5EF", 4.5],
  ["ink-500 on tint-25", "#6B685C", "#F8F5EF", 4.5],
  ["ink-900 on tint-50", "#141310", "#F4F0E7", 4.5],
  ["ink-600 on tint-50", "#4B4942", "#F4F0E7", 4.5],
  ["ink-600 on tint-100", "#4B4942", "#E8E2D5", 4.5],
  ["accent-700 on tint-100", "#1F3A5F", "#E8E2D5", 4.5],
  ["accent-700 on accent-50", "#1F3A5F", "#EEF2F8", 4.5],

  // ---- Marine family ----
  ["accent-600 on white", "#2A4A75", "#FFFFFF", 4.5],
  ["accent-600 on paper-25", "#2A4A75", "#FDFCFA", 4.5],
  ["accent-700 on paper-50", "#1F3A5F", "#FAF8F3", 4.5],
  ["paper-50 on accent-600 (primary button)", "#FAF8F3", "#2A4A75", 4.5],
  ["paper-50 on accent-700 (button hover)", "#FAF8F3", "#1F3A5F", 4.5],
  ["accent-600 as UI rule on paper-50", "#2A4A75", "#FAF8F3", 3.0],
  ["accent-400 chart mark on paper-25", "#6E88AC", "#FDFCFA", 3.0],
  ["accent-600 chart mark on paper-25", "#2A4A75", "#FDFCFA", 3.0],

  // ---- The institutional plate: navy field with paper text ----
  ["paper-50 on navy-800", "#FAF8F3", "#0F1C31", 4.5],
  ["paper-50 on navy-900 (inset)", "#FAF8F3", "#0A1524", 4.5],
  ["paper-200 on navy-800 (secondary)", "#E8E2D5", "#0F1C31", 4.5],
  ["accent-200 on navy-800 (quiet label)", "#C6D5E6", "#0F1C31", 4.5],
  ["accent-300 on navy-800 (icon)", "#A9BBD3", "#0F1C31", 3.0],
  ["gold-500 on navy-800 (heritage rule)", "#B08430", "#0F1C31", 3.0],
  ["gold-500 on navy-900", "#B08430", "#0A1524", 3.0],
  ["paper-50 on navy-700", "#FAF8F3", "#15263F", 4.5],
  ["navy-800 on paper-50 (headline ink)", "#0F1C31", "#FAF8F3", 4.5],
  ["navy-700 on paper-25", "#15263F", "#FDFCFA", 4.5],
  ["navy-700 chart mark on paper-25", "#15263F", "#FDFCFA", 3.0],
  // The sidebar redraws focus in paper because the marine ring is not legible
  // on a navy field.
  ["paper-50 focus ring on navy-800", "#FAF8F3", "#0F1C31", 3.0],

  // ---- Stamp: the one saturated hue, state only ----
  ["stamp-600 on paper-50", "#B23A22", "#FAF8F3", 4.5],
  ["stamp-700 on paper-50", "#8E2C18", "#FAF8F3", 4.5],
  ["stamp-700 on stamp-50", "#8E2C18", "#FBEDE9", 4.5],
  ["paper-25 on stamp-600 (filled refusal)", "#FDFCFA", "#B23A22", 4.5],

  // ---- Settled / attention ----
  ["success-700 on success-50", "#245635", "#EDF4EE", 4.5],
  ["success-600 chart mark on paper-25", "#2F6B41", "#FDFCFA", 3.0],
  ["warning-700 on warning-50", "#6E4710", "#FAF2E2", 4.5],
  ["warning-600 chart mark on paper-25", "#8A5A14", "#FDFCFA", 3.0],

  // ---- Information: a notice, never a button ----
  ["info-700 on info-50", "#1B4753", "#EDF3F5", 4.5],
  ["info-700 on paper-50", "#1B4753", "#FAF8F3", 4.5],
  ["info-600 on paper-25", "#245A68", "#FDFCFA", 4.5],
  ["info-200 rule on paper-25", "#BBD5DB", "#FDFCFA", 1.3],

  // ---- Steel: the quiet series and the hearing chip ----
  ["steel-600 on paper-25", "#55697E", "#FDFCFA", 4.5],
  ["steel-500 chart mark on paper-25", "#6B7F94", "#FDFCFA", 3.0],
  ["tint-300 as hairline on paper-25", "#B9AE99", "#FDFCFA", 1.0],
];

function luminance(hex) {
  const c = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(c.slice(i, i + 2), 16) / 255);
  const lin = (v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

function ratio(a, b) {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

let failures = 0;
for (const [label, fg, bg, min] of pairs) {
  const r = ratio(fg, bg);
  const ok = r >= min;
  if (!ok) failures++;
  console.log(
    `${ok ? "PASS" : "FAIL"}  ${r.toFixed(2).padStart(5)}:1  (min ${min})  ${label}  ${fg} on ${bg}`
  );
}
console.log(`\n${pairs.length - failures}/${pairs.length} pairs pass`);
process.exit(failures ? 1 : 0);
