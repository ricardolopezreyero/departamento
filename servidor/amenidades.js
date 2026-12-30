// ─────────────────────────────────────────────────────────────────────────────
//  AMENIDADES · apartar por hora el gimnasio, el work space, las salas de juntas y el cine. El rooftop no se aparta: le toca a cada quien cada 11 días.
//  A los vecinos se les dice cuántos van, nunca quiénes. El administrador ve qué departamento apartó, no qué persona.
// ─────────────────────────────────────────────────────────────────────────────
import { LUGARES, lugarDe, DIAS, MAX_HORAS, MAX_PERSONAS } from '../publico/app/lugares.js';
import { DEMO, LUGARES as DEPTOS, lugar, unidad, uno } from './edificios.js';
import { PISOS, GRADOS, TERRAZAS, ABRE, HORAS, esDia, leToca, local, masDias, proximos, terraza } from './turnos.js';

const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (error, estado = 400) => json({ error }, estado), iso = () => new Date().toISOString();
const JUNTOS = LUGARES.filter((x) => x.juntos).map((x) => `'${x.id}'`).join(','), mundo = (yo) => (yo.k === DEMO ? DEMO : yo.edificio);

// Lo que tiene apartado de hoy en adelante: lo suyo, y las salas que haya apartado alguien de su casa
export async function mios(env, yo, hoy = local()) {
  const { results } = await env.DB.prepare(`SELECT id, lugar, dia, hora, personas, creado FROM apartados WHERE depto = ?1 AND quitado IS NULL AND (dia > ?2 OR (dia = ?2 AND hora >= ?3)) AND (correo = ?4 OR lugar NOT IN (${JUNTOS})) ORDER BY dia, hora`).bind(yo.k, hoy.dia, hoy.hora, yo.correo).all();
  return results.map((x) => ({ ...x, nombre: lugarDe(x.lugar)?.nombre || '' }));
}

export async function app(ruta, post, c, env, url, yo, hoy) {
  if (ruta === 'apartar' && !post) {
    const l = lugarDe(url.searchParams.get('lugar')), dia = url.searchParams.get('dia') || hoy.dia; if (!l) return mal('Ese lugar no existe.', 404);
    if (!esDia(dia) || dia < hoy.dia || dia > masDias(hoy.dia, DIAS - 1)) return mal('Elige un día de esta semana.');
    const [{ results }, lista] = await Promise.all([env.DB.prepare(`SELECT hora, SUM(personas) AS n, SUM(CASE WHEN ${l.juntos ? 'correo = ?5 AND ' : ''}depto = ?4 THEN personas ELSE 0 END) AS mias FROM apartados WHERE lugar = ?1 AND dia = ?2 AND edificio IN (?3, ?6) AND quitado IS NULL AND ?5 <> '' GROUP BY hora`).bind(l.id, dia, yo.edificio, yo.k, yo.correo, mundo(yo)).all(), mios(env, yo, hoy)]);
    const horas = Array.from({ length: 24 }, (_, h) => { const x = results.find((y) => y.hora === h), van = x?.n || 0, mias = x?.mias || 0; return { hora: h, van: l.juntos ? van : +!!van, mias, lleno: l.juntos ? van >= l.cupo : van > 0, paso: dia === hoy.dia && h < hoy.hora }; });
    return json({ lugar: l.id, dia, hoy: hoy.dia, horas, mios: lista });
  }
  if (ruta === 'apartar' && post) {
    const l = lugarDe(c.lugar), hora = Number(c.hora), personas = l?.juntos ? Number(c.personas ?? 1) : 1; if (!l) return mal('Ese lugar no existe.', 404);
    if (!esDia(c.dia) || c.dia < hoy.dia || c.dia > masDias(hoy.dia, DIAS - 1) || !Number.isInteger(hora) || hora < 0 || hora > 23 || (c.dia === hoy.dia && hora < hoy.hora)) return mal('Elige una hora que no haya pasado.');
    if (!Number.isInteger(personas) || personas < 1 || personas > MAX_PERSONAS) return mal(`Puedes apartar de 1 a ${MAX_PERSONAS} lugares.`);
    const grupo = LUGARES.filter((x) => (l.juntos ? x === l : x.grupo === l.grupo && !x.juntos)).map((x) => `'${x.id}'`).join(','), quien = l.juntos ? 'correo = ?6 AND depto = ?7' : 'depto = ?7';
    // La cuenta y el apartado van en una sola orden: dos personas no se quedan con el mismo lugar
    const x = await env.DB.prepare(`INSERT INTO apartados (id, edificio, lugar, dia, hora, correo, depto, personas, creado) SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9
      WHERE (SELECT COALESCE(SUM(${l.juntos ? 'personas' : l.cupo}), 0) FROM apartados WHERE lugar = ?3 AND dia = ?4 AND hora = ?5 AND edificio IN (?2, ?10) AND quitado IS NULL AND NOT (correo = ?6 AND depto = ?7)) + ?8 <= ?11
        AND (SELECT COUNT(*) FROM apartados WHERE lugar IN (${grupo}) AND dia = ?4 AND NOT (lugar = ?3 AND hora = ?5) AND quitado IS NULL AND ${quien}) < ${MAX_HORAS}
      ON CONFLICT (edificio, lugar, dia, hora, correo) WHERE quitado IS NULL DO UPDATE SET personas = excluded.personas RETURNING id, lugar, dia, hora, personas, creado`)
      .bind(crypto.randomUUID(), mundo(yo), l.id, c.dia, hora, yo.correo, yo.k, personas, iso(), yo.edificio, l.cupo).first();
    if (x) return json({ apartado: { ...x, nombre: l.nombre } });
    const { n } = await env.DB.prepare(`SELECT COUNT(*) AS n FROM apartados WHERE lugar IN (${grupo}) AND dia = ?1 AND NOT (lugar = ?2 AND hora = ?3) AND quitado IS NULL AND ${l.juntos ? 'correo = ?4 AND depto = ?5' : "depto = ?5 AND ?4 <> ''"}`).bind(c.dia, l.id, hora, yo.correo, yo.k).first();
    return mal(n >= MAX_HORAS ? `Puedes apartar hasta ${MAX_HORAS} horas por día. Quita una para tomar otra.` : l.juntos ? 'Ya no caben a esa hora. Elige otra.' : 'Alguien más la acaba de apartar. Elige otra hora.', 409);
  }
  if (ruta === 'apartar/quitar' && post) {
    const x = await env.DB.prepare(`UPDATE apartados SET quitado = ?1 WHERE id = ?2 AND depto = ?3 AND quitado IS NULL AND (correo = ?4 OR lugar NOT IN (${JUNTOS}))`).bind(iso(), String(c.id), yo.k, yo.correo).run();
    return x.meta.changes ? json({ ok: true }) : mal('Eso ya no estaba apartado.', 404);
  }
  return null;
}

// ── El tablero ──────────────────────────────────────────────────────────────
// Una vuelta del rooftop son 11 días: cada día un piso completo, un departamento por terraza
export async function admin(ruta, post, req, env, url) {
  if (ruta === 'turnos' && !post) {
    const k = await unidad(env, url.searchParams.get('depto')); if (!k) return mal('Ese departamento no existe.', 404);
    const d = lugar(k).depto; return json({ depto: d, turnos: proximos(d, local().dia, 8).map((dia) => ({ dia, terraza: TERRAZAS[terraza(d, dia)] })) });
  }
  if (ruta !== 'amenidades' || post) return null;
  const e = await uno(env, url.searchParams.get('edificio')); if (!e) return mal('Ese edificio no existe.', 404);
  const hoy = local(), desde = url.searchParams.get('desde') || hoy.dia; if (!esDia(desde) || desde < '2026-01-01' || desde > masDias(hoy.dia, 3660)) return mal('Revisa la fecha.');
  const hasta = masDias(desde, PISOS), [r, v, a, h] = (await env.DB.batch([
    env.DB.prepare('SELECT dia, depto, estado, tomo, grados FROM rooftop WHERE depto LIKE ?1 AND dia >= ?2 AND dia < ?3').bind(e.clave + '-%', desde, hasta),
    env.DB.prepare('SELECT DISTINCT depto FROM residentes WHERE depto LIKE ?').bind(e.clave + '-%'),
    env.DB.prepare('SELECT lugar, dia, hora, depto, SUM(personas) AS personas FROM apartados WHERE edificio = ?1 AND dia >= ?2 AND dia < ?3 AND quitado IS NULL GROUP BY lugar, dia, hora, depto ORDER BY dia, hora').bind(e.clave, hoy.dia, masDias(hoy.dia, DIAS)),
    env.DB.prepare('SELECT lugar, dia, hora, depto, personas, creado, quitado FROM apartados WHERE edificio = ? ORDER BY creado DESC LIMIT 100').bind(e.clave),
  ])).map((x) => x.results), viven = new Set(v.map((x) => x.depto)), corto = (k) => lugar(k)?.depto || '';
  const dias = Array.from({ length: PISOS }, (_, i) => masDias(desde, i)).map((dia) => ({ dia, turnos: DEPTOS.filter((d) => leToca(d, dia)).map((d) => {
    const k = `${e.clave}-${d}`, x = r.find((y) => y.dia === dia && y.depto === k), t = terraza(d, dia);
    return { t, depto: d, vive: viven.has(k), libre: x?.estado === 'libre' && !x.tomo, tomo: corto(x?.tomo), grados: t < 3 ? x?.grados || GRADOS.base : null };
  }).sort((x, y) => x.t - y.t) }));
  return json({ hoy: hoy.dia, ahora: hoy.hora, desde, terrazas: TERRAZAS, turno: { abre: ABRE, horas: HORAS }, dias, apartados: a.map((x) => ({ ...x, depto: corto(x.depto) })), registro: h.map((x) => ({ ...x, depto: corto(x.depto) })) });
}
