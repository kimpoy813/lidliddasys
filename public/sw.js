/* No complaint, account, API, or page responses are stored on the device.
   The worker supplies only a generic offline message for failed navigations. */
self.addEventListener("install", () => self.skipWaiting());
self.addEventListener("activate", (event) => event.waitUntil(self.clients.claim()));
self.addEventListener("fetch", (event) => {
  if (event.request.mode !== "navigate" || event.request.method !== "GET") return;
  event.respondWith(fetch(event.request).catch(() => new Response(`<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Connection needed | BaraAction</title>
<style>body{font:16px/1.6 Archivo,system-ui,sans-serif;background:#F6F3EC;color:#141310;margin:0;padding:24px}main{max-width:36rem;margin:12vh auto;background:#FFFDF9;padding:28px;border:1px solid #D9CFBA;border-top:2px solid #B08430}h1{line-height:1.15;font-size:1.4rem;letter-spacing:-.02em;margin:0}p{margin:12px 0 0;font-size:14px;color:#4B4942}button{background:#0F1C31;color:#FAF8F3;border:0;border-radius:2px;padding:11px 18px;font:inherit;font-size:14px;font-weight:600;margin-top:20px;cursor:pointer}button:hover{background:#15263F}</style></head>
<body><main><h1>Internet connection needed</h1><p>BaraAction needs a connection to show or submit complaints. Reconnect and try again.</p><button onclick="location.reload()">Try again</button></main></body></html>`, { status: 503, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store" } })));
});
