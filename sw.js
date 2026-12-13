// Service worker de la app de Tesorería.
// Siempre intenta traer la versión más nueva de internet; si no hay señal, usa la última copia guardada.
// No toca los datos de la app ni las llamadas a Google, salvo guardar las librerías de Firebase.
const CACHE = 'tesoreria-v2';
const SDK = 'tesoreria-sdk-v1'; // librerías de Firebase (no cambian por versión)
const BASICOS = ['./', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(CACHE).then(c => c.addAll(BASICOS)).catch(() => {}));
  self.skipWaiting();
});

self.addEventListener('activate', e => {
  e.waitUntil(
    caches.keys()
      .then(ks => Promise.all(ks.filter(k => k !== CACHE && k !== SDK).map(k => caches.delete(k))))
      .then(() => self.clients.claim())
  );
});

self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method === 'GET' && req.url.startsWith('https://www.gstatic.com/firebasejs/')) {
    // Librerías de Firebase: se guardan la primera vez para que la app abra sin internet.
    e.respondWith(caches.open(SDK).then(c => c.match(req).then(r => r || fetch(req).then(res => {
      if (res.ok || res.type === 'opaque') c.put(req, res.clone());
      return res;
    }))));
    return;
  }
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith(
    fetch(req)
      .then(res => {
        if (res.ok) { const copia = res.clone(); caches.open(CACHE).then(c => c.put(req, copia)); }
        return res;
      })
      .catch(() => caches.match(req, { ignoreSearch: true })
        .then(r => r || (req.mode === 'navigate' ? caches.match('./') : undefined))
        .then(r => r || Response.error()))
  );
});
