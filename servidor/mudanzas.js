// ─────────────────────────────────────────────────────────────────────────────
//  MUDANZAS · quién llega, quién se va, qué día y a qué hora. Una a la vez en cada edificio, para que siempre quede un elevador libre.
//  La fecha en que alguien se va también cierra su renta: es un solo aviso. El elevador se aparta cuando el personal toca «Empezar» y se suelta cuando toca «Terminar».
// ─────────────────────────────────────────────────────────────────────────────
import { DURA, LEJOS, NECESITA, PASOS, TRAMOS, punto, tramo } from '../publico/ayuda-datos.js';
import { cierra } from '../publico/app/ciclos.js';
import { carroDe } from '../publico/src/datos/elevador.js';
import { DEMO, lugar } from './edificios.js';
import { esDia, instante, local, masDias, partes } from './turnos.js';
import { alEquipo, aPersona } from './avisos.js';
import { primero, suEdificio } from './ayuda.js';

const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (error, estado = 400) => json({ error }, estado), iso = () => new Date().toISOString(), TOLERA = 3 * 3600000;       // si se les olvida tocar «Terminar», el elevador se suelta solo tres horas después
const bonito = (dia) => new Date(dia + 'T12:00:00Z').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(',', '');
const LLEGO = 30;                                                                // hasta cuántos días después de entrar se puede agendar la llegada
const lee = (m) => m && { id: m.id, tipo: m.tipo, dia: m.dia, hora: m.hora, necesita: JSON.parse(m.necesita), nota: m.nota, estado: m.estado };
const viva = (m) => m.estado === 'curso' && Date.now() < Math.max(m.empezo, instante(m.dia, m.hora)) + DURA * 3600000 + TOLERA;

// Los elevadores que en este momento son de una mudanza de otro departamento
export async function ocupados(env, edificio, k) {
  const { results } = await env.DB.prepare("SELECT dia, hora, estado, empezo, carro FROM mudanzas WHERE edificio = ? AND estado = 'curso' AND depto <> ?").bind(edificio, k).all(); return results.filter(viva).map((m) => m.carro);
}
// Lo que un vecino necesita saber de hoy: a qué hora y en qué elevador. Nunca de quién
export async function vecinos(env, yo, hoy) {
  const { results } = await env.DB.prepare("SELECT dia, hora, estado, empezo, carro, depto FROM mudanzas WHERE edificio = ? AND depto <> ? AND estado <> 'lista' AND (dia = ? OR estado = 'curso') ORDER BY hora").bind(suEdificio(yo), yo.k, hoy.dia).all();
  return results.filter((m) => (m.estado === 'curso' ? viva(m) : hoy.hora < m.hora + DURA)).map((m) => ({ hora: m.hora, curso: m.estado === 'curso', carro: m.carro || carroDe(partes(lugar(m.depto).depto).letra) }));
}
export const mias = async (env, k) => (await env.DB.prepare("SELECT * FROM mudanzas WHERE depto = ? AND estado <> 'lista' ORDER BY dia").bind(k).all()).results.map(lee);

async function pantalla(env, yo, hoy, contrato) {
  const [c, m, { results: o }, llego] = await Promise.all([contrato(env, yo, hoy), mias(env, yo.k), env.DB.prepare("SELECT dia, hora FROM mudanzas WHERE edificio = ? AND estado <> 'lista' AND dia >= ? AND depto <> ?").bind(suEdificio(yo), hoy.dia, yo.k).all(), env.DB.prepare("SELECT 1 FROM mudanzas WHERE depto = ? AND tipo = 'llega' AND estado = 'lista'").bind(yo.k).first()]);
  return { hoy, contrato: c && { inicio: c.inicio, hasta: c.hasta, renta: c.renta }, llega: m.find((x) => x.tipo === 'llega') || null, sale: m.find((x) => x.tipo === 'sale') || null, ocupadas: o, puedeLlegar: !!c && !llego && hoy.dia <= masDias(c.inicio, LLEGO) };
}
export async function app(ruta, post, c, env, yo, hoy, contrato) {
  if (ruta === 'mudanza' && !post) return json(await pantalla(env, yo, hoy, contrato));
  if (ruta === 'mudanza' && post) {
    const tipo = c.tipo === 'llega' ? 'llega' : c.tipo === 'sale' ? 'sale' : '', dia = String(c.dia), h = c.hora, p = await pantalla(env, yo, hoy, contrato), x = p.contrato;
    if (!tipo) return mal('Dinos si llegas o te vas.'); if (tipo === 'llega' && !p.puedeLlegar) return mal('Ya vives aquí. Escoge cuándo te vas.', 409);
    if (!esDia(dia)) return mal('Escoge el día.'); if (!TRAMOS.includes(h)) return mal('Escoge la hora.');
    if (dia <= hoy.dia) return mal('Escoge un día a partir de mañana, para tener todo listo.'); if (dia > masDias(hoy.dia, LEJOS)) return mal('Ese día está muy lejos. Escoge uno de los próximos trece meses.');
    if (x && dia < x.inicio) return mal(`Tu departamento es tuyo desde el ${bonito(x.inicio)}. Escoge ese día o uno después.`); if (x?.hasta && x.hasta <= hoy.dia) return mal('Tu contrato ya terminó. Habla con recepción.', 409);
    if (p[tipo]?.estado === 'curso') return mal('Tu mudanza ya empezó.', 409);
    const necesita = NECESITA.map((n) => n[0]).filter((n) => Array.isArray(c.necesita) && c.necesita.includes(n)), nota = String(c.nota ?? '').replace(/\s+/g, ' ').trim().slice(0, 300), e = suEdificio(yo), id = crypto.randomUUID();
    const pon = env.DB.prepare(`INSERT INTO mudanzas (id, edificio, depto, tipo, dia, hora, correo, nombre, necesita, nota, creado) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11 WHERE NOT EXISTS (SELECT 1 FROM mudanzas WHERE edificio = ?2 AND dia = ?5 AND hora = ?6 AND estado <> 'lista' AND NOT (depto = ?3 AND tipo = ?4))
      ON CONFLICT (depto, tipo) WHERE estado <> 'lista' DO UPDATE SET dia = excluded.dia, hora = excluded.hora, correo = excluded.correo, nombre = excluded.nombre, necesita = excluded.necesita, nota = excluded.nota, hecho = '[]', avisado = NULL`)
      .bind(id, e, yo.k, tipo, dia, h, yo.correo, primero(yo.nombre) || 'Residente', JSON.stringify(necesita), nota, iso());
    let r; try { r = await pon.run(); } catch (z) { if (!/UNIQUE/.test(z.message)) throw z; } if (!r?.meta.changes) return mal('Alguien más acaba de tomar esa hora. Escoge otra.', 409);
    if (tipo === 'sale' && x) await env.DB.prepare('UPDATE contratos SET hasta = ?, aviso = ? WHERE depto = ?').bind(cierra(x.inicio, dia), iso(), yo.k).run();       // un solo aviso: también cierra la renta
    env.luego(alEquipo(env, { titulo: `${p[tipo] ? 'Cambió su mudanza' : tipo === 'sale' ? 'Alguien se va' : 'Alguien llega'}: ${yo.depto}`, texto: `${bonito(dia)}, ${punto(tramo(h))}${necesita.length || nota ? ' Pidió ayuda.' : ''}`, ruta: '/equipo#mudanzas', tag: 'mudanza-' + yo.k + tipo }, yo.demo));
    return json(await pantalla(env, yo, hoy, contrato));
  }
  if (ruta === 'mudanza/quitar' && post) {
    const tipo = c.tipo === 'llega' ? 'llega' : 'sale', m = await env.DB.prepare("DELETE FROM mudanzas WHERE depto = ? AND tipo = ? AND estado = 'pendiente' RETURNING dia").bind(yo.k, tipo).first(); if (!m) return mal('Esa mudanza ya empezó o ya no está.', 409);
    if (tipo === 'sale') await env.DB.prepare('UPDATE contratos SET hasta = NULL, aviso = ? WHERE depto = ? AND hasta > ?').bind(iso(), yo.k, hoy.dia).run();
    env.luego(alEquipo(env, { titulo: `${tipo === 'sale' ? 'Ya no se va' : 'Quitó su llegada'}: ${yo.depto}`, texto: `Era el ${bonito(m.dia)}.`, ruta: '/equipo#mudanzas', tag: 'mudanza-' + yo.k + tipo }, yo.demo));
    return json(await pantalla(env, yo, hoy, contrato));
  }
  return null;
}
// Si cambia hasta cuándo se queda y su mudanza ya no cuadra, se quita: tiene que escoger otro día
export const cuadra = (env, k, hasta) => env.DB.prepare("DELETE FROM mudanzas WHERE depto = ?1 AND tipo = 'sale' AND estado = 'pendiente' AND (?2 IS NULL OR dia >= ?2)").bind(k, hasta).run();

// ── El tablero del personal ─────────────────────────────────────────────────
export async function tablero(env, edificio, muestra) {
  const { results } = await env.DB.prepare("SELECT m.*, c.hasta FROM mudanzas m LEFT JOIN contratos c ON c.depto = m.depto WHERE m.edificio IN (?1, ?2) AND (m.estado <> 'lista' OR m.dia >= ?3) ORDER BY m.dia, m.hora LIMIT 200").bind(edificio, muestra ? DEMO : edificio, masDias(local().dia, -14)).all();
  // Quien puso fecha de salida en su contrato y todavía no dice qué día se muda
  const { results: faltan } = await env.DB.prepare("SELECT c.depto, c.hasta FROM contratos c WHERE c.hasta > ?1 AND c.depto LIKE ?2 AND NOT EXISTS (SELECT 1 FROM mudanzas m WHERE m.depto = c.depto AND m.tipo = 'sale') ORDER BY c.hasta").bind(local().dia, edificio + '-%').all();
  return { mudanzas: results.map((m) => ({ ...lee(m), hecho: JSON.parse(m.hecho), nombre: m.nombre, depto: lugar(m.depto).depto, carro: m.carro || carroDe(partes(lugar(m.depto).depto).letra), hasta: m.tipo === 'sale' ? m.hasta : null, termino: m.termino, muestra: m.edificio === DEMO })), sinDia: faltan.map((x) => ({ depto: lugar(x.depto).depto, hasta: x.hasta })) };
}
export async function equipo(ruta, post, c, env, yo, leLleva) {
  if (ruta !== 'mudanza' || !post) return null;
  const m = await env.DB.prepare('SELECT * FROM mudanzas WHERE id = ?').bind(String(c.id)).first(); if (!m) return mal('Esa mudanza ya no está.', 404);
  if (c.paso) {
    if (!PASOS[m.tipo].some((x) => x[0] === c.paso)) return mal('Ese pendiente no existe.'); const otra = c.si === true ? "json_insert(hecho, '$[#]', ?1)" : "(SELECT json_group_array(value) FROM json_each(hecho) WHERE value <> ?1)";
    await env.DB.prepare(`UPDATE mudanzas SET hecho = ${otra} WHERE id = ?2 AND ${c.si === true ? 'NOT ' : ''}EXISTS (SELECT 1 FROM json_each(hecho) WHERE value = ?1)`).bind(c.paso, m.id).run(); return json({ ok: true });
  }
  if (c.hacer === 'empieza') {
    if (m.dia > local().dia) return mal(`Es el ${bonito(m.dia)}. Se empieza ese día.`, 409); const l = lugar(m.depto), carro = await leLleva(env, l.edificio, l.depto, m.depto);
    const r = await env.DB.prepare("UPDATE mudanzas SET estado = 'curso', empezo = ?, carro = ? WHERE id = ? AND estado = 'pendiente'").bind(Date.now(), carro, m.id).run(); return r.meta.changes ? json({ ok: true }) : mal('Esa mudanza ya se movió.', 409);
  }
  if (c.hacer === 'termina') {
    const r = await env.DB.prepare("UPDATE mudanzas SET estado = 'lista', termino = ? WHERE id = ? AND estado = 'curso'").bind(Date.now(), m.id).run(); if (!r.meta.changes) return mal('Esa mudanza ya se movió.', 409);
    env.luego(aPersona(env, m.correo, m.tipo === 'llega' ? { titulo: 'Ya es tu casa', texto: 'Terminó tu mudanza. Si algo falta, pídelo en Ayuda.', ruta: '/app#ayuda', tag: 'mudanza' } : { titulo: 'Terminó tu mudanza', texto: 'Gracias por haber vivido aquí.', ruta: '/app#mudanza', tag: 'mudanza' })); return json({ ok: true });
  }
  return mal('No existe.', 404);
}

// ── Los avisos de cada día ──────────────────────────────────────────────────
// La tarde anterior y la mañana del día: al personal y a quien se muda
export async function reparte(env, cuando) {
  const dia = cuando === 'mañana' ? masDias(local().dia, 1) : local().dia, marca = `${dia} ${cuando}`, { results } = await env.DB.prepare("UPDATE mudanzas SET avisado = ?1 WHERE dia = ?2 AND estado = 'pendiente' AND avisado IS NOT ?1 RETURNING *").bind(marca, dia).all(), C = cuando === 'mañana' ? 'Mañana' : 'Hoy';
  await Promise.all(results.flatMap((m) => [
    alEquipo(env, { titulo: `${C} hay mudanza: ${lugar(m.depto).depto}`, texto: `${m.tipo === 'sale' ? 'Se va' : 'Llega'}, ${punto(tramo(m.hora))} Revisa los pendientes.`, ruta: '/equipo#mudanzas', tag: 'mudanza-' + m.depto + m.tipo }, m.edificio === DEMO),
    aPersona(env, m.correo, { titulo: `${C} es tu mudanza`, texto: `Te esperamos ${punto(tramo(m.hora))} Tu elevador queda apartado cuando empieces.`, ruta: '/app#mudanza', tag: 'mudanza' }),
  ]));
}
export const seVa = (env, depto) => [env.DB.prepare("DELETE FROM mudanzas WHERE depto = ? AND estado <> 'lista'").bind(depto), env.DB.prepare("UPDATE mudanzas SET correo = '', nombre = '', nota = '' WHERE depto = ?").bind(depto)];
export const limpieza = (env) => env.DB.batch([
  env.DB.prepare("UPDATE mudanzas SET estado = 'lista', termino = ?1 WHERE estado = 'curso' AND empezo < ?2").bind(Date.now(), Date.now() - 12 * 3600000),
  env.DB.prepare("DELETE FROM mudanzas WHERE (estado = 'pendiente' AND dia < ?) OR dia < ?").bind(masDias(local().dia, -14), masDias(local().dia, -365)),
]);
