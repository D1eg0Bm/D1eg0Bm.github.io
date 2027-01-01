// node --test dieta/herramientas/
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as M from '../motor.js';
import { poner } from './precios.mjs';
import { temperatura, deMes } from '../estacion.js';
import { ALIMENTOS as A } from '../datos/alimentos.js';
import { RECETAS, POR_ID } from '../datos/recetas.js';
import { CAPAS, DENTRO } from '../datos/acompana.js';
import { capasDe } from '../cambios.js';
const cat = JSON.parse(readFileSync(new URL('../datos/catalogo.json', import.meta.url)));
const L = '2026-12-28';
const perfil = (x = {}) => ({ sexo: 'h', edad: 28, altura: 178, peso: 75, objetivo: 'ganar', actividad: 'media', entrenos: [1, 0, 1, 0, 1, 0, 0], ...x });
const nuevo = (p, g = {}) => { const e = M.vacio(), q = { ...M.nuevaPersona('Yo', perfil(p)), id: 'yo' }; q.gustos = g; e.personas.push(q); return e; };
const yo = e => e.personas[0], casa = (...a) => nuevo(...a);
// Los huecos de un día: comida y cena compartidas, desayuno y merienda de cada uno
const huecos = d => M.MOMENTOS.flatMap(m => M.compartido(m) ? [[d[m], m, null]] : Object.entries(d[m]).map(([p, h]) => [h, m, p]));
const compraTodo = (e, sem, dia = L) => M.comprado(e, cat, sem, M.lista(e, cat, sem).filter(x => x.id), dia);
const plan0 = new Map(), planifica = (e, o = {}) => { const q = JSON.stringify([e, o]); if (!plan0.has(q)) plan0.set(q, M.planificar(e, cat, L, o)); return structuredClone(plan0.get(q)); };
const PERFILES = [{}, { sexo: 'm', peso: 55, altura: 162, objetivo: 'perder', actividad: 'poca' }, { peso: 110, altura: 185, objetivo: 'perder' }, { sexo: 'm', edad: 60, peso: 68, altura: 165, objetivo: 'mantener', entrenos: [0, 0, 0, 0, 0, 0, 0] }, { peso: 88, altura: 190, actividad: 'alta', entrenos: [1, 1, 1, 1, 1, 1, 0] }];

test('todos los alimentos tienen producto y todas las recetas son válidas', () => {
  for (const k in A) assert.ok(cat.porAlimento[k]?.length, k);
  for (const r of RECETAS) for (const i of r.ing) assert.ok(A[i.k], r.id + i.k);
  const temp = new Set(Object.values(A).flatMap(a => a.temp ? a.ids : [])); // la fruta de temporada va sin precio ni código
  for (const [id, p] of Object.entries(cat.productos)) if (!temp.has(id)) assert.ok(p.g > 0 && p.p > 0 && p.nota >= 0 && p.nota <= 100 && p.ean, p.n);
});
test('la semana tiene 7 comidas y 7 cenas, con desayunos y meriendas repetidos', () => {
  for (const p of PERFILES) for (const modo of ['barata', 'normal', 'disfrutar']) {
    const e = nuevo(p), s = planifica(e, { modo });
    for (const m of 'DCMN') assert.equal(s.dias.filter(d => (M.compartido(m) ? d[m] : d[m].yo).r).length, 7);
    assert.ok(new Set(s.dias.map(d => d.D.yo.r)).size <= 2);
    s.dias.forEach(d => assert.notEqual(d.C.r, d.N.r));
    const v = {}; s.dias.forEach(d => ['C', 'N'].forEach(m => v[d[m].r] = (v[d[m].r] || 0) + 1));
    assert.ok(Math.max(...Object.values(v)) <= 3, JSON.stringify(v));
  }
});
test('cada día aporta la energía y la proteína del objetivo', () => {
  let peorK = 0, peorP = 9;
  for (const p of PERFILES) {
    const e = nuevo(p), s = planifica(e), o = M.objetivos(yo(e).perfil);
    let K = 0, P = 0;
    for (const d of s.dias) { const n = huecos(d).map(([h]) => M.nutre(h.ing)).reduce((a, b) => a.map((x, i) => x + b[i])); K += n[0] / 7; P += n[1] / 7; }
    console.log('   ', JSON.stringify(p).slice(0, 60), (K / o.kcal).toFixed(2), (P / o.prot).toFixed(2), Math.round(o.kcal), Math.round(o.prot)); peorK = Math.max(peorK, Math.abs(K / o.kcal - 1)); peorP = Math.min(peorP, P / o.prot); if (o.entrenos >= 2) assert.ok(P / Math.min(yo(e).perfil.peso, 27 * (yo(e).perfil.altura / 100) ** 2) >= 1.4, 'proteína por debajo del rango recomendado');
  }
  console.log('  desviación máxima de energía', peorK.toFixed(3), '· proteína mínima', peorP.toFixed(2));
  assert.ok(peorK < .12 && peorP > .88);
});
test('se cumplen las raciones semanales de pescado, legumbre y carne roja', () => {
  for (const p of PERFILES) { const b = M.balance(planifica(nuevo(p))); assert.ok(b.pescado >= 3 && b.azul >= 1 && b.legumbre >= 3 && b.roja <= 3, JSON.stringify(b)); }
});
test('nunca aparece un alimento vetado', () => {
  const g = { pollo: 0, salmon: 0, huevo: 0, brocoli: 0, garbanzo: 0, platano: 0 }, s = M.planificar(nuevo({}, g), cat, L);
  for (const d of s.dias) for (const [h] of huecos(d)) for (const k in h.ing) assert.ok(!(k in g), k);
});
test('lo que encanta sale más', () => {
  const cuenta = g => { const s = M.planificar(nuevo({}, g), cat, L); return s.dias.flatMap(d => [d.C.r, d.N.r]).filter(r => POR_ID[r].ing.some(i => i.k === 'pollo' && i.r)).length; };
  assert.ok(cuenta({ pollo: 4 }) > cuenta({ pollo: 1 }));
});
test('la semana barata cuesta menos', () => {
  const eur = modo => { let t = 0; for (const vuelta of [0, 1, 2]) { const e = nuevo(), s = planifica(e, { modo, vuelta }); t += M.lista(e, cat, s).reduce((a, x) => a + x.coste, 0); } return t / 3; };
  const b = eur('barata'), n = eur('normal'), d = eur('disfrutar'); console.log('  €', b.toFixed(0), n.toFixed(0), d.toFixed(0)); assert.ok(b < n * .93 && n <= d * 1.1);
});
test('el estilo pedido se respeta', () => {
  const s = M.planificar(nuevo(), cat, L, { estilo: { '1N': 'E', '5C': 'D', '2C': 'R' } });
  assert.ok(POR_ID[s.dias[1].N.r].estilo.includes('E') && POR_ID[s.dias[5].C.r].estilo.includes('D') && POR_ID[s.dias[2].C.r].estilo.includes('R'));
});
test('la carne y el pescado comprados se gastan casi enteros', () => {
  let c = 0, u = 0;
  for (const vuelta of [0, 1, 2, 3, 4, 5]) for (const p of PERFILES) { const e = nuevo(p), s = M.planificar(e, cat, L, { vuelta }); for (const x of M.lista(e, cat, s)) if ([1, 2].includes(A[x.k].pasillo)) { c += x.n * cat.productos[x.id].g; u += x.falta; } }
  console.log('  aprovechado', (u / c).toFixed(2)); assert.ok(u / c > .8);
});
test('comprar cubre la semana, y al terminar no falta nada', () => {
  for (const p of PERFILES) {
    const e = nuevo(p), s = planifica(e); e.semanas[L] = s; compraTodo(e, s);
    assert.equal(M.lista(e, cat, s).length, 0);
    s.dias.forEach((d, i) => huecos(d).forEach(([h, m, q]) => { assert.deepEqual(M.faltanPara(e, s, h.ing, h), []); M.cocinado(e, s, i, m, q); }));
    assert.ok(e.stock.every(l => l.g > 0));
  }
});
test('comer fuera antes de comprar reduce la lista', () => {
  const e = nuevo(), s = planifica(e), t = () => M.lista(e, cat, s).reduce((a, x) => a + x.falta, 0), a = t();
  M.comerFuera(e, cat, s, 2, 'C', L); assert.ok(t() < a);
});
test('comer fuera después de comprar no pierde comida y el resto sigue cubierto', () => {
  let movidos = 0;
  for (const p of PERFILES) for (let i = 0; i < 7; i++) for (const m of ['C', 'N']) {
    const e = nuevo(p), s = planifica(e); compraTodo(e, s);
    const antes = M.stockTotal(e), r = M.comerFuera(e, cat, s, i, m, L); if (r.movido) movidos++;
    const desp = M.stockTotal(e);
    for (const k in antes) assert.ok(Math.abs(antes[k] - (desp[k] || 0)) < 5, k);
    assert.equal(M.lista(e, cat, s).length, 0, JSON.stringify(M.lista(e, cat, s)));
    assert.ok(r.guardado.length > 0); s.dias.forEach(d => huecos(d).forEach(([h]) => { for (const g of Object.values(h.ing)) assert.ok(g > 0); }));
  }
  console.log('  platos adelantados', movidos); assert.ok(movidos > 0);
});
test('lo que sobra se descuenta de la compra siguiente', () => {
  const e = nuevo(), s = planifica(e); compraTodo(e, s); M.comerFuera(e, cat, s, 3, 'C', L);
  s.dias.forEach((d, i) => huecos(d).forEach(([, m, q]) => M.cocinado(e, s, i, m, q)));
  const L2 = M.sumaDias(L, 7), s2 = M.planificar(e, cat, L2), con = M.lista(e, cat, s2).reduce((a, x) => a + x.coste, 0);
  const sin = M.lista({ ...e, stock: [] }, cat, s2).reduce((a, x) => a + x.coste, 0); assert.ok(con < sin);
});
const delDia = (e, s, i, q = yo(e)) => M.MOMENTOS.map(m => M.compartido(m) ? s.dias[i][m] : s.dias[i][m][q.id]).flatMap((h, j) => h.r && !h.fuera ? M.reparto(e, h, M.MOMENTOS[j], q.id).filter(x => x.p.id === q.id).map(x => M.nutre(x.ing)) : []).reduce((a, b) => a.map((x, j) => x + b[j]), [0, 0, 0, 0, 0]);
test('sustituir un ingrediente mantiene la proteína del día', () => {
  const e = nuevo(), s = planifica(e); M.cambiar(e, cat, s, 1, 'C', 'pollo-arroz'); const a = delDia(e, s, 1)[1];
  M.sustituir(e, cat, s, 1, 'C', 'pollo', 'pavo'); assert.ok(s.dias[1].C.ing.pavo && !s.dias[1].C.ing.pollo); assert.ok(Math.abs(delDia(e, s, 1)[1] - a) < 8);
  M.sustituir(e, cat, s, 1, 'C', 'pavo', 'pollo'); assert.deepEqual(s.dias[1].C.subs, {});
});
test('sin existencias se pasa al siguiente mejor y después se avisa', () => {
  const e = nuevo(), s = planifica(e); const x = M.lista(e, cat, s)[0]; s.compra.nohay[x.k] = [x.id];
  const y = M.lista(e, cat, s).find(z => z.k === x.k); assert.notEqual(y.id, x.id);
  s.compra.nohay[x.k] = cat.porAlimento[x.k]; assert.equal(M.lista(e, cat, s).find(z => z.k === x.k).id, null);
});
test('menores y personas con peso bajo no reciben recorte', () => {
  assert.ok(M.objetivos(perfil({ edad: 16, objetivo: 'perder' })).avisos.length);
  assert.ok(M.objetivos(perfil({ peso: 52, objetivo: 'perder' })).avisos.length);
});
test('semana empezada a medias y perfiles extremos', () => {
  const s = M.planificar(nuevo(), cat, L, { inicio: 3 }); assert.ok(s.dias.slice(0, 3).every(d => d.C.fuera && !d.C.r)); assert.ok(s.dias[3].C.r);
  const fuera = {}; for (let i = 0; i < 7; i++) for (const m of 'DCMN') fuera[i + m] = 1;
  assert.equal(M.lista(nuevo(), cat, M.planificar(nuevo(), cat, L, { fuera })).length, 0);
  assert.throws(() => M.planificar(nuevo({}, Object.fromEntries(Object.keys(A).map(k => [k, 0]))), cat, L), /sin-platos/);
});
test('los enlaces rechazan datos manipulados', () => {
  const id = cat.porAlimento.pollo[0];
  assert.deepEqual(M.leerItems(cat, M.descodifica(M.codifica({ v: 1, f: L, i: [['pollo', id, 2]] }))).items, [{ k: 'pollo', id, n: 2 }]);
  const todo = Object.entries(cat.porAlimento).map(([k, v], j) => [k, v[v.length - 1], j % 49 + 1]), u = M.enlace(L, todo, ['pollo']), o = M.leerEnlace(cat, u);
  assert.match(u, /^[0-9A-Za-z-]+$/); assert.equal(o.f, L); assert.deepEqual(o.no, ['pollo']); assert.deepEqual(o.items.map(x => [x.k, x.id, x.n]), todo);
  assert.ok(M.enlace(L, todo.slice(0, 35).map(x => [x[0], x[1], 2])).length < 200); assert.equal(M.leerEnlace(cat, M.codifica({ v: 1, f: L, i: [['pollo', id, 2]] })).items[0].n, 2);
  assert.equal(M.leerEnlace(cat, ''), null); assert.deepEqual(M.leerEnlace(cat, '1zzzz<b>A-<b>').items, []); assert.deepEqual(M.leerEnlace(cat, '1zzzz<b>A-<b>').no, []);
  const ex = M.leerExtra(cat, [{ t: '  Papel   higiénico XL (2x1) ñ-🧻', n: 3 }, { id, n: 2 }, { t: '' }, { t: '<b>', n: 99, ya: 1 }, { id: 'nada' }]);
  assert.deepEqual(ex.map(x => [x.t, x.id, x.n]), [['Papel higiénico XL (2x1) ñ-🧻', '', 3], [cat.productos[id].n, id, 2], ['<b>', '', 20]]);
  const w = M.enlace(L, [['pollo', id, 2]], ['pavo'], ex), z = M.leerEnlace(cat, w); assert.match(w, /^[0-9A-Za-z-]+$/);
  assert.deepEqual(z.extra.map(x => [x.t, x.id, x.n]), ex.map(x => [x.t, x.id, x.n])); assert.deepEqual(z.no, ['pavo']); assert.equal(z.items.length, 1);
  const q = M.vacio(); M.anadirExtra(q, cat, { t: 'Agua' }); M.anadirExtra(q, cat, { t: 'agua ' }); M.anadirExtra(q, cat, { id }); assert.deepEqual(q.extra.map(x => x.n), [2, 1]);
  M.comprarExtra(q, cat, [q.extra[1]], L); assert.equal(q.stock[0].k, 'pollo'); assert.equal(q.stock[0].g, cat.productos[id].g); assert.equal(q.extra.length, 1);
  assert.equal(M.descodifica('%%%'), null); assert.equal(M.leerItems(cat, { v: 1, f: '<b>', i: [] }), null);
  assert.equal(M.leerItems(cat, { v: 1, f: L, i: [['__proto__', id, 1], ['pollo', 'x', 1], ['pollo', id, 1e9]] }).items.length, 0);
});
test('las semanas pasadas se dan por comidas y las fechas aguantan el cambio de hora', () => {
  const e = nuevo(), s = planifica(e); e.semanas[L] = s; compraTodo(e, s); M.ponerAlDia(e, M.sumaDias(L, 2));
  assert.equal(s.dias[1].N.hecho, 1); assert.equal(s.dias[2].D.yo.hecho, 0); assert.equal(s.dias[1].D.yo.hecho, 1);
  assert.equal(M.entre('2026-03-23', '2026-03-30'), 7); assert.equal(M.lunesDe('2027-01-03'), L);
});
test('no se repite proteína el mismo día y las sustituciones tienen sentido', () => {
  let rep = 0; for (const p of PERFILES) planifica(nuevo(p)).dias.forEach(d => { const q = r => POR_ID[r].ing.filter(i => i.r === 'p').map(i => i.k); if (q(d.C.r).some(k => q(d.N.r).includes(k))) rep++; });
  console.log('  días con la misma proteína dos veces', rep, 'de 35'); assert.ok(rep <= 2);
  const g = nuevo().personas; assert.deepEqual(M.equivalentes(g, 'ajo'), []); assert.ok(M.equivalentes(g, 'merluza').includes('lubina')); assert.deepEqual(M.equivalentes(g, 'prepLentejas'), []);
});

test('los platos sin marcar salen sin pedirlo, y «No» los quita', () => {
  const nuevos = s => s.dias.flatMap(d => huecos(d).map(([h]) => h.r)).filter(r => r && POR_ID[r].o && !POR_ID[r].cap);
  for (const p of PERFILES) { const n = nuevos({ dias: planifica(nuevo(p)).dias.map(d => ({ ...d, D: d.C, M: d.C })) }); assert.ok(new Set(n).size >= 5, n.join()); }
  const e = nuevo(), q = yo(e); M.marcar(q, 't-pisto', 1); M.marcar(q, 'w-larb', -1); assert.equal(M.marcaDe(q, 't-pisto'), 1); assert.equal(M.marcaDe(q, 'w-larb'), -1); assert.ok(!M.permitida(q, POR_ID['w-larb']));
  q.notas['w-larb'] = -2; assert.equal(M.marcaDe(q, 'w-larb'), -1); assert.ok(!M.permitida(q, POR_ID['w-larb'])); M.marcar(q, 't-pisto', 2); // un «No me gusta» de antes también es un «No»
  assert.equal(M.marcaDe(q, 't-pisto'), 2);
  for (const r of RECETAS) if (!r.o) M.marcar(q, r.id, -2); // aunque digas que no a todo lo de antes, hay menú
  assert.equal(M.planificar(e, cat, L).dias.filter(d => d.C.r && d.N.r && d.D.yo.r && d.M.yo.r).length, 7);
  M.marcar(q, 'w-larb', 0); assert.equal(M.marcaDe(q, 'w-larb'), 0);
});
test('«No» no sale nunca, «Me gusta» sale y «Top» sale algo más, también en desayunos y meriendas', () => {
  const n = {}, t = {};
  for (let v = 0; v < 4; v++) { // con una sola persona, el azar manda demasiado
    const e = nuevo(), q = yo(e);
    for (const m of ['C', 'D', 'M']) RECETAS.filter(r => !r.cap && r.m.includes(m)).sort((a, b) => a.id < b.id ? -1 : 1).forEach((r, i) => { const k = [2, 1, -1, 1, 0, 0, 1, 0, 0, 0][(i + v) % 10]; M.marcar(q, r.id, k); (n[m] ??= {})[k] = (n[m][k] || 0) + 1; });
    for (let w = 0; w < 4; w++) { const l = M.sumaDias(L, 7 * w), s = M.planificar(e, cat, l); e.semanas[l] = s; for (const d of s.dias) for (const [h, m] of huecos(d)) { if (M.esCapricho(h)) continue; const g = m === 'N' ? 'C' : m, k = M.marcaDe(q, h.r); (t[g] ??= {})[k] = (t[g][k] || 0) + 1; } }
  }
  for (const m of ['C', 'D', 'M']) { const x = k => (t[m][k] || 0) / n[m][k]; console.log('  ', m, 'por plato: Top', x(2).toFixed(2), 'Me gusta', x(1).toFixed(2), 'sin marcar', x(0).toFixed(2)); assert.equal(t[m][-1], undefined); assert.ok(x(1) > 0 && x(2) > 1.1 * x(1) && x(1) > x(0) * .95, m); if (m === 'C') assert.ok(x(2) < 3.5 * x(0), 'los Top, con medida'); }
});
test('al marcar «No», el plato sale también de la semana ya hecha y el día cuadra', () => {
  for (const comprada of [false, true]) {
    const e = nuevo(), s = M.planificar(e, cat, L), q = yo(e); e.semanas[L] = s; if (comprada) M.comprado(e, cat, s, M.lista(e, cat, s).filter(x => x.id), L);
    const no = [s.dias[3].C.r, s.dias[5].D.yo.r, s.dias[4].M.yo.r, capr(s)[0].r]; s.dias[0].D.yo.hecho = true; const antes = s.dias[0].D.yo.r;
    for (const id of no) M.marcar(q, id, -1); assert.ok(M.quitaNo(e, cat, s, 1).length >= 4); assert.deepEqual(M.quitaNo(e, cat, s, 1), []); assert.equal(s.dias[0].D.yo.r, antes);
    for (const { h, dia } of M.activos(s)) if (dia > 0) assert.ok(!no.includes(h.r), h.r);
    assert.equal(new Set(s.dias.slice(1).map(d => d.D.yo.r)).size, 2);
    if (!comprada) for (let i = 1; i < 7; i++) { const x = M.macros(e, s, q, i); assert.ok(Math.abs(x.total[0] / x.meta.kcal - 1) < .06, `${i} ${x.total[0]} ${x.meta.kcal}`); }
  }
});
test('con todo el recetario aprobado la semana sigue equilibrada', () => {
  const vistos = new Set(); let c = 0, u = 0, t = 0;
  for (const p of PERFILES) for (const w of [0, 5, 10]) { // tres semanas distintas: con una sola, un envase grande mueve mucho la media
    const e = nuevo(p); for (const r of RECETAS) M.marcar(yo(e), r.id, 1);
    const t0 = performance.now(), s = M.planificar(e, cat, M.sumaDias(L, 7 * w)); t = Math.max(t, performance.now() - t0);
    const b = M.balance(s), o = M.objetivos(yo(e).perfil); assert.ok(b.pescado >= 3 && b.azul >= 1 && b.legumbre >= 3 && b.roja <= 3, JSON.stringify(b));
    s.dias.forEach(d => huecos(d).forEach(([h]) => vistos.add(h.r)));
    const n = s.dias.flatMap(d => huecos(d).map(([h, m]) => M.esCapricho(h) ? (x => [x.kcal, x.prot])(M.objetivoHueco(yo(e).perfil, 1, m)) : M.nutre(h.ing))).reduce((a, x) => a.map((y, i) => y + x[i])); // un capricho no cuenta: vale lo que tocaba
    assert.ok(Math.abs(n[0] / 7 / o.kcal - 1) < .12 && n[1] / 7 / o.prot > .86, `${(n[0] / 7 / o.kcal).toFixed(2)} ${(n[1] / 7 / o.prot).toFixed(2)}`);
    for (const x of M.lista(e, cat, s)) if ([1, 2].includes(A[x.k].pasillo)) { c += x.n * cat.productos[x.id].g; u += x.falta; }
  }
  console.log('  platos distintos', vistos.size, '· aprovechado', (u / c).toFixed(2), '· peor tiempo', Math.round(t), 'ms'); assert.ok(u / c > .82 && vistos.size > 60);
});

test('toda la tienda: se busca, se cambia y viaja en el enlace', () => {
  const T = M.unir(JSON.parse(readFileSync(new URL('../datos/catalogo.json', import.meta.url))), JSON.parse(readFileSync(new URL('../datos/tienda.json', import.meta.url))));
  assert.ok(T.orden.length > 2500); assert.equal(new Set(T.orden).size, T.orden.length);
  for (const id of T.orden) { const p = T.productos[id]; assert.ok(p.n && p.p > 0 && (p.t > 0 || p.uds > 0) && (p.nota || /^(\d{8}|\d{13}|)$/.test(p.ean)), `${id} ${p.n} ${p.ean}`); assert.ok(T.grupos[T.secciones[T.sitio[id]][0]]); }
  const uno = q => T.productos[M.buscarProductos(T, q)[0].id].n;
  assert.match(uno('pan'), /^Pan /); assert.match(uno('agua'), /^Agua /); assert.match(uno('plátanos'), /^Plátano/i); assert.equal(M.buscarProductos(T, 'de la').length, 0);
  const e = casa();
  const L = '2026-12-28', s = M.planificar(e, T, L, {}); e.semanas[L] = s;
  const it = M.lista(e, T, s), pide = f => it.find(x => x.id && f(x.k));
  // Otra clase de lo mismo, que no está en nuestro catálogo
  const a = it.find(x => x.id && M.parecidos(T, T.porAlimento[x.k]).some(i => !M.alimentoDe(T, i))), nuevo = M.parecidos(T, T.porAlimento[a.k]).find(i => !M.alimentoDe(T, i));
  assert.equal(M.intercambiar(e, T, s, a.k, nuevo), 'producto'); const y = M.lista(e, T, s).find(x => x.k === a.k); assert.equal(y.id, nuevo); assert.ok(y.n * M.gramos(T, a.k, nuevo) + y.falta * .1 >= y.falta * .9);
  const v = M.leerEnlace(T, M.enlace(L, [[a.k, nuevo, y.n]])); assert.deepEqual(v.items, [{ k: a.k, id: nuevo, n: y.n }]); assert.equal(v.extra.length, 0);
  // Un alimento parecido: cambia en los platos
  const b = pide(k => k !== a.k && M.equivalentes(e.personas, k).length), k2 = M.equivalentes(e.personas, b.k)[0];
  assert.equal(M.intercambiar(e, T, s, b.k, T.porAlimento[k2][0]), 'platos'); assert.ok(!M.lista(e, T, s).some(x => x.k === b.k));
  // Algo que no tiene nada que ver: ocupa su sitio y los platos siguen igual
  const c = pide(k => k !== a.k && k !== b.k && k !== k2 && M.lista(e, T, s).some(x => x.k === k)), agua = M.buscarProductos(T, 'agua mineral')[0].id, platos = JSON.stringify(s.dias);
  assert.equal(M.intercambiar(e, T, s, c.k, agua), 'aparte'); assert.ok(!M.lista(e, T, s).some(x => x.k === c.k)); assert.equal(e.extra[0].id, agua); assert.equal(JSON.stringify(s.dias), platos);
});
test('la fruta de temporada solo sale en sus meses', () => {
  const e = nuevo(); for (const r of RECETAS) if (r.ing.some(i => A[i.k].temp)) M.marcar(yo(e), r.id, 2);
  for (const k in A) if (A[k].temp) yo(e).gustos[k] = 4;
  const de = s => new Set(s.dias.flatMap(d => huecos(d).flatMap(([h]) => Object.keys(h.ing))).filter(k => A[k].temp));
  assert.equal(de(M.planificar(e, cat, L)).size, 0);
  const julio = de(M.planificar(e, cat, '2027-07-05')); assert.ok(julio.size > 0);
  const s = M.planificar(e, cat, L); assert.ok(M.alternativas(e, cat, s, 0, 'N').every(x => x.r.ing.every(i => !A[i.k].temp)));
});
test('la época del año inclina el menú, pero no manda', () => {
  const de = ls => { const t = [0, 0, 0]; for (const l of ls) for (const d of M.planificar(nuevo(), cat, l).dias) for (const m of ['C', 'N']) t[Math.sign(temperatura(POR_ID[d[m].r])) + 1]++; return t; };
  const inv = de(['2027-01-11', '2027-02-01', '2027-12-06']), ver = de(['2027-07-05', '2027-07-26', '2027-08-16']);
  console.log('   de cuchara, normales y frescos: invierno', inv, 'verano', ver);
  assert.ok(inv[0] > ver[0] && ver[2] > inv[2]); assert.ok(inv[1] >= 12 && ver[1] >= 12);
  assert.equal(deMes('calabaza', '2027-01-11'), 1); assert.equal(deMes('calabaza', '2027-06-07'), -1); assert.equal(deMes('mandarina', '2027-08-09'), -1); assert.equal(deMes('platano', '2027-08-09'), 0);
  const julio = M.planificar(nuevo(), cat, '2027-07-12').dias.map(d => d.C.postre); assert.ok(!julio.includes('mandarina') && !julio.includes('naranja'));
  for (const n of ['h-francesa', 'h-pizza-york']) assert.equal(temperatura(POR_ID[n]), 0, n); // «jamón cocido» no es un cocido
});
test('los sabores de los básicos también cuentan', () => {
  const p = yo(nuevo({}, { curry: 0, picante: 1 })), con = k => RECETAS.filter(r => r.sab.includes(k)), fijo = r => !M.cambiosDe(r).picante;
  for (const k in A) if (A[k].sabor) assert.ok(con(k).length, k);
  assert.ok(con('curry').every(r => !M.permitida(p, r))); assert.ok(con('picante').some(fijo) && con('picante').every(r => M.molesta(p, r) === fijo(r)));
  const r = con('cilantro')[0], q = yo(nuevo()), antes = M.preferencia(q, r); q.gustos.cilantro = 4; assert.ok(M.preferencia(q, r) > antes);
});
test('cada alimento de los gustos sirve para algo y se encuentra por su nombre', () => {
  const usado = new Set(RECETAS.flatMap(r => [...r.ing.map(i => i.k), ...r.sab])); assert.deepEqual(Object.keys(A).filter(k => !usado.has(k)), []);
  for (const k in A) assert.ok(M.buscaAlimentos(A[k].nombre).includes(k), k);
  for (const [q, k] of [['batata', 'boniato'], ['nectarina', 'melocoton'], ['GARBANZOS', 'garbanzo'], ['pez espada', 'emperador'], ['champi', 'champinon']]) assert.ok(M.buscaAlimentos(q).includes(k), q);
  assert.deepEqual(M.buscaAlimentos('xyz'), []);
});
test('la fruta que te encanta también sale de postre', () => {
  const s = M.planificar(nuevo({}, { uva: 4, mandarina: 0, manzana: 0, naranja: 0 }), cat, L); assert.ok(s.dias.some(d => d.C.postre === 'uva'));
});

// ——— Acompañantes que se cambian solos
test('si no gusta un acompañante, el plato se queda con otro', () => {
  const p = yo(nuevo({}, { brocoli: 0 })), r = POR_ID['pollo-arroz'], s = M.arreglo([p], r, L), h = { r: r.id, subs: s };
  assert.ok(s.brocoli && s.brocoli !== 'brocoli'); assert.ok(M.permitida(p, r, s)); assert.ok(!/brócoli/i.test(M.nombrePlato(h) + M.pasosPlato(h).join()));
  assert.ok(M.nombrePlato(h).startsWith('Pollo a la plancha con arroz y '));
  assert.deepEqual(M.arreglo([yo(nuevo())], r, L), {}); assert.equal(M.nombrePlato({ r: r.id, subs: {} }), r.nombre); assert.equal(M.pasosPlato({ r: r.id, subs: {} }), r.pasos);
});
test('lo que define el plato no se cambia', () => {
  const no = (k, id) => assert.equal(M.arreglo([yo(nuevo({}, { [k]: 0 }))], POR_ID[id], L), null, id + ' sin ' + k);
  no('pollo', 'pollo-arroz'); no('garbanzo', 'garbanzos-espinacas'); no('calabacin', 'crema-calabacin'); no('patata', 't-ensaladilla'); no('berenjena', 't-escalivada');
});
test('con cualquier gusto, lo que no se come no aparece por ningún lado', () => {
  const mal = [];
  for (const k in A) { const p = yo(nuevo({}, { [k]: 0 })); for (const r of RECETAS) {
    if (!r.ing.some(i => i.k === k) && !r.sab.includes(k)) continue;
    const s = M.arreglo([p], r, L); if (!s) continue; const h = { r: r.id, subs: s }, t = [M.nombrePlato(h), ...M.pasosPlato(h), M.basicosPlato(h)].join(' | ');
    if (M.ingredientes(r, s).some(i => i.k === k) || t.includes(`{${k}}`) || /undefined|[\u0001-\u0008]/.test(t)) mal.push(r.id + ' ' + k);
    const van = new Set(M.ingredientes(r, s).map(i => i.k)); for (const [, x] of t.matchAll(/\{(\w+)\}/g)) if (!van.has(x)) mal.push(`${r.id}: el paso cita ${x}`);
    if (van.size !== r.ing.length) mal.push(r.id + ': repite ingrediente');
  } }
  assert.deepEqual(mal, []);
});
test('si va dentro del plato y no gusta, el plato no sale; si va a un lado, se cambia por algo que sale en la foto', () => {
  const mal = [];
  for (const [id, ks] of Object.entries(DENTRO)) for (const k of ks.split(' ')) if (M.cambiosDe(POR_ID[id])[k] || M.arreglo([yo(nuevo({}, { [k]: 0 }))], POR_ID[id], L)) mal.push(`${id}: cambia ${k}`);
  for (const id in CAPAS) for (const k of CAPAS[id].split('|').flatMap(z => z.split(':')[0].split('+'))) {
    const r = POR_ID[id], s = M.arreglo([yo(nuevo({}, { [k]: 0 }))], r, L); if (s && !(s[k] && capasDe(r, s)?.length)) mal.push(`${id} sin ${k}: ${JSON.stringify(s)}`);
  }
  assert.deepEqual(mal, []);
});
test('cada capa que puede hacer falta existe, y no sobra ninguna', () => {
  const hay = new Set(readdirSync(new URL('../fotos/capas/', import.meta.url)).map(f => f.replace('.webp', ''))), pide = new Set();
  for (const id in CAPAS) for (const z of CAPAS[id].split('|')) { const [k, v] = z.split(':').map(x => x.split('+')); k.forEach((x, i) => [...(k.length > 1 ? [x] : []), ...v[i].split(' ')].forEach(y => pide.add(`${id}-${x}-${y}`))); }
  assert.deepEqual([...pide].filter(x => !hay.has(x)), []); assert.deepEqual([...hay].filter(x => !pide.has(x)), []);
});
test('la foto cambia solo cuando toca', () => {
  const r = POR_ID['pollo-arroz']; assert.deepEqual(capasDe(r), []); assert.deepEqual(capasDe(r, { brocoli: 'judia' }), ['pollo-arroz-brocoli-judia']);
  assert.equal(capasDe(r, { pollo: 'pavo' }), null); // sin capa para eso: se enseñan los ingredientes
});
test('entra el mejor acompañante de todos los que encajan, no siempre el mismo', () => {
  const que = (gustos, id, l = L) => M.arreglo([yo(nuevo({}, gustos))], POR_ID[id], l), sale = (k, l) => new Set(Object.keys(CAPAS).filter(id => POR_ID[id].ing.some(i => i.k === k)).map(id => que({ [k]: 0 }, id, l)?.[k]).filter(Boolean));
  assert.ok(sale('lechuga').size >= 3); assert.ok(sale('tomate').size >= 5); assert.ok(sale('zanahoria').size >= 4); assert.ok(sale('aguacate').size >= 3);
  assert.equal(que({ brocoli: 0, coliflor: 4 }, 'pollo-arroz').brocoli, 'coliflor'); // lo que encanta manda
  assert.equal(que({ lechuga: 0 }, 'p-lasana').lechuga, 'rucula'); assert.equal(que({ lechuga: 0 }, 'a-taquitos').lechuga, 'repollo'); // y lo que va con el plato
  const hojas = { lechuga: 0, rucula: 0, escarola: 0, repollo: 0, espinaca: 0 }; for (const id in CAPAS) if (/lechuga/.test(CAPAS[id].replace(/:[^|]*/g, '')) && !DENTRO[id]?.includes('lechuga')) assert.ok(que(hojas, id), id + ' sin hojas');
});
test('con el acompañante cambiado, el plato cuadra igual de bien', () => {
  const p = yo(nuevo()).perfil, falla = (r, m, s) => { const t = M.objetivoHueco(p, 1, m); return Math.abs(M.nutre(M.raciones(r, t, s))[0] / t.kcal - 1); }; let a = 0, b = 0, n = 0, no = 0;
  for (const id in CAPAS) { const r = POR_ID[id], m = r.m[0], o = falla(r, m, {}); for (const [k, xs] of Object.entries(M.cambiosDe(r))) if (r.ing.some(i => i.k === k)) for (const x of xs) { const f = falla(r, m, { [k]: x }); a += o; b += f; n++; if (f > o + .15) no++; } }
  assert.ok(n > 1500 && b / n < a / n + .01 && no / n < .01, `${(a / n).toFixed(3)} ${(b / n).toFixed(3)} ${no}/${n}`);
});
test('al cambiar judías verdes no queda «brócoli verdes»', () => {
  assert.equal(M.nombrePlato({ r: 'pavo-boniato', subs: { judia: 'brocoli' } }), 'Pavo con boniato asado y brócoli');
  assert.ok(!/rúcula (?:en|rallad)|maíz (?:en|crud)/.test(['rucula', 'maiz'].flatMap(x => ['m-hummus', 't2-lomo-embuchado', 'h-alitas', 'v2-huevos-pesto', 'l-nuggets'].flatMap(r => M.pasosPlato({ r, subs: Object.fromEntries(['zanahoria', 'pimrojo', 'tomate'].filter(k => CAPAS[r].includes(k + ':')).map(k => [k, x])) }))).join()));
});
test('toda la fruta con foto entra donde hay fruta a un lado, con su texto y su ración', () => {
  const F = ['mandarina', 'kiwi', 'manzana', 'fresa', 'naranja', 'pera', 'platano', 'uva', 'pina', 'mango', 'arandano', 'frambuesa'];
  let n = 0; for (const id in CAPAS) for (const z of CAPAS[id].split('|')) { const [k, v] = z.split(':'); if (!F.includes(k) || k === 'mango') continue; n++; // el mango va en platos salados: solo se cambia por la fruta que les pega
    for (const x of F) if (!POR_ID[id].ing.some(i => i.k === x)) assert.ok(v.split(' ').includes(x), `${id} ${k} → ${x}`); }
  assert.ok(n > 20);
  const todo = F.flatMap(x => ['p-mochis', 'p-fondue'].flatMap(r => M.pasosPlato({ r, subs: { mandarina: x } }))).join(' ');
  assert.ok(!/(uvas|plátano|kiwi|fresas|piña|mango|arándanos|frambuesas) en gajos/.test(todo) && /naranja en gajos/.test(todo), todo);
});
test('en familia, el cambio vale para todos los que comen', () => {
  const e = nuevo({}, { brocoli: 0, cebolla: 0, tomate: 1 }), b = { ...M.nuevaPersona('B', perfil()), id: 'b2', gustos: { judia: 0, lechuga: 0, puerro: 1, pimrojo: 0 } }; e.personas.push(b);
  const s = M.planificar(e, cat, L); let n = 0;
  s.dias.forEach((d, i) => M.MOMENTOS.forEach(m => (M.compartido(m) ? [[d[m], null]] : Object.entries(d[m]).map(([p, h]) => [h, p])).forEach(([h, p]) => { n += Object.keys(h.subs).length; for (const q of M.comen(e, h, m, p)) assert.ok(M.permitida(q, POR_ID[h.r], h.subs), h.r); assert.ok(Object.values(h.subs).every(k => !h.ing[k] || h.ing[k] > 0)); })));
  assert.ok(n > 0); const lis = M.lista(e, cat, s).map(x => x.k); assert.ok(!lis.includes('brocoli') && !lis.includes('pimrojo'));
});
// ——— Caprichos
const capr = s => s.dias.flatMap((d, i) => huecos(d).filter(([h]) => h.r && !h.fuera && POR_ID[h.r].cap).map(([h, m]) => ({ i, m, r: h.r })));
test('un capricho salado y un dulce a la semana, en fin de semana y sin repetir', () => {
  const e = nuevo(), vistos = []; let l = L;
  for (let n = 0; n < 4; n++) {
    const s = M.planificar(e, cat, l), c = capr(s), sal = c.filter(x => M.compartido(x.m)), dul = c.filter(x => x.m === 'M'); e.semanas[l] = s;
    assert.equal(sal.length, 1); assert.equal(dul.length, 1); assert.ok(c.every(x => x.i > 3)); vistos.push(sal[0].r); l = M.sumaDias(l, 7);
  }
  assert.equal(new Set(vistos).size, 4);
});
test('los caprichos respetan los gustos, lo de fuera y lo marcado', () => {
  const cerdo = nuevo({}, { cerdo: 0, bacon: 0, york: 0, jamon: 0 }); for (let v = 0; v < 6; v++) for (const { r } of capr(M.planificar(cerdo, cat, L, { vuelta: v }))) assert.ok(!(POR_ID[r].con || []).some(k => ['cerdo', 'bacon', 'york', 'jamon'].includes(k)), r);
  const fuera = Object.fromEntries(['4N', '5C', '5N', '6C', '6N'].map(k => [k, 1])); assert.ok(!capr(M.planificar(nuevo(), cat, L, { fuera })).some(x => M.compartido(x.m)));
  const e = nuevo(); for (const r of RECETAS) if (r.cap) M.marcar(yo(e), r.id, -1); assert.deepEqual(capr(M.planificar(e, cat, L)), []);
});
test('un capricho sale entero, lo demás se aligera para compensarlo y no lleva fruta detrás', () => {
  const e = nuevo({ sexo: 'm', peso: 62, altura: 166 }), s = planifica(e), q = yo(e), { i, m, r } = capr(s).find(x => M.compartido(x.m)), h = M.huecoDe(s, i, m);
  const fija = M.raciones(POR_ID[r], {}); for (const k in fija) if (A[k].ud) assert.equal(h.por[q.id][k], fija[k]);
  M.cambiar(e, cat, s, 2, 'C', 'p-pizza-jamon'); const x = M.macros(e, s, q, 2); assert.deepEqual(s.dias[2].C.ing, { pizzaJamon: 400 }); assert.equal(s.dias[2].C.postre, null);
  const sin = x.comidas.reduce((t, c) => t + (M.esCapricho(c.h) ? 0 : c.n[0]), 0), eran = ['D', 'M', 'N'].reduce((t, m) => t + M.objetivoHueco(q.perfil, 2, m).kcal, 0);
  assert.ok(Math.abs(x.total[0] / x.meta.kcal - 1) < .06 && Math.abs(eran - sin - (M.nutre(s.dias[2].C.ing)[0] - M.objetivoHueco(q.perfil, 2, 'C').kcal)) < eran * .05, `${sin} ${eran}`); assert.ok(x.total[1] > M.objetivos(q.perfil).prot * .88);
  assert.equal(M.lista(e, cat, s).find(z => z.k === 'pizzaJamon').n, 1); // una pizza por persona, no dos
  M.cambiar(e, cat, s, 2, 'C', 'pollo-arroz'); assert.ok(s.dias[2].C.postre);
});
test('con caprichos y todo, la semana no se pasa de su tope', () => {
  for (const l of [L, '2027-04-12', '2027-10-11']) for (const extra of [{}, { objetivo: 'perder' }]) {
    const e = nuevo(extra), s = M.planificar(e, cat, l), q = yo(e), o = M.objetivos(q.perfil), c = M.compensa(s, q), t = s.dias.reduce((t, _, i) => t + M.macros(e, s, q, i).total[0], 0) / 7; assert.ok(capr(s).length === 2);
    assert.ok(t < o.kcal * 1.005 && t > o.kcal * .96, `${l} ${t} ${o.kcal}`); assert.ok(c.every(x => x.quita <= x.casa * .3 + 1e-6 && (x.cap || x.quita <= x.casa * .06 + 1e-6)));
    const topes = s.dias.reduce((t, _, i) => t + M.topeDia(s, q, i).kcal, 0) / 7; assert.ok(Math.abs(topes - o.kcal) < 1);
  }
});
test('un capricho puesto con la compra hecha también se compensa ese día', () => {
  const e = nuevo({ sexo: 'm', peso: 62, altura: 166 }), s = planifica(e), q = yo(e); e.semanas[L] = s; M.comprado(e, cat, s, M.lista(e, cat, s).filter(x => x.id), L); const antes = M.macros(e, s, q, 2).comidas; M.cambiar(e, cat, s, 2, 'N', 'p-pizza-jamon'); const x = M.macros(e, s, q, 2);
  const de = cs => cs.filter(c => c.m !== 'N').reduce((t, c) => t + c.n[0], 0); assert.ok(de(x.comidas) < de(antes) * .92, `${de(x.comidas)} ${de(antes)}`);
});
test('al cambiar un plato normal, los caprichos no salen los primeros; al cambiar un capricho, sí', () => {
  const e = nuevo(), s = M.planificar(e, cat, L), { i, m } = capr(s).find(x => M.compartido(x.m));
  assert.ok(M.alternativas(e, cat, s, 0, 'N').slice(0, 5).every(a => !a.r.cap)); assert.ok(M.alternativas(e, cat, s, i, m).slice(0, 3).every(a => a.r.cap));
});
test('un capricho solo se cambia por otro capricho, salado o dulce, con la compra hecha o sin hacer', () => {
  const e = nuevo(), s = M.planificar(e, cat, L), q = yo(e), mira = () => { for (const { i, m } of capr(s)) { const p = M.compartido(m) ? null : q.id, xs = M.alternativas(e, cat, s, i, m, '', p); assert.ok(xs.length > 5 && xs.every(a => a.r.cap), `${m} ${xs.length}`); } };
  mira(); const { i, m } = capr(s).find(x => M.compartido(x.m)); M.cambiar(e, cat, s, i, m, M.alternativas(e, cat, s, i, m)[0].r.id); mira(); assert.equal(capr(s).length, 2);
  e.semanas[L] = s; M.comprado(e, cat, s, M.lista(e, cat, s).filter(x => x.id), L); mira();
  assert.ok(M.alternativas(e, cat, s, 0, 'N').some(a => !a.r.cap));
});
test('si se prefiere un plato normal, no sale ningún capricho, el día cuadra y la merienda es la de siempre', () => {
  const e = nuevo(), s = M.planificar(e, cat, L), q = yo(e), caps = capr(s); assert.equal(caps.length, 2);
  for (const { i, m } of caps) { const p = M.compartido(m) ? null : q.id, xs = M.alternativas(e, cat, s, i, m, '', p, 'normal'); assert.ok(xs.length > 5 && xs.every(a => !a.r.cap)); if (p) assert.ok(s.dias.some(d => d.M[p].r === xs[0].r.id)); M.cambiar(e, cat, s, i, m, xs[0].r.id, undefined, p); }
  assert.equal(capr(s).length, 0); for (let i = 0; i < 7; i++) { const x = M.macros(e, s, q, i); assert.ok(Math.abs(x.total[0] / x.meta.kcal - 1) < .06, `${i} ${x.total[0]} ${x.meta.kcal}`); }
});
test('si nadie puede comer ningún otro capricho, el hueco no se queda vacío', () => {
  const e = nuevo(), s = M.planificar(e, cat, L), { i, m } = capr(s).find(x => M.compartido(x.m)); e.semanas[L] = s;
  for (const r of RECETAS) if (r.cap) M.marcar(yo(e), r.id, -2);
  assert.deepEqual(M.alternativas(e, cat, s, i, m), []); M.recomponer(e, cat, s); const h = M.huecoDe(s, i, m); assert.ok(h.r && !M.esCapricho(h));
});
test('en varias semanas seguidas casi no se repiten platos', () => {
  const e = nuevo(), v = new Set(); let antes = new Set(), rep = 0;
  for (let w = 0; w < 6; w++) { const l = M.sumaDias(L, 7 * w), s = M.planificar(e, cat, l), ps = new Set(s.dias.flatMap(d => [d.C.r, d.N.r])); e.semanas[l] = s; for (const r of ps) { v.add(r); if (antes.has(r)) rep++; } antes = ps; }
  console.log('  distintos en 6 semanas', v.size, '· repetidos de una semana a la siguiente', rep); assert.ok(v.size >= 74 && rep === 0);
});
test('los macros de cada día suman lo de sus comidas y van con el objetivo', () => {
  const e = nuevo(), s = planifica(e), q = yo(e);
  for (let i = 0; i < 7; i++) { const { comidas, meta, total } = M.macros(e, s, q, i); assert.equal(comidas.length, 4); for (let j = 0; j < 4; j++) assert.ok(Math.abs(comidas.reduce((t, c) => t + (c.n?.[j] || 0), 0) - total[j]) < 1e-6); assert.ok(Math.abs(total[0] / meta.kcal - 1) < .06); }
  s.dias[2].C.fuera = true; assert.equal(M.macros(e, s, q, 2).comidas[1].n, null);
});
test('los precios se ponen al día sin perder los de la zona ni creerse disparates', () => {
  const c = { productos: { a: { n: 'A', ean: '1', p: 2 }, b: { n: 'B', ean: '2', p: 4 }, c: { n: 'C', ean: '3', p: 1 }, d: { n: 'D', ean: '', p: 0 } } }, t = { p: [['a', 0], ['x', 0, 'X', '', 3, 1]] }, zona = { b: 5 };
  const r = poner(c, t, { a: 2.2, b: 5, c: 9, x: 3.3 }, '2027-01-02', zona);
  assert.equal(c.productos.a.p, 2.2); assert.equal(c.productos.b.p, 4); assert.equal(c.productos.c.p, 1); assert.equal(t.p[1][4], 3.3); assert.equal(c.precios, '2027-01-02'); assert.deepEqual([r.vistos, r.raros.length], [4, 1]);
  poner(c, t, { b: 6 }, '2027-01-09', zona); assert.equal(c.productos.b.p, 4.8); assert.equal(zona.b, 6);
});
test('en la semana no se repite ninguna comida ni cena, ni siendo Top, y sale de todo', () => {
  const cn = RECETAS.filter(r => !r.cap && /[CN]/.test(r.m));
  for (const cada of [4, 30]) {
    const e = nuevo(), q = yo(e), tops = []; cn.forEach((r, i) => { if (i % cada === 0) M.marcar(q, r.id, 2); });
    for (let w = 0; w < 4; w++) { const l = M.sumaDias(L, 7 * w), s = M.planificar(e, cat, l), xs = s.dias.flatMap(d => [d.C.r, d.N.r]); e.semanas[l] = s; assert.equal(new Set(xs).size, 14, xs.join()); tops.push(xs.filter(r => M.marcaDe(q, r) === 2).length); }
    const n = tops.reduce((a, b) => a + b); assert.ok(n >= 2 && n <= 4 * 8, `${cada}: ${tops}`);
  }
  // Al rehacerla a mitad de semana tampoco sale lo que ya se ha comido, ni lo de la siguiente
  const e = nuevo(), s = M.planificar(e, cat, L); e.semanas[L] = s; const sig = M.sumaDias(L, 7), t = M.planificar(e, cat, sig); e.semanas[sig] = t;
  const ya = new Set([...s.dias.slice(0, 3), ...t.dias].flatMap(d => [d.C.r, d.N.r])); for (const vuelta of [1, 2, 3]) for (const d of M.planificar(e, cat, L, { inicio: 3, vuelta }).dias.slice(3)) assert.ok(!ya.has(d.C.r) && !ya.has(d.N.r));
  // Y con un tope de gasto, igual
  const f = nuevo(), c = M.planificar(f, cat, L, { tope: 90 }); assert.equal(new Set(c.dias.flatMap(d => [d.C.r, d.N.r])).size, 14);
});
