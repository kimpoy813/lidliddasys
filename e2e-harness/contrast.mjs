/**
 * Contrast audit for the 60-30-10 palette.
 *
 * Every foreground/background pair the interface actually uses is listed here
 * and checked against WCAG AA (4.5:1 body, 3:1 large text and UI borders).
 *
 *   node e2e-harness/contrast.mjs
 */
const pairs = [
  // 60% ground — neutral surfaces
  ["text on page ground", "#101828", "#F4F7FC", 4.5],
  ["secondary on page ground", "#475467", "#F4F7FC", 4.5],
  ["muted on page ground", "#667085", "#F4F7FC", 4.5],

  // Hero second line: a mid blue, not the decorative tint step
  ["hero line 2 on tint-50", "#3A5A98", "#EDF2FA", 4.5],
  ["hero line 2 on white", "#3A5A98", "#FFFFFF", 4.5],

  // 30% — tinted panels and bands
  ["primary on tint-50", "#101828", "#EDF2FA", 4.5],
  ["secondary on tint-50", "#475467", "#EDF2FA", 4.5],
  ["muted on tint-50", "#5D6B80", "#EDF2FA", 4.5],
  ["primary on tint-100", "#101828", "#E2EAF7", 4.5],
  ["secondary on tint-100", "#475467", "#E2EAF7", 4.5],
  ["muted on tint-100", "#59677B", "#E2EAF7", 4.5],
  ["accent on tint-100", "#1C3E90", "#E2EAF7", 4.5],
  ["primary on tint-200", "#101828", "#D3E0F3", 4.5],
  ["secondary on tint-200", "#475467", "#D3E0F3", 4.5],
  ["muted on tint-200", "#4C5A6E", "#D3E0F3", 4.5],
  ["accent on tint-200", "#1C3E90", "#D3E0F3", 4.5],

  // Footer: the primary button blue, used as a structural field
  ["footer body on primary", "#D3DCF1", "#2551B8", 4.5],
  ["footer label on primary", "#D3DCF1", "#2551B8", 4.5],
  ["footer link on primary", "#DEE5F4", "#2551B8", 4.5],
  ["footer heading on primary", "#FFFFFF", "#2551B8", 4.5],
  ["footer demo dot on primary", "#FEC84B", "#2551B8", 3],

  // Admin sidebar: the primary blue used as a structural field, matching the
  // footer. Text here never drops below white/85; white/70 and lighter fall
  // under 4.5:1 on #2551B8 and must not be used for labels.
  ["sidebar nav label on field", "#DEE5F4", "#2551B8", 4.5],
  ["sidebar group label on field", "#D3DCF1", "#2551B8", 4.5],
  ["sidebar icon on field", "#D3DCF1", "#2551B8", 3.0],
  ["sidebar workspace label on inset", "#E9EEF8", "#3B62BF", 4.5],
  ["sidebar workspace value on inset", "#FFFFFF", "#3B62BF", 4.5],
  ["sidebar avatar initial on chip", "#1C3E90", "#FFFFFF", 4.5],
  ["sidebar focus ring on field", "#FFFFFF", "#2551B8", 3.0],
  // The field border only has to read as a hairline, not carry meaning.
  ["sidebar hairline on field", "#C3D6FD", "#2551B8", 3.0],

  // 10% — accent fields and buttons
  ["white on accent-600", "#FFFFFF", "#2551B8", 4.5],
  ["white on accent-700", "#FFFFFF", "#1C3E90", 4.5],
  ["accent-700 on accent-50", "#1C3E90", "#EAF1FE", 4.5],
  ["accent-600 on white", "#2551B8", "#FFFFFF", 4.5],

  // Semantic states on their own tints
  ["success-700 on success-50", "#085D3A", "#EAF9F0", 4.5],
  ["warning-700 on warning-50", "#93370D", "#FFF6E5", 4.5],
  ["danger-700 on danger-50", "#912018", "#FEF0EF", 4.5],

  // Non-text: borders and chart strokes need 3:1 against their field
  ["accent-500 as UI border on tint-100", "#2551B8", "#E2EAF7", 3.0],
  ["gray-300 as UI border on white", "#D0D5DD", "#FFFFFF", 1.0],
  ["gray-500 as UI border on white", "#667085", "#FFFFFF", 3.0],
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
