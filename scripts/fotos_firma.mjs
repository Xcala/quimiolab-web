// Prebuild: fotos de la firma de correo alojadas en el sitio (public/firma/fotos/<id>-<huella>.png).
// Lee la colección privada «equipo» de Firestore con la sesión de firebase-tools de quien hace el build
// (la colección no es pública) y hornea cada foto en círculo con su aro azul, igual que en la tarjeta.
// El nombre lleva la huella de la foto (sha1 del data URL): src/admin/kit.ts calcula la misma y, si el archivo
// aún no está publicado, incrusta la foto en la firma. Sin sesión o sin red: conserva lo que hay y sigue.
import { readFileSync, writeFileSync, existsSync, mkdirSync, readdirSync, unlinkSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { homedir } from 'node:os';
import { createHash } from 'node:crypto';
import { execSync } from 'node:child_process';
import sharp from 'sharp';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const carpeta = join(raiz, 'public', 'firma', 'fotos');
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
  console.log(`fotos de firma: ${vivos.size} en public/firma/fotos`);
} catch (e) {
  console.log('fotos de firma: no se pudieron actualizar (' + e.message + '); se conservan las publicadas');
}
