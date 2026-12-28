// ─────────────────────────────────────────────────────────────────────────────
//  ESTADOS · el estado de resultados y el flujo de efectivo, proyectados mes por mes y por año
//  Salen de la misma corrida: aquí solo se acomodan como los pide un contador o un banco. No hay montos escritos.
//
//  Resultados: lo que se gana, aunque no se haya cobrado. Aquí entra la depreciación, que no es dinero que sale.
//  Flujo:      el dinero que entra y sale. Aquí entran la obra, lo que ponen los accionistas y lo que se les reparte.
//
//  `contable` (KV, llave «inversion»): terreno = lo que vale y no se deprecia · edificio y muebles = años de vida útil
//     fiscalEdificio y fiscalMuebles = lo que la ley deja deducir al año (LISR 34) · renueva = cada cuántos años se usa el fondo · isr = tasa
//  El efectivo que queda siempre es de alguien: las garantías se devuelven y el fondo es para renovar muebles. Por eso no se reparte.
// ─────────────────────────────────────────────────────────────────────────────
import { MESES, corrida, dosSeries, llamadas, presupuesto, valorEdificio } from './corrida.js';

export const CONTABLE = { terreno: 0, edificio: 50, muebles: 12, fiscalEdificio: 0.05, fiscalMuebles: 0.1, renueva: 12, isr: 0.3, arrastra: 10 };
const contable = (p) => ({ ...CONTABLE, ...p.contable });

// Lo que cuesta cada cosa, ya sin el IVA que se recupera
export function activos(p) {
  const c = contable(p), total = presupuesto(p) * (1 + (p.usa ?? p.colchon)), iva = p.iva.usar ? p.iva.obra : 0, compras = p.partidas.find((x) => /mueble/i.test(x[0]))?.[1] || 0;
  const muebles = compras / (1 + (p.iva.usar ? p.iva.tasa : 0)), terreno = Math.min(c.terreno, total - iva - muebles);
  return { terreno, muebles, edificio: total - iva - muebles - terreno, iva };
}

export function meses(p) {
  const c = contable(p), r = corrida(p), d = dosSeries(p, r), A = activos(p), fondo = p.gastos.findIndex((g) => g.pct), w = d ? p.series.parte : 0, i = d ? p.series.banco.tasa / 12 : 0, l = [];
  const cero = { renta: 0, sueldos: 0, gastos: p.gastos.map(() => 0), operador: 0, garantias: 0, obra: 0, ivaRegresa: 0, renueva: 0, ponePre: 0, ponePat: 0, credito: 0, capital: 0, interes: 0, repartePre: 0, repartePat: 0, depEdificio: 0, depMuebles: 0, fiscal: 0 };
  let efectivo = 0, tiene = 0, guarda = 0, nuevo = null;
  const cierra = (x) => { x.cambio = x.renta - x.sueldos - x.gastos.reduce((s, v) => s + v, 0) - x.operador + x.garantias - x.obra + x.ivaRegresa - x.renueva + x.ponePre + x.ponePat + x.credito - x.capital - x.interes - x.repartePre - x.repartePat; x.inicio = efectivo; efectivo += x.cambio; x.fin = efectivo; x.garantiasFin = tiene; x.fondoFin = guarda; l.push(x); };
  const pide = llamadas(p), n = pide.length, gasta = presupuesto(p) * (1 + (p.usa ?? p.colchon)) / n;
  pide.forEach((v, k) => cierra({ ...cero, m: k + 1 - n, obra: gasta, ivaRegresa: gasta - v, ponePre: v * w, ponePat: v * (1 - w) }));
  for (let m = 1; m <= MESES; m++) {
    const f = r.filas[m - 1], ahorra = fondo < 0 ? 0 : f.lista[fondo], debia = d && m > 1 ? d.debe[m - 2] - d.leDeben[m - 2] : 0, interes = debia * i, debe = d ? d.debe[m - 1] - d.leDeben[m - 1] : 0, credito = d && m === p.series.mes ? d.credito : 0;
    const g = p.garantia * p.renta * p.deptos * f.ocupacion, usa = m === c.renueva * 12 ? guarda + ahorra : 0; guarda += ahorra - usa; if (usa) nuevo = { m, v: usa };
    const x = { ...cero, m, renta: f.cobrado, sueldos: f.sueldos, gastos: f.lista.map((v, k) => (k === fondo ? 0 : v)), operador: f.operador, garantias: g - tiene, ivaRegresa: f.iva, renueva: usa, credito, interes, capital: Math.max(0, debia + credito - debe) };
    if (d) { x.repartePre = d.preferente.meses[m - 1]; x.repartePat = d.patrimonial.meses[m - 1]; } else x.repartePat = f.recibe;
    const renovado = nuevo && m > nuevo.m ? nuevo.v : 0, viejo = m - (nuevo?.m || 0);
    x.depEdificio = m <= c.edificio * 12 ? A.edificio / c.edificio / 12 : 0;
    x.depMuebles = (m <= c.muebles * 12 ? A.muebles / c.muebles / 12 : 0) + (renovado && viejo <= c.muebles * 12 ? renovado / c.muebles / 12 : 0);
    const topa = (v, t, k) => (t && k <= Math.ceil(12 / t - 1e-9) ? v * t / 12 : 0); x.fiscal = topa(A.edificio, c.fiscalEdificio, m) + topa(A.muebles, c.fiscalMuebles, m) + (renovado ? topa(renovado, c.fiscalMuebles, viejo) : 0);
    tiene = g; cierra(x);
  }
  return { l, A, c, d, fondo };
}

// ── Por año o por mes ───────────────────────────────────────────────────────
const suma = (l, f) => l.reduce((s, x) => s + f(x), 0);
function grupos(l, por) {
  if (por === 'mes') return l.map((x) => ({ n: x.m > 0 ? `Mes ${x.m}` : `Obra ${x.m + l.filter((y) => y.m <= 0).length}`, l: [x], obra: x.m <= 0 }));
  const o = l.filter((x) => x.m <= 0), G = []; for (let k = 0; k < o.length; k += 12) G.push({ n: `Obra ${k + 1} a ${Math.min(k + 12, o.length)}`, l: o.slice(k, k + 12), obra: true });
  for (let k = 1; k <= MESES; k += 12) G.push({ n: `Año ${(k + 11) / 12}`, l: l.filter((x) => x.m >= k && x.m < k + 12), obra: false }); return G;
}
const bruto = (x) => x.renta - x.sueldos - x.gastos.reduce((s, v) => s + v, 0);
export const antes = (x) => bruto(x) - x.operador - x.depEdificio - x.depMuebles - x.interes;       // utilidad antes de ISR
// El ISR se calcula por año: las pérdidas de un año se restan de las utilidades de los siguientes, hasta `arrastra` años
export function impuestos(l, c) {
  const Y = grupos(l, 'anio').filter((g) => !g.obra), pierde = [];
  return Y.map((g, a) => { let u = suma(g.l, (x) => bruto(x) - x.operador - x.interes - x.fiscal); const base = u; if (u < 0) { pierde.push({ a, v: -u }); return { base, resta: 0, isr: 0 }; } let resta = 0; for (const q of pierde) if (a - q.a <= c.arrastra) { const t = Math.min(q.v, u); q.v -= t; u -= t; resta += t; } return { base, resta, isr: u * c.isr }; });
}

// Una fila: { n: nombre, v: [montos], t: '' | 'grupo' | 'suma' | 'total' | 'dato', saldo: no se suma en el total }
export function resultados(p, por = 'anio', x = meses(p)) {
  const { l, c, fondo } = x, G = grupos(l, por).filter((g) => !g.obra), v = (f) => G.map((g) => suma(g.l, f)), I = impuestos(l, c), anual = por === 'anio', ut = v(antes);
  const filas = [
    { n: 'Ingresos', t: 'grupo' }, { n: 'Renta cobrada, sin IVA', v: v((a) => a.renta), t: 'suma' },
    { n: 'Costos y gastos de operar', t: 'grupo' }, { n: 'Sueldos y prestaciones', v: v((a) => -a.sueldos) },
    ...p.gastos.map((g, k) => ({ n: g.nombre, v: v((a) => -a.gastos[k]), k })).filter((f) => f.k !== fondo),
    { n: 'Utilidad de la operación', v: v(bruto), t: 'suma' }, { n: 'Operador', v: v((a) => -a.operador) },
    { n: 'Utilidad antes de intereses, ISR y depreciación (UAFIDA)', v: v((a) => bruto(a) - a.operador), t: 'suma' },
    { n: 'Depreciación del edificio', v: v((a) => -a.depEdificio) }, { n: 'Depreciación de muebles y equipos', v: v((a) => -a.depMuebles) }, { n: 'Intereses del crédito', v: v((a) => -a.interes) },
    { n: 'Utilidad antes de ISR', v: ut, t: 'total' },
  ];
  if (anual) filas.push({ n: 'ISR estimado', v: I.map((i) => -i.isr) }, { n: 'Utilidad neta estimada', v: ut.map((u, k) => u - I[k].isr), t: 'total' });
  if (p.valor?.m2) filas.push({ n: 'El edificio: se gana al vender, no es utilidad del año', t: 'grupo' }, { n: 'Lo que subió de valor', v: G.map((g) => valorEdificio(p, g.l.at(-1).m) - valorEdificio(p, g.l[0].m - 1)), t: 'dato' }, { n: 'Lo que vale al cierre', v: G.map((g) => valorEdificio(p, g.l.at(-1).m)), t: 'dato', saldo: true });
  return { cols: G.map((g) => g.n), filas };
}
export function flujo(p, por = 'anio', x = meses(p)) {
  const { l, d } = x, G = grupos(l, por), v = (f) => G.map((g) => suma(g.l, f)), fin = (f) => G.map((g) => f(g.l.at(-1))), gasto = (a) => a.gastos.reduce((s, y) => s + y, 0);
  const op = (a) => a.renta - a.sueldos - gasto(a) - a.operador + a.garantias, inv = (a) => -a.obra + a.ivaRegresa - a.renueva, fi = (a) => a.ponePre + a.ponePat + a.credito - a.capital - a.interes - a.repartePre - a.repartePat;
  const filas = [
    { n: 'Operación', t: 'grupo' }, { n: 'Renta cobrada', v: v((a) => a.renta) }, { n: 'Sueldos y prestaciones', v: v((a) => -a.sueldos) }, { n: 'Servicios y gastos', v: v((a) => -gasto(a)) }, { n: 'Operador', v: v((a) => -a.operador) }, { n: 'Garantías de quien entra, menos las devueltas', v: v((a) => a.garantias) }, { n: 'Flujo de la operación', v: v(op), t: 'suma' },
    { n: 'Inversión', t: 'grupo' }, { n: 'Terreno, obra, muebles y equipos, con IVA', v: v((a) => -a.obra) }, { n: 'IVA de la obra que se devuelve', v: v((a) => a.ivaRegresa) }, { n: 'Renovación de muebles y equipos', v: v((a) => -a.renueva) }, { n: 'Flujo de la inversión', v: v(inv), t: 'suma' },
    { n: 'Financiamiento', t: 'grupo' }, ...(d ? [{ n: 'Ponen los accionistas, serie preferente', v: v((a) => a.ponePre) }, { n: 'Ponen los accionistas, serie patrimonial', v: v((a) => a.ponePat) }] : [{ n: 'Ponen los accionistas', v: v((a) => a.ponePat) }]),
    ...(d?.credito > 1 ? [{ n: 'Crédito del banco', v: v((a) => a.credito) }, { n: 'Pago del crédito', v: v((a) => -a.capital) }, { n: 'Intereses del crédito', v: v((a) => -a.interes) }] : []),
    ...(d ? [{ n: 'Se reparte a la serie preferente', v: v((a) => -a.repartePre) }, { n: 'Se reparte a la serie patrimonial', v: v((a) => -a.repartePat) }] : [{ n: 'Se reparte a los accionistas', v: v((a) => -a.repartePat) }]), { n: 'Flujo del financiamiento', v: v(fi), t: 'suma' },
    { n: 'Efectivo', t: 'grupo' }, { n: 'Cambio en el efectivo', v: v((a) => a.cambio), t: 'suma' }, { n: 'Al inicio', v: G.map((g) => g.l[0].inicio), saldo: true }, { n: 'Al cierre', v: fin((a) => a.fin), t: 'total', saldo: true },
    { n: 'De eso, garantías por devolver', v: fin((a) => a.garantiasFin), t: 'dato', saldo: true }, { n: 'De eso, fondo para renovar', v: fin((a) => a.fondoFin), t: 'dato', saldo: true },
  ];
  return { cols: G.map((g) => g.n), filas };
}
