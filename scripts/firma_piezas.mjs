// Piezas fijas de la firma de correo de «Mi firma y mi tarjeta» (src/admin/kit.ts), con el lenguaje de la tarjeta:
//   public/firma/marca.png   — logo Quimiolab + endoso «Una empresa de SD Biosensor» (navy, fondo transparente)
//   public/firma/i-*.png     — íconos blancos en círculo azul Quimiolab (WhatsApp, teléfono, correo, dirección, web)
// Se dibujan a 3x con las fuentes y logos exactos del sitio. Solo hace falta correrlo si cambia el diseño:
//   node scripts/firma_piezas.mjs   (con `npm run dev` corriendo, para servir las fuentes)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const salida = join(raiz, 'public/firma');
const NAVY = '#001A4D', AZUL = '#0097D6';
const trazos = (componente) => [...readFileSync(join(raiz, 'src/components', componente), 'utf8').matchAll(/<path[^>]*\sd="([^"]+)"[^>]*>/g)].map((m) => m[1]);
const svg = (viewBox, ancho, color, ds) => `<svg viewBox="${viewBox}" style="width:${ancho}px;height:auto;display:block" xmlns="http://www.w3.org/2000/svg">${ds.map((d) => `<path fill="${color}" d="${d}"/>`).join('')}</svg>`;

// glifos de trazo (24 × 24) y el WhatsApp del cliente
const trazo = (d) => `<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const wa = readFileSync(join(raiz, 'scripts/firmas_tarjeta/whatsapp.svg'), 'utf8').replace('<svg ', '<svg width="13" height="13" ');
const ICONOS = {
  whatsapp: wa,
  telefono: trazo('<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8.1 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>'),
  correo: trazo('<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>'),
  direccion: trazo('<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>'),
  web: trazo('<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>'),
};

const nav = await chromium.launch();
const pag = await (await nav.newContext({ deviceScaleFactor: 3 })).newPage();
await pag.goto('http://localhost:4321/robots.txt'); // mismo origen que las fuentes
const foto = async (html, archivo) => {
  await pag.setContent(`<html><head><style>@font-face{font-family:R;src:url(/fuentes/roboto.woff2)}html,body{margin:0;background:transparent}#p{display:inline-block}</style></head><body><div id="p">${html}</div></body></html>`);
  await pag.evaluate(() => document.fonts.ready);
  await (await pag.$('#p')).screenshot({ path: join(salida, archivo), omitBackground: true });
  console.log('ok', archivo);
};
mkdirSync(salida, { recursive: true });

// logo + endoso, en línea (alto final 34 px en la firma; ancho 236)
await foto(`<div style="display:flex;align-items:center;gap:12px;width:236px;height:34px">
  ${svg('0 0 5102.36 841.44', 128, NAVY, trazos('LogoQuimiolab.astro'))}
  <div style="width:1px;align-self:stretch;background:#C9D4E5"></div>
  <div style="font:700 6.5px/1 R,Arial;letter-spacing:.2em;color:#4A5878;text-transform:uppercase">Una empresa de
    <div style="margin-top:4px">${svg('0 0 355.09 38.24', 82, NAVY, trazos('LogoSDBiosensor.astro'))}</div></div>
</div>`, 'marca.png');

for (const [nombre, glifo] of Object.entries(ICONOS))
  await foto(`<div style="width:22px;height:22px;border-radius:50%;background:${AZUL};display:flex;align-items:center;justify-content:center">${glifo}</div>`, `i-${nombre}.png`);

await nav.close();
