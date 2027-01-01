// Los números de cada persona: gasto, objetivo de calorías y macros, tendencia del peso y gasto medido. Sin interfaz ni recetas.
// En todo se elige el lado prudente: el gasto de partida se estima a la baja y el objetivo de calorías es un tope, no una media.
const limita = (x, a, b) => Math.max(a, Math.min(b, x));
const dias = (a, b) => { const f = s => { const [y, m, d] = s.split('-').map(Number); return Date.UTC(y, m - 1, d); }; return Math.round((f(b) - f(a)) / 864e5); };

export const KG = 7700; // kcal que vale un kilo de peso perdido o ganado
// Cuánto peso a la semana, en % del peso. Perder: entre 0,5 y 1 % conserva el músculo, y cuanto más despacio, mejor
export const RITMO = { perder: { suave: .35, medio: .5, rapido: .75 }, ganar: { suave: .12, medio: .2, rapido: .3 } };
// Cuánta grasa: normal, baja (más hidratos) o alta (menos hidratos), como parte de la energía. La proteína no cambia; los hidratos son lo que queda
export const DIETA = { equilibrada: .30, hidratos: .22, grasas: .40 };
const HID = .26; // con mucha proteína y grasas altas a la vez cede la grasa: por debajo de esto ningún menú normal cuadra
// Lo que elige cada uno en su programa. El ritmo exacto, en % del peso a la semana; hasta «bueno» es lo recomendable
export const RANGO = { perder: { min: .1, max: 1, bueno: .75 }, ganar: { min: .05, max: .5, bueno: .3 } };
export const NIVEL = { baja: .8, media: .9, alta: 1, muyalta: 1.2 }; // cuánta proteína: «alta» es la recomendada para quien entrena
export const GRASA = [22, 40]; // % de la energía que puede ir a grasa si se pone a mano
const HOLGURA = .7; // kg que uno se puede alejar de su peso antes de corregir, si quiere mantenerse
const FIBRA = .036; // la fibra también da energía, a 2 kcal por gramo: es lo que lleva el menú, con tanta verdura y legumbre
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
  const lejos = obj === 'mantener' && p.meta?.kg ? p.peso - p.meta.kg : 0, corrige = Math.abs(lejos) > HOLGURA && !(lejos > 0 && avisos.length) ? -Math.sign(lejos) * Math.min(.2, Math.abs(lejos) / p.peso * 100 / 6) : 0; // para volver al peso elegido, poco a poco
  const ritmo = obj === 'recomponer' ? -.2 : obj === 'mantener' ? corrige : (obj === 'perder' ? -1 : 1) * (p.pct ? limita(p.pct, RANGO[obj].min, RANGO[obj].max) : RITMO[obj][p.ritmo || 'medio']); // % de peso a la semana
  const pide = ritmo / 100 * p.peso * KG / 7, quiere = gasto + limita(pide, -gasto * .25, gasto * .12);
  // Nunca menos de lo que necesita el cuerpo para funcionar: 30 kcal por kilo de masa magra, aparte del ejercicio
  // El suelo bajo es para quien gasta poco y no llega a perder con el normal
  const mio = p.prog === 'medias' || p.prog === 'manual' ? p.mio : null, manual = p.prog === 'manual' && mio?.kcal, protege = avisos.length > 0;
  const suelo = Math.min(gasto, p.suelo === 'bajo' ? Math.max(basal, 25 * ffm + ejercicio, p.sexo === 'h' ? 1400 : 1200) : Math.max(basal * 1.1, 30 * ffm + ejercicio)), kcal = manual ? limita(manual, protege ? gasto : suelo, gasto * 1.35) : Math.max(quiere, suelo);
  if (manual) { if (Math.abs(kcal - manual) > 20) avisos.push(kcal > manual ? 'Las calorías que has puesto son menos de lo que tu cuerpo necesita, así que se usa el mínimo.' : 'Las calorías que has puesto son demasiadas para lo que gastas, así que se usa un tope.'); }
  else if (kcal > quiere + 40) avisos.push('Con ese ritmo comerías menos de lo que tu cuerpo necesita, así que el objetivo es algo más alto y bajarás más despacio.');
  else if (Math.abs(pide) > Math.abs(quiere - gasto) + 40) avisos.push(pide < 0 ? 'Con ese ritmo habría que recortar más de una cuarta parte de lo que gastas. Ese es el tope, así que bajarás algo más despacio.' : 'Con ese ritmo habría que comer mucho más de lo que gastas. Hay un tope, así que subirás algo más despacio.');
  const pesoRef = Math.min(p.peso, 27 * (p.altura / 100) ** 2);
  let prot = entrenos < 2 ? pesoRef * Math.max(PROT.sin[obj], p.edad >= 50 ? 1.4 : 0) : p.grasa ? ffm * PROT.magra[obj] : pesoRef * PROT.peso[obj];
  prot *= NIVEL[p.prot] || 1;
  if (mio?.prot) prot = limita(mio.prot, pesoRef * .8, pesoRef * 2.8);
  prot = Math.min(prot, kcal * .35 / 4);
  // Grasa: su parte de la energía, con un mínimo por kilo
  const minima = Math.min(pesoRef * .7, kcal * .4 / 9), grasa = mio?.grasa ? kcal * limita(mio.grasa, ...GRASA) / 900 : Math.max(minima, Math.min(kcal * (DIETA[p.dieta] || DIETA.equilibrada) / 9, (kcal * (1 - FIBRA - HID) - 4 * prot) / 9)), hid = (kcal * (1 - FIBRA) - 4 * prot - 9 * grasa) / 4;
  return { kcal, prot, hid, grasa, avisos, entrenos, basal, gasto, formula, medido, ejercicio, ffm, suelo, pesoRef, objetivo: obj, corrige, ritmo: (kcal - gasto) * 7 / KG }; // ritmo: kg a la semana
}
// Lo que toca un día: el que se entrena, un 10 % más de energía que el que no, y va toda a hidratos. La media de la semana es el objetivo
export function objetivoDia(p, dia) {
  const o = objetivos(p), kcal = o.kcal * (1 + reparto(p, dia, o.entrenos)), hid = Math.max(o.hid * .45, o.hid + (kcal - o.kcal) / 4);
  return { kcal, prot: o.prot, hid, grasa: Math.max(o.grasa * .5, o.grasa + (kcal - o.kcal - 4 * (hid - o.hid)) / 9) };
}
// Cuánto sube o baja cada día frente a la media. rep: lo que ha elegido cada uno, en tantos por mil; suma cero
export const reparto = (p, dia, n = (p.entrenos || []).filter(Boolean).length) => p.rep ? p.rep[dia] / 1000 : .1 * ((p.entrenos?.[dia] ? 1 : 0) - n / 7);
// De unos números cualesquiera a un reparto que suma cero y no se dispara
export function repartoDe(xs) { const m = xs.reduce((a, b) => a + b, 0) / 7, r = xs.map(x => Math.round(limita(x - m, -250, 250))); r[r.indexOf(Math.max(...r))] -= r.reduce((a, b) => a + b, 0); return r; }
// Cuándo se llega al peso elegido, al ritmo de ahora. null si no se va hacia él
// El ritmo elegido, en % del peso a la semana. Al cambiarlo se rehacen las calorías y los macros
export const ritmoDe = (p, obj = p.objetivo) => !RANGO[obj] ? 0 : obj === p.objetivo ? limita(p.pct || RITMO[obj][p.ritmo || 'medio'], RANGO[obj].min, RANGO[obj].max) : RITMO[obj].medio;
export function conRitmo(p, obj, pct) {
  const x = { ...p, objetivo: obj }, cambia = obj !== p.objetivo || (RANGO[obj] && Math.abs(pct - ritmoDe(p)) > .001); if (!cambia) return x;
  delete x.pct; if (RANGO[obj]) x.pct = Math.round(pct * 100) / 100;
  if (x.prog === 'manual') { x.prog = 'medias'; x.mio = { prot: x.mio.prot, grasa: x.mio.grasa }; } // unas calorías puestas a mano no harían caso al ritmo
  return x;
}
export function llegada(p, desde = p.peso) {
  const o = objetivos(p); if (!p.meta?.kg || !o.ritmo) return null; const falta = p.meta.kg - desde; if (Math.abs(falta) < .1) return 0; if (Math.sign(falta) !== Math.sign(o.ritmo)) return null;
  return Math.ceil(Math.log(p.meta.kg / desde) / Math.log(1 + o.ritmo / p.peso) * 7); // días: el ritmo es un % del peso, así que baja con él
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
export function estima(p, comido, hoy, o = objetivos({ ...p, gasto: null })) {
  const ps = (p.pesos || []).filter(x => { const d = dias(x.f, hoy); return d >= 0 && d <= VENTANA; }).sort((a, b) => a.f < b.f ? -1 : 1);
  const a = ps[0]?.f, b = ps.at(-1)?.f, largo = ps.length > 1 ? dias(a, b) : 0, xs = comido.filter(x => a && x.f >= a && x.f < hoy && x.ok);
  const faltan = { dias: Math.max(0, MIN_DIAS - largo), pesos: Math.max(0, MIN_PESOS - ps.length), comida: Math.max(0, MIN_COMIDA - xs.length) }, base = { faltan, largo, pesos: ps.length, comida: xs.length };
  if (faltan.dias || faltan.pesos || faltan.comida) return { ...base, listo: false };
  // Recta por los pesos: kilos al día, y cuánto se puede fiar uno de ella
  const X = ps.map(x => dias(a, x.f)), mx = X.reduce((s, x) => s + x, 0) / X.length, my = ps.reduce((s, x) => s + x.kg, 0) / ps.length;
  const sxx = X.reduce((s, x) => s + (x - mx) ** 2, 0), m = X.reduce((s, x, i) => s + (x - mx) * (ps[i].kg - my), 0) / sxx;
  const ruido = Math.max(.5, Math.sqrt(X.reduce((s, x, i) => s + (ps[i].kg - my - m * (x - mx)) ** 2, 0) / Math.max(1, X.length - 2)));
  const come = xs.reduce((s, x) => s + x.kcal, 0) / xs.length, visto = come - m * KG;
  // Se mezcla con la fórmula según lo fiable que sea cada una (la fórmula falla unas 250 kcal)
  const e1 = (ruido / Math.sqrt(sxx) * KG) ** 2 + (come * .05) ** 2, w = 250 ** 2 / (250 ** 2 + e1);
  return { ...base, listo: true, come, kgSemana: m * 7, visto, confianza: w, mezcla: limita(o.formula + (visto - o.formula) * w, o.basal * 1.1, o.basal * 2.8) };
}
// pasos: cuánto ha cambiado lo que se anda (kcal al día, a grandes rasgos). No suma ni resta calorías: solo deja que el cambio sea más rápido si va en la misma dirección
export function mideGasto(p, comido, hoy, pasos = 0) {
  if (p.simple) return null;
  const o = objetivos({ ...p, gasto: null }), r = estima(p, comido, hoy, o), actual = objetivos(p); if (!r.listo) return { actual: actual.gasto, ...r };
  // De una revisión a otra, cambios suaves: puede bajar más de lo que sube
  const k = Math.round(limita(limita(r.mezcla, actual.gasto - 150 - limita(-pasos, 0, 75), actual.gasto + 100 + limita(pasos, 0, 50)), o.basal * 1.1, o.basal * 2.8) / 5) * 5;
  return { actual: actual.gasto, ...r, k, peso: Math.round(tendencia(p.pesos).at(-1).t * 10) / 10 };
}
// El gasto medido cada día, para la gráfica. Si un día no hay datos bastantes, se queda en el último
export function serieGasto(p, comido, desde, hasta) {
  const o = objetivos({ ...p, gasto: null }), out = []; let k = o.formula, f = desde;
  for (let i = 0; f <= hasta && i < 800; i++) { const r = estima(p, comido, f, o); if (r.listo) k = r.mezcla; out.push({ f, k, medido: r.listo }); f = new Date(Date.UTC(...f.split('-').map((x, j) => x - (j === 1)), 12) + 864e5).toISOString().slice(0, 10); }
  return out;
}
// Toca revisar una vez a la semana
export const tocaRevisar = (p, hoy) => { const f = p.revisa || p.gasto?.f; return !p.simple && !(f && dias(f, hoy) < 7); };
