/**
 * /admin/mi-kit/ — «Mi firma y mi tarjeta». Una pantalla, cero decisiones de diseño: la persona entra con su correo,
 * se reconoce por su ficha en Firestore «equipo» y obtiene su tarjeta (imagen + contacto) y su firma (copiar y pegar).
 * La tarjeta la dibuja la herramienta generada /admin/tarjeta/ (iframe invisible con ?embed) con el diseño de marca
 * fijo; la firma se arma aquí (htmlFirma) con imágenes alojadas en /firma/.
 */
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { firebaseConfig, ADMINS } from '../editor/config';
import { completarEnlace, formularioIngreso, aceptarBraindy, pedirCorreo } from '../editor/ingreso';
import { vcardFirma, QR_LADO, QR_ESCALA } from './firma-qr.mjs';

type Persona = { id: string; nombre: string; cargo: string; correo: string; cel: string; ciudad: string; foto: string | null; orden?: number; archivada?: boolean };

// Diseño de marca fijo (los valores por defecto de las herramientas)
const AJUSTES_TARJETA = { color: '#001A4D', invertido: false, fuente: 1, foto: 100, logo: 100, qr: 100, qrTipo: 'vcard', caso: 'tal-cual',
  logoPropio: null, visual: 'marca', patron: 'red-molecular', acento: '#0097D6', qlupa: true, endoso: true };

const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (t: string) => t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));
const limpio = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '_');
const esAdmin = (c: string) => ADMINS.map((a) => a.toLowerCase()).includes(c);
const LS_OTRA = 'ql_kit_persona';

/* ── estados de la pantalla ── */
function estado(html: string) {
  $('kit-listo').hidden = true;
  const e = $('kit-estado'); e.hidden = false; e.innerHTML = html;
  return e;
}

/* ── motores de dibujo: las dos herramientas en iframes invisibles ── */
let motores: Promise<{ t: any }> | null = null;
function cargarMotores() {
  if (motores) return motores;
  const caja = document.querySelector('.kit-motores')!;
  const abrir = (src: string, global: string) => new Promise<any>((listo, falla) => {
    const fr = document.createElement('iframe'); fr.src = src; fr.title = 'motor'; fr.tabIndex = -1;
    fr.addEventListener('load', async () => {
      const w = fr.contentWindow as any;
      for (let i = 0; i < 100 && !w[global]; i++) await espera(50);
      if (!w[global]) return falla(new Error('motor sin cargar: ' + src));
      try { await w.document.fonts.ready; } catch { /* nada */ }
      listo(w);
    });
    caja.append(fr);
  });
  motores = abrir('/admin/tarjeta/?embed', 'GA_APP').then((t) => {
    // QR en UTF-8 (por defecto la librería corta cada carácter a un byte y las tildes llegan dañadas al celular)
    t.qrcode.stringToBytes = t.qrcode.stringToBytesFuncs['UTF-8'];
    return { t };
  });
  return motores;
}

const cargada = (img: HTMLImageElement) => img.complete && img.naturalWidth ? Promise.resolve() :
  new Promise<void>((r) => { img.addEventListener('load', () => r(), { once: true }); img.addEventListener('error', () => r(), { once: true }); setTimeout(r, 3000); });

/** Prepara la tarjeta de la persona en el motor y devuelve el lienzo dibujado a escala k. */
async function lienzoTarjeta(t: any, p: Persona, k: number) {
  const A = t.GA_APP;
  Object.assign(A.ajustes, AJUSTES_TARJETA);
  A.setEquipo([{ nombre: p.nombre, cargo: p.cargo, correo: p.correo, cel: p.cel, ciudad: p.ciudad || 'Bogotá', foto: p.foto }]);
  A.activo = 0; A.estilo = p.foto ? 'foto' : 'sinfoto'; A.editado = false;
  A.reconstruir();
  await cargada(A.recursos.imagenes.foto);
  const doc = A.doc;
  const cv = document.createElement('canvas'); cv.width = doc.w * k; cv.height = doc.h * k;
  t.GA.dibujarDocumento(cv.getContext('2d'), doc, A.contexto(k));
  return cv;
}

/** Arma la firma de la persona en el motor y devuelve su HTML. */
/* ── firma de correo: un solo bloque (600 px, diseño claro de Felipe, dic-2026), HTML de tablas con estilos en línea, imágenes alojadas en el sitio ── */
// En producción las imágenes salen de www.quimiolab.com/firma/ (logo e íconos fijos; fotos que hornea
// scripts/fotos_firma.mjs en cada build). Si la foto de alguien cambió y aún no se publica, va incrustada.
const SITIO = location.hostname.endsWith('quimiolab.com') ? 'https://www.quimiolab.com' : location.origin;
const PBX = '+57 (601) 805 4082';
const ANCHO_FIRMA = 600;
const DIRECCION = 'Calle 77 # 28B-13, Bogotá';
const MAPA = 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent('Quimiolab, Calle 77 # 28B-13, Santa Sofía, Bogotá');

/* ── temporadas: solo cambian la cabecera de la firma. «Normal» es el lockup SD BIOSENSOR | Quimiolab sobre blanco
   (scripts/firma_clara.mjs); las demás son una franja de ancho completo (scripts/firma_temporadas.mjs).
   Para agregar una (Año Nuevo, Día del Bacteriólogo, aniversario…): su PNG + una entrada aquí. desde/hasta = 'MM-DD'.
   Los PNG de la firma anterior (cabecera-normal/-navidad, i-*.png) se quedan: hay firmas pegadas que los usan. */
type Temporada = { label: string; img: string; w: number; h: number; franja: boolean; desde?: string; hasta?: string };
const TEMPORADAS: Record<string, Temporada> = {
  normal: { label: 'Normal', img: '/firma/lockup-firma.png', w: 317, h: 22, franja: false },
  navidad: { label: 'Navidad', img: '/firma/cabecera-navidad-clara.png', w: 598, h: 96, franja: true, desde: '12-01', hasta: '01-06' },
};
const AZUL_SD = '#004A98', NAVY = '#002468', GRIS = '#5F6B7A', LINEA = '#D5DEEA';
const FOTO_FIRMA = 100;
const CLAVE_TEMPORADA = 'kit-temporada';
function temporadaPorFecha(hoy = new Date()) {
  const md = String(hoy.getMonth() + 1).padStart(2, '0') + '-' + String(hoy.getDate()).padStart(2, '0');
  for (const [k, t] of Object.entries(TEMPORADAS)) {
    if (!t.desde || !t.hasta) continue;
    const dentro = t.desde <= t.hasta ? md >= t.desde && md <= t.hasta : md >= t.desde || md <= t.hasta; // cruza el año
    if (dentro) return k;
  }
  return 'normal';
}
let temporada = (() => { try { const g = localStorage.getItem(CLAVE_TEMPORADA); if (g && TEMPORADAS[g]) return g; } catch { /* sin almacenamiento */ } return temporadaPorFecha(); })();

async function huella(t: string) {
  const b = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(t));
  return [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('').slice(0, 10);
}

/** Foto redonda con aro azul (como la de la tarjeta), lista para Outlook, que no redondea esquinas. */
async function fotoFirma(p: Persona): Promise<string | null> {
  if (!p.foto) return null;
  const ruta = `/firma/fotos/${p.id}-${await huella(p.foto)}.png`;
  try { if ((await fetch(ruta, { method: 'HEAD' })).ok) return SITIO + ruta; } catch { /* sin red: se incrusta */ }
  const im = new Image(); im.src = p.foto; await cargada(im);
  const L = 192, A = 6, cv = document.createElement('canvas'); cv.width = cv.height = L;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(L / 2, L / 2, L / 2, 0, Math.PI * 2); c.fill();
  c.save(); c.beginPath(); c.arc(L / 2, L / 2, L / 2 - A, 0, Math.PI * 2); c.clip(); c.drawImage(im, A, A, L - A * 2, L - A * 2); c.restore();
  c.strokeStyle = '#0097D6'; c.lineWidth = A; c.beginPath(); c.arc(L / 2, L / 2, L / 2 - A / 2, 0, Math.PI * 2); c.stroke();
  return cv.toDataURL('image/png');
}

/** QR con la vCard de la persona: el PNG que hornea scripts/fotos_firma.mjs o, si aún no está publicado, uno incrustado. */
async function qrFirma(t: any, p: Persona): Promise<string> {
  const texto = vcardFirma(p);
  const ruta = `/firma/qr/${p.id}-${await huella(texto)}.png`;
  try { if ((await fetch(ruta, { method: 'HEAD' })).ok) return SITIO + ruta; } catch { /* sin red: se incrusta */ }
  const q = t.qrcode(0, 'L'); q.addData(texto, 'Byte'); q.make();
  const n = q.getModuleCount(), borde = 2, total = n + borde * 2, k = Math.ceil((QR_LADO * QR_ESCALA) / total);
  const cv = document.createElement('canvas'); cv.width = cv.height = total * k;
  const c = cv.getContext('2d')!;
  c.fillStyle = '#FFFFFF'; c.fillRect(0, 0, cv.width, cv.height); c.fillStyle = '#001A4D';
  for (let f = 0; f < n; f++) for (let col = 0; col < n; col++) if (q.isDark(f, col)) c.fillRect((col + borde) * k, (f + borde) * k, k, k);
  return cv.toDataURL('image/png');
}

async function htmlFirma(t: any, p: Persona) {
  const [foto, qr] = await Promise.all([fotoFirma(p), qrFirma(t, p)]);
  const fuente = 'font-family:Arial,Helvetica,sans-serif;';
  const dig = p.cel.replace(/\D/g, ''), wa = dig.length === 10 ? '57' + dig : dig;
  const img = (src: string, w: number, h: number, alt: string, extra = '') =>
    `<img src="${src}" width="${w}" height="${h}" alt="${alt}" style="display:block;border:0;width:${w}px;height:${h}px;${extra}">`;
  const tabla = (dentro: string, extra = '') =>
    `<table cellpadding="0" cellspacing="0" border="0" role="presentation" style="border-collapse:collapse;${extra}">${dentro}</table>`;
  // dato de contacto: ícono de trazo azul SD + texto enlazado; van en dos columnas (celular | correo, teléfono | dirección)
  const dato = (icono: string, alt: string, href: string, texto: string) =>
    `<td style="padding:0 14px 7px 0;vertical-align:middle;white-space:nowrap;">` +
    tabla(`<tr><td style="vertical-align:middle;width:14px;">${img(`${SITIO}/firma/c-${icono}.png`, 14, 14, alt)}</td>` +
      `<td style="padding:0 0 0 6px;vertical-align:middle;white-space:nowrap;"><a href="${href}" style="${fuente}font-size:11px;line-height:14px;color:#333F4D;text-decoration:none;">${esc(texto)}</a></td></tr>`) + '</td>';
  const datos = [
    p.cel ? dato('celular', 'Celular', 'https://wa.me/' + wa, p.cel) : '',
    p.correo ? dato('correo', 'Correo', 'mailto:' + p.correo, p.correo) : '',
    dato('telefono', 'Teléfono', 'tel:+576018054082', PBX),
    dato('direccion', 'Dirección', MAPA, DIRECCION),
  ].filter(Boolean);
  const filas = [0, 2].map((k) => datos.slice(k, k + 2)).filter((f) => f.length).map((f) => `<tr>${f.join('')}</tr>`).join('');
  const colFoto = foto
    ? `<td style="padding:0 18px 0 0;vertical-align:middle;width:${FOTO_FIRMA}px;">${img(foto, FOTO_FIRMA, FOTO_FIRMA, 'Foto de ' + esc(p.nombre))}</td>`
    : '';
  // cabecera: lockup sobre blanco con un filete azul SD, o la franja de la temporada a todo el ancho
  const cab = TEMPORADAS[temporada] ?? TEMPORADAS.normal;
  const cabecera = cab.franja
    ? `<tr><td style="padding:0;border-radius:12px 12px 0 0;overflow:hidden;font-size:0;line-height:0;"><a href="https://www.quimiolab.com" style="text-decoration:none;">${img(SITIO + cab.img, cab.w, cab.h, 'SD BIOSENSOR · Quimiolab', 'border-radius:12px 12px 0 0;')}</a></td></tr>`
    : `<tr><td style="padding:18px 24px 0 24px;"><a href="https://www.quimiolab.com" style="text-decoration:none;">${img(SITIO + cab.img, cab.w, cab.h, 'SD BIOSENSOR · Quimiolab')}</a>` +
      tabla(`<tr><td height="3" width="40" bgcolor="${AZUL_SD}" style="background:${AZUL_SD};height:3px;width:40px;font-size:0;line-height:0;border-radius:2px;">&nbsp;</td></tr>`, 'margin-top:9px;') + '</td></tr>';
  return `<table cellpadding="0" cellspacing="0" border="0" role="presentation" width="${ANCHO_FIRMA}" bgcolor="#FFFFFF" style="border-collapse:separate;${fuente}width:${ANCHO_FIRMA}px;max-width:${ANCHO_FIRMA}px;background:#FFFFFF;border:1px solid #C9D4E5;border-radius:12px;">
${cabecera}
<tr><td style="padding:16px 24px 18px 24px;">
<table cellpadding="0" cellspacing="0" border="0" role="presentation" width="100%" style="border-collapse:collapse;"><tr>${colFoto}
<td style="vertical-align:middle;">
<div style="${fuente}font-size:21px;line-height:25px;font-weight:bold;color:${NAVY};">${esc(p.nombre)}</div>
<div style="${fuente}font-size:12px;line-height:16px;color:${GRIS};padding:2px 0 11px 0;">${esc(p.cargo)}</div>
${tabla(filas)}
</td>
<td style="padding:0 0 0 16px;vertical-align:middle;width:${QR_LADO}px;border-left:1px solid ${LINEA};text-align:center;">
${img(qr, QR_LADO, QR_LADO, 'Código QR con el contacto de ' + esc(p.nombre), 'margin:0 auto;')}
<div style="${fuente}font-size:11px;line-height:14px;font-weight:bold;color:${AZUL_SD};padding:5px 0 0 0;white-space:nowrap;">Guardar contacto</div>
</td></tr></table>
</td></tr>
</table>`;
}

/* ── pintar la persona elegida ── */
let actual: Persona | null = null;
let turno = 0;

function escalarFirma() {
  const marco = $('kit-firma-marco'), escala = $('kit-firma-escala'), firma = $('kit-firma');
  const ancho = marco.clientWidth - 32;
  const s = Math.min(1, ancho / ANCHO_FIRMA);
  escala.style.transform = s < 1 ? `scale(${s})` : '';
  escala.style.height = s < 1 ? firma.offsetHeight * s + 'px' : '';
  escala.style.width = s < 1 ? ANCHO_FIRMA * s + 'px' : '';
}

async function mostrar(p: Persona) {
  actual = p;
  const mio = ++turno;
  $('kit-nombre').textContent = p.nombre;
  $('kit-cargo').textContent = p.cargo;
  $('kit-cel').textContent = p.cel;
  $('kit-correo').textContent = p.correo;
  $<HTMLImageElement>('kit-foto').src = p.foto || '/favicon.svg';
  $('kit-listo').hidden = false; $('kit-estado').hidden = true;
  const botones = ['kit-bajar-tarjeta', 'kit-contacto', 'kit-copiar'].map((id) => $<HTMLButtonElement>(id));
  botones.forEach((b) => (b.disabled = true));
  try {
    const { t } = await cargarMotores();
    const cv = await lienzoTarjeta(t, p, 1.5);
    if (mio !== turno) return;
    $<HTMLImageElement>('kit-tarjeta').src = cv.toDataURL('image/jpeg', 0.9);
    const html = await htmlFirma(t, p);
    if (mio !== turno) return;
    $('kit-firma').innerHTML = html;
    escalarFirma();
    botones.forEach((b) => (b.disabled = false));
  } catch (e) {
    console.error(e);
    $('kit-copiar-estado').textContent = 'No se pudo preparar tu firma y tu tarjeta. Recarga la página.';
  }
}

/* ── acciones ── */
function bajar(nombre: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = nombre; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

function acciones() {
  $('kit-bajar-tarjeta').addEventListener('click', async () => {
    if (!actual) return;
    const { t } = await cargarMotores();
    const cv = await lienzoTarjeta(t, actual, 4);
    cv.toBlob((b) => b && bajar(`Tarjeta_${limpio(actual!.nombre)}.png`, b), 'image/png');
  });
  $('kit-contacto').addEventListener('click', async () => {
    if (!actual) return;
    const { t } = await cargarMotores();
    const m = { nombre: actual.nombre, cargo: actual.cargo, correo: actual.correo, cel: actual.cel, ciudad: actual.ciudad || 'Bogotá', foto: actual.foto };
    bajar(`Contacto_${limpio(actual.nombre)}.vcf`, new Blob([t.GA_APP.vcard(m).replace(/\n/g, '\r\n')], { type: 'text/vcard;charset=utf-8' }));
  });
  $('kit-copiar').addEventListener('click', () => {
    const n = $('kit-firma'), r = document.createRange(); r.selectNodeContents(n);
    const s = getSelection()!; s.removeAllRanges(); s.addRange(r);
    let ok = false; try { ok = document.execCommand('copy'); } catch { /* nada */ }
    s.removeAllRanges();
    $('kit-copiar-estado').innerHTML = ok ? '<b style="color:var(--ok)">Copiada.</b> Ahora pégala en tu correo con Ctrl + V.' : 'No se pudo copiar: selecciona la firma con el mouse y copia con Ctrl + C.';
  });
  // pasos para pegar: pestañas
  document.querySelectorAll<HTMLButtonElement>('.kit-pestanas button').forEach((b) => b.addEventListener('click', () => {
    document.querySelectorAll<HTMLButtonElement>('.kit-pestanas button').forEach((x) => x.setAttribute('aria-selected', String(x === b)));
    document.querySelectorAll<HTMLElement>('.kit-pasos ol').forEach((ol) => (ol.hidden = ol.dataset.p !== b.dataset.p));
  }));
  new ResizeObserver(escalarFirma).observe($('kit-firma-marco'));
  // temporada de la firma: pastillas generadas desde TEMPORADAS; la elección se recuerda en este navegador
  const caja = $('kit-temporada');
  const pintarTemporadas = () => caja.querySelectorAll<HTMLButtonElement>('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.t === temporada)));
  caja.innerHTML = Object.entries(TEMPORADAS).map(([k, t]) => `<button type="button" data-t="${k}">${esc(t.label)}</button>`).join('');
  pintarTemporadas();
  caja.addEventListener('click', (e) => {
    const b = (e.target as HTMLElement).closest<HTMLButtonElement>('button[data-t]');
    if (!b || b.dataset.t === temporada) return;
    temporada = b.dataset.t!;
    try { localStorage.setItem(CLAVE_TEMPORADA, temporada); } catch { /* sin almacenamiento */ }
    pintarTemporadas();
    $('kit-copiar-estado').textContent = '';
    if (actual) mostrar(actual);
  });
}

/* ── corregir mis datos ── */
function fotoCuadrada(archivo: File): Promise<string> {
  return new Promise((listo, falla) => {
    const lector = new FileReader();
    lector.onload = () => {
      const im = new Image();
      im.onload = () => {
        const lado = Math.min(im.width, im.height), cv = document.createElement('canvas'); cv.width = cv.height = 480;
        // recorte cuadrado: centrado a lo ancho y un poco hacia arriba (la cara)
        const sx = (im.width - lado) / 2, sy = im.height > im.width ? (im.height - lado) * 0.2 : 0;
        cv.getContext('2d')!.drawImage(im, sx, sy, lado, lado, 0, 0, 480, 480);
        listo(cv.toDataURL('image/jpeg', 0.88));
      };
      im.onerror = () => falla(new Error('imagen'));
      im.src = lector.result as string;
    };
    lector.readAsDataURL(archivo);
  });
}

let nueva = false; // el formulario está agregando a alguien
let abrirFormulario: (si: boolean, esNueva?: boolean) => void = () => {};

function formulario(guardar: (cambios: Partial<Persona>, esNueva: boolean) => Promise<void>) {
  const form = $<HTMLFormElement>('kit-form'), boton = $('kit-editar');
  const campo = (id: string) => $<HTMLInputElement>(id);
  const abrir = (si: boolean, esNueva = false) => {
    nueva = si && esNueva;
    form.hidden = !si; boton.setAttribute('aria-expanded', String(si && !nueva));
    if (!si) return;
    const p = nueva ? null : actual;
    campo('e-nombre').value = p?.nombre ?? ''; campo('e-cargo').value = p?.cargo ?? '';
    campo('e-correo').value = p?.correo ?? ''; campo('e-cel').value = p?.cel ?? '';
    campo('e-foto').value = ''; $('e-estado').textContent = '';
    $<HTMLImageElement>('e-foto-mini').src = p?.foto || '/favicon.svg';
    $('e-foto-nota').textContent = 'De frente, con la camisa de Quimiolab.';
    $('e-nota').textContent = nueva ? 'Persona nueva: queda en el equipo con su firma y su tarjeta, lista para copiar.' : 'Lo que corrijas aquí cambia en la firma y en la tarjeta.';
    $('e-guardar').textContent = nueva ? 'Agregar persona' : 'Guardar cambios';
    form.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    campo('e-nombre').focus();
  };
  abrirFormulario = abrir;
  boton.addEventListener('click', () => abrir(form.hidden || nueva));
  // vista previa de la foto elegida, antes de guardar
  campo('e-foto').addEventListener('change', async (e) => {
    const archivo = (e.target as HTMLInputElement).files?.[0]; if (!archivo) return;
    try { $<HTMLImageElement>('e-foto-mini').src = await fotoCuadrada(archivo); $('e-foto-nota').textContent = 'Foto nueva lista. Se aplica al guardar.'; }
    catch { $('e-foto-nota').textContent = 'Esa imagen no se pudo abrir. Prueba con un JPG o PNG.'; }
  });
  $('e-cancelar').addEventListener('click', () => abrir(false));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nombre = campo('e-nombre').value.trim(), correo = campo('e-correo').value.trim().toLowerCase();
    if (!nombre) { $('e-estado').textContent = 'Escribe el nombre.'; return; }
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(correo)) { $('e-estado').textContent = 'Escribe un correo válido (nombre@quimiolab.com).'; return; }
    const cambios: Partial<Persona> = { nombre, correo, cargo: campo('e-cargo').value.trim(), cel: campo('e-cel').value.trim() };
    const archivo = campo('e-foto').files?.[0];
    $<HTMLButtonElement>('e-guardar').disabled = true; $('e-estado').textContent = 'Guardando…';
    try {
      if (archivo) cambios.foto = await fotoCuadrada(archivo);
      await guardar(cambios, nueva);
      $('e-estado').textContent = ''; abrir(false);
    } catch (err) {
      console.error(err);
      const msj = err instanceof Error && err.message.startsWith('¡') ? err.message.slice(1) : 'No se pudo guardar. Revisa tu conexión e inténtalo de nuevo.';
      $('e-estado').innerHTML = '<b style="color:var(--error)">' + esc(msj) + '</b>';
    } finally { $<HTMLButtonElement>('e-guardar').disabled = false; }
  });
}

/* ── equipo: elegir, agregar, archivar y restaurar (la pantalla solo abre para administradores) ── */
type OpsEquipo = {
  guardar: (id: string, cambios: Partial<Persona>) => Promise<void>;
  crear: (id: string, p: Omit<Persona, 'id'>) => Promise<void>;
  archivar: (id: string, si: boolean) => Promise<void>;
};
const idDe = (correo: string) => correo.split('@')[0].normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
  .replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'persona-' + Date.now();

function equipoUI(usuario: () => string, ops: OpsEquipo) {
  let equipo: Persona[] = [], irA = '';
  const sel = $<HTMLSelectElement>('kit-persona'), ver = $<HTMLInputElement>('kit-ver-archivadas');
  const bArchivar = $<HTMLButtonElement>('kit-archivar'), aviso = (t: string) => { $('kit-equipo-estado').textContent = t; };
  const esPropia = (p: Persona) => p.correo.toLowerCase() === usuario();
  const elegir = (p: Persona, redibujar = true) => {
    try { localStorage.setItem(LS_OTRA, p.id); } catch { /* nada */ }
    if (redibujar) mostrar(p);
    $('kit-editar').textContent = esPropia(p) ? 'Corregir mis datos' : 'Corregir sus datos';
    // no te archivas a ti misma (te quedarías sin ficha)
    bArchivar.hidden = esPropia(p);
    bArchivar.textContent = p.archivada ? 'Restaurar' : 'Archivar';
  };
  const pintar = () => {
    const archivadas = equipo.filter((p) => p.archivada);
    $('kit-n-archivadas').textContent = archivadas.length ? `(${archivadas.length})` : '';
    const visibles = equipo.filter((p) => ver.checked || !p.archivada);
    if (!visibles.length) { estado('<h2>El equipo aún no está cargado</h2><p>Agrega a la primera persona.</p>'); return; }
    let guardada = ''; try { guardada = localStorage.getItem(LS_OTRA) || ''; } catch { /* nada */ }
    const propia = visibles.find(esPropia);
    const elegida = visibles.find((x) => x.id === irA) || visibles.find((x) => x.id === (actual?.id || guardada)) || propia || visibles[0];
    if (elegida.id === irA) irA = '';
    $('kit-otra').hidden = false;
    sel.innerHTML = visibles.map((p) => `<option value="${esc(p.id)}">${esc(p.nombre)}${esPropia(p) ? ' (tú)' : ''}${p.archivada ? ' · archivada' : ''}</option>`).join('');
    sel.value = elegida.id;
    if (!actual || actual.id !== elegida.id || JSON.stringify(actual) !== JSON.stringify(elegida)) elegir(elegida);
    else elegir(actual, false);
  };
  sel.onchange = () => { const p = equipo.find((x) => x.id === sel.value); if (p) { aviso(''); elegir(p); } };
  ver.onchange = pintar;
  $('kit-nueva').addEventListener('click', () => { aviso(''); abrirFormulario(true, true); });
  bArchivar.addEventListener('click', async () => {
    const p = actual; if (!p) return;
    const si = !p.archivada;
    if (si && !confirm(`¿Archivar a ${p.nombre}?\n\nDeja de aparecer en el equipo. La firma que ya tiene pegada en su correo sigue funcionando. Puedes restaurarla en «Ver archivadas».`)) return;
    bArchivar.disabled = true;
    try {
      if (si && !ver.checked) irA = equipo.find((x) => esPropia(x) && !x.archivada)?.id || equipo.find((x) => !x.archivada && x.id !== p.id)?.id || '';
      else irA = p.id;
      await ops.archivar(p.id, si);
      aviso(si ? `${p.nombre} quedó archivada. Está en «Ver archivadas».` : `${p.nombre} volvió al equipo.`);
    } catch (e) { console.error(e); aviso('No se pudo cambiar. Revisa tu conexión e inténtalo de nuevo.'); }
    finally { bArchivar.disabled = false; }
  });
  const guardar = async (cambios: Partial<Persona>, esNueva: boolean) => {
    const otro = equipo.find((x) => x.correo.toLowerCase() === cambios.correo && x.id !== (esNueva ? '' : actual?.id));
    if (otro) throw new Error(`¡Ese correo ya es de ${otro.nombre}${otro.archivada ? ' (archivada: búscala en «Ver archivadas»)' : ''}.`);
    if (!esNueva) { if (actual) await ops.guardar(actual.id, cambios); return; }
    let id = idDe(cambios.correo!); while (equipo.some((x) => x.id === id)) id += '-2';
    irA = id;
    const orden = Math.max(0, ...equipo.map((x) => x.orden ?? 0)) + 1;
    await ops.crear(id, { nombre: cambios.nombre!, cargo: cambios.cargo || '', correo: cambios.correo!, cel: cambios.cel || '', ciudad: 'Bogotá', foto: cambios.foto ?? null, orden, archivada: false });
    aviso(`${cambios.nombre} quedó en el equipo. Su firma y su tarjeta ya están listas.`);
  };
  return { guardar, actualizar: (lista: Persona[]) => { equipo = lista; pintar(); } };
}

/* ── arranque ── */
/** Demostración sin Firebase (para grabar el video tutorial): el navegador automatizado inyecta window.__KIT_DEMO. */
function demo(inicial: Persona[], correo: string) {
  acciones();
  let equipo = inicial.map((p) => ({ ...p }));
  const ui = equipoUI(() => correo.toLowerCase(), {
    guardar: async (id, c) => { equipo = equipo.map((p) => (p.id === id ? { ...p, ...c } : p)); ui.actualizar(equipo); },
    crear: async (id, p) => { equipo = [...equipo, { id, ...p }]; ui.actualizar(equipo); },
    archivar: async (id, si) => { equipo = equipo.map((p) => (p.id === id ? { ...p, archivada: si } : p)); ui.actualizar(equipo); },
  });
  formulario(ui.guardar);
  const sesion = $('kit-sesion'); sesion.hidden = false;
  sesion.innerHTML = `<span>${esc(correo)}</span><button type="button">Salir</button>`;
  ui.actualizar(equipo);
}

async function iniciar() {
  const w = window as any;
  if (Array.isArray(w.__KIT_DEMO)) { demo(w.__KIT_DEMO, w.__KIT_DEMO_CORREO || ''); return; }
  if (!firebaseConfig.apiKey) { estado('<h2>Falta configurar Firebase</h2>'); return; }
  const app = initializeApp(firebaseConfig, 'admin');
  const auth = getAuth(app);
  aceptarBraindy(auth); // desde Braindy App entra con esa sesión, sin pedir el correo
  const db = getFirestore(app);
  const error = await completarEnlace(auth);
  let usuario = '';
  let dejar: (() => void) | null = null;
  acciones();
  const ui = equipoUI(() => usuario, {
    guardar: (id, c) => setDoc(doc(db, 'equipo', id), { ...c, by: usuario, at: serverTimestamp() }, { merge: true }),
    crear: (id, p) => setDoc(doc(db, 'equipo', id), { ...p, by: usuario, at: serverTimestamp() }),
    archivar: (id, si) => setDoc(doc(db, 'equipo', id), { archivada: si, by: usuario, at: serverTimestamp() }, { merge: true }),
  });
  formulario(ui.guardar);

  onAuthStateChanged(auth, (user: User | null) => {
    dejar?.(); dejar = null;
    const sesion = $('kit-sesion');
    if (!user) {
      sesion.hidden = true;
      pedirCorreo(auth, () => {
        const e = estado(`<h2>Entra con tu correo de Quimiolab</h2><p>Te llega un enlace para entrar, sin contraseña. Adentro están tu firma de correo y tu tarjeta virtual, listas para usar.</p>`);
        e.append(formularioIngreso(auth, { btn: 'kit-btn', primario: '', campo: 'kit-campo', nota: 'kit-ayuda' }, error));
      }, () => { estado('<p>Entrando con tu sesión de Braindy App…</p>'); });
      return;
    }
    usuario = (user.email || '').toLowerCase();
    sesion.hidden = false;
    sesion.innerHTML = `<span>${esc(usuario)}</span><button type="button">Salir</button>`;
    sesion.querySelector('button')!.addEventListener('click', () => signOut(auth).then(() => location.reload()));
    if (!esAdmin(usuario)) {
      estado(`<h2>Tu correo aún no tiene acceso</h2><p>Entraste como <b>${esc(usuario)}</b>. Pídele a Daniela o a Braindy que te habiliten.</p>`);
      return;
    }
    estado('<p>Cargando tu firma y tu tarjeta…</p>');
    cargarMotores().catch(() => {});
    dejar = onSnapshot(collection(db, 'equipo'), (snap) => {
      ui.actualizar(snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }) as Persona)
        .sort((a, b) => (a.orden ?? 999) - (b.orden ?? 999) || a.nombre.localeCompare(b.nombre)));
    }, (e) => { console.error(e); estado('<h2>No se pudo cargar el equipo</h2><p>Revisa tu conexión y recarga la página.</p>'); });
  });
}

iniciar();
