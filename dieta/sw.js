/* MyDiet: abre siempre con la versión guardada, entera, sin esperar a la red. La nueva se baja por detrás, se comprueba
   archivo a archivo y solo entra cuando está completa y la página lo pide (arranque.js). Solo toca sus propias copias. */
// Esta lista la escribe herramientas/version.mjs: hay que lanzarlo después de cambiar cualquier archivo
const ARCHIVOS = {"index.html":"d42085dda09e70b0","lista.html":"c7b5ab8552408d53","arranque.js":"f93ea72addcbf574","tema.js":"723964f71aeae727","app.js":"6f0baeff16530b23","probar.js":"9b476a408a1f42ab","tienda.js":"50d2a37f1b911005","lista.js":"3b625cc518e6a001","comun.js":"a521074c32b924a5","dibujo.js":"4703789d8e15ab9a","motor.js":"e3e3033ed514c76c","nutricion.js":"649b968255134023","contador.js":"957d5adcf6b7fa64","pcontador.js":"3459d488b95bb94f","progreso.js":"94df055cf605b87a","pprogreso.js":"ef1b4d170019ca15","graficas.js":"b9a95ef14801c695","privado.js":"85be0c6b079bfc7a","nutrientes.js":"26edc053b622cb51","calculo.js":"ea95b4b7c5e066d2","cambios.js":"0c8119e240f5365a","estacion.js":"70b35a714b7ba3ff","nube.js":"69f98099a96d12f0","nube-config.js":"887f8b365da005bf","vendor/firebase.js":"232de56d9c731ede","estilo.css":"1a905e529861fab1","manifest.webmanifest":"e8f218ff744ed604","datos/alimentos.js":"2a39726f7b9fb0de","datos/fuera.js":"d0e045a5b9ed24d1","datos/recetas.js":"a7f165d6354d645c","datos/ampliacion.js":"e9b6bf5cac00f475","datos/mas-casa.js":"81e71a999bdc8cc1","datos/mas-mundo.js":"9faba993ae4e14a6","datos/mas-dulce.js":"c7269e304cbb0acb","datos/mas-aire.js":"42e4be8df7e02fa1","datos/caprichos.js":"d9974f0055e7c928","datos/fotos.js":"9a8e4dd90f3c1394","datos/micros.js":"6dbb26eba3637d24","datos/acompana.js":"7801d6157a34920f","datos/catalogo.json":"ddcba302379dfac9","datos/tienda.json":"cb46ac4b38bd709b","fuentes/instrument.woff2":"b9cbb9d1f8cd2a9e","iconos/icono.svg":"0689e8a1ae6f6cf8","iconos/icono-180.png":"bfa863a691b6b99b","iconos/icono-192.png":"2cfbdfeffc9ee755","iconos/icono-512.png":"e709f42ae7b55e75"};
const BASE = new URL('./', self.location).pathname;
const CACHE = 'puchero-v' + Object.values(ARCHIVOS).join('').split('').reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261).toString(36).replace('-', 'n');
const FOTOS = 'puchero-fotos-7'; // fotos ya vistas: se sirven de la copia. Si se cambia alguna sin cambiarle el nombre, hay que subir este número
const huella = async r => [...new Uint8Array(await crypto.subtle.digest('SHA-256', await r.arrayBuffer()))].slice(0, 8).map(b => b.toString(16).padStart(2, '0')).join('');
// Si la red se queda colgada, se deja para la próxima: una bajada a medias no puede bloquear las siguientes
const baja = async (f, cache) => { const c = new AbortController(), t = setTimeout(() => c.abort(), 45000); try { const r = await fetch(f, { cache, signal: c.signal }), b = await r.blob(); return new Response(b, { status: r.status, headers: r.headers }); } finally { clearTimeout(t); } };
const deApp = k => k.startsWith('puchero-') && k !== FOTOS;

// Lo que no ha cambiado se aprovecha de la versión anterior. Si algo no llega bien, no se instala y se vuelve a probar otro día
async function prepara() {
  const cache = await caches.open(CACHE), otras = await Promise.all((await caches.keys()).filter(k => deApp(k) && k !== CACHE).map(k => caches.open(k)));
  const uno = async ([f, h]) => {
    for (const c of [cache, ...otras]) { const r = await c.match(f); if (r && await huella(r.clone()) === h) { if (c !== cache) await cache.put(f, r); return; } }
    for (const modo of ['no-cache', 'reload']) { const r = await baja(f, modo); if (r.ok && await huella(r.clone()) === h) return cache.put(f, r); }
    throw new Error('No coincide ' + f);
  };
  const cola = Object.entries(ARCHIVOS); await Promise.all(Array.from({ length: 6 }, async () => { while (cola.length) await uno(cola.shift()); }));
}
self.addEventListener('install', e => e.waitUntil(prepara()));
self.addEventListener('activate', e => e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => deApp(k) && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())));
self.addEventListener('message', e => { if (e.data === 'ya') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const u = new URL(req.url), tienda = u.origin === 'https://prod-mercadona.imgix.net';
  if (tienda || (u.origin === location.origin && u.pathname.includes('/fotos/'))) return e.respondWith((async () => {
    const c = await caches.open(FOTOS), ya = await c.match(req.url); if (ya) return ya;
    const res = await fetch(tienda ? new Request(req.url, { mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer' }) : req, tienda ? {} : { cache: 'no-cache' });
    if (res.ok) c.put(req.url, res.clone()).catch(() => {});
    return res;
  })());
  if (u.origin !== location.origin || !u.pathname.startsWith(BASE) || req.cache === 'reload') return; // «reload»: la página quiere lo de la red
  const f = u.pathname.slice(BASE.length) || 'index.html';
  if (Object.hasOwn(ARCHIVOS, f)) e.respondWith(caches.open(CACHE).then(c => c.match(f)).then(r => r || fetch(req)));
});
