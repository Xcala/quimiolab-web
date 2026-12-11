// Piezas de la firma clara de «Mi firma y mi tarjeta» (src/admin/kit.ts → htmlFirma), diseño de Felipe (dic-2026):
//   public/firma/lockup-firma.png         — SD BIOSENSOR (más grande) | Quimiolab (más pequeño), a color, fondo transparente
//   public/firma/lockup-firma-blanco.png  — el mismo en blanco (para la cabecera de Navidad, scripts/firma_temporadas.mjs)
//   public/firma/c-*.png                  — íconos de contacto en trazo azul SD (celular, teléfono, correo, dirección)
// Todo a 3x. Solo hace falta correrlo si cambia el diseño:  node scripts/firma_clara.mjs
// Ojo: las imágenes del sitio se cachean un año; si cambias una pieza ya publicada, dale otro nombre.
import { mkdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const salida = join(raiz, 'public/firma');
mkdirSync(salida, { recursive: true });
const K = 3; // escala del PNG
const AZUL_SD = '#004A98';

/* ── lockup: se recorta el oficial (4291×344: SD BIOSENSOR | Quimiolab) en sus dos marcas y se rearma
   con Quimiolab más pequeño que SD, como pidió Felipe ── */
const origen = join(raiz, 'scripts/firmas_tarjeta/lockup-grupo-color.png');
const parte = async (left, width) =>
  sharp(await sharp(origen).extract({ left, top: 0, width, height: 344 }).png().toBuffer()).trim({ threshold: 1 }).png().toBuffer();
const ALTO_SD = 22, ALTO_QL = 15, SEPARACION = 11; // px en la firma
const sd = await sharp(await parte(0, 2797)).resize({ height: ALTO_SD * K }).png().toBuffer();
const ql = await sharp(await parte(3115, 1176)).resize({ height: ALTO_QL * K }).png().toBuffer();
const [msd, mql] = [await sharp(sd).metadata(), await sharp(ql).metadata()];
const ancho = msd.width + (SEPARACION * 2 + 1) * K + mql.width, alto = ALTO_SD * K;
const raya = await sharp({ create: { width: K, height: Math.round(alto * 0.8), channels: 4, background: '#C9D4E5' } }).png().toBuffer();
const color = await sharp({ create: { width: ancho, height: alto, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
  .composite([
    { input: sd, left: 0, top: 0 },
    { input: raya, left: msd.width + SEPARACION * K, top: Math.round(alto * 0.1) },
    { input: ql, left: msd.width + (SEPARACION * 2 + 1) * K, top: Math.round((alto - mql.height) / 2) },
  ])
  .png().toBuffer();
await sharp(color).png({ compressionLevel: 9 }).toFile(join(salida, 'lockup-firma.png'));
// versión blanca: misma silueta (canal alfa), todo en blanco
const { data, info } = await sharp(color).raw().toBuffer({ resolveWithObject: true });
for (let i = 0; i < data.length; i += 4) data[i] = data[i + 1] = data[i + 2] = 255;
await sharp(data, { raw: info }).png({ compressionLevel: 9 }).toFile(join(salida, 'lockup-firma-blanco.png'));
console.log('ok lockup-firma.png y lockup-firma-blanco.png:', ancho / K + '×' + ALTO_SD, 'px en la firma');

/* ── íconos de trazo (24×24) en azul SD ── */
const ICONOS = {
  celular: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  telefono: '<path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6A19.8 19.8 0 0 1 2.1 4.2 2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.4 1.8.7 2.7a2 2 0 0 1-.5 2.1L8.1 9.8a16 16 0 0 0 6 6l1.3-1.3a2 2 0 0 1 2.1-.4c.9.3 1.8.6 2.7.7a2 2 0 0 1 1.7 2z"/>',
  correo: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-10 6L2 7"/>',
  direccion: '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0z"/><circle cx="12" cy="10" r="3"/>',
};
const LADO = 14;
for (const [nombre, d] of Object.entries(ICONOS)) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${LADO * K}" height="${LADO * K}" viewBox="0 0 24 24" fill="none" stroke="${AZUL_SD}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(join(salida, `c-${nombre}.png`));
  console.log('ok', `c-${nombre}.png`);
}
