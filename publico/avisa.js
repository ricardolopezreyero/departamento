// ─────────────────────────────────────────────────────────────────────────────
//  AVISA · los avisos en este equipo. Lo usan la app de quien vive aquí y el tablero del personal: es el mismo permiso y el mismo recibidor (/app/sw.js).
// ─────────────────────────────────────────────────────────────────────────────
export const APPLE = /iPhone|iPad|Macintosh/.test(navigator.userAgent), IPHONE = /iPhone|iPad/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1);
const bytes = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export const puede = () => 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window, negado = () => puede() && Notification.permission === 'denied';
export const suscrito = async () => (puede() ? (await navigator.serviceWorker.getRegistration('/app/'))?.pushManager.getSubscription() : null);
const activo = async (r) => { if (r.active) return r; const w = r.installing || r.waiting; await new Promise((si) => { w.onstatechange = () => w.state === 'activated' && si(); }); return r; };
// Pide permiso y se suscribe. Devuelve null si la persona dijo que no
export async function suscribe(llave) {
  if (await Notification.requestPermission() !== 'granted') return null;
  const r = await activo(await navigator.serviceWorker.register('/app/sw.js')); return r.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(await llave()) }).catch(() => { throw new Error('Este navegador no pudo activar los avisos.'); });
}
export const SIN = () => (negado() ? 'Los avisos están apagados en este equipo. Préndelos en los ajustes de tu navegador.' : IPHONE ? 'Para que tu iPhone te avise, toca Compartir y luego «Agregar a inicio». Abre la app desde ahí.' : 'Este navegador no recibe avisos.');
// Al tocar un aviso con la página ya abierta, se abre su parte
export function alTocar(casa) {
  if (!('serviceWorker' in navigator)) return;
  navigator.serviceWorker.addEventListener('message', (e) => { const [p, h] = String(e.data?.ruta || '').split('#'); if (p !== casa || !h) return; if (location.hash === '#' + h) dispatchEvent(new HashChangeEvent('hashchange')); else location.hash = h; }); navigator.serviceWorker.startMessages?.();
}
