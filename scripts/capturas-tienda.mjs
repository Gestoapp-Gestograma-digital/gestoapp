// Genera las capturas para la App Store y Google Play: fondo liso, título de dos líneas,
// subtítulo y la captura real de la app dentro de un marco de teléfono minimalista.
//
//   node scripts/capturas-tienda.mjs                       # todo lo de assets/tienda/capturas.json
//   node scripts/capturas-tienda.mjs --solo appstore       # o --solo play
//   node scripts/capturas-tienda.mjs --solo 1-calculo-rapido.png
//   node scripts/capturas-tienda.mjs --config otra.json --salida /tmp/prueba
//
// El formato del JSON está en .claude/skills/capturas-tienda/SKILL.md. Todas las medidas del
// diseño están en píxeles de la captura de la App Store (1320 × 2868); la de Google Play
// usa las mismas proporciones escaladas al ancho del lienzo.

import { createCanvas, GlobalFonts, loadImage } from '@napi-rs/canvas';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Buffer } from 'node:buffer';
import process from 'node:process';
import { deflateSync } from 'node:zlib';

const RAIZ = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// ---------------------------------------------------------------------------
// Estilo (sacado de las capturas publicadas con la versión 1.0)
// ---------------------------------------------------------------------------

const COLORES = {
  fondo: '#eceff3', // sunken del tema
  titulo: '#15191e', // ink del tema
  subtitulo: '#5c636d', // textMuted del tema
  marcoBorde: '#3e4249', // aro claro del borde exterior
  marcoCuerpo: '#181b20',
  marcoLinea: '#06090e', // línea fina alrededor de la pantalla
  isla: '#000000',
  barra: '#15191e', // hora e íconos de la barra de estado
};

const BASE_ANCHO = 1320;

const DISENO = {
  titulo: { tamano: 92, peso: 'Bold', primeraLinea: 237, interlineado: 111 },
  subtitulo: { tamano: 45, peso: 'Regular', base: 452 },
  telefono: { x: 176, y: 591, ancho: 968, alto: 2154, radio: 140 },
  // Capas del marco, de afuera hacia adentro: [margen desde el borde exterior, color].
  capas: [
    [6, COLORES.marcoCuerpo],
    [31, COLORES.marcoLinea],
  ],
  bisel: 32, // la pantalla empieza a 32 px del borde exterior
  radioPantalla: 110,
  barraDeEstado: 126, // alto de la barra dibujada, sobre la captura
  // Sombra del teléfono: una amplia y suave más una corta que lo apoya sobre el fondo.
  sombras: [
    { color: 'rgba(21, 25, 30, 0.20)', blur: 90, y: 32 },
    { color: 'rgba(21, 25, 30, 0.10)', blur: 18, y: 8 },
  ],
};

const TIENDAS = {
  appstore: { ancho: 1320, alto: 2868, carpeta: 'capturas', sistema: 'ios' },
  play: { ancho: 1080, alto: 1920, carpeta: 'capturas/play', sistema: 'android' },
};

// ---------------------------------------------------------------------------
// Fuentes
// ---------------------------------------------------------------------------

const GEIST = join(RAIZ, 'node_modules/@expo-google-fonts/geist');
for (const [peso, archivo] of [
  ['Regular', '400Regular'],
  ['SemiBold', '600SemiBold'],
  ['Bold', '700Bold'],
]) {
  GlobalFonts.registerFromPath(join(GEIST, archivo, `Geist_${archivo}.ttf`), `Geist ${peso}`);
}
const fuente = (peso, tamano) => `${tamano}px "Geist ${peso}"`;

// ---------------------------------------------------------------------------
// Argumentos
// ---------------------------------------------------------------------------

function leerArgumentos(argv) {
  const opciones = { config: 'assets/tienda/capturas.json', salida: null, solo: [] };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--config') opciones.config = argv[++i];
    else if (a === '--salida') opciones.salida = argv[++i];
    else if (a === '--solo') opciones.solo.push(argv[++i]);
    else if (a === '--help' || a === '-h') {
      console.log(readFileSync(fileURLToPath(import.meta.url), 'utf8').split('\n').slice(0, 13).join('\n'));
      process.exit(0);
    } else throw new Error(`Argumento desconocido: ${a}`);
  }
  return opciones;
}

// ---------------------------------------------------------------------------
// Dibujo
// ---------------------------------------------------------------------------

function rectRedondeado(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Color promedio de una franja de la captura, para rellenar lo que la captura no cubre. */
function colorDeFranja(imagen, desdeArriba) {
  const c = createCanvas(imagen.width, 6);
  const ctx = c.getContext('2d');
  ctx.drawImage(imagen, 0, desdeArriba ? 0 : imagen.height - 6, imagen.width, 6, 0, 0, imagen.width, 6);
  const { data } = ctx.getImageData(Math.floor(imagen.width * 0.25), 0, Math.floor(imagen.width * 0.5), 6);
  const suma = [0, 0, 0];
  for (let i = 0; i < data.length; i += 4) for (let k = 0; k < 3; k++) suma[k] += data[i + k];
  const n = data.length / 4;
  return `rgb(${suma.map((v) => Math.round(v / n)).join(',')})`;
}

function dibujarTitulo(ctx, s, cx, titulo, subtitulo) {
  const { titulo: t, subtitulo: st } = DISENO;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = COLORES.titulo;
  ctx.font = fuente(t.peso, t.tamano * s);
  const lineas = titulo.split('\n');
  lineas.forEach((linea, i) => ctx.fillText(linea, cx, (t.primeraLinea + i * t.interlineado) * s));
  if (subtitulo) {
    ctx.fillStyle = COLORES.subtitulo;
    ctx.font = fuente(st.peso, st.tamano * s);
    // Con un título de una sola línea, el subtítulo sube para no dejar un hueco.
    const corrimiento = (lineas.length - 2) * t.interlineado;
    ctx.fillText(subtitulo, cx, (st.base + corrimiento) * s);
  }
}

function dibujarBarraDeEstado(ctx, ox, oy, s, sistema, conHora) {
  const P = (v) => v * s;
  ctx.fillStyle = COLORES.barra;

  // Hora
  if (conHora) {
    ctx.font = fuente('SemiBold', P(40));
    ctx.textBaseline = 'alphabetic';
    if (sistema === 'ios') {
      ctx.textAlign = 'center';
      ctx.fillText('9:41', ox + P(119.5), oy + P(89.5));
    } else {
      ctx.textAlign = 'left';
      ctx.fillText('9:41', ox + P(70), oy + P(88));
    }
  }

  // Señal: cuatro barras
  const alturas = [10, 16, 21, 27];
  alturas.forEach((h, i) => {
    rectRedondeado(ctx, ox + P(632 + i * 11.7), oy + P(88 - h), P(8), P(h), P(2));
    ctx.fill();
  });

  // Wi-Fi: punto y dos arcos
  const wx = ox + P(710);
  const wy = oy + P(86);
  const desde = -Math.PI / 2 - Math.PI / 4;
  const hasta = -Math.PI / 2 + Math.PI / 4;
  ctx.beginPath();
  ctx.moveTo(wx, wy);
  ctx.arc(wx, wy, P(9), desde, hasta);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = COLORES.barra;
  ctx.lineCap = 'round';
  ctx.lineWidth = P(5);
  for (const r of [16.5, 24]) {
    ctx.beginPath();
    ctx.arc(wx, wy, P(r), desde, hasta);
    ctx.stroke();
  }

  // Batería: contorno tenue, carga llena y polo
  ctx.strokeStyle = 'rgba(21, 25, 30, 0.45)';
  ctx.lineWidth = P(2.5);
  rectRedondeado(ctx, ox + P(753.25), oy + P(62.25), P(55.5), P(25.5), P(8));
  ctx.stroke();
  rectRedondeado(ctx, ox + P(757), oy + P(66), P(48), P(18), P(4.5));
  ctx.fill();
  ctx.fillStyle = 'rgba(21, 25, 30, 0.45)';
  rectRedondeado(ctx, ox + P(812), oy + P(71), P(4), P(9), P(2));
  ctx.fill();
}

async function dibujarTelefono(ctx, s, captura, sistema, barra) {
  const t = DISENO.telefono;
  const x = t.x * s;
  const y = t.y * s;
  const w = t.ancho * s;
  const h = t.alto * s;

  // Sombras
  for (const sombra of DISENO.sombras) {
    ctx.save();
    ctx.shadowColor = sombra.color;
    ctx.shadowBlur = sombra.blur * s;
    ctx.shadowOffsetY = sombra.y * s;
    ctx.fillStyle = COLORES.marcoBorde;
    rectRedondeado(ctx, x, y, w, h, t.radio * s);
    ctx.fill();
    ctx.restore();
  }

  // Marco
  ctx.fillStyle = COLORES.marcoBorde;
  rectRedondeado(ctx, x, y, w, h, t.radio * s);
  ctx.fill();
  for (const [margen, color] of DISENO.capas) {
    ctx.fillStyle = color;
    const m = margen * s;
    rectRedondeado(ctx, x + m, y + m, w - 2 * m, h - 2 * m, (t.radio - margen) * s);
    ctx.fill();
  }

  // Pantalla
  const b = DISENO.bisel * s;
  const px = x + b;
  const py = y + b;
  const pw = w - 2 * b;
  const ph = h - 2 * b;
  ctx.save();
  rectRedondeado(ctx, px, py, pw, ph, DISENO.radioPantalla * s);
  ctx.clip();

  const imagen = await loadImage(captura);
  const escala = pw / imagen.width;
  const altoCaptura = imagen.height * escala;
  const dibujaBarra = barra === 'dibujar';
  const inicio = dibujaBarra ? py + DISENO.barraDeEstado * s : py;

  ctx.fillStyle = colorDeFranja(imagen, true);
  ctx.fillRect(px, py, pw, ph);
  if (inicio + altoCaptura < py + ph) {
    ctx.fillStyle = colorDeFranja(imagen, false);
    ctx.fillRect(px, inicio + altoCaptura, pw, py + ph - inicio - altoCaptura);
  }
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(imagen, px, inicio, pw, altoCaptura);

  if (dibujaBarra) dibujarBarraDeEstado(ctx, px, py, s, sistema, true);

  // Cámara: isla dinámica en iOS, perforación en Android
  ctx.fillStyle = COLORES.isla;
  if (sistema === 'ios') {
    rectRedondeado(ctx, px + pw / 2 - 143 * s, py + 24 * s, 286 * s, 84 * s, 42 * s);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.arc(px + pw / 2, py + 68 * s, 21 * s, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

async function generar(item, tienda, origen, destino) {
  const { ancho, alto, sistema } = TIENDAS[tienda];
  const s = ancho / BASE_ANCHO;
  const canvas = createCanvas(ancho, alto);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = COLORES.fondo;
  ctx.fillRect(0, 0, ancho, alto);

  const propio = item[tienda] ?? {};
  const titulo = propio.titulo ?? item.titulo;
  const subtitulo = propio.subtitulo ?? item.subtitulo;
  const captura = join(origen, propio.captura ?? item.captura);
  const barra = propio.barra ?? item.barra ?? 'dibujar';
  if (!existsSync(captura)) throw new Error(`No existe la captura ${captura}`);

  dibujarTitulo(ctx, s, ancho / 2, titulo, subtitulo);
  await dibujarTelefono(ctx, s, captura, sistema, barra);

  const salida = join(destino, TIENDAS[tienda].carpeta, item.archivo);
  mkdirSync(dirname(salida), { recursive: true });
  writeFileSync(salida, pngSinAlfa(ctx.getImageData(0, 0, ancho, alto)));
  return salida;
}

// ---------------------------------------------------------------------------
// PNG de 24 bits (sin canal alfa: las tiendas no aceptan transparencia)
// ---------------------------------------------------------------------------

const TABLA_CRC = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = TABLA_CRC[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function bloque(tipo, datos) {
  const largo = Buffer.alloc(4);
  largo.writeUInt32BE(datos.length);
  const cuerpo = Buffer.concat([Buffer.from(tipo, 'ascii'), datos]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(cuerpo));
  return Buffer.concat([largo, cuerpo, crc]);
}
function pngSinAlfa({ width, height, data }) {
  const fila = width * 3 + 1;
  const crudo = Buffer.alloc(fila * height);
  for (let y = 0; y < height; y++) {
    crudo[y * fila] = 0;
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const o = y * fila + 1 + x * 3;
      crudo[o] = data[i];
      crudo[o + 1] = data[i + 1];
      crudo[o + 2] = data[i + 2];
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bits por canal
  ihdr[9] = 2; // RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    bloque('IHDR', ihdr),
    bloque('IDAT', deflateSync(crudo, { level: 9 })),
    bloque('IEND', Buffer.alloc(0)),
  ]);
}

// ---------------------------------------------------------------------------

const opciones = leerArgumentos(process.argv.slice(2));
const rutaConfig = resolve(RAIZ, opciones.config);
const config = JSON.parse(readFileSync(rutaConfig, 'utf8'));
const origen = resolve(dirname(rutaConfig), config.originales ?? 'originales');
const destino = opciones.salida ? resolve(opciones.salida) : resolve(dirname(rutaConfig));

const tiendas = opciones.solo.filter((x) => x in TIENDAS);
const archivos = opciones.solo.filter((x) => !(x in TIENDAS));
const elegidas = tiendas.length ? tiendas : Object.keys(TIENDAS);
const items = config.capturas.filter((c) => !archivos.length || archivos.includes(c.archivo));
if (!items.length) throw new Error('Ninguna captura coincide con --solo.');

for (const item of items) {
  for (const tienda of elegidas) {
    if (item[tienda] === false) continue;
    const salida = await generar(item, tienda, origen, destino);
    console.log(`${tienda.padEnd(8)} ${salida}`);
  }
}
