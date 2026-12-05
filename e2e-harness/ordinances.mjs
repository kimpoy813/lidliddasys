/**
 * Ordinance-rule check.
 *
 * Runs the real validator (`lib/ordinance-validation.ts`) and the real
 * reference dataset against the legal limits the Local Government Code sets.
 * These are the rules that decide whether a resident can be fined, so they are
 * proven here rather than by clicking through the form.
 *
 *   node e2e-harness/ordinances.mjs
 *
 * Requires a compiled copy of the validator:
 *   npx tsc lib/ordinance-validation.ts lib/ordinances.ts lib/types.ts \
 *     --outDir /tmp/ordbuild --module commonjs --target es2022 \
 *     --moduleResolution node --skipLibCheck
 */
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);

const { validateOrdinanceInput } = require("/tmp/ordbuild/ordinance-validation.js");
const { ordinances, ordinanceCaps, formatFine } = require("/tmp/ordbuild/ordinances.js");

let pass = 0;
let fail = 0;
const check = (label, ok, detail = "") => {
  ok ? pass++ : fail++;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}${detail ? ` — ${detail}` : ""}`);
};

const base = {
  number: "Test Ordinance No. 1",
  title: "A test ordinance",
  category: "Waste Management",
  enactingBody: "Sangguniang Barangay",
  barangayId: "brgy-poblacion",
  dateEnacted: "2026-01-10",
  effectivityDate: "2026-02-20",
  status: "In force",
  summary: "Prohibits something, in plain words.",
  enforcement: "The barangay tanod issues a citation.",
  penalties: [{ offense: 1, fineCentavos: 50000, imprisonmentDays: null, communityServiceHours: 4 }],
};

const attempt = (patch) => validateOrdinanceInput({ ...base, ...patch });
const reason = (result) => result.error ?? "";

// --- the happy path -------------------------------------------------------
check("a valid barangay ordinance is accepted", attempt({}).ok);

// --- the caps: barangay ---------------------------------------------------
check(
  "a barangay fine at ₱1,000 is accepted",
  attempt({
    penalties: [{ offense: 1, fineCentavos: 100000, imprisonmentDays: null, communityServiceHours: null }],
  }).ok
);
const overBarangay = attempt({
  penalties: [{ offense: 1, fineCentavos: 100100, imprisonmentDays: null, communityServiceHours: null }],
});
check("a barangay fine above ₱1,000 is refused", !overBarangay.ok);
check(
  "the refusal states the barangay cap and the section",
  /₱1,000/.test(reason(overBarangay)) && /391/.test(reason(overBarangay)),
  reason(overBarangay)
);
const barangayJail = attempt({
  penalties: [{ offense: 1, fineCentavos: null, imprisonmentDays: 45, communityServiceHours: null }],
});
check("barangay imprisonment above 30 days is refused", !barangayJail.ok, reason(barangayJail));

// --- the caps: municipal --------------------------------------------------
const municipal = {
  enactingBody: "Sangguniang Bayan",
  barangayId: null,
  penalties: [{ offense: 1, fineCentavos: 250000, imprisonmentDays: 180, communityServiceHours: null }],
};
check("a municipal fine at ₱2,500 / 180 days is accepted", attempt(municipal).ok);
const overMunicipal = attempt({
  ...municipal,
  penalties: [{ offense: 1, fineCentavos: 250100, imprisonmentDays: null, communityServiceHours: null }],
});
check("a municipal fine above ₱2,500 is refused", !overMunicipal.ok, reason(overMunicipal));
check(
  "the municipal refusal cites §447",
  /447/.test(reason(overMunicipal)),
  reason(overMunicipal)
);
check(
  "municipal imprisonment above 180 days is refused",
  !attempt({
    ...municipal,
    penalties: [{ offense: 1, fineCentavos: null, imprisonmentDays: 181, communityServiceHours: null }],
  }).ok
);

// --- scope ----------------------------------------------------------------
check(
  "a barangay ordinance must name its barangay",
  !attempt({ barangayId: null }).ok
);
check(
  "a municipal ordinance cannot be attached to one barangay",
  !attempt({ enactingBody: "Sangguniang Bayan", barangayId: "brgy-poblacion" }).ok
);

// --- dates and required fields -------------------------------------------
check(
  "an effectivity date before enactment is refused",
  !attempt({ dateEnacted: "2026-05-01", effectivityDate: "2026-04-01" }).ok
);
check("an ordinance with no penalty clause is refused", !attempt({ penalties: [] }).ok);
check(
  "an offense level may not appear twice",
  !attempt({
    penalties: [
      { offense: 1, fineCentavos: 10000, imprisonmentDays: null, communityServiceHours: null },
      { offense: 1, fineCentavos: 20000, imprisonmentDays: null, communityServiceHours: null },
    ],
  }).ok
);
check(
  "a negative fine is refused",
  !attempt({
    penalties: [{ offense: 1, fineCentavos: -100, imprisonmentDays: null, communityServiceHours: null }],
  }).ok
);
check("an unknown subject is refused", !attempt({ category: "Drainage" }).ok);

// --- every shipped ordinance is itself valid ------------------------------
const invalid = ordinances.filter((o) => {
  const result = validateOrdinanceInput({
    ...o,
    penalties: o.penalties.map((p) => ({ ...p })),
  });
  return !result.ok;
});
check(
  `all ${ordinances.length} reference ordinances pass the same validation`,
  invalid.length === 0,
  invalid.map((o) => `${o.number}: ${reason(validateOrdinanceInput(o))}`).join("; ")
);

const numbered = new Set(ordinances.map((o) => o.number.toLowerCase()));
check("reference ordinance numbers are unique", numbered.size === ordinances.length);
const shaped = ordinances.every(
  (o) =>
    (o.enactingBody === "Sangguniang Barangay" && o.barangayId) ||
    (o.enactingBody === "Sangguniang Bayan" && o.barangayId === null)
);
check("every reference ordinance names the right scope", shaped);
check(
  "every reference ordinance has a legal basis",
  ordinances.every((o) => /RA 7160/.test(o.legalBasis))
);

// A barangay ordinance in the reference set must never sit above the cap,
// even if someone edits the dataset later without reading this file.
check(
  "the cap constants agree with the statutory amounts",
  ordinanceCaps.barangay.fineCentavos === 100000 &&
    ordinanceCaps.barangay.imprisonmentDays === 30 &&
    ordinanceCaps.municipal.fineCentavos === 250000 &&
    ordinanceCaps.municipal.imprisonmentDays === 180,
  JSON.stringify(ordinanceCaps)
);

const brgyAbove = ordinances
  .filter((o) => o.enactingBody === "Sangguniang Barangay")
  .flatMap((o) =>
    o.penalties
      .filter((p) => (p.fineCentavos ?? 0) > ordinanceCaps.barangay.fineCentavos)
      .map((p) => `${o.number} offense ${p.offense}`)
  );
check("no reference barangay ordinance exceeds the barangay cap", brgyAbove.length === 0, brgyAbove.join(", "));

// --- repeal keeps the record editable ------------------------------------
// The Repeal button sends the whole record back with status "Repealed"; the
// manager and the API both have to accept that payload unchanged, otherwise a
// repeal would fail validation on a field the button never touched.
const repealed = attempt({
  status: "Repealed",
  penalties: [{ offense: 1, fineCentavos: 4500, imprisonmentDays: null, communityServiceHours: null }],
});
check("a repealed record still passes validation", repealed.ok, reason(repealed));
check(
  "a repealed record keeps its penalty history",
  repealed.value?.penalties[0]?.fineCentavos === 4500
);
check(
  "an unknown status is refused",
  !attempt({ status: "Suspended" }).ok
);

check("a fine renders as pesos", formatFine(100000) === "₱1,000", formatFine(100000));
check("no fine renders as words, not a zero", formatFine(null) === "No fine");

console.log(`\n${pass}/${pass + fail} checks passed`);
process.exit(fail ? 1 : 0);
