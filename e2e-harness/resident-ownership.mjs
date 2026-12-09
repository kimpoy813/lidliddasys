/** Account ownership, print access and resident resolution against dev:pg.
 * Run on a fresh server: DATABASE_URL=postgresql://test:test@localhost/test
 * SETUP_TOKEN=harness-token npm run dev:pg, then node e2e-harness/resident-ownership.mjs
 */
const base = process.argv[2] ?? "http://localhost:3000";
let failed = 0;
function check(label, condition, detail = "") {
  console.log(`${condition ? "PASS" : "FAIL"} ${label} ${detail}`);
  if (!condition) failed++;
}
function jar() {
  const cookies = new Map();
  return {
    header: () => [...cookies].map(([k, v]) => `${k}=${v}`).join("; "),
    save: (response) => (response.headers.getSetCookie?.() ?? []).forEach((s) => {
      const [pair] = s.split(";"); const i = pair.indexOf("=");
      cookies.set(pair.slice(0, i), pair.slice(i + 1));
    }),
  };
}
async function request(path, { body, cookies, method } = {}) {
  const response = await fetch(base + path, {
    method: method ?? (body ? "POST" : "GET"),
    headers: { ...(body ? { "Content-Type": "application/json" } : {}), ...(cookies ? { cookie: cookies.header() } : {}) },
    body: body ? JSON.stringify(body) : undefined,
    redirect: "manual",
  });
  cookies?.save(response);
  const text = await response.text();
  let json; try { json = JSON.parse(text); } catch { /* HTML page */ }
  return { status: response.status, text, json, headers: response.headers };
}
async function verify(cookies, trackingNumber, purpose) {
  return request("/api/complaints/verify", { body: { trackingNumber, purpose }, cookies });
}
const admin = jar(), a = jar(), b = jar();
const password = "Lidlidda-2026!";
let r = await request("/api/setup", { body: { token: "harness-token", name: "Municipal Admin", email: "admin@lidlidda.gov.ph", password } });
check("setup", r.status === 200 || r.status === 409, String(r.status));
r = await request("/api/auth/sign-in", { body: { email: "admin@lidlidda.gov.ph", password }, cookies: admin });
check("staff sign in", r.json?.ok, String(r.status));
for (const [email, cookies] of [["same-a@example.com", a], ["same-b@example.com", b]]) {
  r = await request("/api/users", { body: { firstName: "Same", lastName: "Name", email, password } });
  check(`register ${email}`, r.json?.ok, `${r.status} ${r.json?.error ?? ""}`);
  r = await request("/api/auth/sign-in", { body: { email, password }, cookies });
  check(`sign in ${email}`, r.json?.ok, String(r.status));
}
const filing = { complainantName: "Same Name", contact: "09171112222", address: "Lidlidda", category: "Street Lighting", title: "Broken street light", description: "The street light has been broken for several days.", incidentDate: "2026-01-01", barangayId: "brgy-poblacion", location: "Main Street", channel: "Online" };
const falseUpload = await request("/api/complaints", { body: { ...filing, attachments: ["photo.jpg"] }, cookies: a });
check("filename-only uploads are refused", falseUpload.status === 400);
const filed = await request("/api/complaints", { body: filing, cookies: a });
check("resident files a complaint", filed.json?.ok, `${filed.status} ${filed.json?.error ?? ""}`);
const id = filed.json?.id, tracking = filed.json?.trackingNumber;
if (id && tracking) {
  check("new tracking number uses the unambiguous random format", /^BA-[A-HJ-NP-Z2-9]{4}-[A-HJ-NP-Z2-9]{4}$/.test(tracking));
  const homepage = await request("/");
  check("home page does not reveal the new tracking number or case title", !homepage.text.includes(tracking) && !homepage.text.includes(filing.title));
  const track = await request("/api/track", { body: { number: tracking.toLowerCase().replaceAll("-", " ") } });
  check("new tracking secret works in POST", track.json?.found === true && track.json?.complaint?.status === "Submitted");
  check("tracking returns only minimal information", Object.keys(track.json?.complaint ?? {}).sort().join(",") === "barangayName,dateFiled,status,trackingNumber,updatedAt,updates" && track.json?.complaint?.updates?.every(u => Object.keys(u).sort().join(",") === "date,status") && !track.text.includes(filing.title));
  check("tracking responses cannot be cached", /no-store/.test(track.headers.get("cache-control") ?? ""));
  const legacyLookup = await request("/api/track", { body: { number: "BA-2099-9999" } });
  check("unknown legacy-format lookup returns no result without a server error", legacyLookup.status === 200 && legacyLookup.json?.found === false);
  check("internal complaint ID cannot be used as tracking secret", (await request("/api/track", { body: { number: id } })).json?.found === false);
  check("GET tracking does not expose data", (await request(`/api/track?number=${encodeURIComponent(tracking)}`)).status === 405);
  check("unknown random code is not found", (await request("/api/track", { body: { number: `BA-2026-${"F".repeat(32)}` } })).json?.found === false);
  const ownerDashboard = await request("/resident", { cookies: a });
  const otherDashboard = await request("/resident", { cookies: b });
  check("owner sees complaint in dashboard", ownerDashboard.text.includes(tracking));
  check("same-named account does not see it", !otherDashboard.text.includes(tracking));
  const ownerGrant = await verify(a, tracking, "view");
  check("resident verifies the tracking number before opening private case details", ownerGrant.status === 200 && ownerGrant.json?.ok);
  const staffGrant = await verify(admin, tracking, "manage");
  check("staff verifies the tracking number before managing the case", staffGrant.status === 200 && staffGrant.json?.ok);
  const ownerDetail = await request(`/resident/complaints/${id}`, { cookies: a });
  check("owner can open detail after verification", ownerDetail.status === 200 && ownerDetail.text.includes(filing.title));
  const otherDetail = await request(`/resident/complaints/${id}`, { cookies: b });
  // Next may stream a not-found boundary with HTTP 200; verify data is absent too.
  check("other resident cannot open detail", !otherDetail.text.includes(filing.title));
  const ownerPrint = await request(`/print/complaint?id=${id}`, { cookies: a });
  check("owner can print after verification", ownerPrint.status === 200 && ownerPrint.text.includes(filing.title));
  check("other resident cannot print", (await request(`/print/complaint?id=${id}`, { cookies: b })).status === 404);
  check("cannot respond before resolution", (await request(`/api/complaints/${id}/resolution`, { body: { status: "Resolved" }, cookies: a })).status === 404);
  const staffResolution = await request(`/api/complaints/${id}`, { body: { action: "status", status: "Resolved" }, cookies: admin });
  check("staff can resolve", staffResolution.status === 200 && staffResolution.json?.ok);
  const residentNotices = await request("/api/notifications", { cookies: a });
  const otherNotices = await request("/api/notifications", { cookies: b });
  const notice = residentNotices.json?.notifications?.find((n) => n.complaintId === id);
  check("status update notifies the complaint owner", Boolean(notice && !notice.read));
  check("other resident cannot see the notification", !otherNotices.text.includes(id));
  await request("/api/notifications", { method: "PATCH", body: { ids: [notice?.id] }, cookies: b });
  check("another resident cannot mark it read", (await request("/api/notifications", { cookies: a })).json?.notifications?.find((n) => n.id === notice?.id)?.read === false);
  await request("/api/notifications", { method: "PATCH", body: { ids: [notice?.id] }, cookies: a });
  check("owner can mark their own notification read", (await request("/api/notifications", { cookies: a })).json?.notifications?.find((n) => n.id === notice?.id)?.read === true);

  async function upload(cookies, bytes, name = "evidence.png") {
    const form = new FormData(); form.set("file", new Blob([bytes]), name);
    const res = await fetch(`${base}/api/complaints/${id}/evidence`, { method: "POST", headers: { cookie: cookies.header() }, body: form });
    return { status: res.status, json: await res.json() };
  }
  const png = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 1, 2, 3]);
  check("unrelated resident cannot upload evidence", (await upload(b, png)).status === 404);
  check("invalid file signature is rejected", (await upload(a, new Uint8Array([1,2,3]))).status === 400);
  check("oversized evidence is rejected", [400, 413].includes((await upload(a, new Uint8Array(2 * 1024 * 1024 + 1))).status));
  const firstUpload = await upload(a, png);
  check("owner uploads evidence", firstUpload.json?.ok, JSON.stringify(firstUpload));
  if (firstUpload.json?.id) {
    const url = `${base}/api/complaints/${id}/evidence/${firstUpload.json.id}`;
    const denied = await fetch(url, { headers: { cookie: b.header() } });
    check("other resident cannot download evidence", denied.status === 404);
    const downloaded = await fetch(url, { headers: { cookie: a.header() } });
    const bytes = new Uint8Array(await downloaded.arrayBuffer());
    check("owner downloads original bytes securely", downloaded.status === 200 && Buffer.from(bytes).equals(Buffer.from(png)) && downloaded.headers.get("content-disposition")?.startsWith("attachment") && downloaded.headers.get("x-content-type-options") === "nosniff");
  } else check("evidence download checks", false, "no upload id");
  for (let i = 0; i < 4; i++) check(`upload slot ${i + 2}`, (await upload(a, png)).json?.ok);
  check("file limit enforced", (await upload(a, png)).status === 409);

  const otherResponse = await request(`/api/complaints/${id}/resolution`, { body: { status: "Resolved" }, cookies: b });
  check("other resident cannot respond", [403, 404].includes(otherResponse.status) && otherResponse.json?.ok !== true);
  const reopened = await request(`/api/complaints/${id}/resolution`, { body: { status: "In Progress" }, cookies: a });
  check("owner can reopen", reopened.status === 200 && reopened.json?.ok && reopened.json?.status === "In Progress");
  check("response cannot be repeated", (await request(`/api/complaints/${id}/resolution`, { body: { status: "Resolved" }, cookies: a })).status === 404);
  const staffList = await request("/api/complaints", { cookies: admin });
  check("account linkage not returned in staff API", !staffList.text.includes("residentUserId"));
  const anonymous = await request("/api/complaints", { body: { ...filing, title: "Anonymous street light", anonymous: true }, cookies: a });
  const anonymousGrant = anonymous.json?.trackingNumber
    ? await verify(a, anonymous.json.trackingNumber, "view")
    : { status: 0, json: null };
  const anonymousDetail = anonymous.json?.id
    ? await request(`/resident/complaints/${anonymous.json.id}`, { cookies: a })
    : { status: 0, text: "" };
  check("anonymous filing belongs to its account", anonymous.json?.ok && anonymousGrant.status === 200 && anonymousDetail.status === 200 && anonymousDetail.text.includes("Anonymous street light"));
  check("anonymous filing hidden from other resident", !(await request(`/resident/complaints/${anonymous.json?.id}`, { cookies: b })).text.includes("Anonymous street light"));
  const walkIn = await request("/api/complaints", { body: { ...filing, channel: "Walk-in", title: "Walk-in case for verification" }, cookies: admin });
  const legacyId = walkIn.json?.id;
  check("staff records walk-in for assisted access", Boolean(legacyId));
  if (legacyId) {
    const path = `/api/complaints/${legacyId}/legacy-access`;
    check("resident cannot issue access", (await request(path, { body: { action: "reissue", verified: true, reason: "Verified in person" }, cookies: a })).status === 403);
    check("verification is required", (await request(path, { body: { action: "link", email: "same-b@example.com", verified: false, reason: "Verified in person" }, cookies: admin })).status === 400);
    const linked = await request(path, { body: { action: "link", email: "same-b@example.com", verified: true, reason: "Identity checked in person" }, cookies: admin });
    check("staff links unlinked record after verification", linked.json?.ok, JSON.stringify(linked.json));
    check("linked record cannot be silently reassigned", (await request(path, { body: { action: "link", email: "same-a@example.com", verified: true, reason: "Identity checked in person" }, cookies: admin })).status === 409);
    const rotated = await request(path, { body: { action: "reissue", verified: true, reason: "Identity checked in person" }, cookies: admin });
    check("staff can reissue private tracking", rotated.json?.ok && rotated.json?.trackingNumber !== walkIn.json?.trackingNumber);
    const linkedGrant = rotated.json?.trackingNumber
      ? await verify(b, rotated.json.trackingNumber, "view")
      : { status: 0, json: null };
    check("linked resident verifies the reissued tracking number", linkedGrant.status === 200 && linkedGrant.json?.ok);
    const linkedDetail = await request(`/resident/complaints/${legacyId}`, { cookies: b });
    check("linked resident sees walk-in after verification", linkedDetail.status === 200 && linkedDetail.text.includes("Walk-in case for verification"));
    check("previous tracking number is invalidated", (await request("/api/track", { body: { number: walkIn.json?.trackingNumber } })).json?.found === false);
    check("new tracking number works", (await request("/api/track", { body: { number: rotated.json?.trackingNumber } })).json?.found === true);
  }
  check("destructive GET reset is disabled", (await request("/api/setup/reset?token=harness-token&confirm=reset")).status === 405);
  check("destructive reset is disabled by default", (await request("/api/setup/reset", { body: { token: "harness-token", confirm: "reset" } })).status === 403);

} else { check("remaining ownership checks", false, "no complaint ID"); }
if (failed) process.exitCode = 1;
