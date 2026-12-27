// ─────────────────────────────────────────────────────────────────────────────
//  ELEVADOR · la única puerta entre la app y las máquinas.
//  Hoy no hay elevador instalado: los tiempos salen de su velocidad real (datos/elevador.js) y los viajes se guardan en D1.
//  El día que haya uno, solo cambia `pedir`: manda la llamada a la interfaz del fabricante y guarda lo que conteste.
// ─────────────────────────────────────────────────────────────────────────────
import { ELEVADOR as V, trayecto, carroDe, dondeEspera } from '../publico/src/datos/elevador.js';
import { local, partes } from './turnos.js';
export const REAL = false;
const S = 1000;

async function donde(env, carro, ahora) {
  const u = await env.DB.prepare('SELECT a, fin FROM viajes WHERE carro = ? ORDER BY fin DESC LIMIT 1').bind(carro).first(), casa = dondeEspera(local(ahora).hora);
  if (!u || ahora > u.fin + V.descanso * S) return { en: casa, libre: ahora };
  return { en: u.a, libre: Math.max(ahora, u.fin) };
}
// El elevador que abre en su lobby privado, o el otro si el suyo está en mantenimiento. 0: los dos están fuera
export async function leLleva(env, depto) { const { results } = await env.DB.prepare('SELECT id FROM elevadores WHERE fuera = 0').all(), sirve = results.map((x) => x.id), suyo = carroDe(partes(depto).letra); return sirve.includes(suyo) ? suyo : sirve[0] || 0; }
// de, a: niveles. `adentro`: ya está en la cabina de ese elevador, no hay que esperarlo. `regresa`: deja a la persona, espera el paquete y baja solo al lobby
export async function pedir(env, { depto, geo, de, a, origen, regresa = false, adentro = 0 }) {
  const ahora = Date.now(), { results } = await env.DB.prepare('SELECT id, fuera FROM elevadores').all(), sirve = results.filter((x) => !x.fuera).map((x) => x.id);
  if (!sirve.length) return null;
  const suyo = carroDe(partes(geo).letra), casa = [de, a].some((x) => x.startsWith('P') && x !== 'PQ'), otro = casa && !sirve.includes(suyo);
  const lista = adentro ? [adentro] : casa && !otro ? [suyo] : sirve;                                            // a tu lobby privado solo abre el tuyo; entre áreas comunes va el que llegue antes
  const op = await Promise.all(lista.map(async (c) => { if (adentro) return { carro: c, viene: de, llega: ahora }; const p = await donde(env, c, ahora); return { carro: c, viene: p.en, llega: Math.round(p.libre + (trayecto(p.en, de) + V.abre) * S) }; }));
  const m = op.sort((x, y) => x.llega - y.llega)[0], sale = m.llega + (V.espera + V.cierra) * S, fin = Math.round(sale + (trayecto(de, a) + V.abre + (regresa ? V.entrega : V.espera) + V.cierra) * S);
  const v = { id: crypto.randomUUID(), depto, carro: m.carro, viene: m.viene, de, a, origen, pedido: ahora, llega: m.llega, sale, fin }, mete = (x) => env.DB.prepare('INSERT INTO viajes (id, depto, carro, viene, de, a, origen, pedido, llega, sale, fin) VALUES (?,?,?,?,?,?,?,?,?,?,?)').bind(x.id, x.depto, x.carro, x.viene, x.de, x.a, x.origen, x.pedido, x.llega, x.sale, x.fin);
  await env.DB.batch([mete(v), ...(regresa ? [mete({ ...v, id: crypto.randomUUID(), viene: a, de: a, a: 'L', origen: 'regreso', llega: fin, sale: fin, fin: Math.round(fin + (trayecto(a, 'L') + V.abre + V.cierra) * S) })] : [])]);
  return { ...ver(v), otro };
}
// Lo que ve la app: siempre en segundos que faltan, para no depender del reloj del teléfono
export function ver(v, ahora = Date.now()) {
  const f = (t) => Math.max(0, Math.round((t - ahora) / S)), llegada = v.fin - (V.espera + V.cierra) * S;
  return { id: v.id, carro: v.carro, viene: v.viene, de: v.de, a: v.a, faltan: f(v.llega), total: Math.max(1, Math.round((v.llega - v.pedido) / S)), sale: f(v.sale), destino: f(llegada), estado: ahora < v.llega ? 'viene' : ahora < v.sale ? 'abierto' : ahora < llegada ? 'viaja' : 'llego' };
}
export const actual = async (env, depto) => { const v = await env.DB.prepare("SELECT * FROM viajes WHERE depto = ? AND origen = 'app' AND fin > ? ORDER BY pedido DESC LIMIT 1").bind(depto, Date.now()).first(); return v ? ver(v) : null; };
export const cancelar = (env, depto) => env.DB.prepare("DELETE FROM viajes WHERE depto = ? AND origen = 'app' AND sale > ?").bind(depto, Date.now()).run();
