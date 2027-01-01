// Las cuentas de la pestaña Progreso, sin interfaz: historial, balance, cambios, hábitos, micronutrientes y hojas para descargar
import * as M from './motor.js';
import * as K from './contador.js';
import { objetivos, tendencia, serieGasto, llegada } from './nutricion.js';
import { ALIMENTOS } from './datos/alimentos.js';
import { POR_ID } from './datos/recetas.js';
import { MICROS, COLUMNAS } from './datos/micros.js';
import { NUTRIENTES, referencia } from './nutrientes.js';
import { NOMBRE_MEDIDA, MEDIDAS } from './privado.js';
const media = xs => xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
export const DIAS_MENU = 55; // el menú guarda ocho semanas; de ahí para atrás, el historial de este móvil

// ——— Historial: cada día pasado se resume en [kcal, proteína, hidratos, grasa, tope, completo] y se conserva aunque el menú ya se haya borrado
export function apuntaDias(e, q, z, hoy) {
  const ds = K.diasComidos(e, q, hoy, DIAS_MENU); let algo = false;
  for (const d of ds) { if (!d.c.comido[0] && !d.ok) { if (e.semanas[M.lunesDe(d.f)] && z.dias[d.f]) { delete z.dias[d.f]; algo = true; } continue; } const v = [...d.c.comido.map(x => Math.round(x)), Math.round(d.c.meta.kcal), d.ok ? 1 : 0]; if (e.semanas[M.lunesDe(d.f)] || d.c.comido[0]) if (String(z.dias[d.f]) !== String(v)) { z.dias[d.f] = v; algo = true; } }
  return algo;
}
export const filas = z => Object.entries(z.dias).map(([f, [kcal, p, h, g, tope, ok]]) => ({ f, kcal, p, h, g, tope, ok: !!ok })).sort((a, b) => a.f < b.f ? -1 : 1);
// Todo junto, día a día, desde una fecha
export function historia(q, z, hoy, dias) {
  const desde = M.sumaDias(hoy, -dias), fs = filas(z), por = Object.fromEntries(fs.map(x => [x.f, x])), ts = q.perfil.simple ? [] : tendencia(q.perfil.pesos), g = q.perfil.simple ? [] : serieGasto(q.perfil, fs, desde, hoy);
  return { desde, comido: fs.filter(x => x.f >= desde && x.f < hoy), por, pesos: ts.filter(x => x.f >= desde), todos: ts, gasto: g };
}
// Cuánto vale una serie [{f, v}] hace n días: el último dato de entonces, o uno muy cercano
export function hace(serie, hoy, n) { const f = M.sumaDias(hoy, -n), a = serie.filter(x => x.f <= f).at(-1); return a && M.entre(a.f, f) <= Math.max(3, n / 4) ? a : null; }
export const cambiosDe = (serie, hoy, ns = [3, 7, 14, 30, 90]) => { const u = serie.at(-1); return ns.map(n => { const a = u && hace(serie, hoy, n); return { n, dif: a && a !== u ? u.v - a.v : null }; }); };
// Ritmo del peso: cuánto cambia la tendencia a la semana, con los últimos 20 días
export function ritmo(ts, hoy) { const xs = ts.filter(x => M.entre(x.f, hoy) <= 20); if (xs.length < 3) return null; const d = M.entre(xs[0].f, xs.at(-1).f); return d >= 6 ? (xs.at(-1).t - xs[0].t) / d * 7 : null; }
// Balance: lo que se come frente a lo que se gasta o al tope de cada día. Solo cuentan los días completos
export function balance(h, contra, n = 30, hoy) {
  const gasto = Object.fromEntries(h.gasto.map(x => [x.f, x.k])), desde = M.sumaDias(hoy, -n), ds = h.comido.filter(x => x.f >= desde && x.ok).map(x => ({ f: x.f, come: x.kcal, frente: contra === 'gasto' ? gasto[x.f] : x.tope })).filter(x => x.frente);
  return { ds, come: media(ds.map(x => x.come)), frente: media(ds.map(x => x.frente)), dif: media(ds.map(x => x.come - x.frente)) };
}

// ——— Objetivo: de dónde se parte, cuánto se lleva y cuándo se llega
export function camino(p, hoy) {
  const ts = p.simple ? [] : tendencia(p.pesos), ahora = ts.at(-1)?.t ?? p.peso, m = p.meta; if (!m) return { ahora };
  const total = m.kg - m.de, mant = p.objetivo === 'mantener' || p.objetivo === 'recomponer', hecho = mant || Math.abs(total) < .1 ? 0 : Math.max(0, Math.min(1, (ahora - m.de) / total));
  const listo = !mant && (total < 0 ? ahora <= m.kg + .05 : ahora >= m.kg - .05), d = listo || mant ? null : llegada(p, ahora);
  // Cuánto ha cambiado cada semana desde que se empezó
  const sem = []; if (!mant) { let antes = m.de; for (let f = M.sumaDias(m.f, 7), i = 0; f <= M.sumaDias(hoy, 6) && i < 104; f = M.sumaDias(f, 7), i++) { const u = ts.filter(x => x.f <= f && x.f >= m.f).at(-1); const v = u ? u.t : antes; sem.push({ f, dif: v - antes, v }); antes = v; } }
  return { ahora, m, total, mant, hecho, listo, dias: d, fecha: d === null ? null : M.sumaDias(hoy, d), semanas: sem, lejos: ahora - m.kg };
}

// ——— Hábitos
// parado: los días en pausa. Una semana con tres o más no suma ni corta la racha
export function habitos(q, z, hoy, n = 30, parado = () => false) {
  const pesos = new Set((q.perfil.pesos || []).map(x => x.f)), ok = f => z.dias[f]?.[5] === 1, ult = Array.from({ length: n }, (_, i) => M.sumaDias(hoy, i - n + (n === 30 ? 1 : 0)));
  // Rachas por semanas, para que un día suelto sin pesarse no lo tire todo: tres pesadas y cinco días de comida completos
  const buena = l => { const ds = Array.from({ length: 7 }, (_, i) => M.sumaDias(l, i)); return { peso: ds.filter(f => pesos.has(f)).length >= 3, comida: ds.filter(ok).length >= 5, salta: ds.filter(parado).length >= 3 }; };
  const racha = k => { let l = M.lunesDe(hoy), s = buena(l)[k] ? 1 : 0; for (let i = 0; i < 260; i++) { l = M.sumaDias(l, -7); const b = buena(l); if (b[k]) s++; else if (!b.salta) break; } return s; };
  const mejor = k => { const fs = [...pesos, ...Object.keys(z.dias)].sort(); if (!fs.length) return 0; let l = M.lunesDe(fs[0]), m = 0, s = 0; for (let i = 0; l <= hoy && i < 400; i++, l = M.sumaDias(l, 7)) { const b = buena(l); s = b[k] ? s + 1 : b.salta ? s : 0; m = Math.max(m, s); } return m; };
  return { peso: { dias: ult.filter(f => pesos.has(f)).length, racha: racha('peso'), mejor: mejor('peso') }, comida: { dias: ult.filter(ok).length, racha: racha('comida'), mejor: mejor('comida') }, n };
}
export const marcaDia = (q, z, f) => ({ peso: q.perfil.pesos?.find(x => x.f === f)?.kg, comida: z.dias[f]?.[5] === 1, algo: !!z.dias[f]?.[0], regla: !!z.regla[f], medidas: z.med[f], pasos: z.pasos[f] });

// Ciclo: cuándo empezó la última regla y cuánto dura de media, con los seis últimos
export function ciclo(z, hoy) {
  const fs = Object.keys(z.regla).filter(f => f <= hoy).sort(), ini = fs.filter((f, i) => !i || M.entre(fs[i - 1], f) > 10), ds = ini.slice(1).map((f, i) => M.entre(ini[i], f)).filter(d => d >= 18 && d <= 45).slice(-6), ultimo = ini.at(-1), m = ds.length ? Math.round(media(ds)) : 0;
  return { ultimo, van: ultimo ? M.entre(ultimo, hoy) : 0, media: m, siguiente: m ? M.sumaDias(ultimo, m) : '' };
}
// ——— Pasos
export function pasos(z, hoy) {
  const xs = Object.entries(z.pasos).map(([f, n]) => ({ f, n })), en = (a, b) => xs.filter(x => { const d = M.entre(x.f, hoy); return d >= a && d < b; }).map(x => x.n), s = en(0, 7), antes = en(7, 28);
  // Lo que se nota en el gasto, a grandes rasgos: unas 4 kcal por cada 100 pasos, y solo si hay datos de sobra
  return { xs, semana: s.length ? media(s) : null, antes: antes.length ? media(antes) : null, kcal: s.length >= 5 && antes.length >= 10 ? (media(s) - media(antes)) * .04 : 0 };
}

// ——— Vitaminas y minerales de un día. Lo apuntado a mano no los trae: se dice qué parte de las calorías se conoce
const suma = (t, k, g, m, nombre) => { const v = MICROS[k]; if (!v) return; COLUMNAS.forEach((c, i) => { if (v[i]) (t[c] ??= []).push({ k, m, v: v[i] * g / 100, t: nombre }); }); const f = ALIMENTOS[k].n[4]; if (f) (t.fibra ??= []).push({ k, m, v: f * g / 100, t: nombre }); };
export function microsDia(e, q, c, todo = false) { // todo: también lo que queda del menú
  const t = {}; let sabe = 0;
  for (const x of c.comidas) {
    if (x.n && (x.hecho || todo) && x.parte) { for (const [k, g] of Object.entries(x.h.por[q.id] || {})) suma(t, k, g * x.parte, x.m, ALIMENTOS[k].nombre); sabe += x.n[0] * x.parte; }
    for (const y of x.xs) {
      if (y.k) { suma(t, y.k, y.q * 100, x.m, y.t); sabe += y.n[0] * y.q; }
      else if (y.r) { const r = POR_ID[y.r]; for (const [k, g] of Object.entries(M.raciones(r, M.objetivoHueco(q.perfil, 0, r.m[0]), {}, null))) suma(t, k, g * y.q, x.m, ALIMENTOS[k].nombre); sabe += y.n[0] * y.q; }
    }
  }
  const kcal = c.comido[0] + (todo ? c.queda[0] : 0); return { f: c.f, t, kcal, sabe: kcal ? Math.min(1, sabe / kcal) : 0 };
}
export const totalDe = (d, k) => (d.t[k] || []).reduce((a, x) => a + x.v, 0);
// Los días completos y conocidos de los últimos n
export const microsDias = (e, q, hoy, n) => K.diasComidos(e, q, hoy, n).filter(d => d.ok && d.kcal).map(d => microsDia(e, q, d.c)).filter(d => d.sabe >= .8);
// Qué alimentos y qué comidas aportan más de un nutriente
export function aportan(ds, k, max = 3) {
  const por = {}, mom = {}; let total = 0; for (const d of ds) for (const x of d.t[k] || []) { por[x.k] = (por[x.k] || 0) + x.v; mom[x.m] = (mom[x.m] || 0) + x.v; total += x.v; }
  return { total, alimentos: Object.entries(por).sort((a, b) => b[1] - a[1]).slice(0, max).map(([a, v]) => ({ k: a, v: v / ds.length, parte: v / total })), momentos: M.MOMENTOS.map(m => ({ m, parte: total ? (mom[m] || 0) / total : 0 })) };
}

// ——— Medidas. % de grasa con la cinta métrica (fórmula de la Marina de EE. UU.): se equivoca en unos 3 o 4 puntos, pero siempre hacia el mismo lado, así que sirve para ver el cambio
export function grasaCinta(p, m) {
  const L = Math.log10, a = p.altura; if (!a || !m?.cuello) return null; let g;
  if (p.sexo === 'h') { if (!(m.abdomen > m.cuello + 5)) return null; g = 495 / (1.0324 - .19077 * L(m.abdomen - m.cuello) + .15456 * L(a)) - 450; }
  else { if (p.sexo !== 'm' || !m.cintura || !m.cadera || !(m.cintura + m.cadera > m.cuello + 20)) return null; g = 495 / (1.29579 - .35004 * L(m.cintura + m.cadera - m.cuello) + .221 * L(a)) - 450; }
  return g >= 3 && g <= 60 ? Math.round(g * 10) / 10 : null;
}
export const serieMedida = (z, k) => Object.entries(z.med).filter(([, m]) => m[k]).map(([f, m]) => ({ f, v: m[k] }));
// Lo último que se sabe de cada medida hasta un día
export const medidasEn = (z, f) => { const o = {}; for (const [d, m] of Object.entries(z.med).sort((a, b) => a[0] < b[0] ? -1 : 1)) if (d <= f) Object.assign(o, m); return o; };

// ——— Revisión: qué días conviene mirar antes de cambiar nada
export function dudosos(e, q, hoy, n = 7) {
  return K.diasComidos(e, q, hoy, n).filter(d => e.semanas[M.lunesDe(d.f)] && !d.c.no && !d.c.pausa && (d.c.faltan.length || d.c.comido[0] < d.c.meta.kcal * .6)).map(d => ({ f: d.f, kcal: d.c.comido[0], meta: d.c.meta.kcal, faltan: d.c.faltan }));
}

// ——— Hojas de cálculo: separadas por punto y coma y con coma decimal, que es lo que abre bien Excel en español
const celda = v => v === undefined || v === null ? '' : typeof v === 'number' ? String(Math.round(v * 100) / 100).replace('.', ',') : /[;"\n]/.test(v = /^[=+\-@\t]/.test(v) ? `'${v}` : v) ? `"${v.replace(/"/g, '""')}"` : v;
export const hoja = (cab, fs) => '\uFEFF' + [cab, ...fs].map(f => f.map(celda).join(';')).join('\r\n') + '\r\n';
export function hojaDe(que, e, q, z, hoy, dias) {
  const desde = M.sumaDias(hoy, -dias), h = historia(q, z, hoy, dias), por = o => Object.fromEntries(o.map(x => [x.f, x]));
  if (que === 'medidas') { const ks = MEDIDAS.map(x => x[0]).filter(k => Object.values(z.med).some(m => m[k])); return hoja(['Fecha', ...ks.map(k => `${NOMBRE_MEDIDA[k]} (${k === 'grasa' ? '%' : 'cm'})`)], Object.entries(z.med).filter(([f]) => f >= desde).map(([f, m]) => [f, ...ks.map(k => m[k])])); }
  if (que === 'micros') return hoja(['Fecha', ...NUTRIENTES.map(n => `${n.n} (${n.u})`)], microsDias(e, q, hoy, Math.min(dias, DIAS_MENU)).map(d => [d.f, ...NUTRIENTES.map(n => totalDe(d, n.k))]));
  if (que === 'comidas') return hoja(['Fecha', 'Momento', 'Qué', 'Calorías', 'Proteína (g)', 'Hidratos (g)', 'Grasa (g)'], K.diasComidos(e, q, hoy, Math.min(dias, DIAS_MENU)).flatMap(d => d.c.comidas.flatMap(c => [...(c.n && c.parte ? [[d.f, M.NOMBRE_MOMENTO[c.m], M.nombrePlato(c.h), ...c.n.map(v => v * c.parte)]] : []), ...c.xs.map(x => [d.f, M.NOMBRE_MOMENTO[c.m], x.t, ...x.n.map(v => v * x.q)])])));
  const ps = por(h.pesos), gs = por(h.gasto), cs = por(h.comido), out = [];
  for (let f = desde; f <= hoy; f = M.sumaDias(f, 1)) { const p = ps[f], c = cs[f], n = z.pasos[f]; if (p || c || n) out.push([f, p?.kg, p?.t, gs[f]?.k, c?.kcal, c?.p, c?.h, c?.g, c?.tope, c ? c.ok ? 'Sí' : 'No' : '', n]); }
  return hoja(['Fecha', 'Peso (kg)', 'Tendencia (kg)', 'Gasto (kcal)', 'Calorías', 'Proteína (g)', 'Hidratos (g)', 'Grasa (g)', 'Tope (kcal)', 'Día completo', 'Pasos'], out);
}
export { objetivos, referencia };
