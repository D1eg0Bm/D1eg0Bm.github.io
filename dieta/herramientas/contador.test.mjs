import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import * as M from '../motor.js'; import * as K from '../contador.js'; import * as N from '../nutricion.js'; import { FUERA } from '../datos/fuera.js';
const cat = JSON.parse(readFileSync(new URL('../datos/catalogo.json', import.meta.url))), L = '2027-01-11';
const P = (x = {}) => ({ sexo: 'h', edad: 28, altura: 178, peso: 78, objetivo: 'perder', actividad: 'media', entrenos: [1, 0, 1, 0, 1, 0, 0], pesos: [], ...x });
const casa = x => { const e = M.vacio(); e.personas = [{ ...M.nuevaPersona('A', P(x)), id: 'aa' }, { ...M.nuevaPersona('B', P({ sexo: 'm', peso: 60, altura: 165 })), id: 'bb' }]; e.semanas[L] = M.planificar(e, cat, L); return e; };
const cerca = (a, b, m = .5) => assert.ok(Math.abs(a - b) <= m, `${a} ${b}`);

test('los macros del objetivo suman su energía, con cualquier dieta', () => {
  for (const dieta of [undefined, 'equilibrada', 'hidratos', 'grasas']) for (const x of [{}, { sexo: 'm', peso: 52, altura: 158, actividad: 'poca' }, { peso: 120 }, { grasa: 14 }, { simple: 'n' }, { edad: 70, entrenos: [0, 0, 0, 0, 0, 0, 0] }]) {
    const o = N.objetivos(P({ dieta, ...x })); cerca(4 * o.prot + 4 * o.hid + 9 * o.grasa, o.kcal * .964, 1); assert.ok(o.hid > 60 && o.grasa * 9 / o.kcal >= .2, JSON.stringify(o));
    const s = [0, 1, 2, 3, 4, 5, 6].map(i => N.objetivoDia(P({ dieta, ...x }), i)); cerca(s.reduce((t, d) => t + d.kcal, 0) / 7, o.kcal, 1); assert.ok(s[0].hid >= s[1].hid);
  }
  const g = d => N.objetivos(P({ dieta: d })); assert.ok(g('hidratos').hid > g('equilibrada').hid && g('grasas').grasa > g('equilibrada').grasa); assert.equal(g('hidratos').prot, g('grasas').prot);
});
test('nunca recorta más de lo seguro', () => {
  for (const sexo of 'hm') for (const peso of [45, 55, 70, 100, 140]) for (const actividad of ['poca', 'alta']) for (const ritmo of ['suave', 'rapido']) {
    const o = N.objetivos(P({ sexo, peso, actividad, ritmo })); assert.ok(o.kcal >= Math.min(o.gasto, 30 * o.ffm + o.ejercicio) - 1 && o.kcal >= o.gasto * .749 && o.kcal <= o.gasto + 1, `${sexo} ${peso} ${o.kcal}`);
  }
  for (const x of [{ edad: 16 }, { peso: 52 }, { grasa: 6 }]) { const o = N.objetivos(P(x)); assert.ok(o.avisos.length); cerca(o.kcal, o.gasto); }
});
test('el diario cuenta lo comido, lo que falta y lo de fuera', () => {
  const e = casa(), q = e.personas[0], f = M.sumaDias(L, 1); let c = K.cuenta(e, q, f, f);
  assert.equal(c.comido[0], 0); assert.ok(c.queda[0] <= c.meta.kcal * 1.005); assert.ok(c.ok);
  K.ponParte(q, f, 'D', { c: 1 }); c = K.cuenta(e, q, f, f); assert.ok(c.comido[0] > 0); const D = c.comido[0];
  K.ponParte(q, f, 'D', { q: .5 }); c = K.cuenta(e, q, f, f); cerca(c.comido[0], D / 2);
  const u = K.apunta(q, f, { m: 'C', t: 'Cerveza', n: [150, 1, 12, 0], q: 2 }); c = K.cuenta(e, q, f, f); cerca(c.comido[0], D / 2 + 300);
  assert.equal(K.cuenta(e, e.personas[1], f, f).comido[0], 0); K.quita(q, f, u); K.ponParte(q, f, 'D', { q: 1, c: 0 }); assert.deepEqual(q.diario, {});
  // Al día siguiente, lo del menú se da por comido; si come fuera y no lo apunta, el día no vale para medir
  c = K.cuenta(e, q, f, M.sumaDias(f, 1)); assert.equal(c.queda[0], 0); assert.ok(c.ok);
  M.comerFuera(e, cat, e.semanas[L], 1, 'C', L, 'aa'); c = K.cuenta(e, q, f, M.sumaDias(f, 1)); assert.deepEqual(c.faltan, ['C']); assert.ok(!c.ok); cerca(c.meta.kcal, N.objetivoDia(q.perfil, 1).kcal);
  const w = K.apunta(q, f, { m: 'C', t: 'Menú del día', u: '2 platos', n: [1150, 48, 115, 55] }); { const x = K.cuenta(e, q, f, f).comidas[1].xs[0]; assert.equal(x.id, w); assert.equal(x.u, '2 platos'); } assert.ok(K.cuenta(e, q, f, M.sumaDias(f, 1)).ok);
});
test('si te pasas, el resto del día se ajusta y no se pasa del tope', () => {
  const e = casa(), q = e.personas[0], f = M.sumaDias(L, 2); assert.equal(K.reajuste(K.cuenta(e, q, f, f)), null);
  K.apunta(q, f, { m: 'M', t: 'Helado', n: [400, 5, 32, 14] }); let c = K.cuenta(e, q, f, f), r = K.reajuste(c); assert.ok(r && r.f < 1 && r.pasa > 200);
  for (const m of r.ms) K.ponParte(q, f, m, { q: r.f }); c = K.cuenta(e, q, f, f); assert.ok(c.comido[0] + c.queda[0] <= c.meta.kcal * 1.012, `${c.comido[0] + c.queda[0]} ${c.meta.kcal}`); assert.equal(K.reajuste(c), null);
  for (const u in q.diario[f].x) K.quita(q, f, u); r = K.reajuste(K.cuenta(e, q, f, f)); assert.equal(r.f, 1); assert.equal(r.pasa, 0);
});
test('el capricho cuenta, y no se pide recortar más de lo que ya se ha recortado', () => {
  const e = casa(), s = e.semanas[L]; M.cambiar(e, cat, s, 3, 'C', 'p-pizza-jamon'); const f = M.sumaDias(L, 3);
  for (const q of e.personas) {
    const c = K.cuenta(e, q, f, f); assert.ok(c.queda[0] <= c.meta.kcal * 1.04 + c.sobra, `${c.queda[0]} ${c.meta.kcal}`); assert.ok((K.reajuste(c)?.f ?? 1) >= .9); assert.ok(c.comidas[1].cap && c.comidas[1].n[0] > 700);
    const d = K.cuenta(e, q, f, M.sumaDias(f, 1)); cerca(K.diasComidos(e, q, M.sumaDias(f, 1), 1)[0].kcal, d.comido[0]); assert.ok(d.comido[0] > 1500);
  }
  const q = e.personas[0]; K.apunta(q, f, { m: 'M', t: 'Helado', n: [400, 5, 32, 14] }); assert.ok(K.reajuste(K.cuenta(e, q, f, f)).f < 1);
});
test('el gasto medido se acerca al de verdad, sin saltos y sin inventar', () => {
  const simula = (real, dias, ruido = .6) => { const p = P(), come = 2000; let kg = 78, a = 7; const az = () => (a = a * 16807 % 2147483647) / 2147483647 - .5, c = []; for (let i = 0; i < dias; i++) { const f = M.sumaDias(L, i); p.pesos.push({ f, kg: Math.round((kg + az() * 2 * ruido) * 10) / 10 }); c.push({ f, kcal: come + az() * 200, ok: true }); kg += (come - real) / N.KG; } return [p, c]; };
  { const [p, c] = simula(2600, 8); const r = N.mideGasto(p, c, M.sumaDias(L, 8)); assert.ok(!r.listo && r.faltan.dias > 0); }
  for (const real of [2200, 2600, 3000]) { // revisión cada semana durante tres meses
    const [p, c] = simula(real, 90); const todos = p.pesos; let antes = N.objetivos(p).gasto;
    for (let i = 14; i < 90; i += 7) { const hoy = M.sumaDias(L, i), r = N.mideGasto({ ...p, pesos: todos.slice(0, i + 1) }, c, hoy); assert.ok(r.listo); assert.ok(r.k - antes <= 103 && antes - r.k <= 153, `${antes} ${r.k}`); p.gasto = { k: r.k, f: hoy }; antes = r.k; }
    console.log('    gasto de verdad', real, '· medido', p.gasto.k); assert.ok(p.gasto.k > real - 180 && p.gasto.k < real + 90); // si falla, mejor por abajo
  }
  const [p, c] = simula(2600, 28); assert.ok(!N.mideGasto(p, c.map(x => ({ ...x, ok: false })), M.sumaDias(L, 28)).listo);
});
test('la tendencia del peso quita el vaivén', () => {
  const t = N.tendencia([78, 79, 77.6, 78.8, 77.4, 78.5].map((kg, i) => ({ f: M.sumaDias(L, i), kg }))); assert.ok(Math.max(...t.slice(1).map((x, i) => Math.abs(x.t - t[i].t))) < .25);
});
test('se encuentra lo que se come fuera, los alimentos y los platos', () => {
  const q = casa().personas[0], hay = t => K.busca(q, t).map(x => x.t);
  assert.equal(hay('cerveza')[0], 'Cerveza'); assert.ok(hay('hamburguesa').length > 3); assert.ok(hay('platanos').includes('Plátano')); assert.ok(hay('coca cola').includes('Refresco')); assert.ok(hay('paella').length); assert.deepEqual(hay('de la'), []); assert.deepEqual(hay('zzz'), []);
  K.apunta(q, L, { m: 'C', t: 'Mi batido', n: [300, 30, 30, 5], q: 1, u: '1 vaso' }); assert.equal(hay('batido')[0], 'Mi batido'); assert.equal(K.habituales(q)[0].t, 'Mi batido');
  for (const x of FUERA) { const [k, p, h, g] = x.n, s = 4 * p + 4 * h + 9 * g; assert.ok(s <= k * 1.12 + 6, `${x.nombre} ${k} ${s}`); if (!/cerveza|clara|vino|tinto|sangr|cava|vermut|sidra|copa|chupito|mojito/i.test(x.nombre)) assert.ok(s >= k * .88 - 6, `${x.nombre} ${k} ${s}`); }
});
test('el diario guardado se valida', () => {
  const d = { '2027-01-11': { C: { q: 9 }, N: { q: .5, c: 1 }, x: { ab: { m: 'C', t: ' Pan  con <b> ', n: [100, 1, 2, 3], q: 1, h: 5 }, mal: { m: 'Z', n: [1, 2, 3, 4] }, ma2: { m: 'C', n: [1, 'a', 3, 4] } }, no: 1 }, nada: {}, '2027-01-12': {} }, x = K.limpiaDiario(d);
  assert.deepEqual(x, { '2027-01-11': { N: { q: .5, c: 1 }, x: { ab: { m: 'C', t: 'Pan con <b>', n: [100, 1, 2, 3], q: 1, h: 5 } }, no: 1 } }); assert.deepEqual(K.limpiaDiario(x), x); assert.deepEqual(K.limpiaDiario(null), {});
});
test('unos gramos de aceite siguen siendo unos gramos al volver a abrir la app', () => {
  const hoy = M.iso(new Date()), q = { diario: {} }; K.apunta(q, hoy, { m: 'C', t: 'Aceite', n: [899, 0, 0, 100], q: .04 }, 'aaa');
  assert.equal(K.limpiaDiario(q.diario)[hoy].x.aaa.q, .04);
});
test('cambiar de objetivo no cambia los días de antes', () => {
  const p = { sexo: 'h', edad: 30, altura: 178, peso: 80, objetivo: 'perder', actividad: 'media', entrenos: [0, 0, 0, 0, 0, 0, 0], pesos: [] }, q = { id: 'aaa', perfil: p }, e = { semanas: {}, personas: [q] };
  const a = K.cuenta(e, q, '2026-12-20', '2027-01-01').meta.kcal; q.hist = [{ f: '2026-12-30', p }]; q.perfil = { ...p, objetivo: 'ganar' };
  assert.equal(K.cuenta(e, q, '2026-12-20', '2027-01-01').meta.kcal, a); assert.ok(K.cuenta(e, q, '2026-12-30', '2027-01-01').meta.kcal > a + 200);
});
