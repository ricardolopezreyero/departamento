// ─────────────────────────────────────────────────────────────────────────────
//  AYUDA · los tickets. Quien vive aquí pide; el personal los pasa de un cuadro a otro, y a la persona le llega un aviso cuando ya quedó.
//  Un ticket que no quedó bien no se reabre: sale otro, ligado a ese y con un nivel más de urgencia.
//  Lo que pide el departamento de muestra lleva edificio 'DEMO': se ve en el tablero para probarlo y nunca le suena al personal.
// ─────────────────────────────────────────────────────────────────────────────
import { ABIERTOS, AREAS, CALLA, NIVELES, QUE, estadoDe, queDe } from '../publico/ayuda-datos.js';
import { DEMO, lugar } from './edificios.js';
import { alEquipo, aPersona } from './avisos.js';

const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (error, estado = 400) => json({ error }, estado), iso = (t = Date.now()) => new Date(t).toISOString();
const parrafo = (v, max) => String(v ?? '').replace(/\r/g, '').replace(/[^\S\n]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);
export const suEdificio = (yo) => (yo.demo ? DEMO : yo.edificio), primero = (n) => String(n || '').trim().split(/\s+/)[0].slice(0, 40);
export const folio = (t) => (t.edificio === DEMO ? 'Muestra ' : '#') + t.folio;
const paso = (env, id, estado, quien) => env.DB.prepare('INSERT INTO ticket_pasos (ticket, estado, quien, cuando) VALUES (?,?,?,?)').bind(id, estado, quien, iso());

// Lo que ve quien vive ahí: los de su departamento, sin el correo de nadie
const suyos = async (env, k) => (await env.DB.prepare("SELECT t.id, t.edificio, t.folio, t.nombre, t.que, t.detalle, t.donde, t.pasar, t.nivel, t.estado, t.quien, t.cierre, t.creado, t.movido, p.folio AS antes, (SELECT n.folio FROM tickets n WHERE n.previo = t.id) AS otro FROM tickets t LEFT JOIN tickets p ON p.id = t.previo WHERE t.depto = ? AND t.nombre <> '' ORDER BY t.creado DESC LIMIT 60").bind(k).all()).results.map((t) => ({ ...t, edificio: undefined, folio: folio(t) }));
export const porRevisar = async (env, k) => (await suyos(env, k)).filter((t) => t.estado === 'terminado').map((t) => ({ id: t.id, que: t.que }));

export async function app(ruta, post, c, env, yo) {
  if (ruta === 'ayuda' && !post) return json({ tickets: await suyos(env, yo.k) });
  if (ruta === 'ayuda' && post) {
    let d = { que: String(c.que), donde: String(c.donde ?? ''), nivel: c.nivel ?? 1, pasar: c.pasar === true ? 1 : 0, detalle: parrafo(c.detalle, 500) }, previo = null;
    if (c.previo) {
      previo = await env.DB.prepare("SELECT * FROM tickets WHERE id = ? AND depto = ? AND nombre <> ''").bind(String(c.previo), yo.k).first(); if (!previo) return mal('Ese ticket no existe.', 404);
      if (!['terminado', 'listo'].includes(previo.estado) || previo.cierre === 'quitado') return mal('Ese ticket todavía no termina.', 409);
      d = { ...d, que: previo.que, donde: previo.donde, pasar: previo.pasar, nivel: Math.min(4, previo.nivel + 1) };      // no quedó bien: sube un nivel
    }
    if (!QUE.some((x) => x[0] === d.que)) return mal('Escoge qué necesitas.');
    if (d.donde && !AREAS.includes(d.donde)) return mal('Escoge en qué lugar es.'); if (d.donde) d.pasar = 0;
    if (!Number.isInteger(d.nivel) || !NIVELES[d.nivel]) return mal('Escoge el nivel de urgencia.');
    if (d.que === 'otro' && !d.detalle) return mal('Cuéntanos qué necesitas.');
    const id = crypto.randomUUID(), e = suEdificio(yo), hoy = iso(), nombre = primero(yo.nombre) || 'Residente';
    // El folio sale de la misma instrucción que lo guarda: dos personas a la vez nunca reciben el mismo
    const mete = env.DB.prepare(`INSERT INTO tickets (id, edificio, folio, depto, correo, nombre, que, detalle, donde, pasar, nivel, previo, creado, movido)
      SELECT ?1, ?2, COALESCE((SELECT MAX(folio) FROM tickets WHERE edificio = ?2), 0) + 1, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?12 WHERE (SELECT COUNT(*) FROM tickets WHERE depto = ?3 AND estado NOT IN ('terminado', 'listo')) < ${ABIERTOS} ON CONFLICT DO NOTHING`)
      .bind(id, e, yo.k, yo.correo, nombre, d.que, d.detalle, d.donde, d.pasar, d.nivel, previo?.id || null, hoy);
    if (!(await mete.run()).meta.changes) return previo && await env.DB.prepare('SELECT 1 FROM tickets WHERE previo = ?').bind(previo.id).first() ? mal('Ya lo habías pedido otra vez.', 409) : mal(`Ya tienes ${ABIERTOS} tickets abiertos. En cuanto terminemos uno puedes pedir otro.`, 409);
    await env.DB.batch([paso(env, id, 'nuevo', nombre), ...(previo?.estado === 'terminado' ? [env.DB.prepare("UPDATE tickets SET estado = 'listo', cierre = 'otro', movido = ? WHERE id = ?").bind(hoy, previo.id), paso(env, previo.id, 'listo', nombre)] : [])]);
    const l = await suyos(env, yo.k), t = l.find((x) => x.id === id);
    env.luego(alEquipo(env, { titulo: `${d.nivel > 1 ? NIVELES[d.nivel] + ': ' : ''}${queDe(d.que)[1]}`, texto: `${d.donde || `Departamento ${yo.depto}`}. ${previo ? 'No quedó bien la vez pasada. ' : ''}${d.detalle || 'Ticket nuevo'}`.slice(0, 160), ruta: '/equipo#tickets', tag: 'ticket-' + id }, yo.demo));
    return json({ ticket: t, tickets: l });
  }
  if ((ruta === 'ayuda/bien' || ruta === 'ayuda/quitar') && post) {
    const bien = ruta === 'ayuda/bien', x = await env.DB.prepare(`UPDATE tickets SET estado = 'listo', cierre = ?, movido = ? WHERE id = ? AND depto = ? AND estado IN (${bien ? "'terminado'" : "'nuevo', 'fila', 'hoy'"})`).bind(bien ? 'bien' : 'quitado', iso(), String(c.id), yo.k).run();
    if (!x.meta.changes) return mal(bien ? 'Ese ticket ya estaba cerrado.' : 'Ya lo estamos haciendo. Habla con recepción si ya no lo necesitas.', 409);
    await paso(env, String(c.id), 'listo', primero(yo.nombre) || 'Residente').run(); return json({ tickets: await suyos(env, yo.k) });
  }
  return null;
}

// ── El tablero del personal ─────────────────────────────────────────────────
// Los abiertos, y los cerrados de los últimos 14 días
export async function tablero(env, edificio, muestra) {
  const { results } = await env.DB.prepare(`SELECT t.id, t.edificio, t.folio, t.depto, t.nombre, t.que, t.detalle, t.donde, t.pasar, t.nivel, t.estado, t.quien, t.cierre, t.creado, t.movido, p.folio AS antes, p.quien AS lo_hizo
    FROM tickets t LEFT JOIN tickets p ON p.id = t.previo WHERE t.edificio IN (?1, ?2) AND (t.estado <> 'listo' OR t.movido > ?3) ORDER BY t.nivel DESC, t.creado LIMIT 400`).bind(edificio, muestra ? DEMO : edificio, iso(Date.now() - 14 * 864e5)).all();
  return results.map((t) => ({ ...t, edificio: undefined, folio: folio(t), depto: lugar(t.depto).depto, muestra: t.edificio === DEMO }));
}
export async function equipo(ruta, post, c, env, yo) {
  if (ruta === 'pasos' && post) { const { results } = await env.DB.prepare('SELECT estado, quien, cuando FROM ticket_pasos WHERE ticket = ? ORDER BY cuando').bind(String(c.id)).all(); return json({ pasos: results }); }
  if (ruta !== 'ticket' || !post) return null;
  const a = String(c.a), de = String(c.de), quien = primero(yo.nombre) || 'Personal'; if (!estadoDe(a) || a === de) return mal('Escoge a qué cuadro pasa.');
  // Solo se mueve si sigue donde la persona lo vio: así dos del equipo no se pisan
  const t = await env.DB.prepare(`UPDATE tickets SET estado = ?1, movido = ?2, quien = CASE WHEN ?1 IN ('nuevo', 'fila') THEN '' ELSE ?3 END, cierre = CASE WHEN ?1 = 'listo' THEN 'equipo' ELSE '' END WHERE id = ?4 AND estado = ?5 AND NOT EXISTS (SELECT 1 FROM tickets n WHERE n.previo = ?4) RETURNING *`).bind(a, iso(), quien, String(c.id), de).first();
  if (!t) return mal('Ese ticket ya se movió. Actualizamos el tablero.', 409);
  await paso(env, t.id, a, quien).run();
  const ya = ['terminado', 'listo'], quedo = ya.includes(a) && !ya.includes(de), n = queDe(t.que)[1];
  if (quedo || (a === 'hoy' && ['nuevo', 'fila'].includes(de))) env.luego(aPersona(env, t.correo, { titulo: quedo ? `Ya quedó: ${n}` : `Hoy vamos: ${n}`, texto: quedo ? 'Revísalo y dinos si quedó bien.' : t.donde || t.pasar ? 'Te avisamos cuando quede.' : 'Pediste que fuéramos cuando estés en casa.', ruta: '/app#ayuda', tag: 'ticket-' + t.id }));
  return json({ ok: true });
}

// ── Cuando alguien deja el departamento ─────────────────────────────────────
// Queda qué se descompuso, sin decir de quién. Si alguien más sigue ahí, solo se borra el correo de quien se fue
export const seVa = (env, depto, correo, vacio) => (vacio ? [env.DB.prepare("UPDATE tickets SET correo = '', nombre = '', detalle = '' WHERE depto = ?").bind(depto), env.DB.prepare("UPDATE ticket_pasos SET quien = '' WHERE estado IN ('nuevo', 'listo') AND ticket IN (SELECT id FROM tickets WHERE depto = ?)").bind(depto)] : [env.DB.prepare("UPDATE tickets SET correo = '' WHERE depto = ? AND correo = ?").bind(depto, correo)]);
export async function limpieza(env) {
  const calla = iso(Date.now() - CALLA * 864e5), viejo = iso(Date.now() - 730 * 864e5);
  await env.DB.batch([
    env.DB.prepare("INSERT INTO ticket_pasos (ticket, estado, quien, cuando) SELECT id, 'listo', 'Se cerró solo', ? FROM tickets WHERE estado = 'terminado' AND movido < ?").bind(iso(), calla),
    env.DB.prepare("UPDATE tickets SET estado = 'listo', cierre = 'solo', movido = ? WHERE estado = 'terminado' AND movido < ?").bind(iso(), calla),
    env.DB.prepare("DELETE FROM ticket_pasos WHERE ticket IN (SELECT id FROM tickets WHERE estado = 'listo' AND movido < ?)").bind(viejo), env.DB.prepare("DELETE FROM tickets WHERE estado = 'listo' AND movido < ?").bind(viejo),
  ]);
}
