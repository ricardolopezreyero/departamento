// ─────────────────────────────────────────────────────────────────────────────
//  ELEVADOR · la única puerta entre la app y las máquinas.
//  Hoy no hay elevador instalado: los tiempos salen de su velocidad real (datos/elevador.js) y los viajes se guardan en D1.
//  El día que haya uno, solo cambia `pedir`: manda la llamada a la interfaz del fabricante y guarda lo que conteste.
// ─────────────────────────────────────────────────────────────────────────────
import { ELEVADOR as V, trayecto, carroDe, dondeEspera } from '../publico/src/datos/elevador.js';
import { local, partes } from './turnos.js';
import { ocupados } from './mudanzas.js';
export const REAL = false;
const S = 1000;

async function donde(env, edificio, carro, ahora) {
  const u = await env.DB.prepare('SELECT a, fin FROM viajes WHERE edificio = ? AND carro = ? ORDER BY fin DESC LIMIT 1').bind(edificio, carro).first(), casa = dondeEspera(local(ahora).hora);
  if (!u || ahora > u.fin + V.descanso * S) return { en: casa, libre: ahora };
  return { en: u.a, libre: Math.max(ahora, u.fin) };
}
// Los que sirven en este momento. El que está en una mudanza queda para ella, mientras haya otro
async function sirven(env, edificio, k) {
  const { results } = await env.DB.prepare('SELECT carro FROM elevadores WHERE edificio = ? AND fuera = 0 ORDER BY carro').bind(edificio).all(), l = results.map((x) => x.carro), o = await ocupados(env, edificio, k), libres = l.filter((x) => !o.includes(x));
  return { sirve: libres.length ? libres : l, mudanza: libres.length ? o : [] };
}
// El elevador que abre en su lobby privado, o el otro si el suyo está en mantenimiento o en una mudanza. 0: los dos están fuera
export async function leLleva(env, edificio, depto, k = `${edificio}-${depto}`) { const { sirve } = await sirven(env, edificio, k), suyo = carroDe(partes(depto).letra); return sirve.includes(suyo) ? suyo : sirve[0] || 0; }
// depto: la llave («SL01-6A»); geo: su lugar en el edificio («6A»). de, a: niveles. `adentro`: ya está en la cabina de ese elevador, no hay que esperarlo. `regresa`: deja a la persona, espera el paquete y baja solo al lobby
export async function pedir(env, { depto, edificio, geo, de, a, origen, regresa = false, adentro = 0 }) {
  const ahora = Date.now(), { sirve, mudanza } = await sirven(env, edificio, depto);
  if (!sirve.length) return null;
  const suyo = carroDe(partes(geo).letra), casa = [de, a].some((x) => x.startsWith('P') && x !== 'PQ'), otro = casa && !sirve.includes(suyo);
  const lista = adentro ? [adentro] : casa && !otro ? [suyo] : sirve;                                            // a tu lobby privado solo abre el tuyo; entre áreas comunes va el que llegue antes
  const op = await Promise.all(lista.map(async (c) => { if (adentro) return { carro: c, viene: de, llega: ahora }; const p = await donde(env, edificio, c, ahora); return { carro: c, viene: p.en, llega: Math.round(p.libre + (trayecto(p.en, de) + V.abre) * S) }; }));
  const m = op.sort((x, y) => x.llega - y.llega)[0], sale = m.llega + (V.espera + V.cierra) * S, fin = Math.round(sale + (trayecto(de, a) + V.abre + (regresa ? V.entrega : V.espera) + V.cierra) * S);
  const v = { id: crypto.randomUUID(), depto, carro: m.carro, viene: m.viene, de, a, origen, pedido: ahora, llega: m.llega, sale, fin }, mete = (x) => env.DB.prepare('INSERT INTO viajes (id, depto, edificio, carro, viene, de, a, origen, pedido, llega, sale, fin) VALUES (?,?,?,?,?,?,?,?,?,?,?,?)').bind(x.id, x.depto, edificio, x.carro, x.viene, x.de, x.a, x.origen, x.pedido, x.llega, x.sale, x.fin);
  await env.DB.batch([mete(v), ...(regresa ? [mete({ ...v, id: crypto.randomUUID(), viene: a, de: a, a: 'L', origen: 'regreso', llega: fin, sale: fin, fin: Math.round(fin + (trayecto(a, 'L') + V.abre + V.cierra) * S) })] : [])]);
  return { ...ver(v), otro: otro && (mudanza.includes(suyo) ? 'mudanza' : 'mantenimiento') };
}
// Lo que ve la app: siempre en segundos que faltan, para no depender del reloj del teléfono
export function ver(v, ahora = Date.now()) {
  const f = (t) => Math.max(0, Math.round((t - ahora) / S)), llegada = v.fin - (V.espera + V.cierra) * S;
  return { id: v.id, carro: v.carro, viene: v.viene, de: v.de, a: v.a, faltan: f(v.llega), total: Math.max(1, Math.round((v.llega - v.pedido) / S)), sale: f(v.sale), destino: f(llegada), estado: ahora < v.llega ? 'viene' : ahora < v.sale ? 'abierto' : ahora < llegada ? 'viaja' : 'llego' };
}
export const actual = async (env, depto) => { const v = await env.DB.prepare("SELECT * FROM viajes WHERE depto = ? AND origen = 'app' AND fin > ? ORDER BY pedido DESC LIMIT 1").bind(depto, Date.now()).first(); return v ? ver(v) : null; };
export const cancelar = (env, depto) => env.DB.prepare("DELETE FROM viajes WHERE depto = ? AND origen = 'app' AND sale > ?").bind(depto, Date.now()).run();
