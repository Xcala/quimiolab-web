// Arma las escenas (3840 × 2160) del video «Tu firma desde Braindy App» para el modo B del skill video-tutorial-web.
//   node scripts/video/escenas_firma_braindy.mjs <carpeta-video>
// Necesita en <carpeta-video>/raw: b1-inicio … b5-panel.jpg (capturas de Braindy App en Chrome, 1538 × 784, con el
// nombre y la foto de la cuenta cambiados por «Daniela» en la página antes de capturar) y k1 … k6.png
// (scripts/video/capturas_mi_kit.mjs, modo demostración). Escribe <carpeta-video>/capturas/NN-*.png y escenas.json.
import sharp from 'sharp';
import { join } from 'node:path';
import { mkdirSync, writeFileSync } from 'node:fs';

const DIR = process.argv[2];
const RAW = join(DIR, 'raw'), CAP = join(DIR, 'capturas');
mkdirSync(CAP, { recursive: true });
const W = 3840, H = 2160, BARRA = 202;          // barra del navegador arriba (en px a 3x)
const ESC = W / 1538;                           // captura 1538 px de ancho → 3840
const VISOR = { x: 79, y: 99, w: 1371, h: 665 }; // marco del sitio dentro del visor de Braindy App (coords. 1538 × 784)
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');

const barra = (url) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${BARRA}">
  <rect width="${W}" height="${BARRA}" fill="#DEE3EA"/>
  <circle cx="70" cy="101" r="20" fill="#FF5F57"/><circle cx="135" cy="101" r="20" fill="#FEBC2E"/><circle cx="200" cy="101" r="20" fill="#28C840"/>
  <rect x="300" y="38" width="3300" height="126" rx="63" fill="#fff"/>
  <g transform="translate(360,72)" fill="none" stroke="#5F6B7A" stroke-width="7"><rect x="0" y="24" width="44" height="36" rx="6"/><path d="M8 24v-10a14 14 0 0 1 28 0v10"/></g>
  <text x="440" y="122" font-family="Segoe UI, Arial" font-size="60" fill="#1F2937">${esc(url)}</text></svg>`);

// contorno de foco (coords. de la captura 1538 × 784)
const foco = (r) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H - BARRA}">
  <rect x="${(r.x - 8) * ESC}" y="${(r.y - 8) * ESC}" width="${(r.w + 16) * ESC}" height="${(r.h + 16) * ESC}" rx="${(r.rx ?? 14) * ESC}"
   fill="none" stroke="#00B5E2" stroke-width="12"/>
  <rect x="${(r.x - 14) * ESC}" y="${(r.y - 14) * ESC}" width="${(r.w + 28) * ESC}" height="${(r.h + 28) * ESC}" rx="${((r.rx ?? 14) + 6) * ESC}"
   fill="none" stroke="#00B5E2" stroke-opacity=".3" stroke-width="18"/></svg>`);

// tapa el correo de la cuenta en la barra del panel
const tapaCorreo = Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H - BARRA}">
  <rect x="${1226 * ESC}" y="${118 * ESC}" width="${130 * ESC}" height="${28 * ESC}" fill="#001A4D"/>
  <text x="${1350 * ESC}" y="${137 * ESC}" text-anchor="end" font-family="Roboto, Arial" font-size="${9 * ESC}" fill="#fff">daniela.pava@quimiolab.com</text></svg>`);

// color del fondo de la página (esquina de abajo a la derecha, fuera del contenido) para rellenar al subir
const colorFondo = async (buf) => { const { data } = await sharp(buf).extract({ left: W - 60, top: H - BARRA - 6, width: 1, height: 1 }).raw().toBuffer({ resolveWithObject: true }); return { r: data[0], g: data[1], b: data[2] }; };
// encoger: achica la captura (y rellena con el fondo) para que el botón de abajo no quede bajo el subtítulo
async function escena(nombre, base, url, { r, visor, tapa, encoger = 0 } = {}) {
  let img = sharp(join(RAW, base)).resize(W, H - BARRA);
  const capas = [];
  if (visor) capas.push({ input: await sharp(join(RAW, visor)).resize(Math.round(VISOR.w * ESC), Math.round(VISOR.h * ESC)).toBuffer(), left: Math.round(VISOR.x * ESC), top: Math.round(VISOR.y * ESC) });
  if (tapa) capas.push({ input: tapaCorreo, left: 0, top: 0 });
  if (r) capas.push({ input: foco(r), left: 0, top: 0 });
  let cuerpo = await img.composite(capas).png().toBuffer();
  if (encoger) { const fondo = await colorFondo(cuerpo), w = Math.round(W * encoger), h = Math.round((H - BARRA) * encoger), lado = Math.round((W - w) / 2);
    cuerpo = await sharp(await sharp(cuerpo).resize(w, h).toBuffer()).extend({ left: lado, right: W - w - lado, bottom: H - BARRA - h, background: fondo }).png().toBuffer(); }
  await sharp({ create: { width: W, height: H, channels: 3, background: '#fff' } })
    .composite([{ input: barra(url), left: 0, top: 0 }, { input: cuerpo, left: 0, top: BARRA }]).png().toFile(join(CAP, nombre + '.png'));
}

// k* están a 1247 × 605 (CSS); pasan al visor de 1371 × 665 → factor 1.0995
const K = VISOR.w / 1247;
const enVisor = (x, y, w, h) => ({ x: VISOR.x + x * K, y: VISOR.y + y * K, w: w * K, h: h * K });

async function carátula(nombre, eyebrow, titulo, linea) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#001A4D"/><stop offset=".55" stop-color="#002468"/><stop offset="1" stop-color="#003087"/></linearGradient>
  <radialGradient id="o" cx=".8" cy=".25" r=".5"><stop offset="0" stop-color="#00B5E2" stop-opacity=".35"/><stop offset="1" stop-color="#00B5E2" stop-opacity="0"/></radialGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#g)"/><rect width="${W}" height="${H}" fill="url(#o)"/>
  <text x="320" y="860" font-family="Roboto, Arial" font-weight="700" font-size="64" letter-spacing="13" fill="#00CDF4">${esc(eyebrow)}</text>
  ${titulo.map((t, i) => `<text x="310" y="${1060 + i * 190}" font-family="Poppins, Arial" font-weight="700" font-size="170" letter-spacing="-4" fill="#fff">${esc(t)}</text>`).join('')}
  <text x="320" y="${1160 + titulo.length * 190}" font-family="Roboto, Arial" font-size="78" fill="#C9D9F0">${esc(linea)}</text></svg>`;
  await sharp(Buffer.from(svg)).png().toFile(join(CAP, nombre + '.png'));
}

const BR = 'app.braindy.co';
await carátula('01-intro', 'GUÍA · QUIMIOLAB', ['Tu firma de correo,', 'desde Braindy App'], 'Entra, corrige tus datos y copia tu firma en dos minutos.');
await escena('02-inicio', 'b1-inicio.jpg', BR + '/home', { r: { x: 18, y: 218, w: 272, h: 48 } });
await escena('03-mimarca', 'b2-mimarca.jpg', BR + '/brand/visual', { r: { x: 916, y: 124, w: 134, h: 44, rx: 22 } });
await escena('04-sitios', 'b3-sitios.jpg', BR + '/apps', { r: { x: 382, y: 727, w: 258, h: 44, rx: 22 }, encoger: 0.8 });
await escena('05-visor', 'b4-visor.jpg', BR + '/apps', { r: { x: 800, y: 696, w: 84, h: 44, rx: 22 }, encoger: 0.8 });
await escena('06-panel', 'b5-panel.jpg', BR + '/apps', { r: { x: 1088, y: 110, w: 133, h: 44, rx: 22 }, tapa: true });
await escena('07-ficha', 'b5-panel.jpg', BR + '/apps', { visor: 'k1-ficha.png' });
await escena('08-datos', 'b5-panel.jpg', BR + '/apps', { visor: 'k2-datos.png' });
await escena('09-foto', 'b5-panel.jpg', BR + '/apps', { visor: 'k3-foto-guardar.png' });
await escena('10-temporada', 'b5-panel.jpg', BR + '/apps', { visor: 'k4-temporada.png' });
await escena('11-copiar', 'b5-panel.jpg', BR + '/apps', { visor: 'k5-copiar.png' });
await escena('12-pegar', 'b5-panel.jpg', BR + '/apps', { visor: 'k6-pegar.png' });
await carátula('13-cierre', 'LISTO', ['Envíate un correo', 'de prueba'], '¿Algo se ve raro? Mándanos un pantallazo por Braindy App.');

// foco del acercamiento en coords. 1280 × 720: captura (x, y) → (x·ESC/3, (BARRA + y·ESC)/3)
const p = (x, y) => ({ cx: Math.round(x * ESC / 3), cy: Math.round((BARRA + y * ESC) / 3) });
const kx = (x, y) => p(VISOR.x + x * K, VISOR.y + y * K);
const t = [
  'Daniela, en este video ves cómo entrar al panel de la página de Quimiolab desde Braindy App, y cómo corregir y copiar tu firma de correo.',
  'Entra a app․braindy․co con tu cuenta. En el menú de la izquierda, toca «Mi marca».',
  'Arriba, en las pestañas, toca «Sitios y apps».',
  'Aparece la tarjeta «Quimiolab · sitio web». Toca el botón azul: «Abrir y pedir ajustes».',
  'Se abre la página en modo «Hazlo tú», con tu sesión ya iniciada: no escribes correo ni contraseña. En la barra oscura de abajo, toca «Panel».',
  'Este es el panel de contenido de la página. Arriba a la derecha, toca «Firma y tarjeta».',
  'Arriba ves tu ficha, con tu foto y tus datos. Para cambiarlos, toca «Corregir mis datos».',
  'Escribe tu nombre, tu cargo y tu celular, tal como quieres que salgan en la firma.',
  'Para otra foto, toca «Cambiar foto»: de frente y con la camisa de Quimiolab. Luego toca «Guardar cambios».',
  'Tu firma se actualiza sola. En «Temporada» eliges Normal o Navidad. Hasta el 6 de enero sale la de Navidad.',
  'Ahora toca «Copiar mi firma». Al lado aparece el aviso «Copiada».',
  'Abre «¿Cómo la pego en mi correo?» y sigue los pasos. En Outlook: Archivo → Opciones → Correo → Firmas. Toca «Nueva» y pega con Ctrl + V.',
  'Listo. Envíate un correo de prueba. Si algo se ve raro, mándanos un pantallazo por Braindy App.',
];
const escenas = [
  { img: '01-intro', cx: 640, cy: 360, z: 1.03, sub: false },
  { img: '02-inicio', ...p(154, 200), z: 1.4 },
  { img: '03-mimarca', ...p(983, 146), z: 1.4 },
  { img: '04-sitios', ...p(1538 * 0.1 + 511 * 0.8, 749 * 0.8), z: 1.3 },
  { img: '05-visor', ...p(1538 * 0.1 + 842 * 0.8, 717 * 0.8), z: 1.3 },
  { img: '06-panel', ...p(1154, 131), z: 1.4 },
  { img: '07-ficha', ...kx(900, 200), z: 1.45 },
  { img: '08-datos', ...kx(624, 440), z: 1.4 },
  { img: '09-foto', ...kx(700, 480), z: 1.35 },
  { img: '10-temporada', ...kx(863, 200), z: 1.35 },
  { img: '11-copiar', ...kx(760, 420), z: 1.35 },
  { img: '12-pegar', ...kx(863, 415), z: 1.4 },
  { img: '13-cierre', cx: 640, cy: 360, z: 1.03, sub: false },
].map((e, i) => ({ ...e, texto: t[i] }));
writeFileSync(join(DIR, 'escenas.json'), JSON.stringify({
  salida: 'Tutorial_Firma_desde_Braindy_App', fuente: 'C:/quimiolab-web/public/fuentes/roboto.woff2',
  marca: { tinta: '#001A4D', acento: '#00CDF4' }, escenas,
}, null, 2));
console.log('escenas listas:', escenas.length);
