// ─────────────────────────────────────────────────────────────────────────────
//  CORRIDA · la cuenta del edificio, mes por mes desde que abre, a 20 años
//  Aquí solo están las fórmulas. Los montos viven en KV (ACCESO, llave «inversion»): el repo es público.
//
//    renta cobrada − gastos − fondo de reposición = utilidad
//    utilidad → «parte» para quienes aportaron hasta que recuperan lo que pusieron; después, «despues». El resto es del operador
//    Quienes aportaron son el dinero y el terreno, cada uno según lo que puso
//    IVA de la obra: la renta amueblada causa IVA, así que el que se pagó al construir se recupera. Con «regresa» se pide en devolución
//    cada mes desde la obra (LIVA 5, fracción VI, inciso b) y baja lo que hay que juntar; sin él, se acredita contra la renta
//    Todos los que aportan son iguales: un solo tipo de accionista, una sola regla. El edificio es suyo; el operador solo participa de la utilidad
// ─────────────────────────────────────────────────────────────────────────────
export const MESES = 240;
const TOPE = 1800;                                            // 150 años: si ni así se paga, se dice
export const presupuesto = (p) => p.partidas.reduce((s, x) => s + x[1], 0);
export const inversion = (p) => presupuesto(p) * (1 + p.colchon);              // lo máximo que se comprometen a poner
// Lo que se pide cada mes de obra. `usa`: qué tanto del colchón se gasta en esta cuenta
export const llamadas = (p) => { const n = Math.max(1, p.obra), c = presupuesto(p) * (1 + (p.usa ?? p.colchon)) / n, v = p.iva.usar && p.iva.regresa ? p.iva.obra / n : 0; return Array.from({ length: n }, (_, i) => c - (i >= p.iva.regresa ? v : 0)); };
export const pone = (p) => llamadas(p).reduce((s, x) => s + x, 0);
export const nomina = (p) => p.sueldos.reduce((s, x) => s + x.n * x.sueldo, 0) * p.carga;

// `recuperado`: si ya se devolvió todo lo aportado, cambia el reparto
export function mes(p, m, ivaQueda = 0, recuperado = false) {
  const a = Math.floor((m - 1) / 12), sube = (t) => (1 + t) ** a, parte = recuperado ? p.despues ?? p.parte : p.parte;
  const ocupacion = Math.min(p.arranque[m - 1] ?? p.ocupacion, p.ocupacion), renta = p.renta * sube(p.alzas.renta), cobrado = p.deptos * renta * ocupacion;
  const sueldos = nomina(p) * sube(p.alzas.sueldos), lista = p.gastos.map((g) => g.pct ? cobrado * g.pct : g.monto * sube(p.alzas.gastos));
  const gastos = sueldos + lista.reduce((s, x) => s + x, 0), utilidad = cobrado - gastos;
  const operador = Math.max(0, utilidad) * (1 - parte), tuyo = utilidad - operador;        // si un mes falta dinero, el operador no cobra
  const conIva = p.gastos.reduce((s, g, i) => s + (g.iva ? lista[i] : 0), 0) + operador;
  const iva = !p.iva.usar ? 0 : p.iva.regresa ? (m <= Math.min(p.iva.regresa, p.obra) ? p.iva.obra / Math.max(1, p.obra) : 0) : Math.min(ivaQueda, Math.max(0, (cobrado - conIva) * p.iva.tasa));
  return { m, ocupacion, renta, cobrado, sueldos, lista, gastos, utilidad, parte, operador, tuyo, iva, recibe: tuyo + iva };
}
// Todos los meses que pida la tabla, y sigue hasta encontrar el mes en que se paga
export function corrida(p, meses = MESES) {
  const total = pone(p), filas = []; let junta = 0, queda = p.iva.obra, pago = null, m = 0;
  while (++m <= meses || (pago === null && m <= TOPE)) {
    const f = mes(p, m, queda, pago !== null); queda -= f.iva; junta += f.recibe; f.acumulado = junta; f.falta = Math.max(0, total - junta);
    if (pago === null && junta >= total) pago = m;
    filas.push(f);
  }
  return { pone: total, filas, pago };
}

// ── Salida ──────────────────────────────────────────────────────────────────
// Quien quiere salir cobra «veces» lo que repartió el edificio en los últimos 12 meses, por su porcentaje
export const reparto12 = (r, m, de = 'tuyo') => r.filas.slice(Math.max(0, m - 12), m).reduce((s, x) => s + Math.max(0, x[de]), 0);
export const salida = (p, r, m, de = 'tuyo') => (p.salida?.veces ?? 6) * reparto12(r, m, de);

// Lo que vale el edificio al mes `m` de abierto, a precio de venta de la zona
export const valorEdificio = (p, m) => (p.valor?.m2 ? p.valor.m2 * p.valor.precio * (1 + p.valor.sube) ** ((p.obra + m) / 12) : 0);
// Lo que queda para quienes aportan si el edificio completo se vende: antes se paga la salida del operador
export const alFinal = (p, r, meses = MESES) => (p.valor?.m2 ? Math.max(0, valorEdificio(p, meses) - salida(p, r, meses, 'operador')) : 0);
// Primer mes en que la renta recibida más lo que vale el edificio pasa de lo que pusieron
export const conEdificio = (p, r) => (p.valor?.m2 ? r.filas.find((f) => f.m <= MESES && f.acumulado + valorEdificio(p, f.m) >= r.pone)?.m ?? null : null);
// Primer mes en que la renta alcanza para repartir
export const primerPago = (r) => r.filas.find((f) => f.tuyo > 0)?.m ?? null;

// ── Rendimiento ─────────────────────────────────────────────────────────────
// Tasa anual de una lista de flujos mensuales: lo que se pone va en negativo. `final` se cobra junto con el último mes
export function rinde(l, final = 0) {
  const f = [...l]; f[f.length - 1] += final;
  const vp = (t) => { const q = (1 + t) ** (1 / 12); let s = 0, k = 1; for (const x of f) { s += x / k; k *= q; } return s; };
  let a = -0.5, b = 1; if (vp(a) < 0) return null; for (let i = 0; i < 80; i++) { const c = (a + b) / 2; vp(c) > 0 ? a = c : b = c; } return (a + b) / 2;
}
export const tasa = (p, r, final = 0, meses = MESES) => rinde([...llamadas(p).map((x) => -x), ...r.filas.slice(0, meses).map((x) => x.recibe)], final);

// ── Vender una parte ────────────────────────────────────────────────────────
// Quien vende en el mes `m` pide un solo precio: tantas veces lo que se repartió en el año más lo que vale el edificio ese día, por su porcentaje.
// Es lo que se pide, no lo que alguien está obligado a pagar: la renta sale del mismo edificio. Por eso también se calcula solo con el edificio.
export function venta(p, r, m) {
  const l = r.filas.slice(0, MESES).map((x) => x.recibe), suma = (a, b) => l.slice(a, b).reduce((s, x) => s + x, 0), flujo = salida(p, r, m), edificio = valorEdificio(p, m), precio = flujo + edificio;
  const f = [...llamadas(p).map((x) => -x), ...l.slice(0, m)], recibio = suma(0, m);
  return { puso: r.pone, recibio, flujo, edificio, precio, total: recibio + precio, tasa: rinde(f, precio), tasaSolo: rinde(f, edificio) };
}

// ¿Cuánto tendría que valer una sola cosa para que se pague en `meses`?
const busca = (sirve, a, b) => { if (!sirve(b)) return null; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; sirve(c) ? b = c : a = c; } return b; };
const junta = (p, meses) => { let s = 0, q = p.iva.obra; for (let m = 1; m <= meses; m++) { const f = mes(p, m, q); q -= f.iva; s += f.recibe; } return s; };
export const rentaPara = (p, meses) => busca((r) => junta({ ...p, renta: r }, meses) >= pone(p), 0, 2e6);
// Si la obra cuesta menos, también baja en proporción el IVA que se recupera
export const inversionPara = (p, meses) => { const con = (k) => ({ ...p, partidas: p.partidas.map(([n, v]) => [n, v * k]), iva: { ...p.iva, obra: p.iva.obra * k } }), k = busca((x) => { const q = con(x); return junta(q, meses) < pone(q); }, 0, 50); return k === null ? null : pone(con(k)); };

// ── Cada accionista ─────────────────────────────────────────────────────────
// Lo mismo, por cada peso que alguien pone: así sirve para cualquier monto. `vale` es lo que le tocaría si el edificio completo
// se vendiera ese día, ya pagada la salida del operador
export function porPeso(p, r = corrida(p)) {
  const l = r.filas.slice(0, MESES).map((x) => x.recibe), w = r.pone, suma = (a, b) => l.slice(a, b).reduce((s, x) => s + x, 0), al = (a, b) => suma(a * 12 - 12, b * 12) / ((b - a + 1) * 12) / w, final = alFinal(p, r);
  // Si se recupera dentro de los 20 años, el último tramo se parte en dos: antes y después de que cambia el reparto
  const parte = r.pago > 132 && r.pago <= MESES - 12, tramos = [{ n: 'Años 1 a 5', v: al(1, 5) }, { n: 'Años 6 a 10', v: al(6, 10) }, ...(parte ? [{ n: 'Del año 11 a que recuperas', v: suma(120, r.pago) / (r.pago - 120) / w }, { n: 'Ya que recuperaste', v: suma(r.pago, MESES) / (MESES - r.pago) / w }] : [{ n: `Años 11 a ${MESES / 12}`, v: al(11, MESES / 12) }])];
  return { puso: w, tasa: tasa(p, r, final), recupera: r.pago, junto: suma(0, MESES) / w, final: final / w, tramos,
    anual: Array.from({ length: MESES / 12 + 1 }, (_, a) => ({ cobro: suma(0, a * 12) / w, vale: alFinal(p, r, a * 12) / w })) };
}
// El dueño del terreno lo aporta el primer día, a su valor, y no pone dinero. Entra igual que los demás.
// Si vale distinto de lo que ya está en el presupuesto (`base`), cambia lo que hay que juntar
export const conTerreno = (p, base, vale) => { const i = p.partidas.findIndex((x) => /terreno/i.test(x[0])); return i < 0 || !base || p.partidas[i][1] < base ? p : { ...p, partidas: p.partidas.map((x, k) => (k === i ? [x[0], x[1] - base + vale] : x)) }; };
export function terreno(p, vale, r = corrida(p)) {
  const q = porPeso(p, r), v = q.anual.findIndex((a) => a.cobro + a.vale >= 1);
  return { ...q, vale, parte: vale / q.puso, supera: v < 0 ? null : v, tasa: rinde([-vale, ...Array(Math.max(0, p.obra - 1)).fill(0), ...r.filas.slice(0, MESES).map((x) => x.recibe * vale / q.puso)], q.final * vale) };
}
