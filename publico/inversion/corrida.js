// ─────────────────────────────────────────────────────────────────────────────
//  CORRIDA · la cuenta del edificio, mes por mes desde que abre, a 20 años
//  Aquí solo están las fórmulas. Los montos viven en KV (ACCESO, llave «inversion»): el repo es público.
//
//    renta cobrada − gastos − fondo de reposición = utilidad
//    utilidad → «parte» para quienes aportaron hasta que recuperan lo que pusieron; después, «despues». El resto es del operador
//    Quienes aportaron son el dinero y el terreno, cada uno según lo que puso
//    IVA de la obra: la renta amueblada causa IVA, así que el que se pagó al construir se va recuperando
// ─────────────────────────────────────────────────────────────────────────────
export const MESES = 240;
const TOPE = 1800;                                            // 150 años: si ni así se paga, se dice
export const presupuesto = (p) => p.partidas.reduce((s, x) => s + x[1], 0);
export const inversion = (p) => presupuesto(p) * (1 + p.colchon);
export const nomina = (p) => p.sueldos.reduce((s, x) => s + x.n * x.sueldo, 0) * p.carga;

// `recuperado`: si ya se devolvió todo lo aportado, cambia el reparto
export function mes(p, m, ivaQueda = 0, recuperado = false) {
  const a = Math.floor((m - 1) / 12), sube = (t) => (1 + t) ** a, parte = recuperado ? p.despues ?? p.parte : p.parte;
  const ocupacion = Math.min(p.arranque[m - 1] ?? p.ocupacion, p.ocupacion), renta = p.renta * sube(p.alzas.renta), cobrado = p.deptos * renta * ocupacion;
  const sueldos = nomina(p) * sube(p.alzas.sueldos), lista = p.gastos.map((g) => g.pct ? cobrado * g.pct : g.monto * sube(p.alzas.gastos));
  const gastos = sueldos + lista.reduce((s, x) => s + x, 0), utilidad = cobrado - gastos;
  const operador = Math.max(0, utilidad) * (1 - parte), tuyo = utilidad - operador;        // si un mes falta dinero, el operador no cobra
  const conIva = p.gastos.reduce((s, g, i) => s + (g.iva ? lista[i] : 0), 0) + operador;
  const iva = p.iva.usar ? Math.min(ivaQueda, Math.max(0, (cobrado - conIva) * p.iva.tasa)) : 0;
  return { m, ocupacion, renta, cobrado, sueldos, lista, gastos, utilidad, parte, operador, tuyo, iva, recibe: tuyo + iva };
}
// Todos los meses que pida la tabla, y sigue hasta encontrar el mes en que se paga
export function corrida(p, meses = MESES) {
  const pone = inversion(p), filas = []; let junta = 0, queda = p.iva.obra, pago = null, m = 0;
  while (++m <= meses || (pago === null && m <= TOPE)) {
    const f = mes(p, m, queda, pago !== null); queda -= f.iva; junta += f.recibe; f.acumulado = junta; f.falta = Math.max(0, pone - junta);
    if (pago === null && junta >= pone) pago = m;
    filas.push(f);
  }
  return { pone, filas, pago };
}

// ── Salida ──────────────────────────────────────────────────────────────────
// Quien quiere salir cobra «veces» lo que repartió el edificio en los últimos 12 meses, por su porcentaje
export const reparto12 = (r, m, de = 'tuyo') => r.filas.slice(Math.max(0, m - 12), m).reduce((s, x) => s + Math.max(0, x[de]), 0);
export const salida = (p, r, m, de = 'tuyo') => (p.salida?.veces ?? 6) * reparto12(r, m, de);
// Primer mes en que lo recibido más el precio de salida iguala lo que se puso
export const saleParejo = (p, r) => r.filas.find((f) => f.m >= 12 && f.acumulado + salida(p, r, f.m) >= r.pone)?.m ?? null;

// Lo que vale el edificio a los `meses`, a precio de venta de la zona, ya pagada la salida del operador
export const alFinal = (p, r, meses = MESES) => (p.valor?.m2 ? Math.max(0, p.valor.m2 * p.valor.precio * (1 + p.valor.sube) ** ((p.obra + meses) / 12) - salida(p, r, meses, 'operador')) : 0);

// ── Rendimiento ─────────────────────────────────────────────────────────────
// Tasa anual que iguala lo que se pone (parejo durante la obra) con lo que se recibe y lo que vale al final
export function tasa(p, r, final = 0, meses = MESES) {
  const obra = Math.max(1, p.obra), vp = (t) => { const q = (1 + t) ** (1 / 12); let s = 0; for (let i = 1; i <= obra; i++) s -= r.pone / obra / q ** i; for (let i = 0; i < meses; i++) s += r.filas[i].recibe / q ** (obra + i + 1); return s + final / q ** (obra + meses); };
  let a = -0.5, b = 1; if (vp(a) < 0) return null; for (let i = 0; i < 80; i++) { const c = (a + b) / 2; vp(c) > 0 ? a = c : b = c; } return (a + b) / 2;
}

// ¿Cuánto tendría que valer una sola cosa para que se pague en `meses`?
const busca = (sirve, a, b) => { if (!sirve(b)) return null; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; sirve(c) ? b = c : a = c; } return b; };
const junta = (p, meses) => { let s = 0, q = p.iva.obra; for (let m = 1; m <= meses; m++) { const f = mes(p, m, q); q -= f.iva; s += f.recibe; } return s; };
export const rentaPara = (p, meses) => busca((r) => junta({ ...p, renta: r }, meses) >= inversion(p), 0, 2e6);
// Si la obra cuesta menos, también baja en proporción el IVA que se recupera
export const inversionPara = (p, meses) => { const k = p.iva.obra / inversion(p); return busca((x) => junta({ ...p, iva: { ...p.iva, obra: x * k } }, meses) < x, 0, 1e10); };
