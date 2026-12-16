const CACHE = 'lp-v1';
const FILES = ['./', 'index.html', 'app.js', 'hdr.png', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-180.png',
  'lib/jszip.min.js', 'lib/jspdf-2.5.1.umd.min.js', 'lib/jspdf.plugin.autotable-3.8.4.min.js', 'lib/pdf.min.js', 'lib/pdf.worker.min.js',
  'lib/tess/tesseract.min.js', 'lib/tess/worker.min.js', 'lib/lp-calc.js', 'lib/lp-cert.js', 'lib/lp-docx.js', 'lib/lp-pdf.js', 'lib/lp-presets.js',
  'lib/fonts/LiberationSans-Regular.ttf', 'lib/fonts/LiberationSans-Bold.ttf', 'data/template.docx',
  'img/attach.png', 'img/wh-logo.jpg', 'img/d-blocks.png', 'img/d-block-winch.png', 'img/d-winch.png', 'img/d-material.png', 'img/d-fin-tc.jpg'];
// the OCR engine (lib/tess/*.wasm.js, eng.traineddata.gz) is cached on first use by the fetch handler below
self.addEventListener('install', (e) => { e.waitUntil(caches.open(CACHE).then((c) => c.addAll(FILES)).then(() => self.skipWaiting())); });
self.addEventListener('activate', (e) => {
  e.waitUntil(caches.keys().then((ks) => Promise.all(ks.filter((k) => k.startsWith('lp-') && k !== CACHE).map((k) => caches.delete(k)))).then(() => self.clients.claim()));
});
self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  e.respondWith(fetch(e.request).then((r) => { const copy = r.clone(); caches.open(CACHE).then((c) => c.put(e.request, copy)); return r; }).catch(() => caches.match(e.request)));
});
