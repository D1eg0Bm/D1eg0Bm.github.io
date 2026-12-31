/* MyDiet: con conexión usa siempre lo último; sin conexión, la copia guardada. Solo toca sus propias copias. */
const CACHE = 'puchero-31';
const FOTOS = 'puchero-fotos-5'; // fotos ya vistas: no cambian, así que se sirven de la copia
const FILES = ['./', 'index.html', 'lista.html', 'arranque.js', 'app.js', 'probar.js', 'tienda.js', 'lista.js', 'comun.js', 'dibujo.js', 'motor.js', 'calculo.js', 'cambios.js', 'estacion.js', 'nube.js', 'nube-config.js', 'vendor/firebase.js', 'estilo.css', 'manifest.webmanifest', 'datos/alimentos.js', 'datos/recetas.js', 'datos/ampliacion.js', 'datos/mas-casa.js', 'datos/mas-mundo.js', 'datos/mas-dulce.js', 'datos/mas-aire.js', 'datos/caprichos.js', 'datos/fotos.js', 'datos/catalogo.json', 'datos/tienda.json', 'fuentes/gabarito.woff2', 'iconos/icono.svg', 'iconos/icono-180.png', 'iconos/icono-192.png', 'iconos/icono-512.png'];
self.addEventListener('install', e => e.waitUntil(caches.open(CACHE).then(c => c.addAll(FILES.map(f => new Request(f, { cache: 'reload' })))).then(() => self.skipWaiting())));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith('puchero-') && k !== CACHE && k !== FOTOS).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url), tienda = u.origin === 'https://prod-mercadona.imgix.net';
  if (tienda || (u.origin === location.origin && u.pathname.includes('/fotos/'))) return e.respondWith((async () => {
    const c = await caches.open(FOTOS), ya = await c.match(req.url); if (ya) return ya;
    const res = await fetch(tienda ? new Request(req.url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' }) : req);
    if (res.ok) c.put(req.url, res.clone()).catch(() => {});
    return res;
  })());
  if (u.origin !== location.origin) return;
  e.respondWith((async () => {
    const cache = await caches.open(CACHE);
    const guardada = () => cache.match(req, { ignoreSearch: true });
    const red = fetch(req.url, { cache: 'no-cache' });
    try {
      const res = await Promise.race([red, new Promise((_, no) => setTimeout(() => no(new Error('lento')), 4000))]);
      if (res.ok) cache.put(req, res.clone());
      return res;
    } catch { return (await guardada()) || red.catch(() => Response.error()); } // sin copia, se espera a la red aunque vaya lenta
  })());
});
