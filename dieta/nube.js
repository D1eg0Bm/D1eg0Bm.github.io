// Familia en tiempo real: cada uno desde su móvil, y lo que cambia uno lo ven todos al momento.
// Usa Firebase (Firestore y acceso anónimo, sin cuentas ni contraseñas). Se entra con un código de familia.
// Sin configuración (nube-config.js en null), no hace nada y la app funciona sola en cada móvil.
//
// En Firestore:
//   familias/{fid}                  miembros (uid de cada móvil), quien (uid → persona), codigo
//   familias/{fid}/personas/{id}    perfil, gustos, notas y horario de cada uno
//   familias/{fid}/semanas/{lunes}  la semana, con los días en d0…d6 para poder cambiar un solo plato
//   familias/{fid}/casa/{despensa|compras|ajustes}   despensa y lista van por claves sueltas, no en listas
//   invitaciones/{codigo}           fid: con el código se entra en la familia
import CONFIG from './nube-config.js';
import { claveExtra } from './motor.js';

const LOCAL = 'mydiet.familia', BASE = 'mydiet.base';
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const BORRA = Symbol('borra');
const lee = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const guardaLocal = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const esObj = x => x !== null && typeof x === 'object' && !Array.isArray(x);
// Firestore no guarda el orden de los campos: se compara con las claves ordenadas
export const canon = x => JSON.stringify(x, (k, v) => esObj(v) ? Object.fromEntries(Object.keys(v).sort().map(c => [c, v[c]])) : v);
const igual = (a, b) => a === b || canon(a) === canon(b);
const espera = ms => new Promise(ok => setTimeout(ok, ms));
// Sin respuesta en un rato, error: así un botón no se queda en «Entrando…» para siempre
const tope = (p, ms = 20000) => Promise.race([p, espera(ms).then(() => { throw Object.assign(new Error('Sin respuesta'), { code: 'sin-respuesta' }); })]);
// El código, aunque lleven espacios o se pegue el mensaje entero de «Enviar el código»
export const leeCodigo = txt => {
  const c = String(txt || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (/^[A-Z2-9]{6}$/.test(c)) return c;
  return String(txt || '').split(/[^\p{L}\d]+/u).filter(x => /^[A-HJ-NP-Z2-9]{6}$/.test(x)).pop() || '';
};

const porClave = xs => Object.fromEntries(xs.map(x => [claveExtra(x), x]));
// Lo que guardaban las versiones de antes: listas enteras en vez de cosas sueltas
export const deAntes = r => ({ 'casa/despensa': !!r['casa/despensa'] && !r['casa/despensa'].lotes, 'casa/compras': !!r['casa/compras'] && !r['casa/compras'].cosas });
// El estado de la app repartido en documentos, y al revés
export function docsDe(e) {
  const d = {};
  for (const p of e.personas) d['personas/' + p.id] = p;
  for (const [l, s] of Object.entries(e.semanas)) { const { dias, ...resto } = s; d['semanas/' + l] = { ...resto, ...Object.fromEntries(dias.map((x, i) => ['d' + i, x])) }; }
  // Cada cosa por su clave, no en una lista: si dos añaden algo a la vez, entran las dos
  d['casa/despensa'] = { lotes: Object.fromEntries(e.stock.map(({ u, ...l }) => [u, l])), cosas: porClave(e.otros || []) };
  d['casa/compras'] = { cosas: porClave(e.extra) };
  d['casa/ajustes'] = { ultima: e.ultima, orden: e.personas.map(p => p.id), ...(e.pausas?.length ? { pausas: e.pausas } : {}) };
  return JSON.parse(JSON.stringify(d));
}
export function estadoDe(r) {
  const orden = r['casa/ajustes']?.orden || [], pos = id => { const i = orden.indexOf(id); return i < 0 ? 999 : i; };
  const personas = Object.entries(r).filter(([k]) => k.startsWith('personas/')).map(([, v]) => v).sort((a, b) => pos(a.id) - pos(b.id));
  const semanas = {};
  for (const [k, v] of Object.entries(r)) if (k.startsWith('semanas/')) { const { d0, d1, d2, d3, d4, d5, d6, ...resto } = v; semanas[k.slice(8)] = { ...resto, dias: [d0, d1, d2, d3, d4, d5, d6] }; }
  const d = r['casa/despensa'] || {}, c = r['casa/compras'] || {};
  return { v: 2, personas, semanas, stock: d.lotes ? Object.entries(d.lotes).map(([u, l]) => ({ ...l, u })) : d.stock || [], otros: d.lotes ? Object.values(d.cosas || {}) : d.otros || [], extra: c.cosas ? Object.values(c.cosas) : c.extra || [], ultima: r['casa/ajustes']?.ultima ?? null, ...(r['casa/ajustes']?.pausas ? { pausas: r['casa/ajustes'].pausas } : {}) };
}
// Lo que cambia de un documento a otro, campo a campo: así dos personas pueden tocar platos distintos a la vez
export function cambios(a, b, pre = [], out = []) {
  for (const k of Object.keys(b)) {
    const x = a?.[k], y = b[k];
    if (igual(x, y)) continue;
    if (esObj(x) && esObj(y)) cambios(x, y, [...pre, k], out); else out.push([[...pre, k], y]);
  }
  for (const k of Object.keys(a || {})) if (!(k in b)) out.push([[...pre, k], BORRA]);
  return out;
}
const nuevoCodigo = () => { const a = new Uint8Array(6); crypto.getRandomValues(a); return [...a].map(x => ABC[x & 31]).join(''); };

// api: lo que la app presta a la nube (estado, pintar, paneles, quién soy…)
export function creaNube(api) {
  if (!CONFIG) return null;
  const { emulador, ...opciones } = CONFIG;
  let fb = null, db = null, uid = null, conectando = null;
  let fam = lee(LOCAL), base = lee(BASE) || {}, fiable = !!base['casa/despensa']?.lotes, // lo de versiones de antes no sirve para comparar
    remoto = {}, meta = null, quitar = [], porSubir = false;
  let listo = false, pendiente = false, esperando = null, previo = null, t = 0;
  const vistos = new Set(), servidos = new Set(); // servidos: lo que ya ha confirmado el servidor, no solo la copia de este móvil
  let tareaDia = null, tDia = 0, vencido = false;

  function conecta() {
    return conectando ||= (async () => {
      fb = await import('./vendor/firebase.js').catch(() => import('./vendor/firebase.js?otra')); // Safari no reintenta un módulo que falló
      const app = fb.initializeApp(opciones);
      const auth = fb.initializeAuth(app, { persistence: [fb.indexedDBLocalPersistence, fb.browserLocalPersistence] });
      if (emulador) fb.connectAuthEmulator(auth, emulador.auth, { disableWarnings: true });
      // Sondeo largo: en Safari y en algunas redes la conexión continua se queda parada
      db = fb.initializeFirestore(app, { experimentalForceLongPolling: true, localCache: fb.persistentLocalCache({ tabManager: fb.persistentMultipleTabManager() }) });
      if (emulador) { const [h, p] = emulador.firestore.split(':'); fb.connectFirestoreEmulator(db, h, +p); }
      await auth.authStateReady();
      uid = auth.currentUser?.uid || (await fb.signInAnonymously(auth)).user.uid;
    })().catch(err => { conectando = null; throw err; });
  }
  const famRef = () => fb.doc(db, 'familias', fam.fid);
  const ref = p => fb.doc(db, 'familias', fam.fid, ...p.split('/'));

  // Envía solo lo que ha cambiado desde lo último que se sabe de la familia
  function sube(e) {
    if (!fam) return;
    if (!db) { porSubir = true; return; }
    if (!fiable) return; // aún no se sabe qué hay en la familia: manda lo que llegue de allí
    const nuevo = docsDe(e), ops = [];
    for (const [p, d] of Object.entries(nuevo)) {
      if (!base[p]) { ops.push(b => b.set(ref(p), d)); continue; }
      const c = cambios(base[p], d); if (!c.length) continue;
      const [[k0, v0], ...resto] = c.map(([k, v]) => [new fb.FieldPath(...k), v === BORRA ? fb.deleteField() : v]);
      ops.push(b => b.update(ref(p), k0, v0, ...resto.flat()));
    }
    for (const p in base) if (!nuevo[p]) ops.push(b => b.delete(ref(p)));
    base = nuevo; guardaLocal(BASE, base);
    if (!ops.length) return;
    const manda = xs => { const b = fb.writeBatch(db); xs.forEach(f => f(b)); return b.commit(); };
    // Si otro móvil acaba de borrar algo de lo que cambia (una semana vieja, una persona), lo demás se guarda igual
    return manda(ops).catch(err => err?.code === 'not-found' && ops.length > 1 ? Promise.all(ops.map(f => manda([f]).catch(x => { if (x?.code !== 'not-found') throw x; }))) : err?.code === 'not-found' ? null : Promise.reject(err)).catch(falla);
  }
  function falla(err) {
    console.error(err);
    if (esperando) return; // aún está entrando: lo cuenta la pantalla del código
    if (err?.code === 'permission-denied' && fam) return fuera();
    api.aviso('No se ha podido guardar en la familia. Vuelve a intentarlo.');
  }
  // Ya no se puede leer la familia (han sacado a este móvil): se sigue con lo que hay aquí
  function fuera() {
    quitar.forEach(f => f()); quitar = []; fam = null; guardaLocal(LOCAL, null); guardaLocal(BASE, null); base = {};
    api.aviso('Este móvil ya no está en la familia. Sigues con lo que había aquí.', '', null, 9000); api.pinta();
  }

  function escucha() {
    quitar.forEach(f => f()); quitar = []; listo = false; vistos.clear(); servidos.clear(); remoto = {};
    const fr = famRef();
    const marca = (k, s, cambia) => {
      const antes = vistos.size + servidos.size; vistos.add(k); if (s.metadata.fromCache) servidos.delete(k); else servidos.add(k);
      if (vistos.size === 4 && (cambia || antes !== vistos.size + servidos.size)) { listo = true; programa(); }
    };
    const todo = { includeMetadataChanges: true }; // para saber cuándo lo confirma el servidor
    quitar.push(fb.onSnapshot(fr, todo, s => { const antes = [...ligadas()].join(); meta = s.data() || null; if (panelEleccion && antes !== [...ligadas()].join()) pQuienEres(); marca('familia', s, true); }, falla));
    for (const c of ['personas', 'semanas', 'casa']) quitar.push(fb.onSnapshot(fb.collection(fr, c), todo, s => {
      const cs = s.docChanges();
      for (const ch of cs) { const p = c + '/' + ch.doc.id; if (ch.type === 'removed') delete remoto[p]; else remoto[p] = ch.doc.data(); }
      marca(c, s, cs.length > 0);
    }, falla));
  }
  const programa = () => { clearTimeout(t); t = setTimeout(() => { t = 0; aplica(); }, 40); };
  // Lo que llega de la familia entra en la app; si hay un panel abierto, espera a que se cierre
  function aplica() {
    if (!listo) return;
    if (esperando) { if (servidos.size === 4) { const f = esperando; esperando = null; f(); } return; }
    if (api.ocupado()) { pendiente = true; return; }
    pendiente = false;
    const r = estadoDe(remoto), fresco = servidos.size === 4, viejo = deAntes(remoto); if (!r.personas.length) return;
    const pasar = viejo['casa/despensa'] || viejo['casa/compras'];
    if (pasar && !fresco) return; // la despensa y la lista de versiones de antes se pasan con lo último, no con una copia
    const mia = api.perdido() ? null : JSON.parse(JSON.stringify(api.yo() || null));
    if (!api.pon(r)) return;
    base = docsDe(api.estado());
    if (pasar) for (const p in viejo) if (viejo[p]) base[p] = Object.fromEntries(Object.entries(base[p]).filter(([, v]) => Object.keys(v).length).map(([k]) => [k, {}]));
    fiable = true; guardaLocal(BASE, base);
    if (api.compon() || pasar) sube(api.estado()); // dos cambios a la vez: las cantidades se vuelven a calcular
    if (tareaDia && (fresco || vencido)) haceDia(fresco);
    // Si desde otro móvil han quitado a quien usa este, se pregunta: no pasa a ser otra persona sin más
    if (fresco && api.perdido() && !panelEleccion) { previo = mia || previo || guardado(); guardado(previo); pQuienEres(previo?.nombre ? `${previo.nombre} ya no está en la familia` : 'Quien usaba este móvil ya no está en la familia'); }
  }
  // Lo que se hace solo al cambiar de día (descontar lo comido) espera a tener lo último de la familia: con datos de ayer, pisaría lo que hayan tocado los demás.
  // Si no hay conexión, se hace solo en este móvil y se repite al volver
  function haceDia(fresco) { clearTimeout(tDia); const f = tareaDia; if (fresco) { tareaDia = null; vencido = false; } f(fresco); }
  function alDia(f) {
    tareaDia = f; vencido = false; clearTimeout(tDia);
    if (listo && servidos.size === 4 && !pendiente && !t) return haceDia(true);
    tDia = setTimeout(() => { if (tareaDia && !api.ocupado()) { vencido = true; haceDia(false); } }, 6000);
  }
  // Al volver a la app después de un rato, se pregunta otra vez al servidor
  function despierta() { if (db && fam && fiable && !esperando) escucha(); }

  async function inicia() {
    if (!fam) return;
    try { await conecta(); } catch { return; } // sin conexión: se sigue con lo de este móvil
    if (porSubir) { porSubir = false; sube(api.estado()); }
    escucha();
  }
  async function crear() {
    await tope(conecta());
    const fr = fb.doc(fb.collection(db, 'familias'));
    await tope(fb.setDoc(fr, { miembros: [uid], quien: { [uid]: api.yo().id }, creada: fb.serverTimestamp() }));
    let codigo = '';
    for (let i = 0; !codigo; i++) { const c = nuevoCodigo(); try { await tope(fb.setDoc(fb.doc(db, 'invitaciones', c), { fid: fr.id })); codigo = c; } catch (err) { if (i >= 4) throw err; } }
    await tope(fb.updateDoc(fr, { codigo }));
    fam = { fid: fr.id, codigo }; guardaLocal(LOCAL, fam); base = {}; fiable = true;
    const subido = sube(api.estado()); escucha();
    await Promise.race([subido, espera(20000)]); // el código se enseña cuando la familia ya tiene sus datos
  }
  async function unirse(codigo) {
    await tope(conecta());
    const inv = await tope(fb.getDoc(fb.doc(db, 'invitaciones', codigo)));
    if (!inv.exists()) return 'no';
    const fid = inv.data().fid;
    await tope(fb.updateDoc(fb.doc(db, 'familias', fid), { miembros: fb.arrayUnion(uid), entra: codigo }));
    const e = api.estado(); previo = e.personas.length ? JSON.parse(JSON.stringify(api.yo())) : null;
    fam = { fid, codigo }; guardaLocal(LOCAL, fam); base = {}; fiable = false;
    const llega = await Promise.race([new Promise(ok => { esperando = () => ok(true); escucha(); }), espera(25000)]);
    esperando = null;
    const r = estadoDe(remoto);
    // Si no ha llegado todo, este móvil no se queda a medias: sigue como estaba y se puede volver a probar
    if (!llega || !r.personas.length || !api.pon(r, true)) { clearTimeout(t); t = 0; quitar.forEach(f => f()); quitar = []; listo = false; fam = null; guardaLocal(LOCAL, null); guardaLocal(BASE, null); return llega ? 'vacia' : 'tarda'; }
    api.ponYo(''); guardado(previo); // hasta que elija quién es, no es nadie: aunque se cierre la app, al volver se pregunta
    base = docsDe(api.estado()); fiable = true; guardaLocal(BASE, base);
    return 'ok';
  }
  function soy(pid) { guardado(null); if (db && fam && uid) fb.updateDoc(famRef(), new fb.FieldPath('quien', uid), pid).catch(falla); }
  async function salir() {
    if (!fam) return;
    try { if (db) await Promise.race([fb.updateDoc(famRef(), new fb.FieldPath('miembros'), fb.arrayRemove(uid), new fb.FieldPath('quien', uid), fb.deleteField()), espera(4000)]); } catch {}
    quitar.forEach(f => f()); quitar = [];
    try { if (db) { await fb.terminate(db); await fb.clearIndexedDbPersistence(db); } } catch {}
    db = null; conectando = null; meta = null; // la conexión está cerrada: al volver a entrar se abre otra
    fam = null; guardaLocal(LOCAL, null); guardaLocal(BASE, null); base = {};
  }

  // ——— Pantallas
  const { abre, cierra, aviso, esc, ico } = api;
  const fila = () => `<button type="button" class="fila suelta familia" data-n="panel"><span class="redondo">${ico('enviar')}</span><span><b>${fam ? 'Conectado con tu familia' : 'Usar MyDiet en familia'}</b><small>${fam ? navigator.onLine ? 'Lo que cambia uno lo ven todos al momento' : 'Sin conexión. Se enviará al volver' : 'Cada uno desde su móvil, y lo que cambia uno lo ven todos al momento'}</small></span>${ico('sigue')}</button>`;
  const entrada = () => `<section class="entrada"><h2>¿En casa ya usáis MyDiet?</h2><p class="suave">Entra con el código que te pase alguien de tu familia.</p><button type="button" class="b sec" data-n="unirme">Tengo un código</button></section>`;
  const comoEntrar = c => `Entra en nuestra familia de MyDiet con este enlace. En el iPhone, ábrelo con Safari.\nhttps://d1eg0bm.github.io/dieta/#familia=${c}\nSi te pide un código, es ${c}.`;
  function panel() {
    if (fam) return abre('Tu familia', `<p>Código para entrar</p><p class="codigo" aria-label="${fam.codigo.split('').join(' ')}">${esc(fam.codigo)}</p><p class="suave">Envíaselo a quien quiera entrar. Le llega un enlace con el código ya puesto y los pasos para tener MyDiet en su móvil.</p><div class="botones" style="margin-top:16px"><button type="button" class="b" data-n="invitar">Enviar el código</button></div><div class="botones" style="margin-top:8px"><button type="button" class="b tx peligro" data-n="salir">Sacar este móvil de la familia</button></div>`);
    abre('Usar MyDiet en familia', `<p>Cada uno tiene su perfil, sus gustos y sus desayunos y meriendas. Comida, cena, lista de la compra y despensa son de todos. Lo que cambia uno lo ven los demás al momento, cada uno en su móvil.</p><p class="suave">Tu familia podrá ver tus datos (edad, altura, peso, objetivo y gustos): hacen falta en todos los móviles para calcular la ración de cada uno.</p>`, `<button type="button" class="b sec" data-n="unirme">Tengo un código</button><button type="button" class="b" data-n="crear">Dar un código</button>`);
  }
  // El enlace de la invitación lleva el código. En el iPhone, lo que se hace en Safari no pasa a la app de la pantalla de inicio:
  // allí primero se añade, y el icono guarda la dirección con el código (arranque.js) para entrar sin escribirlo
  function invitado() {
    const c = /^#familia=([A-HJ-NP-Z2-9]{6})$/i.exec(location.hash)?.[1].toUpperCase(); if (!c) return false;
    const iphone = 'standalone' in navigator && navigator.maxTouchPoints > 0;
    if (iphone && !navigator.standalone) { pAnadir(c); return true; }
    if (!iphone) history.replaceState(null, '', location.pathname);
    if (fam) { if (!iphone) aviso(fam.codigo === c ? 'Este móvil ya está en esa familia' : 'Este móvil ya está en otra familia. Sácalo de ella en Perfil y abre otra vez el enlace.'); return !iphone; }
    if (iphone && api.estado().personas.length) return false; // el icono lleva siempre el código: solo cuenta mientras la app esté vacía
    pUnirse(c); return true;
  }
  function pAnadir(c) {
    const paso = (n, t) => `<li style="grid-template-columns:26px 1fr"><b>${n}</b><span>${t}</span></li>`;
    abre('Entra en tu familia', `<p>Primero, ten MyDiet en tu iPhone como una app más:</p><ol class="puntos" style="margin-top:10px">${paso(1, 'En Safari, toca el botón de compartir. Si no lo ves, toca antes los tres puntos.')}${paso(2, 'Elige «Añadir a pantalla de inicio» y luego «Añadir».')}${paso(3, 'Abre MyDiet desde el icono nuevo y toca «Entrar».')}</ol><p class="suave" style="margin-top:18px">Si te pide el código, es este:</p><p class="codigo" aria-label="${c.split('').join(' ')}">${c}</p><p class="suave">Si ya tienes el icono, ábrelo, toca «Tengo un código» y escríbelo.</p>`, `<button type="button" class="b sec" data-n="aqui" data-c="${c}">Entrar sin icono</button><button type="button" class="b" data-n="copiar" data-c="${c}">Copiar código</button>`);
  }
  function pUnirse(c = '') {
    const hay = api.estado().personas.length > 0;
    abre('Entrar con un código', `<form id="funirse" novalidate style="display:grid;gap:16px"><div class="campo"><label for="fcod">Código de tu familia</label><input id="fcod" name="c" class="cod" autocomplete="off" autocapitalize="characters" autocorrect="off" spellcheck="false" maxlength="400" enterkeyhint="go" value="${c}"></div><p class="error" id="ferr" role="alert"></p>${hay ? '<p class="nota-b">Lo que hay en este móvil se cambia por lo de tu familia. Podrás llevarte tus datos y tus gustos.</p>' : ''}</form>`, '<button type="submit" form="funirse" class="b">Entrar</button>');
  }
  let motivo = '';
  // Sus datos se guardan hasta que elija, aunque cierre la app antes
  const PREVIO = 'mydiet.previo', guardado = x => { try { if (x === undefined) return JSON.parse(localStorage.getItem(PREVIO)); if (x) localStorage.setItem(PREVIO, JSON.stringify(x)); else localStorage.removeItem(PREVIO); } catch {} return null; };
  function pQuienEres(t = motivo) {
    motivo = t;
    const ya = ligadas(), gente = [...api.estado().personas].sort((a, b) => ya.has(a.id) - ya.has(b.id)); // quien ya entró (en Safari, u otro móvil) puede volver a elegirse
    abre('¿Quién eres?', `${motivo ? `<p>${esc(motivo)}: se ha quitado desde otro móvil. Elige quién usa este.</p>` : ''}<p class="suave">Así cada uno ve su ración y sus desayunos.</p><ul class="filas" style="margin-top:12px">${gente.map(p => `<li><button type="button" class="fila" data-n="soy" data-q="${p.id}">${api.cara(p)}<span><b>${esc(p.nombre || 'Sin nombre')}</b>${ya.has(p.id) ? '<small>Ya ha entrado desde otro sitio</small>' : ''}</span>${ico('sigue')}</button></li>`).join('')}
      ${previo ? `<li><button type="button" class="fila" data-n="traer"><span class="redondo">${ico('mas')}</span><span><b>${motivo ? 'Volver a entrar' : 'Soy nuevo en la familia'}</b><small>Con mis datos y mis gustos de este móvil</small></span>${ico('sigue')}</button></li>` : ''}
      <li><button type="button" class="fila" data-n="nuevo"><span class="redondo">${ico('mas')}</span><span><b>${previo && !motivo ? 'Empezar de cero' : motivo ? 'Soy otra persona' : 'Soy nuevo en la familia'}</b><small>Pondrás tus datos y tus gustos</small></span>${ico('sigue')}</button></li></ul>`);
    panelEleccion = true;
  }
  let panelEleccion = false;
  const ligadas = () => new Set(Object.entries(meta?.quien || {}).filter(([u]) => u !== uid).map(([, p]) => p));
  async function invitar() {
    const texto = comoEntrar(fam.codigo);
    if (navigator.share && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ title: 'MyDiet en familia', text: texto }); return; } catch (e) { if (e.name === 'AbortError') return; } }
    try { await navigator.clipboard.writeText(texto); aviso('Copiado. Pégalo en un mensaje'); } catch { prompt('Copia este texto:', texto); }
  }
  const ocupa = async (b, txt, fn) => { const t0 = b.textContent; b.disabled = true; b.textContent = txt; try { return await fn(); } finally { b.disabled = false; b.textContent = t0; } };
  const sinRed = err => aviso(navigator.onLine ? `No se ha podido crear el código. Prueba otra vez. (${err?.code || err?.name || 'error'})` : 'No hay conexión. Prueba otra vez cuando tengas internet.');

  const acciones = {
    panel, unirme: () => pUnirse(), invitar, aqui: d => pUnirse(d.c),
    copiar: async d => { try { await navigator.clipboard.writeText(d.c); aviso('Código copiado'); } catch { prompt('Copia el código:', d.c); } },
    crear: async (d, b) => {
      if (!api.yo().nombre) return abre('Tu nombre', `<form id="fnomfam" novalidate style="display:grid;gap:16px"><p class="suave">Así sabrá tu familia de quién es cada ración.</p><div class="campo"><label for="fnf">Tu nombre</label><input id="fnf" name="n" autocomplete="given-name" autocapitalize="words" maxlength="24"></div><p class="error" id="ferr" role="alert"></p></form>`, '<button type="submit" form="fnomfam" class="b">Seguir</button>');
      try { await ocupa(b, 'Creando…', crear); panel(); api.pinta(); } catch (err) { console.error(err); sinRed(err); }
    },
    salir: () => {
      abre('Sacar este móvil', '<p>Este móvil deja de compartir con la familia y sigue con lo que tiene ahora. Los demás siguen igual.</p>', '<button type="button" class="b sec" data-n="panel">Cancelar</button><button type="button" class="b" data-n="salirsi" style="background:var(--mal);color:var(--fondo)">Sacarlo</button>');
    },
    salirsi: async (d, b) => { await ocupa(b, 'Saliendo…', salir); cierra(); api.pinta(); aviso('Este móvil ya no comparte con la familia'); },
    soy: d => { api.ponYo(d.q); soy(d.q); panelEleccion = false; motivo = ''; guardado(null); cierra(); api.listo(); aviso(`Hola, ${api.estado().personas.find(p => p.id === d.q)?.nombre || ''}`); },
    traer: () => {
      if (!previo.nombre) return abre('Tu nombre', `<form id="fnomtraer" novalidate style="display:grid;gap:16px"><p class="suave">Así sabrá tu familia de quién es cada ración.</p><div class="campo"><label for="fnf">Tu nombre</label><input id="fnf" name="n" autocomplete="given-name" autocapitalize="words" maxlength="24"></div><p class="error" id="ferr" role="alert"></p></form>`, '<button type="submit" form="fnomtraer" class="b">Entrar</button>');
      const p = previo; previo = null; panelEleccion = false; motivo = ''; guardado(null); cierra(); api.traer(p);
    },
    nuevo: () => { previo = null; panelEleccion = false; motivo = ''; guardado(null); cierra(); api.alta(); }
  };
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-n]'); if (b && acciones[b.dataset.n]) acciones[b.dataset.n](b.dataset, b); });
  document.addEventListener('submit', async ev => {
    const f = ev.target, err = m => { const p = f.querySelector('#ferr'); if (p) p.textContent = m; };
    if (f.id === 'fnomfam') {
      const n = String(new FormData(f).get('n') || '').replace(/\s+/g, ' ').trim().slice(0, 24); if (!n) return err('Escribe tu nombre.');
      api.ponNombre(n); const b = document.querySelector('#panel [type=submit]');
      try { await ocupa(b, 'Creando…', crear); panel(); api.pinta(); } catch (e) { console.error(e); sinRed(e); }
    }
    if (f.id === 'fnomtraer') {
      const n = String(new FormData(f).get('n') || '').replace(/\s+/g, ' ').trim().slice(0, 24); if (!n) return err('Escribe tu nombre.');
      previo.nombre = n; acciones.traer();
    }
    if (f.id === 'funirse') {
      const c = leeCodigo(new FormData(f).get('c'));
      if (!c) return err('El código tiene 6 letras y números, por ejemplo K7RM2Q.');
      const b = document.querySelector('#panel [type=submit]'); let r;
      try { r = await ocupa(b, 'Entrando…', () => unirse(c)); } catch (e) { console.error(e); return err(navigator.onLine ? `No se ha podido entrar. Prueba otra vez. (${e?.code || e?.name || 'error'})` : 'No hay conexión. Prueba otra vez cuando tengas internet.'); }
      if (r === 'no') return err('Ese código no existe. Revisa que esté bien escrito.');
      if (r === 'vacia') return err('Esa familia aún no tiene datos. Prueba otra vez en un momento.');
      if (r === 'tarda') return err('Los datos de tu familia tardan en llegar. Comprueba la conexión y prueba otra vez.');
      pQuienEres('');
    }
  });
  addEventListener('online', () => api.pinta()); addEventListener('offline', () => api.pinta());

  return {
    activa: () => !!fam, invitado, pregunta: () => { previo = guardado(); pQuienEres(''); }, ligadas, fila, entrada, sube, soy, salir, inicia, alDia, despierta,
    eligiendo: () => panelEleccion,
    // «¿Quién eres?» no se puede saltar: sin elegir, este móvil no sabe de quién es cada ración
    alCerrar() { if (panelEleccion) { panelEleccion = false; return pQuienEres(); } if (pendiente) programa(); }
  };
}
