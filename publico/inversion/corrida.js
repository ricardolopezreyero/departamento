// ─────────────────────────────────────────────────────────────────────────────
//  CORRIDA · la cuenta del edificio, mes por mes desde que abre, a 20 años
//  Aquí solo están las fórmulas. Los montos viven en KV (ACCESO, llave «inversion»): el repo es público.
//
//    renta cobrada − gastos − fondo de reposición = utilidad
//    utilidad → «parte» para quienes aportaron hasta que recuperan lo que pusieron; después, «despues». El resto es del operador
//    Quienes aportaron son el dinero y el terreno, cada uno según lo que puso
//    IVA de la obra: la renta amueblada causa IVA, así que el que se pagó al construir se recupera. Con «regresa» se pide en devolución
//    cada mes desde la obra (LIVA 5, fracción VI, inciso b) y baja lo que hay que juntar; sin él, se acredita contra la renta
//    Series: la preferente cobra primero hasta su tasa y sale; la patrimonial se queda con el edificio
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
// Primer mes en que lo recibido más el precio de salida iguala lo que se puso
export const saleParejo = (p, r) => r.filas.find((f) => f.m >= 12 && f.acumulado + salida(p, r, f.m) >= r.pone)?.m ?? null;

// Lo que vale el edificio al mes `m` de abierto, a precio de venta de la zona
export const valorEdificio = (p, m) => (p.valor?.m2 ? p.valor.m2 * p.valor.precio * (1 + p.valor.sube) ** ((p.obra + m) / 12) : 0);
// Lo que queda para quienes aportan si el edificio completo se vende: antes se paga la salida del operador
export const alFinal = (p, r, meses = MESES) => (p.valor?.m2 ? Math.max(0, valorEdificio(p, meses) - salida(p, r, meses, 'operador')) : 0);
// Primer mes en que la renta recibida más lo que vale el edificio pasa de lo que pusieron
export const conEdificio = (p, r) => (p.valor?.m2 ? r.filas.find((f) => f.m <= MESES && f.acumulado + valorEdificio(p, f.m) >= r.pone)?.m ?? null : null);
// Las dos ganancias, como promedio simple al año sobre lo que pusieron, del año `a` al `b`. No es la tasa: esa la da `tasa`, que sí cuenta lo que costó hacer el edificio
export const dosFormas = (p, r, a, b) => { const n = b - a + 1, renta = r.filas.slice(a * 12 - 12, b * 12).reduce((s, x) => s + x.recibe, 0) / n / r.pone, edificio = (valorEdificio(p, b * 12) - valorEdificio(p, a * 12 - 12)) / n / r.pone; return { renta, edificio, suma: renta + edificio }; };

// ── Rendimiento ─────────────────────────────────────────────────────────────
// Tasa anual de una lista de flujos mensuales: lo que se pone va en negativo. `final` se cobra junto con el último mes
export function rinde(l, final = 0) {
  const f = [...l]; f[f.length - 1] += final;
  const vp = (t) => { const q = (1 + t) ** (1 / 12); let s = 0, k = 1; for (const x of f) { s += x / k; k *= q; } return s; };
  let a = -0.5, b = 1; if (vp(a) < 0) return null; for (let i = 0; i < 80; i++) { const c = (a + b) / 2; vp(c) > 0 ? a = c : b = c; } return (a + b) / 2;
}
export const tasa = (p, r, final = 0, meses = MESES) => rinde([...llamadas(p).map((x) => -x), ...r.filas.slice(0, meses).map((x) => x.recibe)], final);

// ── Dos series ──────────────────────────────────────────────────────────────
// Preferente: pone `parte` del dinero, toma `toma` del reparto de cada mes y su saldo gana `tasa` al año. Cuando el saldo llega a cero, sale.
// En el mes `mes` se pide un crédito para pagarle lo que falte, sin pasar de lo que la renta puede cubrir. El crédito lo paga la patrimonial.
// Patrimonial: recibe lo demás cada mes, y el edificio.
export function dosSeries(p, r = corrida(p)) {
  const s = p.series; if (!s?.parte) return null;
  const k = (1 + s.tasa) ** (1 / 12), i = s.banco.tasa / 12, n = s.banco.meses, valor = alFinal(p, r), S = [s.parte, 1 - s.parte].map(() => ({ puso: 0, junto: 0, meses: [], flujo: [], recupera: null, final: 0 }));
  let saldo = 0, deuda = 0, cuota = 0, credito = 0, sale = null; const debe = [], leDeben = [];
  for (const c of llamadas(p)) { saldo = saldo * k + c * s.parte; [s.parte, 1 - s.parte].forEach((w, x) => { S[x].puso += c * w; S[x].flujo.push(-c * w); }); }
  for (let m = 1; m <= MESES; m++) {
    let hay = r.filas[m - 1].recibe; saldo *= k;
    if (deuda > 0) { const paga = Math.min(cuota, deuda * (1 + i)); deuda = deuda * (1 + i) - paga; hay -= paga; }
    let a = Math.min(Math.max(0, hay) * s.toma, saldo); const b = hay - a; saldo -= a;
    if (m === s.mes && saldo > 1) {
      const cabe = Math.max(0, reparto12(r, m) / 12 / s.banco.cubre), f = i ? (1 - (1 + i) ** -n) / i : n;
      deuda = credito = Math.min(saldo, cabe * f); cuota = credito / f; a += credito; saldo -= credito;
    }
    if (sale === null && saldo < 1) sale = m; debe.push(saldo + deuda); leDeben.push(saldo);
    [a, b].forEach((x, y) => { const q = S[y]; q.junto += x; q.meses.push(x); q.flujo.push(x); if (q.recupera === null && q.junto >= q.puso) q.recupera = m; });
  }
  const v = valor - deuda, fin = Math.min(Math.max(0, v), saldo); S[0].final = fin; S[1].final = v - fin; S.forEach((q) => { q.tasa = rinde(q.flujo, q.final); });
  return { preferente: S[0], patrimonial: S[1], sale, credito, cuota, debe, leDeben, quedo: saldo };
}
// Precio de salida de la patrimonial completa: lo que vale a tantas veces, menos lo que se debe a la preferente y al banco
export const salidaPatrimonial = (p, r, d, m) => Math.max(0, salida(p, r, m) - d.debe[m - 1]);
// Vender en el mes `m` tiene dos partes: el flujo (tantas veces la utilidad del año, menos lo que se deba) y el edificio a su valor de ese día.
// Es lo que se pide, no lo que alguien está obligado a pagar: la renta sale del mismo edificio. Por eso también se calcula solo con el edificio.
export function venta(p, r, d, m) {
  const l = d ? d.patrimonial.meses : r.filas.slice(0, MESES).map((x) => x.recibe), w = d ? 1 - p.series.parte : 1, debe = d ? d.debe[m - 1] : 0, neto = salida(p, r, m) - debe, vale = valorEdificio(p, m), suma = (a, b) => l.slice(a, b).reduce((s, x) => s + x, 0);
  const flujo = Math.max(0, neto), edificio = Math.max(0, vale + Math.min(0, neto)), precio = flujo + edificio, solo = Math.max(0, vale - debe), f = [...llamadas(p).map((x) => -x * w), ...l.slice(0, m)], recibio = suma(0, m);
  return { puso: r.pone * w, recibio, flujo, edificio, precio, solo, total: recibio + precio, tasa: rinde(f, precio), tasaSolo: rinde(f, solo), comprador: precio > 0 && m + 12 <= MESES ? suma(m, m + 12) / precio : null };
}
// Pedir un crédito en el mes `s.mes`, repartirlo entre todos y pagarlo con la renta: qué rinde así
export function conCredito(p, r = corrida(p)) {
  const s = p.series, i = s.banco.tasa / 12, n = s.banco.meses, f = i ? (1 - (1 + i) ** -n) / i : n, cuota = Math.max(0, reparto12(r, s.mes)) / 12 / s.banco.cubre, resta = Math.max(0, s.mes + n - MESES), debe = resta ? cuota * (i ? (1 - (1 + i) ** -resta) / i : resta) : 0;
  return { credito: cuota * f, cuota, tasa: rinde([...llamadas(p).map((x) => -x), ...r.filas.slice(0, MESES).map((x) => x.recibe + (x.m === s.mes ? cuota * f : 0) - (x.m > s.mes && x.m <= s.mes + n ? cuota : 0))], alFinal(p, r) - debe) };
}

// ¿Cuánto tendría que valer una sola cosa para que se pague en `meses`?
const busca = (sirve, a, b) => { if (!sirve(b)) return null; for (let i = 0; i < 60; i++) { const c = (a + b) / 2; sirve(c) ? b = c : a = c; } return b; };
const junta = (p, meses) => { let s = 0, q = p.iva.obra; for (let m = 1; m <= meses; m++) { const f = mes(p, m, q); q -= f.iva; s += f.recibe; } return s; };
export const rentaPara = (p, meses) => busca((r) => junta({ ...p, renta: r }, meses) >= pone(p), 0, 2e6);
// Si la obra cuesta menos, también baja en proporción el IVA que se recupera
export const inversionPara = (p, meses) => { const con = (k) => ({ ...p, partidas: p.partidas.map(([n, v]) => [n, v * k]), iva: { ...p.iva, obra: p.iva.obra * k } }), k = busca((x) => { const q = con(x); return junta(q, meses) < pone(q); }, 0, 50); return k === null ? null : pone(con(k)); };

// ── Cada accionista ─────────────────────────────────────────────────────────
// Lo mismo, por cada peso que alguien pone: así sirve para cualquier monto. `vale` es lo que le tocaría si el edificio completo
// se vendiera ese día, ya pagados la preferente, el banco y la salida del operador. En la preferente es lo que se le debe
export function porPeso(p, r = corrida(p), d = dosSeries(p, r)) {
  const Y = Array.from({ length: MESES / 12 + 1 }, (_, a) => a * 12), una = (q, vale, debe) => {
    const al = (a, b) => q.meses.slice(a * 12 - 12, b * 12).reduce((s, x) => s + x, 0) / ((b - a + 1) * 12) / q.puso; let va = 0; const cobro = [0, ...q.meses.map((x) => (va += x))];
    return { puso: q.puso, debe, tasa: q.tasa, recupera: q.recupera, junto: q.junto / q.puso, final: q.final / q.puso, alMes: [al(1, 5), al(6, 10), al(11, MESES / 12)], anual: Y.map((m) => ({ cobro: cobro[m] / q.puso, vale: vale(m) / q.puso })) };
  };
  if (!d) { const final = alFinal(p, r), meses = r.filas.slice(0, MESES).map((x) => x.recibe); return { todos: una({ puso: r.pone, meses, junto: meses.reduce((s, x) => s + x, 0), final, recupera: r.pago, tasa: tasa(p, r, final) }, (m) => alFinal(p, r, m), false) }; }
  const en = (l, m) => l[Math.max(0, m - 1)];
  return { preferente: una(d.preferente, (m) => en(d.leDeben, m), true), patrimonial: una(d.patrimonial, (m) => Math.max(0, alFinal(p, r, m) - en(d.debe, m)), false) };
}
// El dueño del terreno lo aporta el primer día, a su valor, y no pone dinero. Entra con quienes se quedan con el edificio.
// Si vale distinto de lo que ya está en el presupuesto (`base`), cambia lo que hay que juntar
export const conTerreno = (p, base, vale) => { const i = p.partidas.findIndex((x) => /terreno/i.test(x[0])); return i < 0 || !base || p.partidas[i][1] < base ? p : { ...p, partidas: p.partidas.map((x, k) => (k === i ? [x[0], x[1] - base + vale] : x)) }; };
export function terreno(p, vale, r = corrida(p), d = dosSeries(p, r)) {
  const s = porPeso(p, r, d), q = s.patrimonial || s.todos, l = d ? d.patrimonial.meses : r.filas.slice(0, MESES).map((x) => x.recibe);
  const v = q.anual.findIndex((a) => a.cobro + a.vale >= 1);
  return { ...q, vale, parte: vale / q.puso, supera: v < 0 ? null : v, tasa: rinde([-vale, ...Array(Math.max(0, p.obra - 1)).fill(0), ...l.map((x) => x * vale / q.puso)], q.final * vale) };
}
