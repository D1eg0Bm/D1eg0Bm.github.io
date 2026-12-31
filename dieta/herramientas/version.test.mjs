import test from 'node:test'; import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { LISTA, alDia } from './version.mjs';
const D = new URL('../', import.meta.url);
test('sw.js lleva la huella de lo que hay ahora', () => assert.ok(alDia(), 'Falta lanzar: node dieta/herramientas/version.mjs'));
test('la copia sin conexión tiene todo lo que la app importa', () => {
  const hay = new Set(LISTA), js = [...readdirSync(D).filter(f => f.endsWith('.js') && f !== 'sw.js'), ...readdirSync(new URL('datos/', D)).filter(f => f.endsWith('.js')).map(f => 'datos/' + f)];
  for (const f of js) {
    assert.ok(hay.has(f), f);
    for (const [, x] of readFileSync(new URL(f, D), 'utf8').matchAll(/(?:from|import)\s*\(?\s*'(\.[^']+)'/g)) { const r = new URL(x, new URL(f, D)).pathname.slice(D.pathname.length); assert.ok(hay.has(r), `${f} usa ${r}`); }
  }
});
