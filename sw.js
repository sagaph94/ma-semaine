/* Garde la page sur le téléphone pour qu'elle s'ouvre sans internet. */
const CACHE = "ma-semaine-1", FILES = ["./index.html", "./icon.png"];
self.addEventListener("install", e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: "reload" })))).then(() => self.skipWaiting()));
});
self.addEventListener("activate", e => {
  e.waitUntil(caches.keys().then(k => Promise.all(k.filter(n => n.startsWith("ma-semaine-") && n !== CACHE).map(n => caches.delete(n)))).then(() => self.clients.claim()));
});
self.addEventListener("fetch", e => {
  if (e.request.method !== "GET" || !e.request.url.startsWith(self.registration.scope)) return;
  const name = e.request.mode === "navigate" ? "./index.html" : e.request;
  const net = fetch(name, { cache: "no-cache" }).then(async r => {
    if (!r.ok) throw new Error("HTTP " + r.status);
    if (e.request.mode === "navigate") await (await caches.open(CACHE)).put("./index.html", r.clone());
    return r;
  });
  e.waitUntil(net.catch(() => {}));
  /* Réseau lent ou absent : on ouvre la version gardée sur le téléphone */
  const kept = () => caches.match(name, { cacheName: CACHE });
  const slow = new Promise(ok => setTimeout(ok, 2500)).then(kept).then(r => r || net);
  e.respondWith(Promise.race([net, slow]).catch(async () => (await kept()) || Response.error()));
});
