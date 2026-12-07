/* No complaint, account, API, or page responses are stored on the device.
   The worker supplies only a generic offline message for failed navigations. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate" || event.request.method !== "GET") return;
  event.respondWith(fetch(event.request).catch(() => new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connection needed | BaraAction</title>
<style>body{font:16px/1.6 system-ui,sans-serif;background:#f4f7fc;color:#101828;margin:0;padding:24px}main{max-width:36rem;margin:12vh auto;background:white;padding:24px;border:1px solid #e4e7ec;border-radius:12px}h1{line-height:1.2;font-size:1.5rem}button{background:#2551b8;color:white;border:0;border-radius:6px;padding:12px 18px;font:inherit}</style></head>
<body><main><h1>Internet connection needed</h1><p>BaraAction needs a connection to show or submit complaints. Reconnect and try again.</p><button onclick="location.reload()">Try again</button></main></body></html>`, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } })));
});
