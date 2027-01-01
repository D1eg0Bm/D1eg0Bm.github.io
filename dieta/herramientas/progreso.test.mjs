import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../motor.js';
import * as K from '../contador.js';
import * as P from '../progreso.js';
import * as V from '../privado.js';
import { objetivos, objetivoDia, repartoDe, llegada, mideGasto, estima, serieGasto, NIVEL, RANGO, ritmoDe, conRitmo } from '../nutricion.js';
import { NUTRIENTES, NUTRIENTE, referencia, punto } from '../nutrientes.js';
import { ALIMENTOS } from '../datos/alimentos.js';
import { MICROS, COLUMNAS } from '../datos/micros.js';
const cat = JSON.parse(readFileSync(new URL('../datos/catalogo.json', import.meta.url)));
const P0 = { sexo: 'h', edad: 30, altura: 178, peso: 80, objetivo: 'perder', actividad: 'media', entrenos: [1, 0, 1, 0, 1, 0, 0], pesos: [] };
const cerca = (a, b, d) => assert.ok(Math.abs(a - b) <= d, `${a} no está cerca de ${b}`), hoy = '2026-06-17';

test('cada alimento trae sus vitaminas y minerales, sin huecos ni disparates', () => {
  assert.deepEqual(Object.keys(MICROS), Object.keys(ALIMENTOS));
  for (const [k, v] of Object.entries(MICROS)) { assert.equal(v.length, COLUMNAS.length, k); assert.ok(v.every(x => Number.isFinite(x) && x >= 0), k); const n = ALIMENTOS[k].n, x = Object.fromEntries(COLUMNAS.map((c, i) => [c, v[i]])); if (n[2] > 5) assert.ok(x.azucar <= n[2] * 1.8 + 8, `${k}: azúcar ${x.azucar} con ${n[2]} de hidratos`); assert.ok(x.satu <= n[3] * 1.7 + 4, `${k}: saturada ${x.satu} con ${n[3]} de grasa`); }
  // Unos cuantos que todo el mundo conoce
  const de = (k, c) => MICROS[k][COLUMNAS.indexOf(c)]; cerca(de('leche', 'ca'), 120, 12); cerca(de('naranja', 'c'), 53, 6); assert.ok(de('salmon', 'd') > 5 && de('higado', 'a') > 3000 && de('espinaca', 'vk') > 300 && de('platano', 'k') > 300);
  assert.ok(de('tofu', 'b12') === 0 && de('lenteja', 'b12') === 0 && de('avena', 'chol') === 0);
});
test('referencias: mínimo, objetivo y máximo en orden para cualquiera', () => {
  for (const sexo of ['h', 'm', 'x']) for (const edad of [15, 22, 40, 70]) for (const n of NUTRIENTES) { const r = referencia(n.k, { sexo, edad }, 2000); assert.ok((!r.min || !r.obj || r.min <= r.obj) && (!r.max || !r.obj || r.obj < r.max), n.k); }
  assert.equal(referencia('fe', { sexo: 'm', edad: 30 }, 2000).obj, 16); assert.equal(referencia('fe', { sexo: 'm', edad: 60 }, 2000).obj, 11); assert.deepEqual(referencia('fe', { sexo: 'm', edad: 30 }, 2000, [1, 2, 3]), { min: 1, obj: 2, max: 3 });
  const r = { min: 6, obj: 11, max: 40 }; assert.deepEqual([3, 8, 11, 50].map(v => punto(v, r)), ['bajo', 'corto', 'bien', 'alto']);
  assert.ok(NUTRIENTE.fibra && COLUMNAS.every(c => NUTRIENTE[c]));
});
test('sin tocar nada, los objetivos de siempre no cambian', () => {
  const a = objetivos(P0); assert.equal(NIVEL.alta, 1); for (const x of [{ prog: '' }, { prot: 'alta' }, { mio: { prot: 100, grasa: 30 } }, { meta: { kg: 75, de: 80, f: hoy } }]) for (const k of ['kcal', 'prot', 'hid', 'grasa']) cerca(objetivos({ ...P0, ...x })[k], a[k], 1e-9);
  const d0 = objetivoDia(P0, 0), d1 = objetivoDia(P0, 1); cerca(d0.kcal / d1.kcal, 1.105, .01); cerca(d0.prot, d1.prot, 1e-9);
});
test('programa: ritmo exacto, proteína, suelo, a medias y manual', () => {
  const o = objetivos(P0), l = objetivos({ ...P0, pct: .25 }); cerca(l.ritmo, -.2, .01); assert.ok(l.kcal > o.kcal);
  for (const [k, f] of Object.entries(NIVEL)) assert.ok(objetivos({ ...P0, prot: k }).prot <= o.prot * f + .1, k);
  assert.ok(objetivos({ ...P0, pct: 1, suelo: 'bajo' }).kcal <= objetivos({ ...P0, pct: 1 }).kcal);
  const a = objetivos({ ...P0, prog: 'medias', mio: { prot: 150, grasa: 35 } }); cerca(a.prot, 150, .01); cerca(a.grasa * 9 / a.kcal, .35, .001); cerca(a.kcal, o.kcal, .01);
  const m = objetivos({ ...P0, prog: 'manual', mio: { kcal: 2300, prot: 150, grasa: 30 } }); cerca(m.kcal, 2300, .01);
  // Ni a mano se baja del mínimo, y un menor de edad no entra en déficit
  const poco = objetivos({ ...P0, prog: 'manual', mio: { kcal: 900, prot: 150, grasa: 30 } }); assert.ok(poco.kcal >= poco.basal && poco.avisos.length);
  for (const x of [{ edad: 16 }, { peso: 55 }]) { const n = { ...P0, ...x }, y = objetivos({ ...n, prog: 'manual', mio: { kcal: 1200, prot: 100, grasa: 30 }, suelo: 'bajo' }); cerca(y.kcal, y.gasto, 1); }
  for (const y of [m, a, poco]) cerca(4 * y.prot + 4 * y.hid + 9 * y.grasa, y.kcal * .964, 1);
});
test('el ritmo elegido mueve las calorías y los macros, y los macros cuadran en todo el recorrido', () => {
  for (const objetivo of ['perder', 'ganar']) for (const q of [{}, { sexo: 'm', peso: 60, altura: 165 }, { peso: 120 }]) {
    let antes = null; const p = { ...P0, ...q, objetivo }; for (let r = RANGO[objetivo].min; r <= RANGO[objetivo].max + .001; r += .05) {
      const o = objetivos(conRitmo(p, objetivo, r)); cerca(4 * o.prot + 4 * o.hid + 9 * o.grasa, o.kcal * .964, 1); if (antes) assert.ok(objetivo === 'perder' ? o.kcal <= antes + .01 : o.kcal >= antes - .01); antes = o.kcal;
      const pide = r / 100 * p.peso, hace = Math.abs(o.ritmo); assert.ok(hace <= pide + .001); if (hace < pide - .05) assert.ok(o.avisos.length, `${objetivo} ${r}: ${hace} de ${pide} sin avisar`);
    }
    assert.ok(Math.abs(objetivos(conRitmo(p, objetivo, RANGO[objetivo].max)).hid - objetivos(conRitmo(p, objetivo, RANGO[objetivo].min)).hid) > 15);
  }
  assert.equal(ritmoDe(P0), .5); assert.equal(ritmoDe({ ...P0, ritmo: 'rapido' }), .75); assert.equal(conRitmo(P0, 'perder', .5).pct, undefined); assert.equal(conRitmo({ ...P0, pct: .8 }, 'mantener', 0).pct, undefined);
  // Unas calorías a mano no harían caso al ritmo: pasan a salir solas y los macros se quedan
  const m = { ...P0, prog: 'manual', mio: { kcal: 2300, prot: 150, grasa: 30 } }, x = conRitmo(m, 'perder', .3); assert.deepEqual([x.prog, x.mio], ['medias', { prot: 150, grasa: 30 }]); assert.equal(conRitmo(m, 'perder', .5).prog, 'manual'); assert.equal(m.mio.kcal, 2300);
});
test('proteína y grasa: cada opción cambia lo suyo, con las mismas calorías', () => {
  for (const q of [{}, { sexo: 'm', peso: 60, altura: 165 }, { objetivo: 'ganar', peso: 100, altura: 185 }, { simple: 'n' }]) {
    const ps = ['baja', 'media', 'alta', 'muyalta'].map(prot => objetivos({ ...P0, ...q, prot })), gs = ['hidratos', 'equilibrada', 'grasas'].map(dieta => objetivos({ ...P0, ...q, dieta }));
    for (let i = 1; i < 4; i++) { assert.ok(ps[i].prot > ps[i - 1].prot * 1.05); cerca(ps[i].kcal, ps[0].kcal, .01); }
    for (let i = 1; i < 3; i++) { assert.ok(gs[i].grasa > gs[i - 1].grasa * 1.15 && gs[i].hid < gs[i - 1].hid * .95); cerca(gs[i].kcal, gs[0].kcal, .01); cerca(gs[i].prot, gs[0].prot, .01); }
  }
  // Ni la combinación más extrema deja sin hidratos ni baja del mínimo de grasa
  for (const prot of ['baja', 'muyalta']) for (const dieta of ['hidratos', 'grasas']) { const o = objetivos({ ...P0, sexo: 'm', peso: 54, altura: 160, actividad: 'poca', entrenos: [0, 0, 0, 0, 0, 0, 0], prot, dieta }); assert.ok(4 * o.hid >= o.kcal * .26 - 1 && o.grasa >= o.pesoRef * .7 - .1, JSON.stringify(o)); }
});
test('el menú cuadra con las doce combinaciones de proteína y grasa', () => {
  const t = [0, 0, 0, 0]; let n = 0;
  for (const dieta of ['equilibrada', 'hidratos', 'grasas']) for (const prot of ['baja', 'media', 'alta', 'muyalta']) {
    const e = M.vacio(), l = '2027-01-11'; e.personas = [{ ...M.nuevaPersona('A', { ...P0, dieta, prot }), id: 'aa' }, { ...M.nuevaPersona('B', { ...P0, sexo: 'm', peso: 60, altura: 165, objetivo: 'mantener' }), id: 'bb' }]; const s = e.semanas[l] = M.planificar(e, cat, l, {});
    for (const q of e.personas) for (let i = 0; i < 7; i++) { const m = M.macros(e, s, q, i); if (m.comidas.some(c => c.n && M.esCapricho(c.h))) continue; const o = M.metaDia(e, s, q, i), d = [o.kcal, o.prot, o.hid, o.grasa].map((g, j) => m.total[j] / g - 1); assert.ok(d[0] < .025 && d[0] > -.04, `${dieta} ${prot} día ${i}: energía ${d[0]}`); d.forEach((x, j) => t[j] += Math.abs(x)); n++; }
  }
  const [k, p, h, g] = t.map(x => x / n * 100); console.log(`  desvío medio: energía ${k.toFixed(1)} %, proteína ${p.toFixed(1)} %, hidratos ${h.toFixed(1)} %, grasa ${g.toFixed(1)} %`); assert.ok(k < 1.5 && p < 4 && h < 4.5 && g < 4.5);
});
test('mantenerse: dentro de 0,7 kg no se toca nada; fuera, se corrige hacia el peso elegido', () => {
  const p = { ...P0, objetivo: 'mantener' }, k = kg => objetivos({ ...p, meta: { kg, de: 80, f: hoy } }); cerca(k(80.5).kcal, objetivos(p).kcal, .01); assert.ok(k(77).kcal < objetivos(p).kcal && k(83).kcal > objetivos(p).kcal); assert.ok(objetivos(p).kcal - k(70).kcal < 200);
});
test('reparto: suma cero, no se dispara y la media de la semana no cambia', () => {
  const r = repartoDe([0, 0, 0, 0, 80, 900, -40]); assert.equal(r.reduce((a, b) => a + b, 0), 0);
  const p = { ...P0, rep: repartoDe([0, 0, 0, 0, 80, 150, 80]) }, o = objetivos(p), ds = M.DIAS.map((_, i) => objetivoDia(p, i)); cerca(ds.reduce((a, d) => a + d.kcal, 0) / 7, o.kcal, .01); assert.ok(ds[5].kcal > ds[0].kcal * 1.1);
  for (const d of ds) cerca(4 * d.prot + 4 * d.hid + 9 * d.grasa, d.kcal - o.kcal * .036, 1); const q = { ...P0, rep: [250, 250, 250, -250, -250, -250, 0] }; for (let i = 0; i < 7; i++) assert.ok(objetivoDia(q, i).hid > 0 && objetivoDia(q, i).grasa > 0);
});
test('fecha de llegada: solo si se va hacia el peso', () => {
  const p = { ...P0, meta: { kg: 76, de: 80, f: hoy } }, d = llegada(p), s = 4 / Math.abs(objetivos(p).ritmo) * 7; cerca(d, s, s * .06); assert.equal(llegada({ ...p, meta: { kg: 85, de: 80, f: hoy } }), null); assert.equal(llegada({ ...p, objetivo: 'mantener', meta: { kg: 80.4, de: 80, f: hoy } }), null);
});
test('gasto: se mide bien, los pasos solo aceleran y el historial guarda los huecos', () => {
  const pesos = [], comido = []; for (let i = 60; i >= 0; i--) { const f = M.sumaDias(hoy, -i); pesos.push({ f, kg: 82 - (60 - i) * .05 }); if (i) comido.push({ f, kcal: 2200, ok: i > 22 || i < 8 || i % 2 === 0 }); }
  const p = { ...P0, pesos, gasto: { k: 3000, f: hoy } }, r = estima(p, comido, hoy); cerca(r.visto, 2200 + .05 * 7700, 15);
  assert.equal(mideGasto(p, comido, hoy).k, 2850); assert.equal(mideGasto(p, comido, hoy, -100).k, 2775); assert.equal(mideGasto(p, comido, hoy, 200).k, 2850); // más pasos no frenan una bajada ni la agrandan
  const s = serieGasto(p, comido, M.sumaDias(hoy, -59), hoy); assert.equal(s.length, 60); assert.ok(!s[0].medido && s.at(-1).medido); assert.equal(s[0].k, s[1].k);
});
test('cambios, ritmo, balance y camino', () => {
  const s = Array.from({ length: 100 }, (_, i) => ({ f: M.sumaDias(hoy, i - 99), v: i })); assert.deepEqual(P.cambiosDe(s, hoy).map(x => x.dif), [3, 7, 14, 30, 90]); assert.equal(P.cambiosDe(s.slice(-10), hoy).at(-1).dif, null);
  cerca(P.ritmo(s.map(x => ({ f: x.f, t: 80 - x.v * .1 })), hoy), -.7, .001); assert.equal(P.ritmo([], hoy), null);
  const h = { comido: [1, 2, 3].map(i => ({ f: M.sumaDias(hoy, -i), kcal: 2000, tope: 2100, ok: i < 3 })), gasto: [1, 2, 3].map(i => ({ f: M.sumaDias(hoy, -i), k: 2500 })) }; assert.equal(P.balance(h, 'gasto', 30, hoy).dif, -500); assert.equal(P.balance(h, 'tope', 30, hoy).ds.length, 2); assert.equal(P.balance({ comido: [], gasto: [] }, 'tope', 30, hoy).dif, 0);
  const pesos = Array.from({ length: 29 }, (_, i) => ({ f: M.sumaDias(hoy, i - 28), kg: 80 - i * .1 })), k = P.camino({ ...P0, pesos, meta: { kg: 75, de: 80, f: M.sumaDias(hoy, -28) } }, hoy); assert.ok(k.hecho > .3 && k.hecho < .6 && k.fecha > hoy && !k.listo); assert.equal(k.semanas.length, 4); cerca(k.semanas.reduce((a, x) => a + x.dif, 80), k.ahora, .001);
  assert.ok(P.camino({ ...P0, pesos, meta: { kg: 79, de: 80, f: hoy } }, hoy).listo);
});
test('hábitos y ciclo', () => {
  const z = { dias: {}, regla: {}, med: {}, pasos: {} }, pesos = []; for (let i = 0; i < 40; i++) { const f = M.sumaDias(hoy, -i); z.dias[f] = [2000, 1, 1, 1, 2000, 1]; if (i % 2) pesos.push({ f, kg: 80 }); }
  const h = P.habitos({ perfil: { pesos } }, z, hoy); assert.equal(h.comida.dias, 30); assert.equal(h.peso.dias, 15); assert.ok(h.peso.racha >= 4 && h.peso.mejor >= h.peso.racha); assert.equal(P.habitos({ perfil: { pesos: [] } }, { dias: {} }, hoy).peso.racha, 0);
  for (const i of [60, 59, 58, 32, 31, 30, 4, 3]) z.regla[M.sumaDias(hoy, -i)] = 1; const c = P.ciclo(z, hoy); assert.deepEqual([c.van, c.media, c.siguiente], [4, 28, M.sumaDias(hoy, 24)]);
});
test('grasa con la cinta', () => { cerca(P.grasaCinta(P0, { cuello: 38, abdomen: 88 }), 18.7, 1); cerca(P.grasaCinta({ ...P0, sexo: 'm', altura: 165 }, { cuello: 32, cintura: 70, cadera: 96 }), 25, 2); assert.equal(P.grasaCinta(P0, { cuello: 38 }), null); assert.equal(P.grasaCinta({ ...P0, sexo: 'x' }, { cuello: 38, abdomen: 88 }), null); });
test('lo de este móvil se valida y no guarda basura', () => {
  const o = V.limpiaPrivado({ aa: { dias: { '2026-01-01': [2000, 1, 1, 1, 2000, 1], mal: 1, '2026-01-02': ['x'] }, med: { '2026-01-01': { cintura: '80', otra: 5, cuello: 9999 } }, pasos: { '2026-01-01': -4 }, ver: { fijos: ['fe', 'fe', '<b>'], micro: { fe: [1, 2, 3], ca: [1] }, ciclo: true } }, '<x>': {}, bb: null });
  assert.deepEqual(o, { aa: { dias: { '2026-01-01': [2000, 1, 1, 1, 2000, 1] }, med: { '2026-01-01': { cintura: 80 } }, ver: { fijos: ['fe'], micro: { fe: [1, 2, 3] }, ciclo: 1 } } }); assert.deepEqual(V.limpiaPrivado(null), {}); assert.equal(V.MEDIDAS.length, 24);
});
test('con un menú de verdad: historial, vitaminas y hojas', () => {
  const e = M.vacio(), h = M.lunesDe(M.iso(new Date())), l1 = M.sumaDias(h, -14), l2 = M.sumaDias(h, -7); e.personas = [{ ...M.nuevaPersona('A', structuredClone(P0)), id: 'aa' }]; for (const l of [l1, l2]) e.semanas[l] = M.planificar(e, cat, l, {}); M.ponerAlDia(e, h); const q = e.personas[0], z = V.de('aa');
  K.apunta(q, M.sumaDias(l1, 5), { m: 'M', t: '=HOLA;"x"', n: [100, 0, 25, 0], u: '1' }); K.apunta(q, M.sumaDias(l1, 6), { m: 'M', t: 'Atracón', n: [6000, 0, 25, 0], u: '1' });
  assert.ok(P.apuntaDias(e, q, z, h)); assert.ok(!P.apuntaDias(e, q, z, h)); assert.equal(Object.keys(z.dias).length, 14);
  // Al borrarse una semana del menú, lo anotado sigue ahí
  const antes = JSON.stringify(z.dias), s = e.semanas[l1], di = q.diario; delete e.semanas[l1]; q.diario = {}; P.apuntaDias(e, q, z, h); assert.equal(JSON.stringify(z.dias), antes); e.semanas[l1] = s; q.diario = di;
  const ds = P.microsDias(e, q, h, 14); assert.equal(ds.length, 13); // el del atracón no cuenta: casi todo es desconocido
  for (const n of NUTRIENTES) { const v = ds.reduce((a, d) => a + P.totalDe(d, n.k), 0) / ds.length; assert.ok(Number.isFinite(v) && v > 0, n.k); } const fib = ds.reduce((a, d) => a + P.totalDe(d, 'fibra'), 0) / ds.length; assert.ok(fib > 15 && fib < 70, fib);
  const a = P.aportan(ds, 'fe'); assert.equal(a.alimentos.length, 3); cerca(a.momentos.reduce((t, x) => t + x.parte, 0), 1, 1e-9);
  for (const k of ['todo', 'comidas', 'micros', 'medidas']) { const t = P.hojaDe(k, e, q, z, h, 30); assert.ok(t.startsWith('\uFEFFFecha') && !/NaN|undefined/.test(t), k); } assert.match(P.hojaDe('comidas', e, q, z, h, 30), /"'=HOLA;""x"""/);
});
test('una pausa no corta la racha', () => {
  const hoy = '2027-03-01', z = { dias: {} }; for (let i = 1; i <= 35; i++) if (i < 8 || i > 14) z.dias[M.sumaDias(hoy, -i)] = [2000, 1, 1, 1, 2000, 1];
  const q = { perfil: { pesos: [] } }, par = f => f >= M.sumaDias(hoy, -14) && f < M.sumaDias(hoy, -7), a = P.habitos(q, z, hoy).comida, b = P.habitos(q, z, hoy, 30, par).comida; assert.equal(a.racha, 1); assert.equal(b.racha, 4); assert.equal(b.mejor, 4);
});
