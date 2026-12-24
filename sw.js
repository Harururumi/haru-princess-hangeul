// 하루 공주 한글 오프라인 캐시 (v1.2 본체는 그대로, 불러오기 파일만 저장)
const CACHE = 'haru-princess-hangeul-v1.2-offline1';
const PARTS = Array.from({length: 2}, (_, i) =>
  'parts/part-' + String(i).padStart(2, '0') + '.txt?v=1.2');
const ASSETS = ['./', 'index.html', 'manifest.webmanifest', 'icon.svg', ...PARTS];

self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE)
      .then((cache) => cache.addAll(ASSETS))
      .then(() => self.skipWaiting())
  );
});

self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(
        keys.filter((k) => k !== CACHE).map((k) => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', (event) => {
  if (event.request.method !== 'GET') return;
  const url = new URL(event.request.url);
  if (url.origin !== self.location.origin) return;
  const isPart = url.pathname.includes('/parts/');
  if (isPart) {
    // 버전이 주소에 붙은 parts는 저장된 것을 먼저 쓴다 (데이터 없이 열림).
    event.respondWith(
      caches.match(event.request).then((cached) => cached || fetch(event.request).then((res) => {
        if (res && res.ok) {
          const copy = res.clone();
          caches.open(CACHE).then((cache) => cache.put(event.request, copy));
        }
        return res;
      }))
    );
    return;
  }
  // 로더(index)는 온라인이면 항상 새것을 받아 버전이 밀리지 않게 하고,
  // 데이터가 없을 때만 저장된 것을 쓴다.
  event.respondWith(
    fetch(event.request).then((res) => {
      if (res && res.ok) {
        const copy = res.clone();
        caches.open(CACHE).then((cache) => cache.put(event.request, copy));
      }
      return res;
    }).catch(() => caches.match(event.request)
      .then((cached) => cached || caches.match('index.html')))
  );
});
