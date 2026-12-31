// Los números de cada persona: gasto, objetivo de calorías y macros, tendencia del peso y gasto medido. Sin interfaz ni recetas.
// En todo se elige el lado prudente: el gasto de partida se estima a la baja y el objetivo de calorías es un tope, no una media.
const limita = (x, a, b) => Math.max(a, Math.min(b, x));
const dias = (a, b) => { const f = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((f(b) - f(a)) / 864e5); };

export const KG = 7700; // kcal que vale un kilo de peso perdido o ganado
// Cuánto peso a la semana, en % del peso. Perder: entre 0,5 y 1 % conserva el músculo, y cuanto más despacio, mejor
export const RITMO = { perder: { suave: .35, medio: .5, rapido: .75 }, ganar: { suave: .12, medio: .2, rapido: .3 } };
// Parte de la energía que va a grasa. La proteína no cambia; los hidratos son lo que queda
export const DIETA = { equilibrada: .30, hidratos: .25, grasas: .36 };
const FIBRA = .028; // la fibra también da energía: unos 14 g por cada 1000 kcal, a 2 kcal
// Entrenos, en MET sin contar el reposo, por debajo de lo que dan las tablas
export const TIPO = { fuerza: 4, mixto: 5, cardio: 6 };
export const MINUTOS = [30, 45, 60, 90, 120];
const ACTIVIDAD = { poca: 1.35, media: 1.5, alta: 1.68 };
// g por kilo de peso si se entrena dos días o más, si se sabe la masa magra, y si no se entrena
const PROT = { peso: { perder: 2, recomponer: 2, mantener: 1.7, ganar: 1.8 }, magra: { perder: 2.5, recomponer: 2.5, mantener: 2.1, ganar: 2.2 }, sin: { perder: 1.6, recomponer: 1.6, mantener: 1.3, ganar: 1.4 } };

// Perfil sencillo, para quien no da su peso: se parte de una persona de referencia de su sexo y edad y se ajusta por el tamaño de ración
const REF = { h: { peso: 78, altura: 176 }, m: { peso: 64, altura: 163 }, x: { peso: 71, altura: 170 } };
// Masa magra: con el % de grasa si se sabe; si no, por peso y altura (Janmahasatian)
export function magra(p) {
  if (p.grasa) return p.peso * (1 - p.grasa / 100);
  const imc = p.peso / (p.altura / 100) ** 2, f = (a, b) => 9270 * p.peso / (a + b * imc), h = f(6680, 216), m = f(8780, 244);
  return p.sexo === 'h' ? h : p.sexo === 'm' ? m : (h + m) / 2;
}
export function objetivos(p) {
  if (p.simple) {
    const o = objetivos({ ...p, ...REF[p.sexo] || REF.x, simple: '', grasa: 0, gasto: null, objetivo: 'mantener', actividad: p.actividad || 'media', entrenos: p.entrenos || [0, 0, 0, 0, 0, 0, 0] }), f = { p: .85, n: 1, g: 1.15 }[p.simple] || 1;
    return { ...o, kcal: o.kcal * f, prot: o.prot * f, hid: o.hid * f, grasa: o.grasa * f, avisos: [] };
  }
  const imc = p.peso / (p.altura / 100) ** 2, avisos = [], ffm = magra(p);
  let obj = p.objetivo;
  const no = t => { if (obj === 'perder' || obj === 'recomponer') { obj = 'mantener'; avisos.push(t); } };
  if (p.edad < 18) no('Con menos de 18 años el menú no recorta comida. Consúltalo con un profesional.');
  if (imc < 18.5) no('Tu peso ya es bajo para tu altura, así que el menú no recorta comida.');
  if (p.grasa && p.grasa < (p.sexo === 'h' ? 8 : 15)) no('Tu porcentaje de grasa ya es muy bajo, así que el menú no recorta comida.');
  // Reposo: Mifflin-St Jeor, y si se sabe el % de grasa, la menor entre esa y la de masa magra
  const mifflin = 10 * p.peso + 6.25 * p.altura - 5 * p.edad + (p.sexo === 'h' ? 5 : p.sexo === 'm' ? -161 : -78);
  const basal = p.grasa ? Math.min(mifflin, 370 + 21.6 * ffm) : mifflin;
  const entrenos = p.entrenos.filter(Boolean).length;
  const ejercicio = entrenos * (TIPO[p.tipo] || TIPO.fuerza) * p.peso * (p.minutos || 60) / 60 / 7;
  const formula = basal * ACTIVIDAD[p.actividad] + ejercicio, medido = !!p.gasto?.k, gasto = medido ? limita(p.gasto.k, basal * 1.1, basal * 2.8) : formula;
  const ritmo = obj === 'recomponer' ? -.2 : obj === 'mantener' ? 0 : (obj === 'perder' ? -1 : 1) * RITMO[obj][p.ritmo || 'medio']; // % de peso a la semana
  const quiere = gasto + limita(ritmo / 100 * p.peso * KG / 7, -gasto * .25, gasto * .12);
  // Nunca menos de lo que necesita el cuerpo para funcionar: 30 kcal por kilo de masa magra, aparte del ejercicio
  const suelo = Math.min(gasto, Math.max(basal * 1.1, 30 * ffm + ejercicio)), kcal = Math.max(quiere, suelo);
  if (kcal > quiere + 40) avisos.push('Con ese ritmo comerías menos de lo que tu cuerpo necesita, así que el objetivo es algo más alto y bajarás más despacio.');
  const pesoRef = Math.min(p.peso, 27 * (p.altura / 100) ** 2);
  let prot = entrenos < 2 ? pesoRef * Math.max(PROT.sin[obj], p.edad >= 50 ? 1.4 : 0) : p.grasa ? ffm * PROT.magra[obj] : pesoRef * PROT.peso[obj];
  prot = Math.min(prot, kcal * .35 / 4);
  // Grasa: su parte de la energía, con un mínimo por kilo
  const grasa = Math.max(kcal * (DIETA[p.dieta] || DIETA.equilibrada) / 9, Math.min(pesoRef * .7, kcal * .4 / 9)), hid = (kcal * (1 - FIBRA) - 4 * prot - 9 * grasa) / 4;
  return { kcal, prot, hid, grasa, avisos, entrenos, basal, gasto, formula, medido, ejercicio, ffm, objetivo: obj, ritmo: (kcal - gasto) * 7 / KG }; // ritmo: kg a la semana
}
// Lo que toca un día: el que se entrena, un 10 % más de energía que el que no, y va toda a hidratos. La media de la semana es el objetivo
export function objetivoDia(p, dia) {
  const o = objetivos(p), kcal = o.kcal * (1 + .1 * ((p.entrenos?.[dia] ? 1 : 0) - o.entrenos / 7));
  return { kcal, prot: o.prot, hid: o.hid + (kcal - o.kcal) / 4, grasa: o.grasa };
}

// ——— Peso: la tendencia quita el vaivén de cada día (agua, sal, digestión)
export function tendencia(pesos) {
  let t = null, antes = null; const out = [];
  for (const { f, kg } of [...pesos].sort((a, b) => a.f < b.f ? -1 : 1)) { t = t === null ? kg : t + (kg - t) * (1 - Math.exp(-Math.max(1, dias(antes, f)) / 7)); antes = f; out.push({ f, kg, t }); }
  return out;
}
// ——— Gasto medido: lo que se ha comido menos lo que ha cambiado el peso. Es mejor que cualquier fórmula, pero necesita datos
export const VENTANA = 28, MIN_DIAS = 14, MIN_PESOS = 5, MIN_COMIDA = 10;
// comido: [{ f, kcal, ok }] un registro por día ya pasado (ok: está todo apuntado)
export function mideGasto(p, comido, hoy) {
  if (p.simple) return null;
  const ps = (p.pesos || []).filter(x => { const d = dias(x.f, hoy); return d >= 0 && d <= VENTANA; }).sort((a, b) => a.f < b.f ? -1 : 1), o = objetivos({ ...p, gasto: null });
  const a = ps[0]?.f, b = ps.at(-1)?.f, largo = ps.length > 1 ? dias(a, b) : 0, xs = comido.filter(x => a && x.f >= a && x.f < hoy && x.ok);
  const faltan = { dias: Math.max(0, MIN_DIAS - largo), pesos: Math.max(0, MIN_PESOS - ps.length), comida: Math.max(0, MIN_COMIDA - xs.length) };
  const actual = objetivos(p), base = { actual: actual.gasto, faltan, largo, pesos: ps.length, comida: xs.length };
  if (faltan.dias || faltan.pesos || faltan.comida) return { ...base, listo: false };
  // Recta por los pesos: kilos al día, y cuánto se puede fiar uno de ella
  const X = ps.map(x => dias(a, x.f)), mx = X.reduce((s, x) => s + x, 0) / X.length, my = ps.reduce((s, x) => s + x.kg, 0) / ps.length;
  const sxx = X.reduce((s, x) => s + (x - mx) ** 2, 0), m = X.reduce((s, x, i) => s + (x - mx) * (ps[i].kg - my), 0) / sxx;
  const ruido = Math.max(.5, Math.sqrt(X.reduce((s, x, i) => s + (ps[i].kg - my - m * (x - mx)) ** 2, 0) / Math.max(1, X.length - 2)));
  const come = xs.reduce((s, x) => s + x.kcal, 0) / xs.length, visto = come - m * KG;
  // Se mezcla con la fórmula según lo fiable que sea cada una (la fórmula falla unas 250 kcal)
  const e1 = (ruido / Math.sqrt(sxx) * KG) ** 2 + (come * .05) ** 2, w = 250 ** 2 / (250 ** 2 + e1), mezcla = o.formula + (visto - o.formula) * w;
  // De una revisión a otra, cambios suaves: puede bajar más de lo que sube
  const k = Math.round(limita(limita(mezcla, actual.gasto - 150, actual.gasto + 100), o.basal * 1.1, o.basal * 2.8) / 5) * 5;
  return { ...base, listo: true, come, kgSemana: m * 7, visto, confianza: w, k, peso: Math.round(tendencia(p.pesos).at(-1).t * 10) / 10 };
}
// Toca revisar una vez a la semana
export const tocaRevisar = (p, hoy) => { const f = p.revisa || p.gasto?.f; return !p.simple && !(f && dias(f, hoy) < 7); };
