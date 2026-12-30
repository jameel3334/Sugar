// Opens the app from the copy on the phone, then refreshes that copy in the background for next time.
const CACHE = 'trip-split-1';
const FILES = ['./', 'app.css', 'app.js', 'split.js', 'store.js', 'scan.js', 'config.js', 'manifest.webmanifest', 'icons/180.png', 'icons/192.png',
  'vendor/firebase-app.js', 'vendor/firebase-firestore.js', 'vendor/firebase-ai.js'];
self.addEventListener('install', e => { self.skipWaiting(); e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'no-cache' }))))); });
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('trip-split-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || !url.href.startsWith(self.registration.scope)) return;
  const key = e.request.mode === 'navigate' ? self.registration.scope : url.origin + url.pathname; // never store a trip's link
  const fresh = fetch(key, { cache: 'no-cache' }).then(async r => { if (r.ok) await (await caches.open(CACHE)).put(key, r.clone()); return r; });
  e.waitUntil(fresh.catch(() => {}));
  e.respondWith(caches.match(key).then(hit => hit || fresh));
});
