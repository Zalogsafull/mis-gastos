// Mis gastos: guarda la app en el teléfono para que abra sin internet.
// La página se busca primero en la red (así toma las actualizaciones); si no hay conexión o tarda más de 2 segundos, sale de la copia guardada.
// Las librerías y fuentes de afuera salen de la copia guardada, y la primera vez se bajan.
const CACHE = 'mis-gastos-v116';
const PROPIOS = ['./', 'index.html', 'manifest.webmanifest', 'icon-192.png', 'icon-512.png', 'icon-maskable-512.png', 'apple-touch-icon.png', 'chart.umd.min.js'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(PROPIOS)).then(() => self.skipWaiting())); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin === location.origin){
    // Si la red tarda más de 2 segundos (conexión floja), abre con la copia guardada y la red la actualiza por detrás
    const red = fetch(req).then(r => { if (r && r.ok){ const c = r.clone(); caches.open(CACHE).then(k => k.put(req, c)); } return r; });
    const guardada = () => caches.match(req).then(r => r || caches.match('index.html'));
    e.waitUntil(red.catch(() => {}));
    e.respondWith(new Promise(resolve => {
      let listo = false; const dar = r => { if (!listo && r){ listo = true; resolve(r); } };
      const t = setTimeout(() => guardada().then(r => r ? dar(r) : red.then(dar, () => {})), 2000);
      red.then(r => { clearTimeout(t); dar(r); }, () => { clearTimeout(t); guardada().then(r => dar(r || Response.error())); });
    }));
    return;
  }
  if (/cdnjs\.cloudflare\.com|fonts\.googleapis\.com|fonts\.gstatic\.com/.test(url.host)){
    e.respondWith(caches.match(req).then(r => r || fetch(req).then(res => { const c = res.clone(); caches.open(CACHE).then(k => k.put(req, c)); return res; })));
  }
});
