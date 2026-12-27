// ─────────────────────────────────────────────────────────────────────────────
//  CORRIDA · la cuenta del inversionista, mes por mes desde que abre el edificio
//  Aquí solo están las fórmulas. Los montos viven en KV (ACCESO, llave «inversion»): el repo es público.
//
//    renta cobrada − gastos = utilidad  →  70 % inversionista · 30 % operador
//    IVA de la obra: la renta amueblada causa IVA, así que el que se pagó al construir se va recuperando
// ─────────────────────────────────────────────────────────────────────────────
export const MESES = 120;
const TOPE = 1800;                                            // 150 años: si ni así se paga, se dice
export const presupuesto = (p) => p.partidas.reduce((s, x) => s + x[1], 0);
export const inversion = (p) => presupuesto(p) * (1 + p.colchon);
export const nomina = (p) => p.sueldos.reduce((s, x) => s + x.n * x.sueldo, 0) * p.carga;

export function mes(p, m, ivaQueda = 0) {
  const a = Math.floor((m - 1) / 12), sube = (t) => (1 + t) ** a;
  const ocupacion = Math.min(p.arranque[m - 1] ?? p.ocupacion, p.ocupacion), renta = p.renta * sube(p.alzas.renta), cobrado = p.deptos * renta * ocupacion;
  const sueldos = nomina(p) * sube(p.alzas.sueldos), lista = p.gastos.map((g) => g.pct ? cobrado * g.pct : g.monto * sube(p.alzas.gastos));
  const gastos = sueldos + lista.reduce((s, x) => s + x, 0), utilidad = cobrado - gastos;
  const operador = Math.max(0, utilidad) * (1 - p.parte), tuyo = utilidad - operador;      // si un mes falta dinero, el operador no cobra
  const conIva = p.gastos.reduce((s, g, i) => s + (g.iva ? lista[i] : 0), 0) + operador;
  const iva = p.iva.usar ? Math.min(ivaQueda, Math.max(0, (cobrado - conIva) * p.iva.tasa)) : 0;
  return { m, ocupacion, renta, cobrado, sueldos, lista, gastos, utilidad, operador, tuyo, iva, recibe: tuyo + iva };
}
// Todos los meses que pida la tabla, y sigue hasta encontrar el mes en que se paga
export function corrida(p, meses = MESES) {
  const pone = inversion(p), filas = []; let junta = 0, queda = p.iva.obra, pago = null, m = 0;
  while (++m <= meses || (pago === null && m <= TOPE)) {
    const f = mes(p, m, queda); queda -= f.iva; junta += f.recibe; f.acumulado = junta; f.falta = Math.max(0, pone - junta);
    if (pago === null && junta >= pone) pago = m;
    filas.push(f);
  }
  return { pone, filas, pago };
}
// ¿Cuánto tendría que valer una sola cosa para que se pague en `meses`?
const busca = (sirve, a, b) => { if (!sirve(b)) return null; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; sirve(c) ? b = c : a = c; } return b; };
const junta = (p, meses) => { let s = 0, q = p.iva.obra; for (let m = 1; m <= meses; m++) { const f = mes(p, m, q); q -= f.iva; s += f.recibe; } return s; };
export const rentaPara = (p, meses) => busca((r) => junta({ ...p, renta: r }, meses) >= inversion(p), 0, 2e6);
// Si la obra cuesta menos, también baja en proporción el IVA que se recupera
export const inversionPara = (p, meses) => { const k = p.iva.obra / inversion(p); return busca((x) => junta({ ...p, iva: { ...p.iva, obra: x * k } }, meses) < x, 0, 1e10); };
