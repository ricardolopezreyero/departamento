// ─────────────────────────────────────────────────────────────────────────────
//  EDIFICIOS · cada edificio y sus 44 departamentos.
//  Todos son iguales por dentro, así que un edificio nuevo se da de alta en el tablero: nombre, zona y dirección. Nada de esto se programa otra vez.
//  La llave de un departamento es edificio y lugar: «SL01-6A». Con ella se guarda todo lo suyo; «6A» dice dónde está dentro del edificio.
// ─────────────────────────────────────────────────────────────────────────────
import { claveZona } from '../publico/etapas.js';
import { PISOS, cajon, partes } from './turnos.js';
import { carroDe } from '../publico/src/datos/elevador.js';

// El departamento de muestra del administrador: vive en el primer edificio, en el lugar del 6A, y nunca se mezcla con uno real
export const PRIMERO = 'SL01', DEMO = 'DEMO';
const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (error, estado = 400) => json({ error }, estado), iso = () => new Date().toISOString();
const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

// De la llave a su edificio y su lugar
export function lugar(k) {
  if (k === DEMO) return { edificio: PRIMERO, depto: '6A' };
  const m = /^([A-Z]{2}\d{2})-(\d{1,2}[A-D])$/.exec(k || ''); return m && partes(m[2]) ? { edificio: m[1], depto: m[2] } : null;
}
export const LUGARES = Array.from({ length: PISOS * 4 }, (_, i) => `${Math.floor(i / 4) + 1}${'ABCD'[i % 4]}`);
export const enOrden = (l) => [...l].sort((x, y) => { const a = lugar(x), b = lugar(y); return a.edificio.localeCompare(b.edificio) || LUGARES.indexOf(a.depto) - LUGARES.indexOf(b.depto); });

const lista = async (env) => (await env.DB.prepare('SELECT * FROM edificios ORDER BY clave').all()).results;
export const uno = (env, clave) => env.DB.prepare('SELECT * FROM edificios WHERE clave = ?').bind(String(clave ?? '')).first();
// Lo que puede ver quien solicita. La dirección no va aquí
export const ofrecidos = async (env) => (await lista(env)).filter((e) => e.ofrece).map((e) => ({ clave: e.clave, nombre: e.nombre, zona: e.zona, zona_clave: e.zona_clave, ciudad: e.ciudad }));
// Qué edificio dice una petición. Si no lo dice y solo hay uno, es ese
export async function cual(env, clave) { if (clave) return uno(env, texto(clave, 8).toUpperCase()); const l = await lista(env); return l.length === 1 ? l[0] : null; }
// La llave de un departamento escrito como «SL01-6A», o como «6A» si solo hay un edificio
export async function unidad(env, t) {
  const x = texto(t, 12).toUpperCase(), k = x.includes('-') ? x : `${(await cual(env))?.clave}-${x}`;
  return (await env.DB.prepare('SELECT clave FROM departamentos WHERE clave = ?').bind(k).first())?.clave || null;
}

// ── El tablero ──────────────────────────────────────────────────────────────
// Cómo está cada departamento hoy: vive · escogido · apartado · libre · cerrado
async function tablero(env) {
  const [e, d, r, v] = (await env.DB.batch(['SELECT * FROM edificios ORDER BY clave', 'SELECT * FROM departamentos ORDER BY edificio, piso, letra', 'SELECT r.depto, r.correo, c.hasta FROM residentes r LEFT JOIN contratos c ON c.depto = r.depto ORDER BY r.correo',
    "SELECT v.id, v.edificio || '-' || v.depto AS clave, o.estado, s.nombre FROM vacantes v LEFT JOIN ofertas o ON o.vacante = v.id AND o.estado IN ('abierta','aceptada') LEFT JOIN solicitudes s ON s.id = o.solicitud WHERE v.estado = 'abierta'"].map((q) => env.DB.prepare(q)))).map((x) => x.results);
  const abiertas = new Map(v.map((x) => [x.clave, x])), viven = new Map(); for (const x of r) viven.set(x.depto, [...(viven.get(x.depto) || []), x]);
  return e.map((x) => ({ ...x, departamentos: d.filter((y) => y.edificio === x.clave).map((y) => {
    const a = abiertas.get(y.clave), g = viven.get(y.clave) || [];
    return { clave: y.clave, depto: y.depto, piso: y.piso, letra: y.letra, cajon: cajon(y.depto), elevador: carroDe(y.letra), vacante: a?.id || '', quien: g.length ? g.map((z) => z.correo).join(', ') : a?.nombre || '', hasta: g[0]?.hasta || '',
      estado: a?.estado === 'aceptada' ? 'escogido' : a?.estado === 'abierta' ? 'apartado' : a ? 'libre' : g.length ? 'vive' : 'cerrado' };
  }) }));
}
export async function admin(ruta, post, req, env) {
  if (ruta === 'edificios' && !post) return json({ edificios: await tablero(env) });
  if (ruta !== 'edificio' || !post) return null;
  const c = await req.json(), nuevo = !c.clave, l = await lista(env), antes = l.find((x) => x.clave === c.clave); if (!nuevo && !antes) return mal('Ese edificio no existe.', 404);
  const d = { nombre: texto(c.nombre, 60), zona: texto(c.zona, 60), ciudad: texto(c.ciudad, 80), direccion: texto(c.direccion, 200) || null, entrega: texto(c.entrega, 60) || null, renta: String(c.renta ?? '').trim() ? Number(String(c.renta).replace(/[$,\s]/g, '')) : null, ofrece: c.ofrece === true ? 1 : 0 };
  if (d.nombre.length < 3) return mal('Escribe el nombre del edificio.'); if (!claveZona(d.zona)) return mal('Escribe la zona.'); if (d.ciudad.length < 3) return mal('Escribe la ciudad y el estado.');
  if (d.renta !== null && (!Number.isInteger(d.renta) || d.renta < 1 || d.renta > 1e6)) return mal('Revisa la renta, o déjala vacía para usar la de la corrida.');
  if (l.some((x) => x.clave !== c.clave && x.nombre.toLowerCase() === d.nombre.toLowerCase())) return mal('Ya hay un edificio con ese nombre.', 409);
  const campos = [d.nombre, d.zona, claveZona(d.zona), d.ciudad, d.direccion, d.entrega, d.renta, d.ofrece];
  if (!nuevo) {
    // Si cambia de zona, sus departamentos abiertos se ofrecen a la fila de la zona nueva
    await env.DB.batch([env.DB.prepare('UPDATE edificios SET nombre = ?2, zona = ?3, zona_clave = ?4, ciudad = ?5, direccion = ?6, entrega = ?7, renta = ?8, ofrece = ?9 WHERE clave = ?1').bind(antes.clave, ...campos), env.DB.prepare("UPDATE vacantes SET zona = ?2, zona_clave = ?3 WHERE edificio = ?1 AND estado = 'abierta'").bind(antes.clave, d.zona, claveZona(d.zona))]);
    return json({ ok: true, clave: antes.clave });
  }
  const n = Math.max(0, ...l.map((x) => +x.clave.slice(2))) + 1; if (n > 99) return mal('Ya no caben más edificios con esta nomenclatura.', 409);
  const clave = 'SL' + String(n).padStart(2, '0');
  // Todo junto: el edificio, sus 44 departamentos y sus dos elevadores
  await env.DB.batch([env.DB.prepare('INSERT INTO edificios (clave, nombre, zona, zona_clave, ciudad, direccion, entrega, renta, ofrece, creado) VALUES (?,?,?,?,?,?,?,?,?,?)').bind(clave, ...campos, iso()),
    ...LUGARES.map((x) => env.DB.prepare('INSERT INTO departamentos (clave, edificio, depto, piso, letra) VALUES (?,?,?,?,?)').bind(`${clave}-${x}`, clave, x, partes(x).piso, partes(x).letra)), ...[1, 2].map((k) => env.DB.prepare('INSERT INTO elevadores (edificio, carro) VALUES (?,?)').bind(clave, k))]);
  return json({ ok: true, clave });
}
