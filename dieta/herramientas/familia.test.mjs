// node --test dieta/herramientas/familia.test.mjs · una casa con varias personas
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as M from '../motor.js';
import * as K from '../contador.js';
import { POR_ID } from '../datos/recetas.js';
import { docsDe, estadoDe, cambios, deAntes } from '../nube.js';
const cat = JSON.parse(readFileSync(new URL('../datos/catalogo.json', import.meta.url)));
const L = '2026-12-28';
const sem0 = [0, 0, 0, 0, 0, 0, 0];
const gente = () => [
  { id: 'dieg', nombre: 'Diego', perfil: { sexo: 'h', edad: 24, altura: 178, peso: 75, objetivo: 'ganar', actividad: 'media', entrenos: [1, 0, 1, 0, 1, 0, 0] } },
  { id: 'herm', nombre: 'Hermana', perfil: { sexo: 'm', edad: 21, altura: 165, peso: 58, objetivo: 'mantener', actividad: 'media', entrenos: sem0 } },
  { id: 'padr', nombre: 'Padre', perfil: { sexo: 'h', edad: 52, altura: 175, peso: 84, objetivo: 'perder', actividad: 'poca', entrenos: sem0 } },
  { id: 'madr', nombre: 'Madre', perfil: { sexo: 'm', edad: 53, simple: 'n', entrenos: sem0 } }
].map(p => ({ gustos: {}, notas: {}, fuera: {}, ...p }));
const casa = (f = x => x) => { const e = M.vacio(); e.personas = f(gente()); return e; };
const con = (r, k) => POR_ID[r].ing.some(i => i.k === k && i.g >= 30);

test('mismo plato para todos y una ración para cada uno', () => {
  const e = casa(), s = M.planificar(e, cat, L);
  for (const d of s.dias) for (const m of ['C', 'N']) {
    const h = d[m]; assert.ok(h.r); assert.deepEqual(Object.keys(h.por).sort(), ['dieg', 'herm', 'madr', 'padr']);
    const suma = {}; for (const x of Object.values(h.por)) for (const k in x) suma[k] = (suma[k] || 0) + x[k];
    assert.deepEqual(suma, h.base);
    const rep = M.reparto(e, h, m); assert.ok(Math.abs(rep.reduce((t, x) => t + x.parte, 0) - 1) < 1e-9);
  }
  // Cada uno recibe lo suyo en el día
  for (const p of e.personas) {
    const o = M.objetivos(p.perfil); let K = 0, P = 0;
    for (const d of s.dias) for (const m of M.MOMENTOS) { const h = M.compartido(m) ? d[m] : d[m][p.id], n = M.nutre(h.por[p.id]); K += n[0] / 7; P += n[1] / 7; }
    console.log('   ', p.nombre, Math.round(o.kcal), 'kcal objetivo,', (K / o.kcal).toFixed(2), 'de energía,', (P / o.prot).toFixed(2), 'de proteína');
    assert.ok(Math.abs(K / o.kcal - 1) < .13 && P / o.prot > .85, p.nombre);
  }
  // Desayuno y merienda: cada uno los suyos
  for (const d of s.dias) assert.deepEqual(Object.keys(d.D).sort(), ['dieg', 'herm', 'madr', 'padr']);
});
test('nada que alguien «no come» cuando está en casa; si falta, se aprovecha', () => {
  let enCasa = 0, fuera = 0, fueraSin = 0;
  const no = {}; for (let i = 0; i < 5; i++) no[i + 'C'] = { dieg: 1 }; // Diego come fuera a mediodía de lunes a viernes
  for (const vuelta of [0, 1, 2, 3]) {
    const e = casa(ps => { ps[0].gustos = { garbanzo: 0, lenteja: 0 }; for (const p of ps.slice(1)) p.gustos = { garbanzo: 4, lenteja: 4 }; return ps; });
    const s = M.planificar(e, cat, L, { no, vuelta });
    s.dias.forEach((d, i) => ['C', 'N'].forEach(m => { const h = d[m], leg = con(h.r, 'garbanzo') || con(h.r, 'lenteja'); if (h.no.dieg) fuera += leg; else { enCasa += leg; assert.ok(!POR_ID[h.r].ing.some(x => ['garbanzo', 'lenteja'].includes(x.k)), h.r); } }));
    const e2 = casa(ps => { for (const p of ps.slice(1)) p.gustos = { garbanzo: 4, lenteja: 4 }; return ps; }), s2 = M.planificar(e2, cat, L, { no, vuelta });
    s2.dias.forEach(d => { if (d.C.no.dieg) fueraSin += con(d.C.r, 'garbanzo') || con(d.C.r, 'lenteja'); });
  }
  console.log('   con garbanzo o lenteja en 4 semanas: cuando Diego come fuera', fuera, 'de 20; cuando está', enCasa);
  assert.equal(enCasa, 0); assert.ok(fuera >= 6, String(fuera));
});
test('lo que a uno «no le gusta» sale solo cuando come fuera; si le gusta, cuando sea', () => {
  const cuenta = (gYo, fuera) => {
    const no = {}; for (let i = 0; i < 5; i++) no[i + 'C'] = { [fuera]: 1 }; // uno come fuera a mediodía de lunes a viernes
    let falta = 0, juntos = 0;
    for (const vuelta of [0, 1, 2, 3, 4, 5]) {
      const e = casa(ps => { ps = ps.slice(0, 2); ps[0].gustos = { garbanzo: gYo }; ps[1].gustos = { garbanzo: 4 }; return ps; }), s = M.planificar(e, cat, L, { no, vuelta });
      s.dias.forEach(d => ['C', 'N'].forEach(m => { const h = d[m], g = POR_ID[h.r].ing.some(i => i.k === 'garbanzo'); if (Object.keys(h.no).length) falta += g; else juntos += g; }));
    }
    return [falta, juntos];
  };
  const a = cuenta(1, 'herm'), b = cuenta(1, 'dieg'), c = cuenta(3, 'herm');
  console.log('    con garbanzos en 6 semanas (cuando falta uno, comiendo juntos): a él «poco» y ella fuera', a, '· él fuera', b, '· a él también le gustan', c);
  assert.deepEqual(a, [0, 0]); assert.ok(b[0] >= 6 && b[1] === 0); assert.ok(c[0] > 0 && c[1] > 0);
});
test('a cada uno le cuadra cada día, pase lo que pase con el menú', () => {
  const peor = { k: 0, menos: 1, mas: 1, grasa: 0 }; let dias = 0, justos = 0;
  const mira = (e, s, que, mk, mp) => { for (const q of e.personas) for (let i = 0; i < 7; i++) {
    const { meta: m0, total: n } = M.macros(e, s, q, i), sobra = M.topeDia(s, q, i).sobra, meta = { ...m0, kcal: m0.kcal + sobra }; if (!meta.kcal) continue; // con los caprichos dentro
    const k = n[0] / meta.kcal, p = n[1] / meta.prot; if (!M.compensa(s, q)[i].cap) { dias++; if (Math.abs(p - 1) <= .06) justos++; }
    peor.k = Math.max(peor.k, Math.abs(k - 1)); peor.menos = Math.min(peor.menos, p); peor.mas = Math.max(peor.mas, p); peor.grasa = Math.max(peor.grasa, n[3] * 9 / n[0]);
    assert.ok(Math.abs(k - 1) < mk && 1 - p < mp + (M.compensa(s, q)[i].cap ? .06 : 0) && p - 1 < mp + (M.compensa(s, q)[i].cap ? .3 : 0), `${que}, ${q.nombre} día ${i}: energía ${k.toFixed(2)}, proteína ${p.toFixed(2)}`);
  } for (const x of M.activos(s)) for (const por of [x.h.ing, ...Object.values(x.h.por)]) for (const k in por) assert.ok(por[k] > 0, `${que}: ${x.h.r} ${k} ${por[k]}`); };
  for (const l of ['2027-01-11', '2027-07-12']) {
    const e = casa(), s = M.planificar(e, cat, l); e.semanas[l] = s; mira(e, s, 'plan', .06, .16);
    const otro = structuredClone(e), t = otro.semanas[l];
    M.cambiar(otro, cat, t, 1, 'C', M.alternativas(otro, cat, t, 1, 'C')[0].r.id); M.comerFuera(otro, cat, t, 3, 'N', l, 'padr'); mira(otro, t, 'sin comprar', .08, .25);
    M.comprado(e, cat, s, M.lista(e, cat, s).filter(x => x.id), l); mira(e, s, 'comprado', .06, .16);
    M.cambiar(e, cat, s, 1, 'C', (M.alternativas(e, cat, s, 1, 'C').find(a => !a.faltan.length) || M.alternativas(e, cat, s, 1, 'C')[0]).r.id); mira(e, s, 'cambio ya comprado', .1, .25);
  }
  console.log('    peor día: energía ±' + (peor.k * 100).toFixed(1) + ' %, proteína', peor.menos.toFixed(2), 'a', peor.mas.toFixed(2), '· grasa máxima', peor.grasa.toFixed(2), '· proteína a menos del 6 %:', justos, 'de', dias, 'días sin capricho');
  assert.ok(justos / dias > .85);
});
test('mejor el plato que gusta a todos que el que le encanta a uno, sin forzar', () => {
  const gustos = [{ pollo: 3, arroz: 3 }, { pollo: 3, arroz: 3, merluza: 4 }, { pollo: 3, arroz: 3, ternera: 4 }, { pollo: 3, arroz: 3 }]; let todos = 0, resto = new Set();
  for (const vuelta of [0, 1, 2]) {
    const e = casa(ps => { ps.forEach((p, i) => p.gustos = gustos[i]); return ps; }), s = M.planificar(e, cat, L, { vuelta });
    for (const d of s.dias) for (const m of ['C', 'N']) { const r = POR_ID[d[m].r]; if (e.personas.every(p => M.preferencia(p, r) > .3)) todos++; else resto.add(r.id); }
  }
  console.log('    platos que gustan a los cuatro:', todos, 'de 42; de los demás,', resto.size, 'distintos');
  assert.ok(todos >= 12, String(todos)); assert.ok(resto.size >= 6, String(resto.size)); // y el resto de la semana sigue siendo variada
});
test('«no me gusta» sale como mucho una vez a la semana', () => {
  for (const vuelta of [0, 1, 2]) {
    const e = casa(ps => { ps[1].gustos = { pollo: 1 }; for (const p of [ps[0], ps[2], ps[3]]) p.gustos = { pollo: 4 }; return ps; }), s = M.planificar(e, cat, L, { vuelta });
    const n = s.dias.flatMap(d => [d.C.r, d.N.r]).filter(r => POR_ID[r].ing.some(i => i.k === 'pollo' && i.r)).length;
    assert.ok(n <= 1, String(n));
  }
});
test('si uno no come en casa, cambian las raciones y el plato sigue', () => {
  const e = casa(), s = M.planificar(e, cat, L), h = s.dias[2].C, r = h.r, antes = M.nutre(h.base)[0];
  const x = M.comerFuera(e, cat, s, 2, 'C', L, 'padr');
  assert.ok(x.parcial); assert.equal(h.r, r); assert.equal(h.no.padr, 1); assert.ok(!h.por.padr); assert.ok(M.nutre(h.base)[0] < antes * .85);
  M.volverACasa(e, cat, s, 2, 'C', 'padr'); assert.ok(h.por.padr); assert.ok(Math.abs(M.nutre(h.base)[0] - antes) < antes * .02);
  // Si se van todos, nadie come en casa
  for (const p of e.personas) M.comerFuera(e, cat, s, 3, 'N', L, p.id);
  assert.ok(s.dias[3].N.fuera);
  // Desayuno de uno solo
  M.comerFuera(e, cat, s, 4, 'D', L, 'herm'); assert.ok(s.dias[4].D.herm.fuera); assert.ok(!s.dias[4].D.dieg.fuera);
  M.volverACasa(e, cat, s, 3, 'N', 'madr'); assert.ok(!s.dias[3].N.fuera); assert.deepEqual(Object.keys(s.dias[3].N.por), ['madr']);
});
test('comprar y cocinar para toda la casa cuadra', () => {
  const e = casa(), s = M.planificar(e, cat, L); e.semanas[L] = s;
  M.comprado(e, cat, s, M.lista(e, cat, s).filter(x => x.id), L); assert.equal(M.lista(e, cat, s).length, 0);
  for (const x of M.todos(s)) { assert.deepEqual(M.faltanPara(e, s, x.h.ing, x.h), [], `${x.dia}${x.m}${x.p}`); M.cocinado(e, s, x.dia, x.m, x.p); }
});
test('los datos de una sola persona pasan a la familia sin perder el menú', () => {
  const viejo = { v: 1, perfil: gente()[0].perfil, gustos: { pollo: 3, atun: 0 }, notas: { 'pollo-arroz': 2 }, stock: [], extra: [], ultima: null, semanas: {} };
  const e1 = casa(ps => [{ ...ps[0], id: 'x', gustos: { pollo: 4, atun: 0 }, notas: { 'pollo-arroz': 2 } }]), s1 = M.planificar(e1, cat, L);
  // Una semana guardada con el formato antiguo
  viejo.semanas[L] = { ...s1, dias: s1.dias.map(d => ({ D: { ...d.D.x }, C: { ...d.C }, M: { ...d.M.x }, N: { ...d.N } })) };
  for (const d of viejo.semanas[L].dias) for (const m of 'DCMN') { delete d[m].por; delete d[m].no; }
  const e = M.deUno(viejo), p = e.personas[0], s = e.semanas[L];
  assert.equal(p.gustos.pollo, 4); assert.equal(p.gustos.atun, 0); assert.equal(p.notas['pollo-arroz'], 2);
  assert.equal(s.dias[0].D[p.id].r, s1.dias[0].D.x.r); assert.deepEqual(s.dias[0].C.por[p.id], s1.dias[0].C.base);
  assert.equal(M.lista(e, cat, s).length, M.lista(e1, cat, s1).length);
});
test('perfil sencillo sin peso', () => {
  const m = M.objetivos({ sexo: 'm', edad: 53, simple: 'n', entrenos: sem0 }), g = M.objetivos({ sexo: 'm', edad: 53, simple: 'g', entrenos: sem0 });
  console.log('    mujer de 53, ración normal:', Math.round(m.kcal), 'kcal,', Math.round(m.prot), 'g de proteína');
  assert.ok(m.kcal > 1600 && m.kcal < 2200 && g.kcal > m.kcal);
});
test('alguien entra o sale de casa a mitad de semana', () => {
  const e = casa(ps => ps.slice(0, 3)), s = M.planificar(e, cat, L); e.semanas[L] = s;
  const veto = POR_ID[s.dias[4].N.r].ing.reduce((a, i) => a || (i.r && i.k), ''); // algo que hay en la cena del viernes
  const madre = { ...gente()[3], fuera: { '3C': 1 }, gustos: { [veto]: 0 } }; e.personas.push(madre); M.sumarPersona(e, cat, s, madre, 2);
  for (const d of s.dias.slice(2)) for (const m of ['C', 'N']) if (!d[m].no.madr && d[m].r) assert.ok(!POR_ID[d[m].r].ing.some(i => i.k === veto), `${d[m].r} lleva ${veto}`);
  assert.ok(s.dias[2].D.madr.r && !s.dias[1].D.madr.r); assert.ok(s.dias[2].C.por.madr && !s.dias[1].C.por.madr && s.dias[3].C.no.madr);
  for (const x of M.activos(s)) { const t = {}; for (const v of Object.values(x.h.por)) for (const k in v) t[k] = (t[k] || 0) + v[k]; if (x.m === 'C' || x.m === 'N') assert.deepEqual(t, x.h.base); }
  e.personas = e.personas.filter(p => p.id !== 'herm'); M.quitarPersona(e, cat, s, 'herm', 4);
  assert.ok(!s.dias[5].D.herm && !s.dias[5].N.por.herm && s.dias[2].N.por.herm);
});
test('planificar para cuatro es rápido', () => {
  const t0 = performance.now(); M.planificar(casa(), cat, L); const t = performance.now() - t0;
  console.log('    planificar para 4:', Math.round(t), 'ms'); assert.ok(t < 4000);
});

test('cada cosa añadida a la lista recuerda quién la ha añadido', () => {
  const e = M.vacio(), [id, id2] = cat.porAlimento.pollo; M.anadirExtra(e, cat, { t: 'Agua', de: ['diego'] }); M.anadirExtra(e, cat, { t: 'Pan', de: ['lucia'] }); M.anadirExtra(e, cat, { t: 'agua', de: ['lucia'] }); M.anadirExtra(e, cat, { t: 'Sal' });
  assert.deepEqual(e.extra.map(x => x.de), [['diego', 'lucia'], ['lucia'], undefined]);
  assert.deepEqual(M.leerExtra(cat, JSON.parse(JSON.stringify(e.extra))), e.extra); // no se pierde al guardar ni al llegar de la familia
  assert.equal(M.leerExtra(cat, [{ t: 'x', de: ['<b>', 3, 'diego', 'diego'] }])[0].de.join(), 'diego');
  M.anadirExtra(e, cat, { id, de: ['lucia'] }); M.cambiarExtra(e, cat, 3, id2); assert.deepEqual(e.extra[3].de, ['lucia']); // al cambiarlo por otro, sigue siendo de quien lo pidió
});

test('en la despensa, cada producto se corresponde con el alimento del menú que toca', () => {
  const T = M.unir(JSON.parse(JSON.stringify(cat)), JSON.parse(readFileSync(new URL('../datos/tienda.json', import.meta.url)))), id = n => T.orden.find(i => T.productos[i].n.startsWith(n) && !M.alimentoDe(T, i));
  const como = x => M.comoAlimento(T, x), leche = como({ id: id('Leche semidesnatada') });
  assert.deepEqual(leche[0], { k: 'leche', si: true }); assert.deepEqual(como({ id: T.porAlimento.pollo[0] }), [{ k: 'pollo', si: true }]);
  assert.deepEqual(como({ id: id('Galletas María') }), []); assert.deepEqual(como({ t: 'Papel higiénico' }), []); assert.deepEqual(como({ t: 'arroz' })[0], { k: 'arroz', si: true });
  assert.ok(como({ id: id('Garbanzo Hacendado') }).some(x => x.k === 'garbanzo' && !x.si)); // parecido, pero no igual: se pregunta
  assert.ok(!como({ t: 'arroz con leche' })[0].si);
});

test('despensa y lista se comparten cosa a cosa: dos móviles a la vez no se pisan', () => {
  const e = casa(); M.guardar(e, 'arroz', 1000, L); M.anadirExtra(e, cat, { t: 'Pilas' }); M.ordenar(e);
  const base = docsDe(e), a = JSON.parse(JSON.stringify(e)), b = JSON.parse(JSON.stringify(e));
  assert.deepEqual(estadoDe(base).stock, e.stock); assert.deepEqual(estadoDe(base).extra, e.extra);
  M.guardar(a, 'lenteja', 500, L); M.anadirExtra(a, cat, { t: 'Agua' }); M.consumir(b, 'arroz', 200); M.anadirExtra(b, cat, { t: 'Champú' });
  const junto = JSON.parse(JSON.stringify(base)); // lo que hace Firestore con los cambios de los dos
  for (const x of [a, b]) for (const d of Object.keys(base)) for (const [k, v] of cambios(base[d], docsDe(x)[d])) { let o = junto[d]; k.slice(0, -1).forEach(c => { o = o[c]; }); if (typeof v === 'symbol') delete o[k.at(-1)]; else o[k.at(-1)] = v; }
  const r = estadoDe(junto); assert.deepEqual(M.stockTotal(r), { arroz: 800, lenteja: 500 }); assert.deepEqual(r.extra.map(x => x.t).sort(), ['Agua', 'Champú', 'Pilas']);
  assert.equal(deAntes(base)['casa/despensa'], false); assert.equal(deAntes({ 'casa/despensa': { stock: [] } })['casa/despensa'], true);
});

test('dos cambios de plato a la vez: las cantidades se recalculan igual en todos los móviles', () => {
  const e = casa(), s = M.planificar(e, cat, L); M.sella(e, s); e.semanas[L] = s;
  const copia = () => JSON.parse(JSON.stringify(e)), a = copia(), b = copia(), ref = x => x.semanas[L];
  M.cambiar(a, cat, ref(a), 1, 'C', M.alternativas(a, cat, ref(a), 1, 'C')[0].r.id); M.cambiar(b, cat, ref(b), 4, 'N', M.alternativas(b, cat, ref(b), 4, 'N')[0].r.id);
  for (const x of [a, b]) M.sella(x, ref(x));
  const x = JSON.parse(JSON.stringify(a)); ref(x).dias[4].N = ref(b).dias[4].N; assert.ok(M.mezclada(x, ref(x))); assert.ok(!M.mezclada(a, ref(a)));
  const y = JSON.parse(JSON.stringify(b)); ref(y).dias[1].C = ref(a).dias[1].C;
  for (const z of [x, y]) { M.recomponer(z, cat, ref(z)); for (const { h, dia, m, p } of M.activos(ref(z))) assert.ok(M.suma(z, h, m, p)); }
  assert.deepEqual(ref(x).dias, ref(y).dias);
});
test('el «No» de uno a un plato solo cuenta los días que come en casa', () => {
  const e = casa(), s = M.planificar(e, cat, L); e.semanas[L] = s; const id = s.dias[2].C.r; M.marcar(e.personas[0], id, -1);
  const f = structuredClone(e), sf = f.semanas[L]; sf.dias[2].C.no.dieg = 1;
  M.quitaNo(f, cat, sf); assert.equal(sf.dias[2].C.r, id); M.quitaNo(e, cat, s); assert.notEqual(s.dias[2].C.r, id);
});
test('comprar para la próxima semana cuenta con lo que aún se gasta en esta', () => {
  const e = casa(), s = M.planificar(e, cat, L); e.semanas[L] = s; M.comprado(e, cat, s, M.lista(e, cat, s), L);
  M.ponerAlDia(e, M.sumaDias(L, 5)); // sábado
  const sig = M.sumaDias(L, 7), t = M.planificar(e, cat, sig); e.semanas[sig] = t;
  M.comprado(e, cat, t, M.lista(e, cat, t), M.sumaDias(L, 5)); assert.equal(M.lista(e, cat, t).length, 0);
  assert.equal(M.lista(e, cat, s).length, 0, 'lo comprado para la próxima no hace que falte en esta');
  M.ponerAlDia(e, sig); assert.deepEqual(M.lista(e, cat, t).map(x => x.k), [], 'el lunes no falta nada');
});
test('una compra que llega dos veces por enlace no se duplica', () => {
  const e = casa(), s = M.planificar(e, cat, L); e.semanas[L] = s; const items = M.lista(e, cat, s), pan = { t: 'Leche', id: cat.porAlimento.leche[0], n: 2, ya: 1 };
  const llega = (items, extra) => { const o = M.sinGuardar(e, cat, s, { items, extra, no: [] }, L); if (o.items.length) M.comprado(e, cat, s, o.items, L); M.comprarExtra(e, cat, o.extra, L); return o; };
  assert.equal(llega(items.slice(0, 10), [pan]).items.length, 10);
  const b = llega(items, [pan]); assert.equal(b.items.length, items.length - 10); assert.equal(b.extra.length, 0); assert.equal(b.guardados, 11);
  const kg = M.stockTotal(e), c = llega(items, [pan]); assert.equal(c.items.length + c.extra.length, 0); assert.deepEqual(M.stockTotal(e), kg);
});
test('el domingo avisa de descongelar lo del lunes', () => {
  const e = casa(), sig = M.sumaDias(L, 7), t = M.planificar(e, cat, sig); e.semanas[sig] = t; t.dias[0].C.ing = { pollo: 400 }; t.dias[0].N.ing = {};
  e.stock = [{ u: 'a', k: 'pollo', g: 500, cad: '2027-03-01', cong: true }];
  assert.deepEqual(M.descongela(e, null, 6, L), [{ k: 'pollo', g: 400, m: 'C' }]); assert.deepEqual(M.descongela(e, null, 5, L), []);
  e.stock.push({ u: 'b', k: 'pollo', g: 500, cad: '2027-01-06', cong: false }); assert.deepEqual(M.descongela(e, null, 6, L), []);
});
test('buscar un plato por su nombre o por lo que lleva', () => {
  const n = q => M.buscaPlatos(q).map(r => r.nombre);
  assert.ok(n('pisto').length && /pisto/i.test(n('pisto')[0])); assert.deepEqual(n('PISTO'), n('pisto '));
  const g = M.buscaPlatos('garbanzos'); assert.ok(g.length > 3); assert.ok(g.every(r => /garbanzo/i.test(r.nombre) || r.ing.some(i => ['garbanzo', 'harinagarbanzo'].includes(i.k))));
  const con = g.map(r => /garbanzo/i.test(r.nombre)); assert.equal(con.lastIndexOf(true) + 1, con.filter(Boolean).length, 'primero los que lo dicen en el nombre');
  assert.ok(n('pollo arroz').length && n('pollo arroz').length < n('pollo').length); assert.deepEqual(n('xyzq'), []); assert.deepEqual(n(' '), []); assert.deepEqual(n('(.*'), []);
});
test('tope de gasto: la lista no lo pasa, las raciones cuadran y lo que no gusta no sale', () => {
  const nueva = () => casa(ps => { ps = ps.slice(0, 2); ps[0].gustos = { garbanzo: 0, sardinas: 0, higadopollo: 0 }; return ps; }), libre = nueva(), sin = M.gasto(libre, cat, M.planificar(libre, cat, L));
  for (const tope of [Math.round(sin * .8), Math.round(sin * .68)]) {
    const e = nueva(), s = M.planificar(e, cat, L, { tope }); assert.equal(s.tope, tope); assert.ok(M.gasto(e, cat, s) <= tope + .01, `${M.gasto(e, cat, s)} de ${tope}`);
    for (const { h } of M.activos(s)) for (const k of ['garbanzo', 'sardinas', 'higadopollo']) assert.ok(!(h.por?.dieg?.[k] > 0), h.r);
    for (const q of e.personas) { let K = 0; for (let i = 0; i < 7; i++) { const x = M.macros(e, s, q, i); K += x.total[0] / x.meta.kcal / 7; assert.ok(x.total[0] <= x.meta.kcal * 1.03); } assert.ok(K > .95, String(K)); }
  }
  // Lo añadido a mano también cuenta
  const e = nueva(), id = Object.keys(cat.productos).find(k => cat.productos[k].p > 4); e.extra = [{ t: 'x', id, n: 3, ya: 0 }]; const tope = Math.round(sin * .85), s = M.planificar(e, cat, L, { tope });
  assert.ok(M.gasto(e, cat, s) + cat.productos[id].p * 3 <= tope + .01);
  // Si no puede ser, sale un menú entero igualmente
  const f = nueva(), t = M.planificar(f, cat, L, { tope: 15 }); assert.ok(M.gasto(f, cat, t) > 15 && t.dias.every(d => d.C.r && d.N.r));
  // Sin tope, el menú es el de siempre
  const a = nueva(); assert.deepEqual(M.planificar(a, cat, L).dias.map(d => d.C.r), M.planificar(nueva(), cat, L, { tope: 2000 }).dias.map(d => d.C.r));
});
test('lo que ya estará pasado no cuenta para la compra, y se gasta antes lo que está bien', () => {
  const e = casa(), s = M.planificar(e, cat, L), dia = M.sumaDias(L, 0), fresco = M.lista(e, cat, s).find(x => x.id && !(M.stockTotal(e)[x.k] > 0) && x.falta > 50).k;
  e.semanas[L] = s; const antes = M.lista(e, cat, s).find(x => x.k === fresco);
  e.stock.push({ u: 'viejo', k: fresco, g: 9000, cad: M.sumaDias(L, -20), cong: false }); M.ajustar(e, cat, s);
  const x = M.lista(e, cat, s).find(x => x.k === fresco); assert.ok(x && x.n >= antes.n, 'lo pasado no quita nada de la lista');
  e.stock.find(l => l.u === 'viejo').cad = M.sumaDias(L, 60); M.ajustar(e, cat, s); assert.ok(!M.lista(e, cat, s).some(x => x.k === fresco), 'lo que está bien, sí');
  e.stock = [{ u: 'a', k: fresco, g: 500, cad: M.sumaDias(L, -20), cong: false }, { u: 'b', k: fresco, g: 500, cad: M.sumaDias(L, 30), cong: false }];
  M.consumir(e, fresco, 300, dia); assert.equal(e.stock.find(l => l.u === 'b').g, 200); assert.equal(e.stock.find(l => l.u === 'a').g, 500);
});
test('un solo capricho de cada, también al replanificar, al entrar alguien o al decir «No»', () => {
  const salados = s => s.dias.flatMap(d => ['C', 'N'].filter(m => !d[m].fuera && M.esCapricho(d[m]))).length, dulce = (s, p) => s.dias.filter(d => !d.M[p].fuera && M.esCapricho(d.M[p])).length;
  for (const l of [L, '2027-02-01']) {
    const e = casa(), s = M.planificar(e, cat, l); e.semanas[l] = s; assert.equal(salados(s), 1);
    const dias = s.dias.map((d, i) => [i, ['C', 'N'].some(m => M.esCapricho(d[m])) || Object.values(d.M).some(h => M.esCapricho(h))]).filter(x => x[1]).map(x => x[0]), fin = Math.max(...dias);
    M.ponerAlDia(e, M.sumaDias(l, fin + 1)); if (fin < 6) { const t = M.planificar(e, cat, l, { inicio: fin + 1, vuelta: 1 }); assert.equal(salados(t), 0); for (const q of e.personas) assert.equal(dulce(t, q.id), 0); }
    const f = casa(), z = M.planificar(f, cat, l); f.semanas[l] = z; M.comprado(f, cat, z, M.lista(f, cat, z).filter(x => x.id), l);
    for (const r of Object.values(POR_ID)) if (r.cap && r.m === 'M') for (const i of r.ing) M.guardar(f, i.k, 2000, l); // en casa hay para hacer cualquier dulce
    M.marcar(f.personas[0], z.dias[0].M.dieg.r, -1); M.quitaNo(f, cat, z); assert.ok(dulce(z, 'dieg') <= 1);
    const n = { ...gente()[0], id: 'nuev', gustos: { pollo: 0, ternera: 0, cerdo: 0, arroz: 0 } }; f.personas.push(n); M.sumarPersona(f, cat, z, n, 0); assert.equal(salados(z), 1); assert.ok(dulce(z, 'nuev') <= 1);
  }
});
test('al volver a comer en casa no se repite un plato que ya sale otro día', () => {
  const e = casa(), s = M.planificar(e, cat, L); e.semanas[L] = s; const r = s.dias[1].C.r; M.comerFuera(e, cat, s, 1, 'C', L); M.cambiar(e, cat, s, 3, 'C', r); M.volverACasa(e, cat, s, 1, 'C');
  const xs = s.dias.flatMap(d => [d.C.r, d.N.r]); assert.ok(s.dias[1].C.r && !s.dias[1].C.fuera); assert.equal(new Set(xs).size, 14);
});
test('si el día del capricho se come fuera con la compra hecha, lo demás deja de ir recortado', () => {
  const e = casa(g => g.slice(0, 1)), s = M.planificar(e, cat, L), q = e.personas[0]; e.semanas[L] = s; M.comprado(e, cat, s, M.lista(e, cat, s).filter(x => x.id), L);
  const dia = s.dias.findIndex(d => ['C', 'N'].some(m => M.esCapricho(d[m]))), m = ['C', 'N'].find(m => M.esCapricho(s.dias[dia][m])), come = () => M.macros(e, s, q, dia).comidas.filter(c => c.n && c.m !== m).reduce((t, c) => t + c.n[0], 0), antes = come();
  M.comerFuera(e, cat, s, dia, m, L); assert.ok(come() > antes * 1.02, `${antes} ${come()}`);
});
test('en pausa no se compra, no se gasta la despensa ni se cuenta; al volver sigue todo', () => {
  for (const comprada of [false, true]) for (const q of [1, 3]) {
    const e = casa(g => g.slice(0, q)), s = M.planificar(e, cat, L), d = i => M.sumaDias(L, i), p = e.personas[0]; e.semanas[L] = s; if (comprada) M.comprado(e, cat, s, M.lista(e, cat, s).filter(x => x.id), L);
    M.ponerAlDia(e, d(2)); const platos = JSON.stringify(s.dias.map(x => [x.C.r, x.N.r])), lista = M.lista(e, cat, s).length, foto = JSON.stringify(s.dias.slice(0, 2));
    M.pausar(e, d(2), d(5)); assert.ok(M.ponPausas(e, cat, d(2))); assert.ok(!M.ponPausas(e, cat, d(2)), 'la segunda vez no cambia nada');
    assert.ok(!M.enPausa(e, d(1)) && M.enPausa(e, d(2)) && M.enPausa(e, d(4)) && !M.enPausa(e, d(5)));
    assert.ok(M.activos(s).every(x => x.dia >= 5)); assert.equal(JSON.stringify(s.dias.slice(0, 2)), foto, 'lo pasado no se toca'); if (!comprada) assert.ok(M.lista(e, cat, s).length < lista);
    const st = JSON.stringify(M.stockTotal(e)); M.ponerAlDia(e, d(5)); assert.equal(JSON.stringify(M.stockTotal(e)), st, 'la despensa no baja');
    const c = K.cuenta(e, p, d(3), d(5)); assert.equal(c.comido[0], 0); assert.ok(c.pausa && !c.ok);
    M.ponerAlDia(e, d(6)); assert.notEqual(JSON.stringify(M.stockTotal(e)) === st, comprada, 'al volver vuelve a gastarse');
    // Se vuelve antes de lo previsto: los mismos platos, y cada uno con su ración
    const f = casa(g => g.slice(0, q)), t = M.planificar(f, cat, L); f.semanas[L] = t; if (comprada) M.comprado(f, cat, t, M.lista(f, cat, t).filter(x => x.id), L); const nec = JSON.stringify(t.dias.slice(3));
    M.pausar(f, d(2)); M.ponPausas(f, cat, d(2)); assert.equal(M.activos(t).filter(x => x.dia > 1).length, 0); M.reanudar(f, d(3)); M.ponPausas(f, cat, d(3));
    assert.equal(JSON.stringify(t.dias.map(x => [x.C.r, x.N.r])), platos); assert.ok(M.activos(t).filter(x => x.dia > 2).every(x => M.suma(f, x.h, x.m, x.p))); if (comprada && !t.dias.slice(2).some(x => [x.C, x.N, ...Object.values(x.M)].some(M.esCapricho))) assert.equal(JSON.stringify(t.dias.slice(3)), nec);
    assert.ok(t.dias[2].C.pausa && !t.dias[3].C.pausa); assert.deepEqual(f.pausas, [{ f: d(2), h: d(3) }]);
  }
});
test('en pausa, la semana de la vuelta empieza el día que se vuelve', () => {
  const e = casa(), s = M.planificar(e, cat, L, { inicio: 3 }); e.semanas[L] = s; M.pausar(e, M.sumaDias(L, -3), M.sumaDias(L, 3)); const nec = JSON.stringify(M.necesidades(s));
  M.ponPausas(e, cat, M.sumaDias(L, -3)); assert.equal(JSON.stringify(M.necesidades(s)), nec); assert.equal(s.inicio, 3); assert.ok(s.dias[2].C.pausa && !s.dias[3].C.pausa);
  M.reanudar(e, M.sumaDias(L, 1)); M.ponPausas(e, cat, M.sumaDias(L, 1)); const xs = s.dias.slice(1).flatMap(d => [d.C.r, d.N.r]); assert.ok(xs.every(Boolean)); assert.equal(new Set(xs).size, 12); assert.equal(s.inicio, 1);
  for (const q of e.personas) for (let i = 1; i < 7; i++) assert.ok(M.macros(e, s, q, i).total[0] > 900);
  const f = casa(); M.pausar(f, L); M.reanudar(f, L); assert.equal(f.pausas, undefined);
});
test('en pausa lo saben todos los móviles, y al quitarla también', () => {
  const e = casa(); M.pausar(e, L, '2027-01-07'); const d = docsDe(e); assert.deepEqual(estadoDe(d).pausas, e.pausas);
  const antes = d; M.reanudar(e, L); assert.ok(cambios(antes, docsDe(e)).some(([p]) => p.join('/') === 'casa/ajustes/pausas')); assert.equal(estadoDe(docsDe(e)).pausas, undefined);
});
