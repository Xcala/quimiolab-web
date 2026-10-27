// Contenido del QR de la firma de correo: una vCard corta (quien la escanea guarda el contacto).
// La comparten src/admin/kit.ts (arma la firma) y scripts/fotos_firma.mjs (hornea el PNG en public/firma/qr/):
// el nombre del archivo lleva la huella de este texto, así que ambos deben producir exactamente lo mismo.
export const PBX_VCARD = '+576018054082';

/** @param {{ nombre: string, cargo?: string, correo?: string, cel?: string }} p */
export function vcardFirma(p) {
  const partes = String(p.nombre || '').trim().split(/\s+/);
  const dig = String(p.cel || '').replace(/\D/g, '');
  const cel = dig ? '+' + (dig.length === 10 ? '57' + dig : dig) : '';
  return ['BEGIN:VCARD', 'VERSION:3.0',
    'N:' + partes.slice(1).join(' ') + ';' + (partes[0] || '') + ';;;',
    'FN:' + (p.nombre || ''), 'ORG:Quimiolab', 'TITLE:' + (p.cargo || ''),
    cel ? 'TEL;TYPE=CELL:' + cel : '', 'TEL;TYPE=WORK:' + PBX_VCARD,
    p.correo ? 'EMAIL:' + p.correo : '', 'URL:https://www.quimiolab.com', 'END:VCARD'].filter(Boolean).join('\r\n');
}

/** Lado del QR en la firma (px) y escala del PNG (más nítido en pantallas densas). */
export const QR_LADO = 84;
export const QR_ESCALA = 3;
