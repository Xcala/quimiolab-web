// Cabeceras de temporada de la firma de correo («Mi firma y mi tarjeta», src/admin/kit.ts → TEMPORADAS):
//   public/firma/cabecera-normal.png   — lockup SD BIOSENSOR | Quimiolab a color sobre blanco
//   public/firma/cabecera-navidad.png  — franja navy con copos, lockup en blanco y «Felices fiestas y próspero 2027»
//   public/firma/cabecera-navidad-clara.png — la misma franja a 598 px para la firma clara (dic-2026), con el lockup
//     de scripts/firma_clara.mjs (SD más grande | Quimiolab más pequeño). Las dos primeras quedan por las firmas ya pegadas.
// Se dibujan a 2x (1000 px de ancho → 500 en la firma) con el lockup oficial (Drive: Obsequios 2026/lockup).
// Solo hace falta correrlo si cambia el diseño:  node scripts/firma_temporadas.mjs  (con `npm run dev` en 4321 o PUERTO=…)
import { readFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const salida = join(raiz, 'public/firma');
const lockup = (color) => 'data:image/png;base64,' + readFileSync(join(raiz, `scripts/firmas_tarjeta/lockup-grupo-${color}.png`)).toString('base64');

// copo de nieve: 6 brazos con dos ramitas cada uno
const copo = (x, y, r, o) => {
  const brazo = `<path d="M0 0V-${r}M0 -${r * 0.55}l-${r * 0.22} -${r * 0.22}M0 -${r * 0.55}l${r * 0.22} -${r * 0.22}M0 -${r * 0.8}l-${r * 0.14} -${r * 0.14}M0 -${r * 0.8}l${r * 0.14} -${r * 0.14}"/>`;
  return `<g transform="translate(${x} ${y})" opacity="${o}" stroke="#fff" stroke-width="${Math.max(1, r / 9)}" stroke-linecap="round" fill="none">${[0, 60, 120, 180, 240, 300].map((a) => `<g transform="rotate(${a})">${brazo}</g>`).join('')}</g>`;
};

const lockupClaro = 'data:image/png;base64,' + readFileSync(join(raiz, 'public/firma/lockup-firma-blanco.png')).toString('base64');

const PIEZAS = {
  'cabecera-normal.png': `<div style="width:500px;height:58px;background:#fff;display:flex;align-items:center;padding:0 20px;box-sizing:border-box">
    <img src="${lockup('color')}" style="width:300px;height:auto;display:block"></div>`,
  'cabecera-navidad.png': `<div style="position:relative;width:500px;height:96px;background:linear-gradient(135deg,#001A4D 0%,#002468 52%,#003087 100%);overflow:hidden">
    <svg width="500" height="96" style="position:absolute;inset:0">${copo(34, 30, 17, 0.95)}${copo(78, 70, 9, 0.7)}${copo(452, 26, 14, 0.9)}${copo(412, 72, 9, 0.7)}${copo(474, 70, 7, 0.6)}</svg>
    <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:9px">
      <img src="${lockup('blanco')}" style="width:280px;height:auto;display:block">
      <div style="font:600 15px/1 P,Arial;color:#C2D8EC;letter-spacing:-.01em">Felices fiestas y próspero 2027</div>
    </div>
    <div style="position:absolute;left:0;right:0;bottom:0;height:4px;background:#0097D6"></div></div>`,
  'cabecera-navidad-clara.png': `<div style="position:relative;width:598px;height:96px;background:linear-gradient(135deg,#001A4D 0%,#002468 52%,#003087 100%);overflow:hidden">
    <svg width="598" height="96" style="position:absolute;inset:0">${copo(40, 30, 17, 0.95)}${copo(88, 70, 9, 0.7)}${copo(548, 26, 14, 0.9)}${copo(506, 72, 9, 0.7)}${copo(572, 70, 7, 0.6)}</svg>
    <div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px">
      <img src="${lockupClaro}" style="width:317px;height:22px;display:block">
      <div style="font:600 15px/1 P,Arial;color:#C2D8EC;letter-spacing:-.01em">Felices fiestas y próspero 2027</div>
    </div>
    <div style="position:absolute;left:0;right:0;bottom:0;height:4px;background:#004A98"></div></div>`,
};

const nav = await chromium.launch();
const pag = await (await nav.newContext({ deviceScaleFactor: 2 })).newPage();
await pag.goto(`http://localhost:${process.env.PUERTO || 4321}/robots.txt`); // mismo origen que las fuentes
mkdirSync(salida, { recursive: true });
for (const [archivo, html] of Object.entries(PIEZAS)) {
  if (process.env.SOLO && !archivo.includes(process.env.SOLO)) continue;
  await pag.setContent(`<html><head><style>@font-face{font-family:P;font-weight:600;src:url(/fuentes/poppins-600.woff2)}html,body{margin:0}#p{display:inline-block}</style></head><body><div id="p">${html}</div></body></html>`);
  await pag.evaluate(() => document.fonts.ready);
  await (await pag.$('#p')).screenshot({ path: join(salida, archivo) });
  console.log('ok', archivo);
}
await nav.close();
