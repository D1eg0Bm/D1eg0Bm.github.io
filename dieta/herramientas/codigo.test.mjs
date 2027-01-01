import test from 'node:test'; import assert from 'node:assert/strict';
import { leeCodigo } from '../nube.js';
test('el código se lee aunque lleve espacios, minúsculas o el mensaje entero', () => {
  for (const t of ['K7RM2Q', 'k7rm2q', ' k7r m2q ', 'K7RM2Q.', 'Para entrar en nuestra familia de MyDiet: abre https://d1eg0bm.github.io/dieta/ en el móvil, añádela a la pantalla de inicio, ábrela desde ahí y toca «Tengo un código». El código es K7RM2Q.', 'Entra en nuestra familia de MyDiet con este enlace. En el iPhone, ábrelo con Safari.\nhttps://d1eg0bm.github.io/dieta/#familia=K7RM2Q\nSi te pide un código, es K7RM2Q.', 'https://d1eg0bm.github.io/dieta/#familia=K7RM2Q']) assert.equal(leeCodigo(t), 'K7RM2Q', t);
  for (const t of ['', 'hola', 'K7RM2', 'K7RM2QQ']) assert.equal(leeCodigo(t), '', t);
});
