const C = 'cc-apresentacao-v3';
const A = ['./', 'index.html', 'estilo.css', 'app.js', 'motor.js', 'central.js', 'cenario_demo.js', 'qrcode.js', 'jsQR.js', 'manifest.json', 'icone180.png', 'icone512.png'];
self.addEventListener('install', e => {
  e.waitUntil(caches.open(C).then(c => c.addAll(A)));
  self.skipWaiting();
});
self.addEventListener('activate', e => e.waitUntil(self.clients.claim()));
self.addEventListener('fetch', e => {
  e.respondWith(caches.match(e.request, { ignoreSearch: true }).then(r => r || fetch(e.request)));
});
