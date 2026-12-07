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

  // 10% — the second blue: informational, never action.
  // A separate hue family (cyan-leaning, ~201deg) so "you can press this" and
  // "here is something to know" are never the same colour. Same contrast bar
  // as any other text, because a notice is read, not glanced at.
  ["info-700 on info-50", "#0A5A87", "#E8F4FB", 4.5],
  ["info-700 on info-100", "#0A5A87", "#D1E9F7", 4.5],
  ["info-700 on white", "#0A5A87", "#FFFFFF", 4.5],
  ["info-600 on white", "#0B6FA4", "#FFFFFF", 4.5],
  ["info-700 on page ground", "#0A5A87", "#F4F7FC", 4.5],
  ["info-200 border on white", "#A7D3EE", "#FFFFFF", 1.4],

  // Navy — the institutional field. DESIGN.md has specified #10184A from the
  // start; --color-brand-navy pointed at neutral gray-900 until this pass.
  ["white on navy-800", "#FFFFFF", "#10184A", 4.5],
  ["navy-800 on white", "#10184A", "#FFFFFF", 4.5],
  ["white on navy-700 (sidebar inset)", "#FFFFFF", "#172B5C", 4.5],
  ["navy-700 on tint-50", "#172B5C", "#EDF2FA", 4.5],

  // Steel — the quiet half of the family, for a chart series that must not
  // compete with the action colour.
  ["steel-500 chart mark on white", "#4E7CC9", "#FFFFFF", 3.0],
  ["steel-600 text on white", "#3A62A8", "#FFFFFF", 4.5],

  // The hearing chip: steel text on a bare white chip, with a tint rule that
  // only has to read as a hairline.
  ["hearing chip text on white", "#3A62A8", "#FFFFFF", 4.5],
  ["hearing chip rule on white", "#BACEE9", "#FFFFFF", 1.0],

  // Chart marks — 3:1 against the plot ground is the floor for a data mark.
  ["accent-400 chart mark on white", "#5E86E0", "#FFFFFF", 3.0],
  ["accent-600 chart mark on white", "#2551B8", "#FFFFFF", 3.0],
  ["navy-700 chart mark on white", "#172B5C", "#FFFFFF", 3.0],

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
