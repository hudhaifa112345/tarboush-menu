/* Keeps the menu's files on the phone so a second visit opens at once, even on a weak line.
   Pictures and fonts: from the phone first (they rarely change; bump VERSION when they do).
   Page, prices and code: from the network first, so price changes show; the phone copy is used
   if the network is down or slower than 4 seconds. Same-origin GET only; nothing else is touched. */
const VERSION = 'tarboush-v2';
const CORE = ['./', 'index.html', 'styles.css?v=2', 'app.js?v=2', 'data.js?v=2', 'fonts/tm-Regular.woff2', 'fonts/tm-Bold.woff2', 'img/cover.webp', 'assets/logo.webp'];

self.addEventListener('install', (e) => {
  e.waitUntil(caches.open(VERSION).then((c) => c.addAll(CORE)).then(() => self.skipWaiting()));
});
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((keys) => Promise.all(keys.filter((k) => k !== VERSION).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});

const put = (req, res) => { if (res && res.ok && res.type === 'basic') { const copy = res.clone(); caches.open(VERSION).then((c) => c.put(req, copy)); } return res; };

self.addEventListener('fetch', (e) => {
  const req = e.request, url = new URL(req.url);
  if (req.method !== 'GET' || url.origin !== location.origin) return;
  if (/\/(img|fonts|assets)\//.test(url.pathname)) {
    e.respondWith(caches.match(req).then((hit) => hit || fetch(req).then((res) => put(req, res))));
    return;
  }
  e.respondWith(new Promise((resolve) => {
    let done = false;
    const fallback = () => caches.match(req, { ignoreSearch: true }).then((hit) => hit || caches.match('index.html'));
    const timer = setTimeout(() => fallback().then((hit) => { if (hit && !done) { done = true; resolve(hit); } }), 4000);
    fetch(req).then((res) => { put(req, res); clearTimeout(timer); if (!done) { done = true; resolve(res); } })
      .catch(() => { clearTimeout(timer); fallback().then((hit) => { if (!done) { done = true; resolve(hit || Response.error()); } }); });
  }));
});
