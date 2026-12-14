/** Start dev:pg with BARA_PGLITE_FAIL_AUDIT=create or =update, then run this script with that argument. */
const mode = process.argv[2];
if (!["create", "update"].includes(mode)) throw new Error("Pass create or update");
const BASE = process.argv[3] ?? "http://localhost:3000";
let cookie = "";
async function call(path, body) {
  const res = await fetch(BASE + path, { method: body ? "POST" : "GET", headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(cookie ? { cookie } : {}) }, body: body ? JSON.stringify(body) : undefined });
  if (path === "/api/auth/sign-in") cookie = res.headers.getSetCookie().map((s) => s.split(";")[0]).join("; ");
  return { status: res.status, json: await res.json() };
}
function assert(label, value) { console.log(`${value ? "PASS" : "FAIL"} ${label}`); if (!value) process.exitCode = 1; }
await call("/api/setup", { token: "harness-token", name: "Admin", email: "admin@lidlidda.gov.ph", password: "Lidlidda-2026!" });
await call("/api/auth/sign-in", { email: "admin@lidlidda.gov.ph", password: "Lidlidda-2026!" });
const filing = await call("/api/complaints", { complainantName: "Test Person", contact: "0917", address: "Lidlidda", category: "Other", title: "Atomicity test record", description: "Testing rollback of this complaint record.", incidentDate: "2026-01-01", barangayId: "brgy-poblacion", location: "Main street", channel: "Walk-in" });
if (mode === "create") {
  const list = await call("/api/complaints");
  assert("failed audit rolls back complaint creation", filing.status === 500 && list.json?.complaints?.length === 0);
} else {
  assert("complaint created before failure", filing.json?.ok);
  const result = await call(`/api/complaints/${filing.json?.id}`, { action: "status", status: "Resolved", resolution: "Atomicity test resolution note." });
  const list = await call("/api/complaints");
  const row = list.json?.complaints?.find((c) => c.id === filing.json?.id);
  assert("failed audit rolls back status and timeline", result.status === 500 && row?.status === "Submitted" && row?.timeline?.length === 1);
}
