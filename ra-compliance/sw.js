const CACHE = 'rac-v5';
const FILES = ['./', 'index.html', 'hdr.png', 'lib/docx-9.7.1.iife.js', 'lib/ra-build.js', 'lib/jspdf-2.5.1.umd.min.js', 'lib/jspdf.plugin.autotable-3.8.4.min.js', 'lib/ra-pdf.js', 'data/ra-rev15.json', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => {
  e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('rac-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', e => {
  if (e.request.method !== 'GET') return;
  e.respondWith(
    fetch(e.request).then(r => { const copy = r.clone(); caches.open(CACHE).then(c => c.put(e.request, copy)); return r; })
      .catch(() => caches.match(e.request))
  );
});
