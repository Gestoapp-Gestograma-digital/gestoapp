/* Genera las páginas públicas de los textos legales en dist/, a partir de los
   mismos archivos de legal/ que muestra la app. Las publica GitHub Pages con
   .github/workflows/legales.yml. Para probarlo: node scripts/generar-legales.mjs */

import { copyFile, mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

import { parseMarkdown } from '../src/lib/markdown.ts';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const SALIDA = join(RAIZ, 'dist');
const FUENTES = join(RAIZ, 'node_modules/@expo-google-fonts/geist');

const DOCUMENTOS = [
  { ruta: 'terminos', archivo: 'terminos-y-condiciones.md', corto: 'Términos' },
  { ruta: 'privacidad', archivo: 'politica-de-privacidad.md', corto: 'Privacidad' },
];

function escapar(texto) {
  return texto.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function tramos(segmentos) {
  return segmentos
    .map(({ text, bold }) => (bold ? `<strong>${escapar(text)}</strong>` : escapar(text)))
    .join('');
}

/** Agrupa los ítems y las filas seguidas en una sola lista o tabla. */
function cuerpo(bloques) {
  const html = [];
  for (let i = 0; i < bloques.length; i++) {
    const bloque = bloques[i];
    if (bloque.type === 'heading') {
      html.push(`<h2>${escapar(bloque.text)}</h2>`);
    } else if (bloque.type === 'paragraph') {
      html.push(`<p>${tramos(bloque.segments)}</p>`);
    } else {
      const tipo = bloque.type;
      const grupo = [];
      while (bloques[i]?.type === tipo) grupo.push(bloques[i++]);
      i--;
      if (tipo === 'item') {
        html.push(`<ul>${grupo.map((item) => `<li>${tramos(item.segments)}</li>`).join('')}</ul>`);
      } else {
        const filas = grupo.map((fila) => `<div><dt>${escapar(fila.label)}</dt><dd>${escapar(fila.value)}</dd></div>`);
        html.push(`<dl>${filas.join('')}</dl>`);
      }
    }
  }
  return html.join('\n');
}

function pagina(doc, actual) {
  const enlaces = DOCUMENTOS.map(({ ruta, corto }) => {
    const marca = ruta === actual ? ' aria-current="page"' : '';
    return `<a href="../${ruta}/"${marca}>${corto}</a>`;
  }).join('');

  return `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escapar(doc.title)}</title>
<meta name="description" content="${escapar(doc.title)}. Última actualización: ${escapar(doc.updated)}.">
<link rel="icon" href="../favicon.png">
<link rel="stylesheet" href="../estilos.css">
</head>
<body>
<header>
<span class="marca"><img src="../icono.png" alt="" width="36" height="36">GestoApp</span>
<nav aria-label="Documentos">${enlaces}</nav>
</header>
<main>
<h1>${escapar(doc.title)}</h1>
<p class="fecha">Última actualización: ${escapar(doc.updated)}</p>
${cuerpo(doc.blocks)}
</main>
</body>
</html>
`;
}

const ESTILOS = `@font-face { font-family: "Geist"; src: url("fuentes/regular.ttf") format("truetype"); font-weight: 400; font-display: swap; }
@font-face { font-family: "Geist"; src: url("fuentes/bold.ttf") format("truetype"); font-weight: 600; font-display: swap; }

:root {
  --ink: oklch(0.21 0.012 250);
  --texto: oklch(0.30 0.012 250);
  --tenue: oklch(0.47 0.012 250);
  --borde: oklch(0.89 0.006 250);
  --fondo: oklch(0.975 0.003 250);
  --superficie: oklch(1 0 0);
}

* { box-sizing: border-box; }

body {
  margin: 0;
  background: var(--fondo);
  color: var(--texto);
  font: 400 1rem/1.55 "Geist", system-ui, sans-serif;
}

header {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  max-width: 760px;
  margin: 0 auto;
  padding: 20px 16px 0;
}

.marca { display: flex; align-items: center; gap: 10px; color: var(--ink); font-weight: 600; }
.marca img { border-radius: 9px; }

nav { display: flex; gap: 4px; }
nav a { padding: 6px 12px; border-radius: 8px; color: var(--texto); text-decoration: none; }
nav a:hover { background: var(--borde); }
nav a:focus-visible { outline: 2px solid var(--ink); outline-offset: 2px; }
nav a[aria-current="page"] { background: var(--ink); color: var(--superficie); }

main { max-width: 760px; margin: 0 auto; padding: 24px 16px 64px; overflow-wrap: anywhere; }

h1 { margin: 0 0 4px; color: var(--ink); font-size: 1.75rem; line-height: 1.25; }
h2 { margin: 32px 0 8px; color: var(--ink); font-size: 1.15rem; line-height: 1.35; }
p { margin: 0 0 12px; }
ul { margin: 0 0 12px; padding-left: 20px; }
li { margin-bottom: 6px; }
strong { color: var(--ink); }

.fecha { margin-bottom: 24px; color: var(--tenue); font-size: 0.875rem; }

dl { margin: 0 0 12px; border: 1px solid var(--borde); border-radius: 10px; background: var(--superficie); }
dl div { padding: 10px 12px; }
dl div + div { border-top: 1px solid var(--borde); }
dt { color: var(--ink); font-weight: 600; }
dd { margin: 0; }

.inicio main {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 300px);
  align-items: center;
  gap: 48px;
  max-width: 880px;
  padding-top: 64px;
}
.presentacion h1 { margin: 16px 0 4px; font-size: 2.5rem; }
.presentacion .icono { border-radius: 22px; box-shadow: 0 1px 3px oklch(0.21 0.012 250 / 0.15); }
.bajada { color: var(--ink); font-size: 1.2rem; }
.boton {
  display: inline-block;
  margin-top: 12px;
  padding: 14px 22px;
  border-radius: 12px;
  background: var(--ink);
  color: var(--superficie);
  font-weight: 600;
  text-decoration: none;
}
.boton:hover { background: oklch(0.30 0.012 250); }
.boton:focus-visible { outline: 2px solid var(--ink); outline-offset: 3px; }
.captura { width: 100%; height: auto; }
.inicio footer {
  max-width: 880px;
  margin: 0 auto;
  padding: 0 16px 48px;
  color: var(--tenue);
  font-size: 0.875rem;
}
.inicio footer nav { margin-top: 8px; }
.inicio footer nav a { padding-left: 0; padding-right: 16px; }

@media (max-width: 640px) {
  .inicio main { grid-template-columns: 1fr; padding-top: 32px; gap: 32px; }
  .captura { max-width: 300px; margin: 0 auto; }
}
`;

/* Página de inicio: es el enlace para compartir la app. Trae su propia vista previa
   (assets/tienda/compartir.png), porque la de la App Store la arma Apple con el ícono. */
const SITIO = 'https://gestoapp-gestograma-digital.github.io/gestoapp/';
const APP_STORE = 'https://apps.apple.com/app/id6838320215';
const DESCRIPCION =
  'Gestograma digital para profesionales de obstetricia: edad gestacional, FPP y fechas clave por FUM o ecografía. Sin cuenta y sin conexión.';

const INICIO = `<!doctype html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>GestoApp · Gestograma digital</title>
<meta name="description" content="${escapar(DESCRIPCION)}">
<link rel="canonical" href="${SITIO}">
<link rel="icon" href="favicon.png">
<link rel="apple-touch-icon" href="icono.png">
<meta name="apple-itunes-app" content="app-id=6838320215">
<meta property="og:type" content="website">
<meta property="og:url" content="${SITIO}">
<meta property="og:site_name" content="GestoApp">
<meta property="og:title" content="GestoApp · Gestograma digital">
<meta property="og:description" content="${escapar(DESCRIPCION)}">
<meta property="og:image" content="${SITIO}compartir.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Ícono de GestoApp con el texto «GestoApp, gestograma digital»">
<meta property="og:locale" content="es_AR">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="${SITIO}compartir.png">
<link rel="stylesheet" href="estilos.css">
</head>
<body class="inicio">
<main>
<section class="presentacion">
<img class="icono" src="icono.png" alt="" width="96" height="96">
<h1>GestoApp</h1>
<p class="bajada">Gestograma digital para profesionales de obstetricia</p>
<p>Edad gestacional, fecha probable de parto y fechas clave del control prenatal, por FUM o por ecografía. Sin cuenta, sin conexión y con los datos cifrados en tu iPhone.</p>
<a class="boton" href="${APP_STORE}">Descargar en la App Store</a>
</section>
<img class="captura" src="telefono.png" alt="GestoApp en un iPhone: cálculo rápido de la edad gestacional por FUM y ecografía" width="803" height="1594">
</main>
<footer>
<p>Herramienta de apoyo: no diagnostica ni reemplaza el criterio profesional.</p>
<nav aria-label="Documentos">${DOCUMENTOS.map(({ ruta, corto }) => `<a href="${ruta}/">${corto}</a>`).join('')}</nav>
</footer>
</body>
</html>
`;

await rm(SALIDA, { recursive: true, force: true });
await mkdir(join(SALIDA, 'fuentes'), { recursive: true });

for (const { ruta, archivo } of DOCUMENTOS) {
  const doc = parseMarkdown(await readFile(join(RAIZ, 'legal', archivo), 'utf8'));
  if (!doc.title || !doc.updated) throw new Error(`Falta el título o la fecha en ${archivo}`);
  await mkdir(join(SALIDA, ruta));
  await writeFile(join(SALIDA, ruta, 'index.html'), pagina(doc, ruta));
}

await writeFile(join(SALIDA, 'index.html'), INICIO);
await writeFile(join(SALIDA, 'estilos.css'), ESTILOS);
await copyFile(join(RAIZ, 'assets/images/favicon.png'), join(SALIDA, 'favicon.png'));
await copyFile(join(RAIZ, 'assets/images/icon.png'), join(SALIDA, 'icono.png'));
await copyFile(join(RAIZ, 'assets/tienda/compartir.png'), join(SALIDA, 'compartir.png'));
await copyFile(join(RAIZ, 'assets/tienda/telefono.png'), join(SALIDA, 'telefono.png'));
await copyFile(join(FUENTES, '400Regular/Geist_400Regular.ttf'), join(SALIDA, 'fuentes/regular.ttf'));
await copyFile(join(FUENTES, '600SemiBold/Geist_600SemiBold.ttf'), join(SALIDA, 'fuentes/bold.ttf'));

console.log(`Páginas legales generadas en ${SALIDA}`);
