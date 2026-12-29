// Dibuja cada plato visto desde arriba a partir de sus ingredientes, y el código de barras.
import { ALIMENTOS } from './datos/alimentos.js';
const azar = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); let a = h >>> 0; return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; };
const n1 = x => x.toFixed(1);
const FORMAS = {
  filete: (c, r) => `<path d="M-17-6C-13-15 6-17 15-9 22-3 18 9 8 12-3 15-15 14-19 6-21 2-19-2-17-6Z" fill="${c[0]}" stroke="${c[1]}" stroke-width="1.6"/><path d="M-9-7-3 7M0-10 6 6M9-8 13 2" stroke="${c[1]}" stroke-width="1.8" stroke-linecap="round" opacity=".55"/>`,
  tira: c => `<rect x="-9" y="-2.4" width="18" height="4.8" rx="2.4" fill="${c[0]}"/><path d="M-6-.6H5" stroke="${c[1]}" stroke-width="1.2" stroke-linecap="round"/>`,
  cubo: c => `<rect x="-5" y="-5" width="10" height="10" rx="2.4" fill="${c[0]}"/><path d="M-3 4.2H4.2V-3" stroke="${c[1]}" stroke-width="1.5" fill="none" stroke-linecap="round"/>`,
  bola: c => `<circle r="4.2" fill="${c[0]}"/><circle cx="-1.2" cy="-1.2" r="1.3" fill="${c[1]}"/>`,
  grano: c => `<ellipse rx="2.9" ry="1.6" fill="${c[0]}" stroke="${c[1]}" stroke-width=".6"/>`,
  rodaja: c => `<circle r="6.4" fill="${c[0]}" stroke="${c[1]}" stroke-width="1.6"/><circle r="2" fill="${c[1]}" opacity=".35"/>`,
  gajo: c => `<path d="M-8 0A8 8 0 0 1 8 0Z" fill="${c[0]}"/><path d="M-5.4-.9A5.4 5.4 0 0 1 5.4-.9Z" fill="${c[1]}"/>`,
  hoja: c => `<path d="M-10 0C-6-8 5-8 11 0 5 7-6 8-10 0Z" fill="${c[0]}"/><path d="M-8 0H8" stroke="${c[1]}" stroke-width="1.3"/>`,
  florete: c => `<path d="M-1.6 1 0 8 2.6 7.4 2.2 0Z" fill="${c[1]}" opacity=".6"/><circle cx="-4" cy="-1" r="4" fill="${c[0]}"/><circle cx="3.6" cy="-1" r="4.2" fill="${c[0]}"/><circle cy="-5" r="4.4" fill="${c[0]}"/><circle cx="-1" cy="-3" r="1.8" fill="${c[1]}" opacity=".5"/>`,
  huevo: c => `<path d="M-12-3C-10-13 6-14 12-5 16 3 8 12-2 11-12 11-15 5-12-3Z" fill="${c[0]}" stroke="#E4DED2" stroke-width="1"/><circle cx="0" cy="-1" r="5.4" fill="${c[1]}"/>`,
  aro: c => `<path d="M5-4.5A6 6 0 1 0 5.6 3" fill="none" stroke="${c[0]}" stroke-width="4" stroke-linecap="round"/><path d="M5-4.5A6 6 0 0 0-5-3" fill="none" stroke="${c[1]}" stroke-width="1.2" stroke-linecap="round"/>`,
  viruta: c => `<path d="M-5 2C-3-4 3-4 5 1L3 3C1 0-2 0-3 4Z" fill="${c[0]}" stroke="${c[1]}" stroke-width=".7"/>`,
  tubo: c => `<rect x="-7" y="-3" width="14" height="6" rx="1.6" fill="${c[0]}"/><path d="M-5-1H5M-5 1.2H5" stroke="${c[1]}" stroke-width=".9"/>`,
  hilo: c => `<path d="M-14 4C-10-10 2-10 4 0S14 10 14-2M-12 8C-4-4 4 12 13 5" fill="none" stroke="${c[1]}" stroke-width="3.2" stroke-linecap="round"/><path d="M-14 4C-10-10 2-10 4 0S14 10 14-2M-12 8C-4-4 4 12 13 5" fill="none" stroke="${c[0]}" stroke-width="2" stroke-linecap="round"/>`,
  seta: c => `<path d="M-6.5 0A6.5 5.5 0 0 1 6.5 0L2.2 1V6H-2.2V1Z" fill="${c[0]}" stroke="${c[1]}" stroke-width="1.1"/>`,
  rebanada: c => `<path d="M-14-9C-15-15-5-16 0-15S15-15 14-8V10Q14 13 11 13H-11Q-14 13-14 10Z" fill="${c[0]}" stroke="${c[1]}" stroke-width="2"/><circle cx="-5" cy="-4" r="1.1" fill="${c[1]}"/><circle cx="4" cy="2" r="1.1" fill="${c[1]}"/><circle cx="-3" cy="7" r="1.1" fill="${c[1]}"/>`,
  oblea: c => `<circle r="19" fill="${c[0]}" stroke="${c[1]}" stroke-width="1.6"/><circle cx="-6" cy="-5" r="2.6" fill="${c[1]}" opacity=".45"/><circle cx="7" cy="4" r="3" fill="${c[1]}" opacity=".45"/><circle cx="-3" cy="9" r="1.8" fill="${c[1]}" opacity=".45"/>`
};
const CUANTOS = { filete: 1, rebanada: 1, oblea: 1, huevo: 2, hilo: 5, tira: 7, cubo: 9, bola: 11, grano: 34, rodaja: 7, gajo: 5, hoja: 7, florete: 5, aro: 6, viruta: 7, tubo: 11, seta: 6 };
const GRANDES = { filete: 1.35, rebanada: 1.15, oblea: 1.1, huevo: 1.05 };
const cache = new Map();
// ing: lista de {k, g}. Devuelve el SVG como texto; es decorativo.
export function plato(ing, clave) {
  if (cache.has(clave)) return cache.get(clave);
  const rnd = azar(clave), vis = ing.map(i => ({ ...i, a: i.solo && !ALIMENTOS[i.k].f ? { ...ALIMENTOS[i.k], f: 'salsa' } : ALIMENTOS[i.k] })).filter(i => i.a.f && i.g >= 10);
  let s = '';
  const salsa = vis.filter(i => i.a.f === 'salsa').sort((a, b) => b.g - a.g);
  if (salsa[0]) s += `<path d="M50 ${n1(17 + rnd() * 3)}C72 17 84 34 82 52 80 72 66 83 48 82 28 81 17 67 18 48 19 30 32 18 50 ${n1(17 + rnd() * 3)}Z" fill="${salsa[0].a.c[0]}"/><path d="M30 40C36 28 52 26 62 31" stroke="${salsa[0].a.c[1]}" stroke-width="3" stroke-linecap="round" fill="none"/>`;
  const sol = vis.filter(i => i.a.f !== 'salsa').sort((a, b) => b.g - a.g).slice(0, 6);
  const peso = sol.map(i => Math.sqrt(i.g)), tot = peso.reduce((a, b) => a + b, 0);
  let ang = rnd() * 6.28; const piezas = [];
  sol.forEach((i, j) => {
    const ancho = peso[j] / tot * 6.283, medio = ang + ancho / 2, F = FORMAS[i.a.f], grande = GRANDES[i.a.f];
    let n = CUANTOS[i.a.f]; if (!grande) n = Math.max(3, Math.round(n * (.55 + peso[j] / tot * 2)));
    if (sol.length === 1 && !grande) n = Math.round(n * 1.6);
    for (let q = 0; q < n; q++) {
      const r = sol.length === 1 ? Math.sqrt(rnd()) * 26 * (n > 1) : grande ? 17 + q * 3 : 7 + Math.sqrt(rnd()) * 21;
      const t = grande ? medio + (q - (n - 1) / 2) * .75 : ang + ancho * (.1 + rnd() * .8);
      const e = (grande || 1) * (.92 + rnd() * .16);
      piezas.push([grande ? 1 : 0, `<g transform="translate(${n1(50 + Math.cos(t) * r)} ${n1(50 + Math.sin(t) * r)}) rotate(${Math.round(rnd() * (grande ? 70 : 360))}) scale(${e.toFixed(2)})">${F(i.a.c)}</g>`]);
    }
    ang += ancho;
  });
  piezas.sort((a, b) => a[0] - b[0]); s += piezas.map(p => p[1]).join('');
  const svg = `<svg class="plato" viewBox="0 0 100 100" aria-hidden="true"><circle cx="50" cy="50" r="49" fill="#fff"/><circle cx="50" cy="50" r="48.4" fill="none" stroke="#CBD5DF" stroke-width="1.1"/><circle cx="50" cy="50" r="38" fill="#F7F9FB" stroke="#E1E7EE" stroke-width="1.2"/>${s}</svg>`;
  cache.set(clave, svg); return svg;
}
export const bocado = k => plato([{ k, g: 100, solo: 1 }], 'b' + k);

// Código de barras EAN-13 o EAN-8 (con dígito de control comprobado)
export function barras(ean) {
  if (!/^(\d{8}|\d{13})$/.test(ean)) return '';
  const d = [...ean].map(Number), ctl = d.slice(0, -1).reverse().reduce((s, x, i) => s + x * (i % 2 ? 1 : 3), 0);
  if ((10 - ctl % 10) % 10 !== d.at(-1)) return '';
  const L = ['0001101', '0011001', '0010011', '0111101', '0100011', '0110001', '0101111', '0111011', '0110111', '0001011'];
  const Rr = L.map(x => [...x].map(b => 1 - b).join('')), G = Rr.map(x => [...x].reverse().join(''));
  const par = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  let bits;
  if (d.length === 13) bits = '101' + d.slice(1, 7).map((x, i) => (par[d[0]][i] === 'L' ? L : G)[x]).join('') + '01010' + d.slice(7).map(x => Rr[x]).join('') + '101';
  else bits = '101' + d.slice(0, 4).map(x => L[x]).join('') + '01010' + d.slice(4).map(x => Rr[x]).join('') + '101';
  let p = ''; for (let i = 0; i < bits.length; i++) if (bits[i] === '1') p += `M${i + 11} 0h1v44h-1z`;
  return `<svg class="barras" viewBox="0 0 ${bits.length + 22} 44" role="img" aria-label="Código de barras ${ean}" shape-rendering="crispEdges"><path fill="#000" d="${p}"/></svg>`;
}
