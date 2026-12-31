import test from 'node:test'; import assert from 'node:assert/strict';
import { ausentes } from './precios.mjs';
import * as M from '../motor.js';
test('un producto solo se da por desaparecido tras dos semanas sin salir, y vuelve si reaparece', () => {
  const f = {}, x = {}, ids = ['1', '2'], hay = (...xs) => new Set(xs), ve = (h, d) => ausentes(f, x, ids, h, d);
  assert.deepEqual(ve(hay('1'), '2027-01-02'), []); assert.deepEqual(f, { 2: '2027-01-02' });
  assert.deepEqual(ve(hay('1'), '2027-01-03'), []); // el mismo fin de semana no cuenta dos veces
  assert.deepEqual(ve(hay('1'), '2027-01-09'), ['2']); assert.deepEqual(x, { 2: '2027-01-09' });
  assert.deepEqual(ve(hay('1'), '2027-01-16'), []); assert.deepEqual(x, { 2: '2027-01-09' }); // se guarda desde cuándo
  ve(hay('1', '2'), '2027-01-23'); assert.deepEqual([f, x], [{}, {}]);
});
test('lo que no está en la tienda solo se propone si no hay otra cosa', () => {
  const P = (nota, p) => ({ n: 'x', nota, p, g: 500, cg: 0 }), hace = fuera => M.unir({ porAlimento: { arroz: ['1', '2', '3'] }, productos: { 1: P(90, 1), 2: P(90, 2), 3: P(80, 1) } }, { grupos: [], secciones: [], un: [], p: [], fuera });
  const c = { elegidos: {}, nohay: {} }, de = (f, x = c) => M.productoPara(hace(f), x, 'arroz', 300);
  assert.equal(de({}), '1'); assert.equal(de({ 1: '2027-01-02' }), '2'); assert.equal(de({ 1: 'a', 2: 'a' }), '3'); assert.equal(de({ 1: 'a', 2: 'a', 3: 'a' }), '1');
  assert.equal(de({ 1: 'a' }, { elegidos: { arroz: '1' }, nohay: {} }), '1', 'lo elegido a mano se respeta y se avisa');
});
