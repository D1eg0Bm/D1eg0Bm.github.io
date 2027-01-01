// Apunta en sw.js la huella de cada archivo de la app. Hay que lanzarlo después de cambiar cualquiera: node dieta/herramientas/version.mjs
// Así cada móvil baja solo lo que ha cambiado y nunca mezcla archivos de dos versiones. Con MIRA=1 solo comprueba.
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
const D = new URL('../', import.meta.url);
export const LISTA = ['index.html', 'lista.html', 'arranque.js', 'tema.js', 'app.js', 'probar.js', 'tienda.js', 'lista.js', 'comun.js', 'dibujo.js', 'motor.js', 'nutricion.js', 'contador.js', 'pcontador.js', 'progreso.js', 'pprogreso.js', 'graficas.js', 'privado.js', 'nutrientes.js', 'calculo.js', 'cambios.js', 'estacion.js', 'nube.js', 'nube-config.js', 'vendor/firebase.js', 'estilo.css', 'manifest.webmanifest', 'datos/alimentos.js', 'datos/fuera.js', 'datos/recetas.js', 'datos/ampliacion.js', 'datos/mas-casa.js', 'datos/mas-mundo.js', 'datos/mas-dulce.js', 'datos/mas-aire.js', 'datos/caprichos.js', 'datos/fotos.js', 'datos/micros.js', 'datos/acompana.js', 'datos/catalogo.json', 'datos/tienda.json', 'fuentes/instrument.woff2', 'iconos/icono.svg', 'iconos/icono-180.png', 'iconos/icono-192.png', 'iconos/icono-512.png'];
const RE = /const ARCHIVOS = \{[^}]*\};/;
export const linea = () => `const ARCHIVOS = ${JSON.stringify(Object.fromEntries(LISTA.map(f => [f, createHash('sha256').update(readFileSync(new URL(f, D))).digest('hex').slice(0, 16)])))};`;
export const alDia = () => readFileSync(new URL('sw.js', D), 'utf8').match(RE)?.[0] === linea();
if (import.meta.url === `file://${process.argv[1]}`) {
  if (process.env.MIRA) process.exit(alDia() ? 0 : 1);
  const f = new URL('sw.js', D); writeFileSync(f, readFileSync(f, 'utf8').replace(RE, () => linea())); console.log('sw.js al día');
}
