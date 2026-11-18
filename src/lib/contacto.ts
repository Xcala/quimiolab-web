/** Datos de contacto comerciales compartidos (botón flotante, CTA de artículos). El número vive en src/data/sitio.json. */
import sitio from '../data/sitio.json';
export const WHATSAPP = sitio.whatsapp;
export const waLink = (texto = 'Hola Quimiolab, quisiera información sobre ') => `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(texto)}`;
