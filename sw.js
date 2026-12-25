// 오프라인 캐시 v2 (cache-first: 비행기 모드에서 바로 열림)
const CACHE = 'haru-princess-hangeul-offline-v3';
const ASSETS = ["./", "index.html", "manifest.webmanifest", "icon.svg", "parts/part-00.txt?v=1.2-rail1", "parts/part-01.txt?v=1.2-rail1"];
self.addEventListener('install', e => {
  e.waitUntil((async () => {
    const c = await caches.open(CACHE);
    for (const a of ASSETS) {
      let ok = false;
      for (let t = 0; t < 3 && !ok; t++) {
        try { await c.add(new Request(a, {cache: 'reload'})); ok = true; }
        catch (err) { await new Promise(r => setTimeout(r, 600)); }
      }
      if (!ok) throw new Error('precache failed: ' + a);
    }
    await self.skipWaiting();
  })());
});
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  if (url.origin !== self.location.origin) return;
  const isNav = e.request.mode === 'navigate';
  e.respondWith((async () => {
    const c = await caches.open(CACHE);
    const cached = await c.match(e.request, {ignoreSearch: true})
      || (isNav ? await c.match('index.html') : null);
    const net = fetch(e.request).then(res => {
      if (res && res.ok) c.put(isNav ? 'index.html' : e.request, res.clone());
      return res;
    }).catch(() => null);
    if (cached) { e.waitUntil(net); return cached; }
    const res = await net;
    if (res) return res;
    return (await c.match('index.html')) || new Response('오프라인이에요. 와이파이에서 한 번 열어주세요.', {status: 503, headers: {'Content-Type': 'text/plain; charset=utf-8'}});
  })());
});
