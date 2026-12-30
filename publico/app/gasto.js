// ─────────────────────────────────────────────────────────────────────────────
//  GASTO · qué se mide y cómo se cobra lo que pasa de lo incluido. Lo usan la app, el tablero y el servidor: la cuenta es la misma en los tres.
//  El internet se enseña pero no se cobra: el contrato lo incluye.
// ─────────────────────────────────────────────────────────────────────────────
import { conIva } from './ciclos.js';
export const MIDE = { luz: 'kWh', agua: 'm³', baja: 'GB', sube: 'GB' }, COBRA = ['luz', 'agua'];
export const INCLUYE = { luz: 700, agua: null, precio_luz: null, precio_agua: null };            // lo que se anuncia hoy, mientras no se guarde otra cosa en el tablero
export const mueveMes = (m, n) => { const t = +m.slice(0, 4) * 12 + +m.slice(5) - 1 + n; return `${Math.floor(t / 12)}-${String(t % 12 + 1).padStart(2, '0')}`; };
export const diasDe = (m) => new Date(Date.UTC(+m.slice(0, 4), +m.slice(5), 0)).getUTCDate();
// La tarifa que vale en un mes: la última que empezó. `l` va de la más vieja a la más nueva
export const tarifa = (l, mes) => ({ ...INCLUYE, ...l.filter((t) => t.mes <= mes).at(-1) });
// Lo que se pasó y cuánto cuesta. `total` ya trae IVA; es null si todavía no hay precio
export const excede = (cantidad, t, cual) => { const tope = t[cual], mas = tope === null || cantidad === null ? 0 : Math.max(0, Math.round((cantidad - tope) * 10) / 10), p = t['precio_' + cual]; return { mas, total: !mas ? 0 : p === null ? null : conIva(mas * p) }; };
