/**
 * Data-only KP/IDR checks. Compile lib/kp.ts first:
 *   ./node_modules/.bin/tsc lib/kp.ts --outDir /tmp/kpbuild --module commonjs \
 *     --target es2022 --moduleResolution node --skipLibCheck
 *   node e2e-harness/kp-domain.mjs
 */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const require = createRequire(import.meta.url);
const kp = require("/tmp/kpbuild/kp.js");
let passed = 0;
function check(label, fn) {
  try { fn(); passed++; console.log(`PASS  ${label}`); }
  catch (error) { console.error(`FAIL  ${label}\n`, error); process.exitCode = 1; }
}

check("next working day skips weekends and configured holidays", () => {
  assert.equal(kp.nextWorkingDay("2026-12-04", [{ date: "2026-12-07", name: "Holiday" }]), "2026-12-08");
  assert.equal(kp.nextWorkingDay("2026-12-05"), "2026-12-07");
});
check("calendar dates stay fixed while timestamps use the Manila date", () => {
  assert.equal(kp.dayKey("2026-12-01"), "2026-12-01");
  assert.equal(kp.dayKey("2026-12-01T23:30:00Z"), "2026-12-02");
  assert.equal(kp.dayKey("2026-12-02T07:30:00+08:00"), "2026-12-02");
  assert.equal(kp.dayKey("2026-02-30"), "");
  const deadlines = kp.kpDeadlines({ filedDate: "2026-12-01", initialHearingDate: "2026-12-01T23:30:00Z" });
  assert.equal(deadlines.find((item) => item.key === "mediation-period")?.dueDate, "2026-12-17");
});
check("screening requires attestation and blocks sensitive exclusions", () => {
  assert.equal(kp.evaluateKpScreening({ staffAttested: true }).canOpen, true);
  assert.equal(kp.evaluateKpScreening({ staffAttested: false }).canOpen, false);
  const result = kp.evaluateKpScreening({ staffAttested: true, conditions: { vawc: true } });
  assert.equal(result.canOpen, false);
  assert.equal(result.sensitive, true);
  assert.equal(result.referralRequired, true);
});
check("only the sourced municipal/property exceptions can waive an exclusion", () => {
  const result = kp.evaluateKpScreening({ staffAttested: true, sameMunicipality: false, exceptions: { differentMunicipalities: true } });
  assert.equal(result.covered, true);
  assert.equal(result.excluded, false);
  const labor = kp.evaluateKpScreening({ staffAttested: true, conditions: { labor: true }, exceptions: { differentMunicipalities: true } });
  assert.equal(labor.excluded, true);
});
check("KP and IDR venue guidance retains the source rules", () => {
  assert.match(kp.kpVenueGuidance({ sameBarangay: true }).join(" "), /same barangay/i);
  assert.match(kp.idrVenueGuidance({ sameTribe: true, sameDomain: false }).join(" "), /Joint Council/);
  assert.deepEqual(kp.IDR_HEARING_TERMS.samo[3], "Panagdesisyon ti Panglakayen (Caucus)");
  assert.deepEqual(kp.IDR_HEARING_TERMS.tongtonganSapit, [
    "Sapo (Kararag)", "Panakailatag/Panakaipresentar ti Gapo", "Panagsaludsod/Panakabinsa-binsa",
    "Heart-to-Heart Talk", "Pammagbaga", "Agreement (Katulagan)",
    "Symbolic gesture (e.g. verbal commitment, handshake)", "Monitoring compliance",
  ]);
  assert.deepEqual(kp.IDR_HEARING_TERMS.samo, [
    "Panakailawlawag", "Panagsaludsod/Panakabinsa-binsa", "Panakatingiting",
    "Panagdesisyon ti Panglakayen (Caucus)", "Panakaidatag ti Panusa", "Pammagbaga",
    "Symbolic gesture (e.g. dinnakulap, beso-beso)", "Closing", "Monitoring compliance",
  ]);
  assert.equal(kp.idrVenueRuleForFacts(true, true), kp.IDR_VENUE_RULES[0]);
  assert.equal(kp.idrVenueRuleForFacts(true, false), kp.IDR_VENUE_RULES[1]);
  assert.equal(kp.idrVenueRuleForFacts(false, true), kp.IDR_VENUE_RULES[2]);
  assert.equal(kp.normalizeIdrVenueBasis("Same tribe and same ancestral domain"), kp.IDR_VENUE_RULES[0]);
});
check("deadline anchors distinguish constitution, convening, and arbitration repudiation", () => {
  const deadlines = kp.kpDeadlines({
    filedDate: "2026-12-01", initialHearingDate: "2026-12-03",
    mediationCompletedDate: "2026-12-10", pangkatConstitutedDate: "2026-12-13",
    pangkatConvenedDate: "2026-12-16", settlementDate: "2026-12-20",
    arbitrationAgreementDate: "2026-12-01",
  });
  const at = (key) => deadlines.find((item) => item.key === key)?.dueDate;
  assert.equal(at("summons"), "2026-12-02");
  assert.equal(at("mediation-hearing"), "2026-12-06");
  assert.equal(at("mediation-period"), "2026-12-18");
  assert.equal(at("pangkat-constitution"), "2026-12-13");
  assert.equal(at("pangkat-convening"), "2026-12-16");
  assert.equal(at("pangkat-settlement"), "2026-12-31");
  assert.equal(at("settlement-transmittal-start"), "2026-12-31");
  assert.equal(at("settlement-transmittal-end"), "2027-01-04");
  assert.equal(at("settlement-repudiation"), "2026-12-30");
  assert.equal(at("lupon-execution"), "2027-06-20");
  assert.equal(at("arbitration-repudiation"), "2026-12-06");
  assert.equal(at("arbitration-award"), "2026-12-16");
});
check("compliance totals derive from cases and scope isolation holds", () => {
  const cases = [
    { id: "a", barangayId: "b1", barangayName: "Alpha", filedDate: "2026-01-10", disputeClass: "Criminal", outcome: "Settled", settlementMethod: "Mediation" },
    { id: "b", barangayId: "b1", barangayName: "Alpha", filedDate: "2026-02-10", disputeClass: "Civil", outcome: "Pending" },
    { id: "c", barangayId: "b2", barangayName: "Beta", filedDate: "2026-03-10", disputeClass: "Others", outcome: "Settled", settlementMethod: "Arbitration" },
    { id: "d", barangayId: "b2", barangayName: "Beta", filedDate: "2025-12-31", disputeClass: "Civil", outcome: "Pending" },
  ];
  const report = kp.buildKpComplianceReport(cases, { year: 2026, quarter: 1 });
  assert.equal(report.municipalRow.totalDisputes, 3);
  assert.equal(report.municipalRow.totalSettled, 2);
  assert.equal(report.municipalRow.pending, 1);
  assert.equal(report.valid, true);
  assert.equal(report.barangayRows.length, 2);
  const isolated = kp.buildKpComplianceReport(cases, { year: 2026, quarter: 1, scopedBarangayId: "b1", scopedBarangayName: "Alpha", estimatedSavings: 500 });
  assert.equal(isolated.municipalRow.totalDisputes, 2);
  assert.equal(isolated.barangayRows.length, 1);
  assert.equal(isolated.barangayRows[0].label, "Alpha");
  assert.equal(isolated.barangayRows[0].estimatedSavings, 500);
  const csv = kp.kpComplianceCsv(isolated, { includeMunicipalRow: false });
  assert.ok(csv.indexOf("Estimated Government Savings") < csv.indexOf("Enumerate the name"));
  assert.ok(csv.indexOf("Enumerate the name") < csv.indexOf("Validation"));
  assert.ok(csv.indexOf("Validation") < csv.indexOf("Number of barangays"));
  assert.ok(!csv.includes("9500"));
  assert.ok(!csv.includes("Beta"));
});
check("a settled case without a method produces a visible mismatch", () => {
  const report = kp.buildKpComplianceReport([{ id: "bad", barangayId: "b1", barangayName: "Alpha", filedDate: "2026-01-10", disputeClass: "Civil", outcome: "Settled" }], { year: 2026, quarter: 1 });
  assert.equal(report.valid, false);
  assert.ok(report.issues.some((issue) => /settlement method|2a.4 = 2b.4/i.test(issue)));
});
check("manual savings is blank until supplied", () => {
  const report = kp.buildKpComplianceReport([], { year: 2026, quarter: 1, scopedBarangayId: "b1", scopedBarangayName: "Alpha" });
  assert.equal(report.municipalRow.estimatedSavings, null);
  assert.equal(report.barangayRows[0].estimatedSavings, null);
});
console.log(`${passed} domain checks passed`);
