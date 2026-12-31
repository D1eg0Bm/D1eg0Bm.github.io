// Gráficas en SVG de la pestaña Progreso. Un solo color por gráfica, una sola escala, y al tocar sale el dato de ese día en el texto de debajo
import * as M from './motor.js';
import { esc } from './comun.js';
const W = 340, A = 176, I = 40, T = 12, B = 24;
const borde = ns => ns.some(n => n.t) ? 58 : 8; // sitio a la derecha para los nombres de las líneas de referencia
// Líneas de referencia, con el nombre al lado y sin que se pisen
function marcas(ns, Y) {
  let antes = -99; return [...ns].sort((a, b) => b.v - a.v).map(n => { const y = Y(n.v), t = antes = Math.max(y + 4, antes + 13); return `<line class="nivel" x1="${I}" x2="${W - borde(ns)}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}"/>${n.t ? `<text class="tn" x="${W - borde(ns) + 6}" y="${t.toFixed(1)}">${esc(n.t)}</text>` : ''}`; }).join('');
}
const corto = f => M.fecha(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const paso = d => { const e = 10 ** Math.floor(Math.log10(d)), n = d / e; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * e; };
// Una escala con números redondos
function escala(vs, cero) { let lo = Math.min(...vs), hi = Math.max(...vs); if (cero) { lo = Math.min(0, lo); hi = Math.max(0, hi); } if (hi - lo < 1e-9) { hi += 1; if (!cero) lo -= 1; } const p = paso((hi - lo) / 3); lo = Math.floor(lo / p + 1e-9) * p; hi = Math.ceil(hi / p - 1e-9) * p; const ms = []; for (let v = lo; v <= hi + p / 1e3; v += p) ms.push(+v.toFixed(6)); return { lo, hi, ms }; }
const datos = {}; // lo que se enseña al tocar cada gráfica
const marco = (id, titulo, dentro, pie) => `<div class="grafica"><svg class="graf" data-g="${id}" viewBox="0 0 ${W} ${A}" role="img" aria-label="${esc(titulo)}">${dentro}<line class="mira" y1="${T}" y2="${A - B}" hidden/></svg><p class="suave peq" id="pt-${id}" aria-live="off">${pie}</p></div>`;
const ejes = (s, Y, fmt, R) => s.ms.map(v => `<line x1="${I}" x2="${W - R}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"${v === 0 && s.lo < 0 ? ' class="cero"' : ''}/><text x="${I - 6}" y="${(Y(v) + 4).toFixed(1)}" text-anchor="end">${fmt(v)}</text>`).join('');
const fechas = (a, b, R) => `<text x="${I}" y="${A - 6}">${corto(a)}</text><text x="${W - R}" y="${A - 6}" text-anchor="end">${corto(b)}</text>`;

// linea: [{f, v}], puntos: [{f, v}] (opcional), nivel: { v, t } una referencia, bandas: días marcados al fondo
export function linea(id, { titulo, linea: ls, puntos = [], niveles = [], bandas = [], desde, hasta, fmt, dice, pie, cero }) {
  const s = escala([...ls.map(x => x.v), ...puntos.map(x => x.v), ...niveles.map(x => x.v)], cero), total = Math.max(1, M.entre(desde, hasta)), R = borde(niveles);
  const X = f => I + (W - I - R) * M.entre(desde, f) / total, Y = v => T + (A - T - B) * (s.hi - v) / (s.hi - s.lo);
  datos[id] = ls.map(x => ({ x: X(x.f), t: dice(x) })); const u = ls.at(-1), d = (W - I - R) / total;
  return marco(id, titulo, `${bandas.map(f => `<rect class="banda" x="${(X(f) - d / 2).toFixed(1)}" y="${T}" width="${Math.max(2, d).toFixed(1)}" height="${A - T - B}"/>`).join('')}${ejes(s, Y, fmt, R)}${fechas(desde, hasta, R)}${marcas(niveles, Y)}
  ${puntos.map(x => `<circle class="pt" cx="${X(x.f).toFixed(1)}" cy="${Y(x.v).toFixed(1)}" r="2.6"/>`).join('')}<path d="${ls.map((x, i) => `${i ? 'L' : 'M'}${X(x.f).toFixed(1)} ${Y(x.v).toFixed(1)}`).join('')}"/>${u ? `<circle class="fin" cx="${X(u.f).toFixed(1)}" cy="${Y(u.v).toFixed(1)}" r="4.5"/>` : ''}`, pie);
}
// xs: [{ f, v, de, claro }]. Con «de», la barra va de ahí a v en vez de salir de cero. nivel: la línea de lo que toca
export function barras(id, { titulo, xs, niveles = [], fmt, dice, pie, suelta }) {
  const R = borde(niveles), s = escala([...xs.flatMap(x => x.de === undefined ? [x.v] : [x.v, x.de]), ...niveles.map(x => x.v)], !suelta), paso = (W - I - R) / Math.max(1, xs.length), an = Math.max(1.5, Math.min(24, paso - 2));
  const Y = v => T + (A - T - B) * (s.hi - v) / (s.hi - s.lo), X = i => I + paso * (i + .5);
  datos[id] = xs.map((x, i) => ({ x: X(i), t: dice(x) }));
  return marco(id, titulo, `${ejes(s, Y, fmt, R)}${xs.length ? fechas(xs[0].f, xs.at(-1).f, R) : ''}${xs.map((x, i) => { const a = Y(x.de ?? 0), b = Y(x.v), y = Math.min(a, b), h = Math.max(1, Math.abs(a - b)); return `<rect class="barra${x.claro ? ' claro' : ''}" x="${(X(i) - an / 2).toFixed(1)}" y="${y.toFixed(1)}" width="${an.toFixed(1)}" height="${h.toFixed(1)}" rx="${Math.min(3, an / 3, h / 2).toFixed(1)}"/>`; }).join('')}${marcas(niveles, Y)}`, pie);
}
// Una línea pequeña, sin números, para el panel
export function chispa(xs) {
  if (xs.length < 2) return ''; const lo = Math.min(...xs), hi = Math.max(...xs), d = hi - lo || 1, P = xs.map((v, i) => [2 + 116 * i / (xs.length - 1), 4 + 28 * (hi - v) / d]);
  return `<svg class="chispa" viewBox="0 0 122 36" aria-hidden="true"><path d="${P.map((p, i) => `${i ? 'L' : 'M'}${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join('')}"/><circle cx="${P.at(-1)[0].toFixed(1)}" cy="${P.at(-1)[1].toFixed(1)}" r="3.2"/></svg>`;
}
// Un año de cuadraditos, uno por día: 0, nada; 1, algo; 2, todo
export function anio(hoy, nivel) {
  const l = M.sumaDias(M.lunesDe(hoy), -52 * 7), q = 6; let s = '', mes = '';
  for (let w = 0; w < 53; w++) { const f0 = M.sumaDias(l, w * 7), m = f0.slice(0, 7); if (m !== mes && +f0.slice(8) <= 7) { mes = m; s += `<text x="${w * q}" y="8">${M.fecha(f0).toLocaleDateString('es-ES', { month: 'short' }).slice(0, 1).toUpperCase()}</text>`; } for (let d = 0; d < 7; d++) { const f = M.sumaDias(f0, d); if (f <= hoy) s += `<rect class="n${nivel(f)}" x="${w * q}" y="${13 + d * q}" width="5" height="5" rx="1"/>`; } }
  return `<svg class="anio" viewBox="0 0 ${53 * q} ${13 + 7 * q}" role="img" aria-label="Último año, un cuadro por día">${s}</svg>`;
}
export function toca(ev, app) {
  const s = ev.target.closest?.('svg.graf'), ps = s && datos[s.dataset.g]; if (!ps?.length) return;
  const r = s.getBoundingClientRect(), x = (ev.clientX - r.left) / r.width * W, p = ps.reduce((a, b) => Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a), m = s.querySelector('.mira');
  m.removeAttribute('hidden'); m.setAttribute('x1', p.x); m.setAttribute('x2', p.x); const t = app.querySelector('#pt-' + s.dataset.g); if (t) t.textContent = p.t;
}
