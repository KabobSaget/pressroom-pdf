/* Pressroom PDF offline support.
   The page itself is fetched fresh when online (so updates show at once) and kept for offline use.
   Fonts, language files, icons and the pinned library versions are cached after their first use. */
const CACHE = 'pressroom-v4';
const SHELL = ['./', './index.html', './contact.html', './manifest.webmanifest', './icons/icon-192.png', './icons/icon-512.png'];
const LIBS = /^https:\/\/(cdnjs\.cloudflare\.com|cdn\.jsdelivr\.net|unpkg\.com|fonts\.(googleapis|gstatic)\.com)\//;
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(SHELL)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const r = e.request;
  if (r.method !== 'GET') return;
  const u = new URL(r.url);
  const same = u.origin === location.origin;
  // The PDF Viewer's website (/viewer/) shares this domain but isn't part of this app.
  if (same && u.pathname.startsWith(new URL('./viewer/', self.registration.scope).pathname)) return;
  if (r.mode === 'navigate' || (same && /\/([a-z]+\.html)?$/.test(u.pathname))) {
    // pages: network first so updates show at once; the saved copy is used offline
    const key = /contact\.html$/.test(u.pathname) ? './contact.html' : './index.html';
    e.respondWith(fetch(r).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(key, c)); } return res; })
      .catch(() => caches.match(key).then(hit => hit || caches.match('./index.html'))));
    return;
  }
  if (same || LIBS.test(r.url)) {
    e.respondWith(caches.match(r).then(hit => hit || fetch(r).then(res => {
      if (res.ok || res.type === 'opaque') { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); }
      return res;
    })));
  }
});
