// Prebuild: fotos de la firma de correo alojadas en el sitio (public/firma/fotos/<id>-<huella>.png).
// Lee la colección privada «equipo» de Firestore con la sesión de firebase-tools de quien hace el build
// (la colección no es pública) y hornea cada foto en círculo con su aro azul, igual que en la tarjeta.
// El nombre lleva la huella de la foto (sha1 del data URL): src/admin/kit.ts calcula la misma y, si el archivo
// aún no está publicado, incrusta la foto en la firma. Sin sesión o sin red: conserva lo que hay y sigue.
// También hornea el QR de cada persona (vCard de src/admin/firma-qr.mjs) en public/firma/qr/<id>-<huella>.png.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import vm from 'node:vm';
import sharp from 'sharp';
import { vcardFirma, QR_LADO, QR_ESCALA } from '../src/admin/firma-qr.mjs';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const carpeta = join(raiz, 'public', 'firma', 'fotos');
const carpetaQR = join(raiz, 'public', 'firma', 'qr');
const LADO = 192, ARO = 6, AZUL = '#0097D6';
const sesion = join(homedir(), '.config', 'configstore', 'firebase-tools.json');

const token = () => {
  if (!existsSync(sesion)) return null;
  let t = JSON.parse(readFileSync(sesion, 'utf8')).tokens;
  if (!t?.access_token) return null;
  if (!t.expires_at || t.expires_at < Date.now() + 60000) {
    // firebase-tools renueva el token al usarse
    try { execSync('npx -y firebase-tools@14 projects:list', { stdio: 'ignore', timeout: 90000, cwd: raiz }); } catch { /* sigue con el que haya */ }
    t = JSON.parse(readFileSync(sesion, 'utf8')).tokens;
  }
  return t?.access_token || null;
};

const circular = async (dataUrl) => {
  const foto = Buffer.from(dataUrl.split(',')[1], 'base64');
  const d = LADO - ARO * 2, r = d / 2;
  const mascara = Buffer.from(`<svg width="${d}" height="${d}"><circle cx="${r}" cy="${r}" r="${r}" fill="#fff"/></svg>`);
  const recorte = await sharp(foto).resize(d, d, { fit: 'cover' }).composite([{ input: mascara, blend: 'dest-in' }]).png().toBuffer();
  const aro = Buffer.from(`<svg width="${LADO}" height="${LADO}"><circle cx="${LADO / 2}" cy="${LADO / 2}" r="${LADO / 2 - ARO / 2}" fill="#fff" stroke="${AZUL}" stroke-width="${ARO}"/></svg>`);
  return sharp(aro).composite([{ input: recorte, left: ARO, top: ARO }]).png({ compressionLevel: 9 }).toBuffer();
};

// generador de QR: el mismo que usa la tarjeta (incrustado en src/admin/herramientas/tarjeta.html)
const fuenteQR = readFileSync(join(raiz, 'src/admin/herramientas/tarjeta.html'), 'utf8').match(/<script>(var qrcode=[\s\S]*?)<\/script>/)[1];
const cajaQR = { module: {}, exports: {} }; vm.runInNewContext(fuenteQR + ';this.qrcode=qrcode;', cajaQR);
cajaQR.qrcode.stringToBytes = cajaQR.qrcode.stringToBytesFuncs['UTF-8']; // tildes bien en el celular
const pngQR = (texto) => {
  const q = cajaQR.qrcode(0, 'L'); q.addData(texto, 'Byte'); q.make();
  const n = q.getModuleCount(), borde = 2, total = n + borde * 2, k = Math.ceil((QR_LADO * QR_ESCALA) / total), lado = total * k;
  const px = Buffer.alloc(lado * lado * 3, 255);
  for (let f = 0; f < n; f++) for (let c = 0; c < n; c++) if (q.isDark(f, c))
    for (let y = 0; y < k; y++) px.fill(0, (((f + borde) * k + y) * lado + (c + borde) * k) * 3, (((f + borde) * k + y) * lado + (c + borde + 1) * k) * 3);
  // módulos navy de marca sobre blanco
  for (let i = 0; i < px.length; i += 3) if (px[i] === 0) { px[i] = 0x00; px[i + 1] = 0x1A; px[i + 2] = 0x4D; }
  return sharp(px, { raw: { width: lado, height: lado, channels: 3 } }).png({ compressionLevel: 9, palette: true }).toBuffer();
};

try {
  const t = token();
  if (!t) { console.log('fotos de firma: sin sesión de firebase-tools; se conservan las publicadas'); process.exit(0); }
  const r = await fetch('https://firestore.googleapis.com/v1/projects/quimiolab-web/databases/(default)/documents/equipo?pageSize=300',
    { headers: { Authorization: `Bearer ${t}` }, signal: AbortSignal.timeout(20000) });
  if (!r.ok) throw new Error(`HTTP ${r.status}`);
  const docs = (await r.json()).documents || [];
  mkdirSync(carpeta, { recursive: true });
  const vivos = new Set();
  for (const d of docs) {
    const id = d.name.split('/').pop();
    const foto = d.fields?.foto?.stringValue;
    if (!foto || !foto.startsWith('data:image/')) continue;
    const archivo = `${id}-${createHash('sha1').update(foto).digest('hex').slice(0, 10)}.png`;
    vivos.add(archivo);
    if (!existsSync(join(carpeta, archivo))) writeFileSync(join(carpeta, archivo), await circular(foto));
  }
  for (const f of readdirSync(carpeta)) if (f.endsWith('.png') && !vivos.has(f)) unlinkSync(join(carpeta, f));
  mkdirSync(carpetaQR, { recursive: true });
  const qrs = new Set();
  for (const d of docs) {
    const id = d.name.split('/').pop(), v = (k) => d.fields?.[k]?.stringValue || '';
    if (!v('nombre')) continue;
    const texto = vcardFirma({ nombre: v('nombre'), cargo: v('cargo'), correo: v('correo'), cel: v('cel') });
    const archivo = `${id}-${createHash('sha1').update(texto).digest('hex').slice(0, 10)}.png`;
    qrs.add(archivo);
    if (!existsSync(join(carpetaQR, archivo))) writeFileSync(join(carpetaQR, archivo), await pngQR(texto));
  }
  for (const f of readdirSync(carpetaQR)) if (f.endsWith('.png') && !qrs.has(f)) unlinkSync(join(carpetaQR, f));
  console.log(`fotos de firma: ${vivos.size} en public/firma/fotos; QR: ${qrs.size} en public/firma/qr`);
} catch (e) {
  console.log('fotos de firma: no se pudieron actualizar (' + e.message + '); se conservan las publicadas');
}
