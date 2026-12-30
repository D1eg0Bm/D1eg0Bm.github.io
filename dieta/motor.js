// Lógica de la app, sin interfaz. Todo lo que decide menús, cantidades, lista y despensa está aquí.
import { ALIMENTOS } from './datos/alimentos.js';
import { RECETAS, POR_ID } from './datos/recetas.js';

export const MOMENTOS = ['D', 'C', 'M', 'N'];
export const NOMBRE_MOMENTO = { D: 'Desayuno', C: 'Comida', M: 'Merienda', N: 'Cena' };
export const DIAS = ['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado', 'Domingo'];
const REPARTO = { D: .23, C: .34, M: .14, N: .29 };
const limita = (x, a, b) => Math.max(a, Math.min(b, x));

// ——— Fechas (siempre en hora local, como texto AAAA-MM-DD)
export const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const fecha = s => { const [a, m, d] = s.split('-').map(Number); return new Date(a, m - 1, d, 12); };
export const sumaDias = (s, n) => { const d = fecha(s); d.setDate(d.getDate() + n); return iso(d); };
export const entre = (a, b) => Math.round((fecha(b) - fecha(a)) / 864e5);
export const lunesDe = s => sumaDias(s, -((fecha(s).getDay() + 6) % 7));

// ——— Objetivos (uso interno: no se enseñan como contador)
export function objetivos(p) {
  const imc = p.peso / (p.altura / 100) ** 2;
  const avisos = [];
  let obj = p.objetivo;
  if (p.edad < 18 && obj === 'perder') { obj = 'mantener'; avisos.push('Con menos de 18 años el menú no recorta comida. Consúltalo con un profesional.'); }
  if (imc < 18.5 && obj === 'perder') { obj = 'mantener'; avisos.push('Tu peso ya es bajo para tu altura, así que el menú no recorta comida.'); }
  const basal = 10 * p.peso + 6.25 * p.altura - 5 * p.edad + (p.sexo === 'h' ? 5 : p.sexo === 'm' ? -161 : -78);
  const entrenos = p.entrenos.filter(Boolean).length;
  const gasto = basal * ({ poca: 1.35, media: 1.5, alta: 1.68 }[p.actividad] + entrenos * .03);
  const kcal = Math.max(gasto * ({ perder: .85, ganar: 1.08, mantener: 1, recomponer: .95 }[obj]), basal * 1.15);
  const pesoRef = Math.min(p.peso, 27 * (p.altura / 100) ** 2);
  const prot = pesoRef * (entrenos >= 2 ? { perder: 1.8, ganar: 1.7, mantener: 1.5, recomponer: 1.8 }[obj] : 1.3);
  return { kcal, prot, avisos, entrenos };
}
export function objetivoHueco(perfil, dia, m) {
  const o = objetivos(perfil);
  const extra = 1 + .1 * ((perfil.entrenos[dia] ? 1 : 0) - o.entrenos / 7); // más hidratos el día que entrenas
  return { kcal: o.kcal * REPARTO[m] * extra, prot: o.prot * { D: .2, C: .35, M: .12, N: .33 }[m] };
}

// ——— Raciones
export const nutre = ing => { const t = [0, 0, 0, 0, 0]; for (const [k, g] of Object.entries(ing)) ALIMENTOS[k].n.forEach((v, j) => t[j] += v * g / 100); return t; };
const redondea = (k, g) => {
  const a = ALIMENTOS[k];
  if (a.ud) { const paso = k === 'aguacate' || k === 'limon' ? .5 : 1; return Math.max(paso, Math.round(g / a.ud / paso) * paso) * a.ud; }
  return g >= 100 ? Math.round(g / 10) * 10 : Math.max(g < 5 ? Math.round(g) : 5, Math.round(g / 5) * 5);
};
// Ingredientes de una receta con las sustituciones aplicadas
export function ingredientes(receta, subs = {}) {
  return receta.ing.map(i => {
    const k2 = subs[i.k];
    if (!k2) return { ...i, de: i.k };
    const a = ALIMENTOS[i.k], b = ALIMENTOS[k2];
    const f = i.r === 'p' ? a.n[1] / Math.max(b.n[1], 3) : i.r === 'c' ? a.n[0] / b.n[0] : 1;
    return { ...i, k: k2, g: i.g * limita(f, .4, 2.5), de: i.k };
  });
}
export function raciones(receta, meta, subs, postre) {
  const ing = ingredientes(receta, subs);
  const ref = ing.reduce((t, i) => t + ALIMENTOS[i.k].n[0] * i.g / 100, 0) + (postre ? ALIMENTOS[postre].n[0] * ALIMENTOS[postre].ud / 100 : 0);
  const todo = limita(meta.kcal / ref, .65, 1.5); // el plato entero crece o mengua contigo
  for (const i of ing) if (!i.r) i.g *= todo;
  const suma = r => ing.filter(i => i.r === r).reduce((t, i) => [t[0] + ALIMENTOS[i.k].n[0] * i.g / 100, t[1] + ALIMENTOS[i.k].n[1] * i.g / 100], [0, 0]);
  const F = suma(''), P = suma('p'), C = suma('c');
  if (postre) { const a = ALIMENTOS[postre]; F[0] += a.n[0] * a.ud / 100; }
  let a = 1, b = 1;
  for (let n = 0; n < 12; n++) {
    if (P[1]) a = limita((meta.prot - F[1] - C[1] * b) / P[1], .8, 1.8);
    if (C[0]) b = limita((meta.kcal - F[0] - P[0] * a) / C[0], .45, 2.3);
  }
  const queda = meta.kcal - F[0] - P[0] * a - C[0] * b; // si el hidrato llega a su tope, cierra la proteína
  if (P[0] && Math.abs(queda) > meta.kcal * .03) a = limita(a + queda / P[0], .55, 1.9);
  const out = {};
  for (const i of ing) out[i.k] = (out[i.k] || 0) + redondea(i.k, i.g * (i.r === 'p' ? a : i.r === 'c' ? b : 1));
  if (postre) out[postre] = (out[postre] || 0) + ALIMENTOS[postre].ud;
  return out;
}

// ——— Productos
export function productoPara(cat, compra, k, faltan) {
  const vetados = compra.nohay[k] || [];
  const lista = cat.porAlimento[k].filter(id => !vetados.includes(id));
  const el = compra.elegidos[k];
  if (el && !vetados.includes(el) && Object.hasOwn(cat.productos, el)) return el;
  if (!lista.length) return null;
  // El mejor manda. Entre los empatados, el envase que menos desperdicia y luego el más barato.
  const mejor = cat.productos[lista[0]];
  const empatados = lista.filter(id => cat.productos[id].nota >= mejor.nota - 1 && cat.productos[id].cg === mejor.cg);
  const coste = id => { const p = cat.productos[id]; return envases(faltan, p.g, k) * p.p; };
  return empatados.sort((x, y) => coste(x) - coste(y))[0];
}
// Si falta menos de un 8 % para no abrir otro envase, se recortan un poco las raciones (salvo piezas enteras)
export const envases = (g, tam, k) => Math.max(1, Math.ceil(g / tam - (k && ALIMENTOS[k].ud ? .01 : .08)));
const perecedero = k => ALIMENTOS[k].vida <= 14;

// ——— Preferencias
const gusto = (e, k) => e.gustos[k] ?? 2;
export function permitida(e, r, subs = {}) { return ingredientes(r, subs).every(i => gusto(e, i.k) > 0) && (e.notas[r.id] ?? 0) > -3; }
// Los platos nuevos no entran solos en el menú hasta que dices que te gustan
export const porProbar = (e, r) => !!r.o && !((e.notas[r.id] ?? 0) > 0);
function preferencia(e, r) {
  let t = 0, n = 0;
  for (const i of r.ing) { const w = i.r ? 2 : i.g >= 50 ? 1 : .3; t += w * [-9, -1.6, 0, 1.6][gusto(e, i.k)]; n += w; }
  return t / n * 3.4 + (e.notas[r.id] ?? 0) * 1.5;
}
const grupos = Object.fromEntries(RECETAS.map(r => {
  const s = new Set(r.ing.filter(i => i.g >= 40).map(i => ALIMENTOS[i.k].g));
  return [r.id, { pescado: s.has('azul') || s.has('blanco') || s.has('conserva') ? 1 : 0, azul: s.has('azul') || r.ing.some(i => i.k === 'sardinillas') ? 1 : 0, legumbre: s.has('legumbre') || r.tag === 'legumbre' ? 1 : 0, roja: s.has('roja') ? 1 : 0, huevo: r.ing.some(i => i.k === 'huevo' && i.r === 'p') ? 1 : 0 }];
}));

function azar(semilla) { let a = semilla >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const semillaDe = s => [...s].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619), 2166136261);

// Coste de una asignación de platos [{r, dia, m, est}]. Menos es mejor.
export function coste(e, cat, asig, ctx) {
  let c = 0;
  const veces = {}, dias = {}, nec = {}, prota = {}, t = { pescado: 0, azul: 0, legumbre: 0, roja: 0, huevo: 0, prep: 0 };
  const delDia = {};
  for (const { r, dia, m, est } of asig) {
    c -= preferencia(e, r);
    for (const i of r.ing) if (i.r === 'p') { const q = dia + i.k; if (delDia[q]) c += 8; delDia[q] = 1; } // no la misma proteína a mediodía y por la noche
    if (est && !r.estilo.includes(est)) c += 40;
    if (!est) {
      if (ctx.modo === 'disfrutar') c -= r.estilo.includes('D') || r.estilo.includes('E') ? 2.2 : 0;
      else c += (dia > 4 && ctx.modo === 'normal' && (r.estilo.includes('D') || r.estilo.includes('E')) ? -1.5 : 0) + (ctx.modo === 'barata' ? .06 : .035) * Math.max(0, r.min - (dia > 4 ? 50 : 25));
    }
    if (ctx.previos?.has(r.id)) c += 1.2;
    veces[r.id] = (veces[r.id] || 0) + 1;
    (dias[r.id] ??= []).push(dia);
    for (const k in t) if (k !== 'prep') t[k] += grupos[r.id][k];
    if (r.prep) t.prep++;
    const rac = ctx.rac[r.id];
    for (const k in rac) nec[k] = (nec[k] || 0) + rac[k];
    for (const i of r.ing) {
      const a = ALIMENTOS[i.k], pasan = dia - ctx.inicio;
      if (i.r === 'p') prota[i.k] = (prota[i.k] || 0) + 1;
      if (a.vida < pasan && !(ctx.stock?.[i.k] >= i.g)) c += a.cong ? (a.pasillo === 2 ? 2.5 : .8) : 14;
    }
  }
  for (const id in veces) {
    const v = veces[id];
    if (v === 2) c += .8; else if (v > 2) c += 10 * (v - 2);
    const d = dias[id].sort((a, b) => a - b);
    for (let i = 1; i < d.length; i++) c += d[i] === d[i - 1] ? 45 : d[i] - d[i - 1] === 1 ? 3 : 0;
  }
  const f = asig.length / 14;
  c += 7 * Math.max(0, 3 * f - t.pescado) + 9 * Math.max(0, 1.6 * f - t.azul) + 4.5 * Math.max(0, 4 * f - t.legumbre);
  c += 6 * Math.max(0, t.roja - 2 * f - .5) + 4 * Math.max(0, t.huevo - 3) + (ctx.quierePrep ? 0 : 3.5 * t.prep) + 8 * Math.max(0, t.prep - 2);
  for (const k in prota) c += 5 * Math.max(0, prota[k] - (k === 'pollo' ? 4 : k === 'atun' ? 2 : 3));
  let euros = 0;
  for (const k in nec) {
    const p = cat.productos[cat.porAlimento[k]?.[0]]; if (!p) continue;
    const falta = nec[k] - (ctx.stock?.[k] || 0);
    if (ctx.stock?.[k] && perecedero(k)) c -= 2.5;
    if (falta <= 0) continue;
    const n = envases(falta, p.g, k), sobra = n * p.g - falta;
    euros += perecedero(k) ? n * p.p : falta / p.g * p.p;
    if (perecedero(k) && sobra / (n * p.g) > .15) c += (sobra / p.g) * p.p * ([1, 2].includes(ALIMENTOS[k].pasillo) ? 2.2 : ALIMENTOS[k].cong ? .6 : 1.3);
  }
  return c + euros * { barata: 1.3, normal: .06, disfrutar: 0 }[ctx.modo];
}

// Cantidades de una ración media de cada plato, para calcular envases y sobras al planificar
const racionesMedias = perfil => { const o = objetivos(perfil), m = { kcal: o.kcal * .315, prot: o.prot * .34 }; return Object.fromEntries(RECETAS.filter(r => r.m.includes('C') || r.m.includes('N')).map(r => [r.id, raciones(r, m)])); };
const precio = (cat, r) => r.ing.reduce((t, i) => { const p = cat.productos[cat.porAlimento[i.k][0]]; return t + p.p * i.g / p.g; }, 0);
export function hueco(r = null, est = '') { return { r, est, fuera: false, hecho: 0, subs: {}, postre: null, base: {}, ing: {} }; }
export const stockTotal = e => { const t = {}; for (const l of e.stock) t[l.k] = (t[l.k] || 0) + l.g; return t; };

// Crea la semana. opc: {modo, inicio, fuera: {'0C':1}, estilo: {'3N':'E'}, quierePrep, vuelta}
export function planificar(e, cat, lunes, opc = {}) {
  const inicio = opc.inicio || 0, modo = opc.modo || 'normal';
  const rnd = azar(semillaDe(lunes) + (opc.vuelta || 0) * 7919);
  const ctx = { modo, inicio, rac: racionesMedias(e.perfil), stock: stockTotal(e), quierePrep: !!opc.quierePrep, previos: new Set((e.semanas[sumaDias(lunes, -7)]?.dias || []).flatMap(d => [d.C.r, d.N.r])) };
  const sem = { lunes, inicio, modo, quierePrep: !!opc.quierePrep, vuelta: opc.vuelta || 0, dias: [], compra: { elegidos: {}, nohay: {}, marcados: {}, veces: 0 } };
  for (let i = 0; i < 7; i++) { sem.dias.push(Object.fromEntries(MOMENTOS.map(m => { const h = hueco(null, opc.estilo?.[i + m] || ''); h.fuera = i < inicio || !!opc.fuera?.[i + m]; return [m, h]; }))); }
  const libres = [];
  sem.dias.forEach((d, dia) => ['C', 'N'].forEach(m => { if (!d[m].fuera) libres.push({ dia, m, est: d[m].est }); }));
  const validas = m => { const ps = RECETAS.filter(r => r.m.includes(m) && permitida(e, r)), ya = ps.filter(r => !porProbar(e, r)); return ya.length >= ('CN'.includes(m) ? 10 : 2) ? ya : ps; };
  const pool = { C: validas('C'), N: validas('N') };
  if (!pool.C.length || !pool.N.length) throw new Error('sin-platos');
  const N = Math.round(1500 * limita(pool.C.length / 45, 1, 2.2)); // más platos, más intentos
  let mejor = null, mejorC = Infinity;
  for (let intento = 0; intento < 3 && libres.length; intento++) {
    const asig = libres.map(l => ({ ...l, r: pool[l.m][rnd() * pool[l.m].length | 0] }));
    let c = coste(e, cat, asig, ctx);
    for (let n = 0; n < N; n++) {
      const i = rnd() * asig.length | 0, T = 6 * (1 - n / N) ** 2 + .01;
      if (rnd() < .25) { // intercambia dos días
        const j = rnd() * asig.length | 0;
        if (!asig[i].r.m.includes(asig[j].m) || !asig[j].r.m.includes(asig[i].m)) continue;
        [asig[i].r, asig[j].r] = [asig[j].r, asig[i].r];
        const c2 = coste(e, cat, asig, ctx);
        if (c2 < c || rnd() < Math.exp((c - c2) / T)) c = c2; else [asig[i].r, asig[j].r] = [asig[j].r, asig[i].r];
      } else {
        const antes = asig[i].r; asig[i].r = pool[asig[i].m][rnd() * pool[asig[i].m].length | 0];
        const c2 = coste(e, cat, asig, ctx);
        if (c2 < c || rnd() < Math.exp((c - c2) / T)) c = c2; else asig[i].r = antes;
      }
      if (c < mejorC) { mejorC = c; mejor = asig.map(a => ({ ...a })); }
    }
  }
  for (const a of mejor || []) sem.dias[a.dia][a.m].r = a.r.id;
  // Desayunos y meriendas: dos de cada, repetidos
  for (const m of ['D', 'M']) {
    const ps = validas(m); if (!ps.length) throw new Error('sin-platos');
    const dias = [0, 1, 2, 3, 4, 5, 6].filter(i => !sem.dias[i][m].fuera); let best = null, bc = Infinity;
    const mitad = Math.ceil(dias.length / 2);
    for (const x of ps) for (const y of ps) {
      if (x === y && ps.length > 1) continue;
      let c = rnd() * 2.5;
      dias.forEach((dia, n) => { const r = n < mitad ? x : y; c -= preferencia(e, r) * .6; if (modo === 'barata') c += precio(cat, r) * 2.5; for (const i of r.ing) { const a = ALIMENTOS[i.k]; if (a.vida < dia - inicio) c += a.cong ? .5 : 6; } });
      if (c < bc) { bc = c; best = [x, y]; }
    }
    dias.forEach((dia, n) => sem.dias[dia][m].r = (n < mitad ? best[0] : best[1]).id);
  }
  // Fruta de postre en la comida
  const frutas = ['mandarina', 'manzana', 'naranja', 'kiwi', 'pera', 'platano'].filter(k => gusto(e, k) > 0).map(k => [k, gusto(e, k) + rnd()]).sort((a, b) => b[1] - a[1]).map(x => x[0]).slice(0, 2);
  if (frutas.length) sem.dias.forEach((d, i) => { if (!d.C.fuera) d.C.postre = (i % 2 && frutas[1] && ALIMENTOS[frutas[1]].vida >= i - inicio) ? frutas[1] : frutas.find(k => ALIMENTOS[k].vida >= i - inicio) || null; });
  racionar(e, sem);
  ajustar(e, cat, sem);
  return sem;
}

export function racionar(e, sem, soloDia, soloM) {
  sem.dias.forEach((d, i) => MOMENTOS.forEach(m => {
    const h = d[m];
    if (!h.r || h.hecho || (soloDia !== undefined && (i !== soloDia || m !== soloM))) return;
    h.base = raciones(POR_ID[h.r], objetivoHueco(e.perfil, i, m), h.subs, h.postre);
    h.ing = { ...h.base };
  }));
}
export const activos = sem => sem.dias.flatMap((d, dia) => MOMENTOS.map(m => ({ h: d[m], dia, m }))).filter(x => x.h.r && !x.h.fuera && !x.h.hecho);
export function necesidades(sem, campo = 'ing', salvo) { const t = {}; for (const { h } of activos(sem)) if (h !== salvo) for (const [k, g] of Object.entries(h[campo])) t[k] = (t[k] || 0) + g; return t; }

// Reparte cada envase entre los platos que lo usan: si compras 1 kg de pollo, se gasta 1 kg.
export function ajustar(e, cat, sem) {
  for (const x of activos(sem)) x.h.ing = { ...x.h.base };
  const nec = necesidades(sem, 'base'), st = stockTotal(e);
  for (const k in nec) {
    if (ALIMENTOS[k].ud) continue;
    const falta = nec[k] - (st[k] || 0);
    if (falta <= nec[k] * .02) continue;
    const id = productoPara(cat, sem.compra, k, falta); if (!id) continue;
    const tam = gramos(cat, k, id), n = envases(falta, tam, k);
    let total = n * tam + (st[k] || 0);
    const menos = (n - 1) * tam + (st[k] || 0);
    if (perecedero(k) && n > 1 && total / nec[k] > 1.12 && menos / nec[k] >= .87) total = menos;
    const f = total / nec[k];
    if (f < .87 || f > (perecedero(k) ? 1.3 : 1)) continue;
    const usan = activos(sem).filter(x => x.h.base[k]);
    let resto = total;
    usan.forEach(({ h }, i) => { const g = i === usan.length - 1 ? resto : Math.round(h.base[k] * f / 5) * 5; h.ing[k] = g; resto -= g; });
  }
}

// La lista es siempre lo que falta para el menú: necesidades menos lo que hay en casa.
export function lista(e, cat, sem) {
  const nec = necesidades(sem), st = stockTotal(e), out = [];
  for (const k in nec) {
    if (sem.compra.omitidos?.[k]) continue;
    const falta = nec[k] - (st[k] || 0);
    if (falta <= Math.max(3, nec[k] * (sem.compra.veces ? .1 : .04))) continue; // ya comprado, unos gramos de menos no son un viaje
    const id = productoPara(cat, sem.compra, k, falta);
    if (!id) { out.push({ k, falta, id: null, n: 0, coste: 0, sobra: 0 }); continue; }
    const tam = gramos(cat, k, id), n = envases(falta, tam, k);
    out.push({ k, falta, id, n, coste: n * cat.productos[id].p, sobra: Math.max(0, n * tam - falta) });
  }
  return out.sort((a, b) => ALIMENTOS[a.k].pasillo - ALIMENTOS[b.k].pasillo || ALIMENTOS[a.k].nombre.localeCompare(ALIMENTOS[b.k].nombre, 'es'));
}

// ——— Despensa
export function guardar(e, k, g, dia) { const a = ALIMENTOS[k]; e.stock.push({ k, g, cad: sumaDias(dia, a.vida), cong: a.pasillo === 7 }); }
export function consumir(e, k, g) {
  const lotes = e.stock.filter(l => l.k === k).sort((a, b) => a.cad.localeCompare(b.cad));
  for (const l of lotes) { const q = Math.min(l.g, g); l.g -= q; g -= q; if (g <= 0) break; }
  e.stock = e.stock.filter(l => l.g > 2);
}
export function comprado(e, cat, sem, items, dia) { // items: [{k, id, n}]
  for (const { k, id, n } of items) {
    const p = cat.productos[id]; if (!p || !(n > 0)) continue;
    guardar(e, k, n * gramos(cat, k, id), dia);
    delete sem.compra.marcados[k];
  }
  sem.compra.veces++;
  // Lo que se usa después de su fecha y se puede congelar, al congelador
  const caduca = {};
  for (const { h, dia: d } of activos(sem)) for (const k in h.ing) if (ALIMENTOS[k].cong && ALIMENTOS[k].pasillo !== 7 && sumaDias(sem.lunes, d) > sumaDias(dia, ALIMENTOS[k].vida)) caduca[k] = (caduca[k] || 0) + h.ing[k];
  for (const k in caduca) congelar(e, k, caduca[k]);
}
// ——— Lo que se añade a mano a la lista: { t: texto, id: producto o '', n, ya }
export const alimentoDe = (cat, id) => Object.keys(cat.porAlimento).find(k => cat.porAlimento[k].includes(id));
export function leerExtra(cat, xs, max = 60) {
  return (Array.isArray(xs) ? xs : []).slice(0, max).map(x => {
    const id = typeof x?.id === 'string' && Object.hasOwn(cat.productos, x.id) ? x.id : '';
    return { t: id ? cat.productos[id].n : String(x?.t ?? '').replace(/\s+/g, ' ').trim().slice(0, 60), id, n: Number.isInteger(x?.n) ? limita(x.n, 1, 20) : 1, ya: x?.ya ? 1 : 0 };
  }).filter(x => x.t);
}
export const mismoExtra = (a, b) => a.id || b.id ? a.id === b.id : a.t.toLowerCase() === b.t.toLowerCase();
export function anadirExtra(e, cat, x) { // si ya estaba, uno más
  const [y] = leerExtra(cat, [x]); if (!y) return null;
  const ya = e.extra.find(z => mismoExtra(z, y)); if (ya) { ya.n = Math.min(20, ya.n + y.n); ya.ya = 0; return ya; }
  if (e.extra.length >= 60) return null;
  e.extra.push(y); return y;
}
export function comprarExtra(e, cat, xs, dia) { // la comida que la app sabe cocinar pasa a la despensa; lo demás solo sale de la lista
  for (const x of xs) { const k = x.id && alimentoDe(cat, x.id); if (k) guardar(e, k, x.n * gramos(cat, k, x.id), dia); }
  e.extra = e.extra.filter(y => !xs.some(x => mismoExtra(x, y)));
}
// ——— Toda la comida de la tienda (datos/tienda.json) se suma al catálogo. Solo los productos de porAlimento tienen nota y ficha completa
const llano = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
export function unir(cat, tienda) {
  cat.grupos = tienda.grupos; cat.secciones = tienda.secciones; cat.sitio = {}; cat.orden = [];
  for (const [id, sec, n, ean, p, t, uds, un, f, img] of tienda.p) {
    cat.sitio[id] = sec; cat.orden.push(id);
    if (n) cat.productos[id] ??= { n, ean, p, g: 0, t, l: f & 1, cg: f >> 1 & 1, pz: f >> 2 & 1, uds, un: tienda.un[un], esc: f >> 3 & 1, img: img && `https://prod-mercadona.imgix.net/images/${img}${img.includes('.') ? '' : '.jpg'}` };
  }
  return cat;
}
// Gramos que aporta un envase cuando se compra como ese alimento
export function gramos(cat, k, id) {
  const p = cat.productos[id], a = ALIMENTOS[k]; if (p.g) return p.g;
  if (p.t) return Math.round(p.t * (p.cg || p.esc ? 1 : a.util || 1));
  return a.ud && p.uds ? a.ud * p.uds : cat.productos[cat.porAlimento[k][0]].g;
}
export function buscarProductos(cat, q) {
  const ps = llano(q).split(/[^a-z0-9%]+/).filter(w => w && !['de', 'del', 'la', 'el', 'con', 'en', 'y'].includes(w)).map(w => w.length > 4 ? w.replace(/([^aeiou])es$|([aeiou])s$/, '$1$2') : w); if (!ps.length) return [];
  cat.texto ??= (cat.orden || Object.values(cat.porAlimento).flat()).map((id, i) => {
    const k = alimentoDe(cat, id), s = cat.secciones?.[cat.sitio[id]];
    return { id, k, i, n: ' ' + llano(cat.productos[id].n), mas: ' ' + llano(`${k ? ALIMENTOS[k].nombre : ''} ${s ? `${s[2]} ${cat.grupos[s[0]][1][s[1]]}` : ''}`), r: k ? cat.porAlimento[k].indexOf(id) : 50 };
  });
  const entera = new RegExp(`^ ${ps[0].replace(/[^a-z0-9]/g, '.')}(e?s)?( |$)`); // «pan» antes que «panceta»
  return cat.texto.flatMap(x => {
    let o = 0; for (const p of ps) { if (x.n.includes(' ' + p)) continue; if (!x.mas.includes(' ' + p)) return []; o += 100; }
    return [{ id: x.id, k: x.k, i: x.i, o: o + (entera.test(x.n) ? 0 : x.n.startsWith(' ' + ps[0]) ? 55 : 60) + x.r }];
  }).sort((a, b) => a.o - b.o || a.i - b.i);
}
export const parecidos = (cat, ids) => { const s = new Set(ids.map(id => cat.sitio?.[id]).filter(x => x !== undefined)); return (cat.orden || []).filter(id => s.has(cat.sitio[id])); };
// Cambiar un artículo del menú por cualquier otro de la tienda. Devuelve qué ha pasado:
// 'producto' (lo mismo, de otra clase), 'platos' (otro alimento parecido: cambia también en los platos) o 'aparte' (no se parece: ocupa su sitio en la lista y los platos no cambian)
export function cambiarTodo(e, cat, sem, k, k2) {
  for (const x of activos(sem).filter(x => x.h.ing[k])) {
    if (x.h.postre === k) { x.h.postre = k2; racionar(e, sem, x.dia, x.m); if (!sem.compra.veces) ajustar(e, cat, sem); }
    if (x.h.ing[k]) sustituir(e, cat, sem, x.dia, x.m, k, k2);
  }
}
export function intercambiar(e, cat, sem, k, id) {
  const c = sem.compra, k2 = cat.porAlimento[k].includes(id) ? k : alimentoDe(cat, id), elige = q => { c.elegidos[q] = id; c.nohay[q] = (c.nohay[q] || []).filter(x => x !== id); delete c.marcados[q]; if (!c.veces) ajustar(e, cat, sem); };
  if (k2 === k || (!k2 && parecidos(cat, cat.porAlimento[k]).includes(id))) { elige(k); return 'producto'; }
  if (k2 && equivalentes(e, k).includes(k2)) { cambiarTodo(e, cat, sem, k, k2); delete c.omitidos?.[k2]; elige(k2); return 'platos'; }
  if (!anadirExtra(e, cat, { id })) return null;
  (c.omitidos ??= {})[k] = 1; delete c.marcados[k]; return 'aparte';
}
export function cambiarExtra(e, cat, i, id) {
  const [x] = e.extra.splice(i, 1), y = { t: cat.productos[id].n, id, n: x.n, ya: 0 }, ya = e.extra.find(z => mismoExtra(z, y));
  if (ya) { ya.n = Math.min(20, ya.n + y.n); ya.ya = 0; } else e.extra.splice(i, 0, y);
}
export function congelar(e, k, g) {
  if (!ALIMENTOS[k].cong) return 0;
  let hecho = 0;
  for (const l of e.stock.filter(l => l.k === k && !l.cong).sort((a, b) => b.cad.localeCompare(a.cad))) {
    const q = Math.min(l.g, g - hecho); if (q <= 2) break;
    l.g -= q; hecho += q; e.stock.push({ k, g: q, cad: sumaDias(l.cad, 90), cong: true });
  }
  e.stock = e.stock.filter(l => l.g > 2);
  return hecho;
}
export function cocinado(e, sem, dia, m) { const h = sem.dias[dia][m]; if (h.hecho || h.fuera || !h.r) return; for (const [k, g] of Object.entries(h.ing)) consumir(e, k, g); h.hecho = 1; }
// Da por comidos los días que ya han pasado y los descuenta de la despensa
export function ponerAlDia(e, hoy) {
  for (const sem of Object.values(e.semanas)) sem.dias.forEach((_, i) => { if (sumaDias(sem.lunes, i) < hoy) MOMENTOS.forEach(m => cocinado(e, sem, i, m)); });
}
export const libre = (e, sem, salvo) => { const st = stockTotal(e), n = sem ? necesidades(sem, 'ing', salvo) : {}; const t = {}; for (const k in st) { const q = st[k] - (n[k] || 0); if (q > 2) t[k] = q; } return t; };

// ——— Cambios de plato
export function faltanPara(e, sem, ing, h) { const l = libre(e, sem, h); return Object.entries(ing).filter(([k, g]) => (l[k] || 0) < g * .85).map(([k]) => k); }
export function alternativas(e, cat, sem, dia, m, est = '') {
  const h = sem.dias[dia][m], comprada = sem.compra.veces > 0;
  const otros = activos(sem).filter(x => x.h !== h && (x.m === 'C' || x.m === 'N')).map(x => ({ r: POR_ID[x.h.r], dia: x.dia, m: x.m, est: '' }));
  const ctx = { rac: racionesMedias(e.perfil), modo: sem.modo, inicio: sem.inicio, stock: stockTotal(e), quierePrep: sem.quierePrep };
  const meta = objetivoHueco(e.perfil, dia, m);
  return RECETAS.filter(r => r.m.includes(m) && r.id !== h.r && permitida(e, r) && (!est || r.estilo.includes(est)))
    .map(r => {
      const faltan = comprada ? faltanPara(e, sem, raciones(r, meta, {}, h.postre), h) : [];
      const c = 'CN'.includes(m) ? coste(e, cat, [...otros, { r, dia, m, est }], ctx) : -preferencia(e, r);
      return { r, faltan, c: c + faltan.length * 6 + (porProbar(e, r) ? 3 : 0) };
    }).sort((a, b) => a.c - b.c);
}
export function cambiar(e, cat, sem, dia, m, id, est) {
  const h = sem.dias[dia][m];
  h.r = id; h.subs = {}; h.fuera = false; if (est !== undefined) h.est = est;
  racionar(e, sem, dia, m);
  if (sem.compra.veces) return; // ya comprado: las cantidades del resto no se tocan
  ajustar(e, cat, sem);
}
export function sustituir(e, cat, sem, dia, m, k, k2) {
  const h = sem.dias[dia][m];
  const orig = Object.keys(h.subs).find(o => h.subs[o] === k) || k;
  if (orig === k2) delete h.subs[orig]; else h.subs[orig] = k2;
  racionar(e, sem, dia, m);
  if (!sem.compra.veces) ajustar(e, cat, sem);
}
export function equivalentes(e, k, presentes = []) { return ALIMENTOS[k].g === 'preparado' ? [] : Object.keys(ALIMENTOS).filter(x => x !== k && ALIMENTOS[x].g === ALIMENTOS[k].g && gusto(e, x) > 0 && !presentes.includes(x)).sort((a, b) => gusto(e, b) - gusto(e, a)); }

// Comer fuera. Antes de comprar, sale de la lista. Después, lo fresco se adelanta a otro hueco y se guarda lo que aguanta.
export function comerFuera(e, cat, sem, dia, m, hoy) {
  const h = sem.dias[dia][m], res = { movido: null, guardado: [] };
  if (h.fuera || h.hecho) return res;
  const antes = libre(e, sem);
  h.fuera = true;
  if (!sem.compra.veces) { ajustar(e, cat, sem); return res; }
  if (!h.r) return res;
  const urgencia = x => Math.min(999, ...Object.keys(x.ing).filter(k => !ALIMENTOS[k].cong && ALIMENTOS[k].vida <= 30 && !ALIMENTOS[k].ud).map(k => { const l = e.stock.filter(s => s.k === k).sort((a, b) => a.cad.localeCompare(b.cad))[0]; return l ? entre(sem.lunes, l.cad) : 99; }), ...Object.keys(x.ing).filter(k => ALIMENTOS[k].cong).map(k => { const l = e.stock.find(s => s.k === k && !s.cong); return l ? entre(sem.lunes, l.cad) + 1 : 99; }));
  if ('CN'.includes(m) && faltanPara(e, sem, h.ing, h).length === 0) {
    const mia = urgencia(h);
    const cand = activos(sem).filter(x => (x.dia > dia || (x.dia === dia && m === 'C' && x.m === 'N')) && 'CN'.includes(x.m) && x.dia <= mia && x.h.r !== h.r && POR_ID[h.r].m.includes(x.m) && !x.h.est)
      .map(x => ({ ...x, u: urgencia(x.h) })).filter(x => x.u > mia).sort((a, b) => b.u - a.u || a.dia - b.dia)[0];
    if (cand) {
      const fuera = cand.h.r;
      for (const c of ['r', 'subs', 'base', 'ing']) [cand.h[c], h[c]] = [h[c], cand.h[c]];
      // el postre pertenece a la comida, no al plato
      const quita = x => { for (const q of ['base', 'ing']) for (const k in x[q]) if (!x[q][k]) delete x[q][k]; };
      if (m === 'C' && cand.m === 'N' && h.postre) { const g = ALIMENTOS[h.postre].ud; for (const q of ['base', 'ing']) { cand.h[q][h.postre] -= g; h[q][h.postre] = (h[q][h.postre] || 0) + g; } }
      if (m === 'N' && cand.m === 'C' && cand.h.postre) { const g = ALIMENTOS[cand.h.postre].ud; for (const q of ['base', 'ing']) { h[q][cand.h.postre] -= g; cand.h[q][cand.h.postre] = (cand.h[q][cand.h.postre] || 0) + g; } }
      else if (m === 'C' && cand.m === 'C' && h.postre !== cand.h.postre) [h.postre, cand.h.postre] = [cand.h.postre, h.postre];
      quita(h); quita(cand.h);
      res.movido = { r: cand.h.r, dia: cand.dia, m: cand.m, sale: fuera };
    }
  }
  // Lo que queda libre y no llega a la próxima semana, al congelador
  const ahora = libre(e, sem), finSemana = sumaDias(sem.lunes, 9);
  for (const k in ahora) {
    const g = ahora[k] - (antes[k] || 0); if (g <= 3) continue;
    const lote = e.stock.filter(l => l.k === k).sort((a, b) => b.cad.localeCompare(a.cad))[0];
    let donde = lote.cong ? 'congelador' : ALIMENTOS[k].pasillo === 6 ? 'despensa' : 'nevera';
    if (!lote.cong && lote.cad < finSemana && ALIMENTOS[k].cong && congelar(e, k, g)) donde = 'congelador';
    res.guardado.push({ k, g: Math.round(g), donde });
  }
  return res;
}
export function volverACasa(e, cat, sem, dia, m) {
  const h = sem.dias[dia][m]; h.fuera = false;
  if (!h.r) { const a = alternativas(e, cat, sem, dia, m, h.est)[0] || alternativas(e, cat, sem, dia, m)[0]; if (a) h.r = a.r.id; }
  racionar(e, sem, dia, m);
  if (!sem.compra.veces) ajustar(e, cat, sem);
}

// Avisos de congelar y descongelar para un día concreto de la semana
export function tareas(e, sem, dia) {
  const cong = [], saca = [];
  const usos = activos(sem);
  if (!sem.compra.veces && dia === sem.inicio) {
    const t = {};
    for (const { h, dia: d } of usos) for (const k in h.ing) { const a = ALIMENTOS[k]; if (a.cong && a.pasillo !== 7 && a.vida < d - sem.inicio) t[k] = (t[k] || 0) + h.ing[k]; }
    for (const k in t) cong.push({ k, g: Math.round(t[k]) });
  }
  if (sem.compra.veces) for (const { h, dia: d, m } of usos) if (d === dia + 1) for (const k in h.ing) {
    const a = ALIMENTOS[k]; if (['verdura', 'fruta', 'hoja'].includes(a.g)) continue;
    const fresco = e.stock.filter(l => l.k === k && !l.cong).reduce((s, l) => s + l.g, 0), hielo = e.stock.some(l => l.k === k && l.cong);
    if (hielo && fresco < h.ing[k] * .9) saca.push({ k, g: h.ing[k], m });
  }
  return { cong, saca };
}
// Marca directa desde «Descubrir»: 1 me gusta, -1 no, 0 sin marcar. No rebaja un plato que ya te encantaba
export function marcar(e, id, v) { if (!v) delete e.notas[id]; else e.notas[id] = v < 0 ? -3 : Math.max(1, e.notas[id] ?? 0); }
export const marcaDe = (e, id) => { const n = e.notas[id] ?? 0; return n > 0 ? 1 : n <= -3 ? -1 : 0; };
export function puntuar(e, id, v) { e.notas[id] = v < 0 ? -3 : limita((e.notas[id] ?? 0) + v, -3, 3); }

export function balance(sem) {
  const t = { pescado: 0, azul: 0, legumbre: 0, roja: 0 };
  sem.dias.forEach(d => ['C', 'N'].forEach(m => { const h = d[m]; if (h.r && !h.fuera) for (const k in t) t[k] += grupos[h.r][k]; }));
  return t;
}

// ——— Textos de cantidades
export function cantidad(k, g) {
  const a = ALIMENTOS[k];
  if (a.udNombre) {
    const n = Math.round(g / a.ud * 2) / 2;
    if (n === .5) return `medio ${a.udNombre[0]}`;
    return `${String(n).replace('.', ',')} ${n > 1 ? a.udNombre[1] : a.udNombre[0]}`;
  }
  return `${Math.round(g)} ${a.ml ? 'ml' : 'g'}`;
}
export function conNombre(k, g) { const a = ALIMENTOS[k]; return a.udNombre ? cantidad(k, g) : `${cantidad(k, g)} de ${a.nombre[0].toLowerCase() + a.nombre.slice(1)}`; }
export const nombrePlato = h => { // si se ha cambiado un ingrediente principal, se dice
  const r = POR_ID[h.r]; const c = Object.entries(h.subs || {}).filter(([o]) => r.ing.find(i => i.k === o && i.r));
  return c.length ? `${r.nombre} (con ${c.map(([, k]) => ALIMENTOS[k].nombre.toLowerCase()).join(' y ')})` : r.nombre;
};

// ——— Enlaces: el contenido viaja en la parte # de la dirección, que el navegador no envía a ningún servidor
// Enlace corto, solo con letras y números para que ninguna app de mensajes lo corte: 1, día, y por producto su número y cuántos (A=1, B=2…). Tras un guion, lo que no había (en minúscula) o lo añadido a mano (cuántos y su número tras una Q, o su texto) o lo cambiado por otro producto de la tienda (cuántos, P, su número, Z y el alimento).
const dia36 = f => Math.round(Date.parse(f + 'T00:00:00Z') / 864e5).toString(36).padStart(4, '0');
const numero36 = id => { const [a, b] = id.split('.'); return (b ? '0' + b : '') + (+a).toString(36); };
const de36 = c => c[0] === '0' ? parseInt(c.slice(2), 36) + '.' + c[1] : String(parseInt(c, 36));
const cifra = t => t.split('').map(c => /[a-z0-9]/.test(c) ? c : c === ' ' ? 'S' : /[A-Z]/.test(c) ? 'U' + c.toLowerCase() : 'X' + c.charCodeAt(0).toString(16).padStart(4, '0')).join('');
const descifra = s => s.replace(/S|U([a-z])|X([0-9a-f]{4})/g, (m, u, x) => u ? u.toUpperCase() : x ? String.fromCharCode(parseInt(x, 16)) : ' ');
const suyo = ([k, id]) => ALIMENTOS[k].ids.includes(id);
export const enlace = (f, items, no = [], extra = []) => '1' + dia36(f) + items.filter(suyo).map(([, id, n]) => { const c = numero36(id); let s = ''; for (; n > 26; n -= 26) s += c + 'Z'; return s + c + String.fromCharCode(64 + n); }).join('') + no.map(k => '-' + k).join('') + items.filter(x => !suyo(x)).map(([k, id, n]) => '-' + String.fromCharCode(64 + Math.min(26, n)) + 'P' + numero36(id) + 'Z' + k).join('') + extra.map(x => '-' + String.fromCharCode(64 + x.n) + (x.id ? 'Q' + numero36(x.id) : cifra(x.t))).join('');
export function leerEnlace(cat, s) {
  if (!/^1[0-9a-z]{4}/.test(s)) return leerItems(cat, descodifica(s)); // enlaces antiguos
  const d = new Date(parseInt(s.slice(1, 5), 36) * 864e5), [cosas, ...no] = s.slice(5).split('-'), de = {}, n = new Map();
  if (isNaN(d)) return null;
  for (const [k, ids] of Object.entries(cat.porAlimento)) for (const id of ids) de[id] ??= k;
  for (const [, c, v] of cosas.matchAll(/([0-9a-z]+)([A-Z])/g)) { const id = de36(c); if (Object.hasOwn(de, id)) n.set(id, (n.get(id) || 0) + v.charCodeAt(0) - 64); }
  return leerItems(cat, { v: 1, f: d.toISOString().slice(0, 10), i: [...n].map(([id, v]) => [de[id], id, v]).concat(no.map(z => /^([A-Z])P([0-9a-z]+)Z(\w+)$/.exec(z)).filter(Boolean).map(z => [z[3], de36(z[2]), z[1].charCodeAt(0) - 64])), no, x: no.filter(z => /^[A-T][^P]/.test(z)).map(z => ({ n: z.charCodeAt(0) - 64, ...(z[1] === 'Q' ? { id: de36(z.slice(2)) } : { t: descifra(z.slice(1)) }) })) });
}
export const codifica = o => btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export function descodifica(s) { try { return JSON.parse(decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))))); } catch { return null; } }
export function leerItems(cat, o) { // valida lo que llega de fuera
  if (!o || typeof o !== 'object' || o.v !== 1 || !/^\d{4}-\d\d-\d\d$/.test(o.f) || !Array.isArray(o.i)) return null;
  const i = o.i.filter(x => Array.isArray(x) && Object.hasOwn(ALIMENTOS, x[0]) && typeof x[1] === 'string' && Object.hasOwn(cat.productos, x[1]) && Number.isInteger(x[2]) && x[2] > 0 && x[2] < 50).map(([k, id, n]) => ({ k, id, n }));
  const no = Array.isArray(o.no) ? o.no.filter(k => typeof k === 'string' && Object.hasOwn(ALIMENTOS, k)) : [];
  return { f: o.f, items: i, no, extra: leerExtra(cat, o.x, 120) };
}
export const vacio = () => ({ v: 1, perfil: null, gustos: {}, notas: {}, semanas: {}, stock: [], extra: [], ultima: null });
