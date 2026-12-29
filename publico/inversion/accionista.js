// ─────────────────────────────────────────────────────────────────────────────
//  ACCIONISTA · la propuesta, igual en /inversionista y en el brochure: un solo tipo de accionista y un solo contrato
//  `datos` hace las cuentas (la usan la página y el servidor) y `propuesta` las escribe. Aquí no hay montos: salen de la corrida (KV).
//  Lo que dice de reglas sale del contrato (fideicomiso/contrato.js): si cambia una cláusula, se revisa aquí.
// ─────────────────────────────────────────────────────────────────────────────
import { MESES, corrida, porPeso, presupuesto, primerPago, tasa, alFinal, valorEdificio, venta } from './corrida.js';

export const PEORES = (p) => [['Como está planeado', {}], ['La obra usa todo el extra', { usa: p.colchon }], ['Rentados, 80\u00a0%', { ocupacion: Math.min(p.ocupacion, .8) }], ['Rentados, 70\u00a0%', { ocupacion: Math.min(p.ocupacion, .7) }], ['La renta queda 15\u00a0% abajo', { renta: p.renta * .85 }]];
export const comun = (p) => ({ fecha: p.fecha, renta: p.renta, deptos: p.deptos, ocupacion: p.ocupacion, obra: p.obra, garantia: p.garantia, parte: p.parte, despues: p.despues ?? p.parte, veces: p.salida?.veces ?? 6, colchon: p.colchon, alzas: p.alzas, valor: { precio: p.valor?.precio || 0, sube: p.valor?.sube || 0 } });
export function datos(p) {
  const r = corrida(p), s = porPeso(p, r), m = r.filas[p.arranque.length];
  return { ...comun(p), alMes: m.tuyo, desde: m.m, primera: primerPago(r), pone: r.pone, presupuesto: presupuesto(p), terreno: p.contable?.terreno || 0, pago: r.pago, abre: valorEdificio(p, 0), vale: valorEdificio(p, MESES), s,
    ventas: [5, 10, 15, 20].map((a) => { const v = venta(p, r, a * 12); return { anio: a, recibio: v.recibio / r.pone, precio: v.precio / r.pone, tasa: v.tasa, tasaSolo: v.tasaSolo }; }),
    peor: PEORES(p).map(([n, c]) => { const q = { ...p, ...c }, x = corrida(q); return [n, x.pago, tasa(q, x, alFinal(q, x))]; }) };
}
