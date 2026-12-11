// Capturas de «Mi firma y mi tarjeta» en modo demostración (sin Firebase ni datos reales) para el video tutorial
// «Firma desde Braindy App». Cada captura tiene el tamaño del marco del sitio dentro del visor de Braindy App
// (1247 × 605 a 3x) para pegarla en ese marco al montar el video.
//   node scripts/video/capturas_mi_kit.mjs <carpeta-salida>      (con el servidor dev-editor-demo en 4322)
import { chromium } from 'playwright-core';
import { join } from 'node:path';
import { mkdirSync } from 'node:fs';

const SALIDA = process.argv[2] || 'video-capturas';
mkdirSync(SALIDA, { recursive: true });
const BASE = process.env.BASE || 'http://localhost:4322';
const W = 1247, H = 605;

const silueta = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 400"><rect width="400" height="400" fill="#CFDDEF"/><circle cx="200" cy="160" r="75" fill="#9DB5D4"/><ellipse cx="200" cy="400" rx="140" ry="120" fill="#9DB5D4"/></svg>');
const persona = { id: 'demo', nombre: 'Daniela Pava', cargo: 'Cargo · Área', correo: 'daniela.pava@quimiolab.com', cel: '300 000 0000', ciudad: 'Bogotá', foto: silueta };

const nav = await chromium.launch({ channel: 'chrome' });
const ctx = await nav.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 3, locale: 'es-CO' });
await ctx.addInitScript(([p]) => {
  window.__KIT_DEMO = [p]; window.__KIT_DEMO_CORREO = p.correo;
  try { localStorage.setItem('kit-temporada', 'navidad'); } catch {}
  // copiar funciona sin permisos del portapapeles
  try { Object.defineProperty(navigator, 'clipboard', { value: { write: async () => {}, writeText: async () => {} } }); } catch {}
}, [persona]);
const p = await ctx.newPage();
await p.goto(`${BASE}/admin/mi-kit/`, { waitUntil: 'networkidle' });
await p.waitForFunction(() => document.querySelector('#kit-firma table'), null, { timeout: 30000 });
await p.waitForTimeout(1500);
await p.addStyleTag({ content: `.v-foco { outline: 4px solid #00B5E2 !important; outline-offset: 4px; box-shadow: 0 0 0 10px rgba(0,181,226,.22) !important; border-radius: 14px; }` });
const foco = async (...sel) => { await p.evaluate((s) => { document.querySelectorAll('.v-foco').forEach((e) => e.classList.remove('v-foco')); s.forEach((x) => document.querySelector(x)?.classList.add('v-foco')); }, sel); await p.waitForTimeout(250); };
const foto = async (n) => { await p.screenshot({ path: join(SALIDA, n + '.png') }); console.log('ok', n); };
const caja = async (sel) => { const b = await p.locator(sel).first().boundingBox(); return b ? { x: Math.round(b.x + b.width / 2), y: Math.round(b.y + b.height / 2) } : null; };

// k1: su ficha arriba y el botón para corregir
await foco('#kit-editar'); await foto('k1-ficha');
console.log('k1 foco', await caja('#kit-editar'));

// k2: formulario abierto; escribe su cargo y su celular
await p.click('#kit-editar'); await p.waitForTimeout(400);
await p.fill('#e-cargo', ''); await p.type('#e-cargo', 'Tu cargo · Tu área', { delay: 10 });
await p.fill('#e-cel', ''); await p.type('#e-cel', '+57 300 000 0000', { delay: 10 });
await foco('.kit-campos'); await foto('k2-datos');
console.log('k2 foco', await caja('.kit-campos'));

// k3: foto y guardar
await foco('.kit-campo-foto', '#e-guardar'); await foto('k3-foto-guardar');
console.log('k3 foco', await caja('.kit-campo-foto'), await caja('#e-guardar'));

// k4: guardado → la firma se actualiza; temporada
await p.click('#e-guardar'); await p.waitForTimeout(3500);
await p.evaluate(() => document.querySelector('.kit-pieza-firma')?.scrollIntoView({ block: 'start' }));
await p.waitForTimeout(500);
await foco('.kit-temporada-fila'); await foto('k4-temporada');
console.log('k4 foco', await caja('.kit-temporada-fila'));

// k5: la firma y «Copiar mi firma»
await p.click('#kit-copiar'); await p.waitForTimeout(800);
await foco('#kit-firma-marco', '#kit-copiar'); await foto('k5-copiar');
console.log('k5 foco', await caja('#kit-firma-marco'), await caja('#kit-copiar'));

// k6: cómo pegarla en el correo
await p.evaluate(() => { const d = document.querySelector('.kit-pasos'); d.open = true; d.scrollIntoView({ block: 'start' }); });
await p.waitForTimeout(600);
await foco('.kit-pasos'); await foto('k6-pegar');
console.log('k6 foco', await caja('.kit-pasos'));

await nav.close();
