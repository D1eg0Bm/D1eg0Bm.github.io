// node --test dieta/herramientas/recetas.test.mjs · revisa cada receta por separado
import test from 'node:test';
import assert from 'node:assert/strict';
import { ALIMENTOS as A } from '../datos/alimentos.js';
import { RECETAS, POR_ID, ESTILOS, ORIGENES } from '../datos/recetas.js';
import * as M from '../motor.js';
const base = { edad: 28, objetivo: 'mantener', actividad: 'media', entrenos: [1, 0, 1, 0, 1, 0, 0] };
const GENTE = [{ sexo: 'h', altura: 178, peso: 75 }, { sexo: 'm', altura: 162, peso: 55, objetivo: 'perder' }, { sexo: 'h', altura: 188, peso: 90, objetivo: 'ganar' }].map(p => ({ ...base, ...p }));

test('cada receta está bien escrita', () => {
  const mal = [];
  assert.equal(RECETAS.length, Object.keys(POR_ID).length, 'ids repetidos');
  assert.equal(new Set(RECETAS.map(r => r.nombre)).size, RECETAS.length, 'nombres repetidos');
  for (const r of RECETAS) {
    const ks = r.ing.map(i => i.k), txt = r.pasos.join(' ');
    if (new Set(ks).size !== ks.length) mal.push(r.id + ': ingrediente repetido');
    for (const i of r.ing) if (!A[i.k] || !(i.g > 0) || !['', 'p', 'c'].includes(i.r)) mal.push(`${r.id}: ${i.k}`);
    for (const [, k] of txt.matchAll(/\{(\w*)\}/g)) if (!ks.includes(k)) mal.push(`${r.id}: el paso cita {${k}} y no está`);
    for (const e of r.estilo.split(' ')) if (!ESTILOS[e]) mal.push(`${r.id}: estilo ${e}`);
    if (!/^(CN|C|N|D|M)$/.test(r.m) || !(r.min > 0)) mal.push(r.id + ': momento o minutos');
    if (r.o && (!ORIGENES[r.o] || !r.u)) mal.push(r.id + ': origen');
    if ((r.tag === 'legumbre') !== r.ing.some(i => A[i.k].g === 'legumbre' && i.g >= 80) && r.o && 'CN'.includes(r.m[0])) mal.push(r.id + ': etiqueta de legumbre');
  }
  assert.deepEqual(mal, []);
});
test('cada receta se ajusta a la energía y la proteína del hueco', () => {
  const mal = []; // margen amplio: huevos, panes y aguacates van por unidades enteras
  for (const r of RECETAS) if (!r.cap) for (const m of r.m) for (const [n, p] of GENTE.entries()) {
    const t = M.objetivoHueco(p, 1, m), q = M.nutre(M.raciones(r, t)), k = q[0] / t.kcal, pr = q[1] / t.prot;
    if (k < .84 || k > 1.35 || ('CN'.includes(m) && pr < .52)) mal.push(`${r.id} ${m}${n} energía ${k.toFixed(2)} proteína ${pr.toFixed(2)}`);
  }
  assert.deepEqual(mal, []);
});
test('los caprichos son caprichos: ración generosa, igual para todos y sin ensalada', () => {
  const mal = [];
  for (const r of RECETAS) if (r.cap) {
    const [a, b, c] = GENTE.map(p => M.raciones(r, M.objetivoHueco(p, 1, r.m[0]))), kcal = M.nutre(a)[0], verde = r.ing.filter(i => ['hoja', 'verdura'].includes(A[i.k].g)).reduce((t, i) => t + i.g, 0);
    assert.deepEqual(a, b); assert.deepEqual(a, c);
    if (kcal < (r.m === 'M' ? 300 : 650) || verde > 60 || /ensalada/i.test(r.nombre + r.pasos.join().replace('ensalada cremosa', ''))) mal.push(`${r.id} ${Math.round(kcal)} kcal, ${verde} g de verdura`);
  }
  assert.deepEqual(mal, []);
});
