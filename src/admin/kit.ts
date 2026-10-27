/**
 * /admin/mi-kit/ — «Mi firma y mi tarjeta». Una pantalla, cero decisiones de diseño: la persona entra con su correo,
 * se reconoce por su ficha en Firestore «equipo» y obtiene su tarjeta (imagen + contacto) y su firma (copiar y pegar).
 * El dibujo lo hacen las herramientas generadas (/admin/tarjeta/ y /admin/firmas/) cargadas en iframes invisibles
 * con ?embed, a las que se les pasa la persona con el diseño de marca fijo.
 */
import { initializeApp } from 'firebase/app';
import { getAuth, onAuthStateChanged, signOut, type User } from 'firebase/auth';
import { getFirestore, collection, onSnapshot, doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { firebaseConfig, ADMINS } from '../editor/config';
import { completarEnlace, formularioIngreso } from '../editor/ingreso';

type Persona = { id: string; nombre: string; cargo: string; correo: string; cel: string; ciudad: string; foto: string | null; orden?: number };

// Diseño de marca fijo (los valores por defecto de las herramientas)
const AJUSTES_TARJETA = { color: '#001A4D', invertido: false, fuente: 1, foto: 100, logo: 100, qr: 100, qrTipo: 'vcard', caso: 'tal-cual',
  logoPropio: null, visual: 'marca', patron: 'red-molecular', acento: '#0097D6', qlupa: true, endoso: true };
const EMPRESA_FIRMA = { empresa: 'Quimiolab', pbx: 'PBX: +57 (601) 805 4082', ext: '', direccion: 'Calle 77 # 28B-13, Santa Sofía · Bogotá D.C., Colombia',
  web: 'quimiolab.com', webUrl: 'https://www.quimiolab.com', extra1: '', extra2: '', lema: 'Transformando la Experiencia, todos los días.',
  aviso: 'Este mensaje y sus archivos adjuntos son confidenciales y de uso exclusivo de su destinatario.', qr: 'https://www.quimiolab.com', caso: 'tal-cual' };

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
let motores: Promise<{ t: any; f: any }> | null = null;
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
  motores = Promise.all([abrir('/admin/tarjeta/?embed', 'GA_APP'), abrir('/admin/firmas/?embed', 'GAF_APP')]).then(([t, f]) => ({ t, f }));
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
async function htmlFirma(f: any, p: Persona) {
  const F = f.GAF_APP, R = f.GAF_RECURSOS;
  const diseno = p.foto ? 'foto' : 'logo';
  F.disenos[diseno] = f.GAF.porDefecto(diseno);
  Object.assign(F.datos, EMPRESA_FIRMA, { nombre: p.nombre, cargo: p.cargo, cel: p.cel ? 'Cel. ' + p.cel : '', correo: p.correo });
  F.recursos.foto = p.foto || R.foto;
  if (F.actual !== diseno) (f.document.querySelector(`[data-estructura="${diseno}"]`) as HTMLElement | null)?.click();
  F.refrescarTodo?.(); F.pintar();
  await espera(350); // la banda de marca se dibuja aparte
  F.pintar();
  return (f.document.getElementById('vista') as HTMLElement).innerHTML;
}

/* ── pintar la persona elegida ── */
let actual: Persona | null = null;
let turno = 0;

function escalarFirma() {
  const marco = $('kit-firma-marco'), escala = $('kit-firma-escala'), firma = $('kit-firma');
  const ancho = marco.clientWidth - 32;
  const s = Math.min(1, ancho / 520);
  escala.style.transform = s < 1 ? `scale(${s})` : '';
  escala.style.height = s < 1 ? firma.offsetHeight * s + 'px' : '';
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
    const { t, f } = await cargarMotores();
    const cv = await lienzoTarjeta(t, p, 1.5);
    if (mio !== turno) return;
    $<HTMLImageElement>('kit-tarjeta').src = cv.toDataURL('image/jpeg', 0.9);
    const html = await htmlFirma(f, p);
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

function formulario(guardar: (cambios: Partial<Persona>) => Promise<void>) {
  const form = $<HTMLFormElement>('kit-form'), boton = $('kit-editar');
  const abrir = (si: boolean) => {
    form.hidden = !si; boton.setAttribute('aria-expanded', String(si));
    if (si && actual) {
      $<HTMLInputElement>('e-nombre').value = actual.nombre; $<HTMLInputElement>('e-cargo').value = actual.cargo;
      $<HTMLInputElement>('e-cel').value = actual.cel; $<HTMLInputElement>('e-foto').value = ''; $('e-estado').textContent = '';
      $<HTMLImageElement>('e-foto-mini').src = actual.foto || '/favicon.svg';
      $('e-foto-nota').textContent = 'De frente, con la camisa de Quimiolab.';
      $<HTMLInputElement>('e-nombre').focus();
    }
  };
  boton.addEventListener('click', () => abrir(form.hidden));
  // vista previa de la foto elegida, antes de guardar
  $<HTMLInputElement>('e-foto').addEventListener('change', async (e) => {
    const archivo = (e.target as HTMLInputElement).files?.[0]; if (!archivo) return;
    try { $<HTMLImageElement>('e-foto-mini').src = await fotoCuadrada(archivo); $('e-foto-nota').textContent = 'Foto nueva lista. Se aplica al guardar.'; }
    catch { $('e-foto-nota').textContent = 'Esa imagen no se pudo abrir. Prueba con un JPG o PNG.'; }
  });
  $('e-cancelar').addEventListener('click', () => abrir(false));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const nombre = $<HTMLInputElement>('e-nombre').value.trim();
    if (!nombre) { $('e-estado').textContent = 'Escribe tu nombre.'; return; }
    const cambios: Partial<Persona> = { nombre, cargo: $<HTMLInputElement>('e-cargo').value.trim(), cel: $<HTMLInputElement>('e-cel').value.trim() };
    const archivo = $<HTMLInputElement>('e-foto').files?.[0];
    $<HTMLButtonElement>('e-guardar').disabled = true; $('e-estado').textContent = 'Guardando…';
    try {
      if (archivo) cambios.foto = await fotoCuadrada(archivo);
      await guardar(cambios);
      $('e-estado').textContent = ''; abrir(false);
    } catch (err) {
      console.error(err);
      $('e-estado').innerHTML = '<b style="color:var(--error)">No se pudo guardar.</b> Revisa tu conexión e inténtalo de nuevo.';
    } finally { $<HTMLButtonElement>('e-guardar').disabled = false; }
  });
}

/* ── arranque ── */
async function iniciar() {
  if (!firebaseConfig.apiKey) { estado('<h2>Falta configurar Firebase</h2>'); return; }
  const app = initializeApp(firebaseConfig, 'admin');
  const auth = getAuth(app);
  const db = getFirestore(app);
  const error = await completarEnlace(auth);
  let usuario = '';
  let dejar: (() => void) | null = null;
  acciones();
  formulario(async (cambios) => {
    if (!actual) return;
    await setDoc(doc(db, 'equipo', actual.id), { ...cambios, by: usuario, at: serverTimestamp() }, { merge: true });
  });

  onAuthStateChanged(auth, (user: User | null) => {
    dejar?.(); dejar = null;
    const sesion = $('kit-sesion');
    if (!user) {
      sesion.hidden = true;
      const e = estado(`<h2>Entra con tu correo de Quimiolab</h2><p>Te llega un enlace para entrar, sin contraseña. Adentro están tu firma de correo y tu tarjeta virtual, listas para usar.</p>`);
      e.append(formularioIngreso(auth, { btn: 'kit-btn', primario: '', campo: 'kit-campo', nota: 'kit-ayuda' }, error));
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
    const sel = $<HTMLSelectElement>('kit-persona');
    let equipo: Persona[] = [];
    sel.onchange = () => {
      try { localStorage.setItem(LS_OTRA, sel.value); } catch { /* nada */ }
      const p = equipo.find((x) => x.id === sel.value); if (p) mostrar(p);
    };
    dejar = onSnapshot(collection(db, 'equipo'), (snap) => {
      equipo = snap.docs.map((d) => ({ id: d.id, ...(d.data() as any) }) as Persona)
        .sort((a, b) => (a.orden ?? 999) - (b.orden ?? 999) || a.nombre.localeCompare(b.nombre));
      if (!equipo.length) { estado('<h2>El equipo aún no está cargado</h2><p>Pídele a Daniela o a Braindy que lo agregue.</p>'); return; }
      // la persona: la del correo con que entró; los administradores pueden ver a cualquiera
      let guardada = ''; try { guardada = localStorage.getItem(LS_OTRA) || ''; } catch { /* nada */ }
      const propia = equipo.find((x) => x.correo.toLowerCase() === usuario);
      const elegida = equipo.find((x) => x.id === (actual?.id || guardada)) || propia || equipo[0];
      $('kit-otra').hidden = false;
      sel.innerHTML = equipo.map((p) => `<option value="${esc(p.id)}">${esc(p.nombre)}${p.id === propia?.id ? ' (tú)' : ''}</option>`).join('');
      sel.value = elegida.id;
      const antes = actual && JSON.stringify(actual);
      if (!actual || actual.id !== elegida.id || antes !== JSON.stringify(elegida)) mostrar(elegida);
    }, (e) => { console.error(e); estado('<h2>No se pudo cargar el equipo</h2><p>Revisa tu conexión y recarga la página.</p>'); });
  });
}

iniciar();
