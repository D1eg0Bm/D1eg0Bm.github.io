// Los cálculos largos (crear el menú, buscar platos parecidos) van en un hilo aparte: la pantalla no se queda parada mientras tanto.
import * as M from './motor.js';
const lee = async f => (await fetch(new URL(`datos/${f}.json`, import.meta.url))).json();
const cat = Promise.all(['catalogo', 'tienda'].map(lee)).then(([c, t]) => M.unir(c, t));
const HAZ = {
  planificar: (cat, { e, lunes, opc }) => M.planificar(e, cat, lunes, opc),
  alternativas: (cat, { e, lunes, dia, m, est, p, que }) => M.alternativas(e, cat, e.semanas[lunes], dia, m, est, p, que).map(({ r, subs, faltan }) => ({ id: r.id, subs, faltan }))
};
onmessage = async ({ data: { n, op, datos } }) => {
  try { postMessage({ n, bien: HAZ[op](await cat, datos) }); } catch (err) { postMessage({ n, mal: String(err?.message || err) }); }
};
