/* Puchero: con conexión usa siempre lo último; sin conexión, la copia guardada. Solo toca sus propias copias. */
const CACHE = 'puchero-1';
const FILES = ['./', 'index.html', 'lista.html', 'app.js', 'lista.js', 'comun.js', 'dibujo.js', 'motor.js', 'estilo.css', 'manifest.webmanifest', 'datos/alimentos.js', 'datos/recetas.js', 'datos/catalogo.json', 'fuentes/gabarito.woff2', 'iconos/icono.svg', 'iconos/icono-180.png', 'iconos/icono-192.png', 'iconos/icono-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES)).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('puchero-') && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET' || new URL(req.url).origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardada = () => cache.match(req, { ignoreSearch: true });
    try {
      const res = await Promise.race([fetch(req), new Promise((_, no) => setTimeout(() => no(new Error('lento')), 4000))]);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch { return (await guardada()) || Response.error(); }
  })());
});
