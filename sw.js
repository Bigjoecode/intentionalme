// Network first, so updates arrive straight away; the cache is only used offline.
// Raise CACHE and the ?v= number in index.html together whenever files change.
const CACHE = 'intentional-me-v15';
const FILES = ['./', 'css/app.css?v=15', 'js/data.js?v=15', 'js/sync.js?v=15', 'js/push.js?v=15', 'js/app.js?v=15', 'privacy.html', 'manifest.webmanifest', 'fonts/onest.woff2', 'icons/emblem.webp', 'icons/splash.webp', 'icons/icon-180.png', 'icons/icon-192.png', 'icons/icon-512.png'];

self.addEventListener('install', e => e.waitUntil(
  caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));

self.addEventListener('activate', e => e.waitUntil(
  caches.keys()
    .then(ks => Promise.all(ks.filter(k => k.startsWith('intentional-me-') && k !== CACHE).map(k => caches.delete(k))))
    .then(() => self.clients.claim())));

self.addEventListener('fetch', e => {
  const url = new URL(e.request.url);
  if (e.request.method !== 'GET' || url.origin !== location.origin || url.pathname.includes('/api/')) return; // never cache account data
  e.respondWith(fetch(e.request).then(r => {
    if (r.ok) { const copy = r.clone(); e.waitUntil(caches.open(CACHE).then(c => c.put(e.request, copy))); }
    return r;
  }).catch(async () => (await caches.match(e.request)) || (e.request.mode === 'navigate' ? caches.match('./') : Response.error())));
});

/* ---------- daily reminders ---------- */
self.addEventListener('push', e => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = { body: e.data && e.data.text() }; }
  e.waitUntil(self.registration.showNotification(d.title || 'Intentional ME', {
    body: d.body || 'What will you do intentionally today?', icon: 'icons/icon-192.png', tag: d.tag || 'intentional-me',
    data: { url: d.url || './' }, lang: 'en',
  }));
});

// Tapping a reminder opens the app on the right page, reusing an open window when there is one.
self.addEventListener('notificationclick', e => {
  e.notification.close();
  const to = new URL(e.notification.data?.url || './', self.registration.scope).href;
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(list => {
    const open = list.find(c => c.url.startsWith(self.registration.scope));
    if (open) return open.focus().then(() => open.navigate(to)).catch(() => {});
    return self.clients.openWindow(to);
  }));
});

// Browsers sometimes replace a subscription; tell the server so reminders keep coming.
self.addEventListener('pushsubscriptionchange', e => {
  const old = e.oldSubscription;
  if (!old) return;
  e.waitUntil(self.registration.pushManager.subscribe(old.options).then(sub => {
    const j = sub.toJSON();
    return fetch('api/push/renew', { method: 'PUT', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ old: old.endpoint, endpoint: j.endpoint, keys: j.keys }) });
  }).catch(() => {}));
});
