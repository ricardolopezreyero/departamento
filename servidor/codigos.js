// ─────────────────────────────────────────────────────────────────────────────
//  CÓDIGOS Y BITÁCORA · 4 dígitos para quien vive ahí, 6 para las visitas, y la foto de quien usó cada uno.
//    casa      4 dígitos · el de siempre, uno por departamento       visita    6 · un día
//    persona   4 dígitos · hasta tres más, con nombre                familiar  6 · hasta que se quite
//                                                                    entrega   6 · una vez, una hora      rooftop  6 · durante el turno
//  El teclado prueba en cuanto hay 4 dígitos. Por eso ningún código de 6 empieza igual que uno de 4: si no, llevaría a la visita a otra casa.
// ─────────────────────────────────────────────────────────────────────────────
import { lugar } from './edificios.js';
import { esDia, instante, masDias, local } from './turnos.js';
import { sinDatos } from './seleccion.js';

const MAX_VISITAS = 12, MAX_PERSONAS = 3, MAX_INTENTOS = 10, PESO = 4e5;
const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (error, estado = 400) => json({ error }, estado);
const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const iso = (t = Date.now()) => new Date(t).toISOString();
const SIEMPRE = Date.parse('2099-01-01T00:00:00Z');
export const DE_CASA = ['casa', 'persona'], largo = (tipo) => (DE_CASA.includes(tipo) ? 4 : 6);

// Repetidos, en escalera, un año o un patrón: lo primero que alguien probaría
export const obvio = (c) => /^(\d)\1+$|^(\d\d)\2+$|^(\d{3})\3$|^(\d)\4(\d)\5((\d)\7)?$|^(19|20)\d\d$|^(2580|0852)$/.test(c) || '01234567890'.includes(c) || '09876543210'.includes(c);
const dado = (n) => { const tope = 10 ** n; let x; do x = crypto.getRandomValues(new Uint32Array(1))[0]; while (x >= Math.floor(2 ** 32 / tope) * tope); const c = String(x % tope).padStart(n, '0'); return obvio(c) ? dado(n) : c; };
export const vence = (env) => env.DB.prepare('UPDATE codigos SET activo = 0 WHERE activo = 1 AND hasta <= ?').bind(iso()).run();

// ¿Choca con otro vivo del edificio? Igual, o uno de 4 con el principio de uno de 6
const CHOCA = (edificio, codigo, menos = "''") => `EXISTS (SELECT 1 FROM codigos o WHERE o.edificio = ${edificio} AND o.activo = 1 AND o.id <> ${menos} AND substr(o.codigo, 1, 4) = substr(${codigo}, 1, 4) AND (length(o.codigo) = 4 OR length(${codigo}) = 4 OR o.codigo = ${codigo}))`;
async function mete(env, k, tipo, nombre, desde, hasta, tope, codigo) {
  const c = { id: crypto.randomUUID(), tipo, nombre, codigo, desde: iso(desde), hasta: iso(hasta), usos: 0, ultimo: null };
  const r = await env.DB.prepare(`INSERT INTO codigos (id, depto, edificio, tipo, nombre, codigo, desde, hasta, tope, creado) SELECT ?1,?2,?3,?4,?5,?6,?7,?8,?9,?10 WHERE NOT ${CHOCA('?3', '?6')} AND (?4 <> 'persona' OR (SELECT COUNT(*) FROM codigos WHERE depto = ?2 AND tipo = 'persona' AND activo = 1) < ${MAX_PERSONAS}) ON CONFLICT DO NOTHING`)
    .bind(c.id, k, lugar(k).edificio, tipo, nombre, codigo, c.desde, c.hasta, tope, iso()).run();
  return r.meta.changes ? c : null;
}
async function alAzar(tipo, pon) { for (let i = 0; i < 20; i++) { const c = await pon(dado(largo(tipo))); if (c) return c; } throw new Error('sin códigos libres'); }

// El que propone la persona. Si no se puede, no se dice por qué: saber que un código «ya es de alguien» sería saber cómo entrar a otra casa
const NO = 'Ese código no se puede usar: ya es de alguien o es muy fácil de adivinar. Prueba otro, o déjalo vacío y te damos uno.';
const YA_CASA = 'Ya tienes el de siempre. Solo hay uno: si quieres otro, cámbialo.', YA_CUATRO = 'Ya tienes los cuatro códigos de tu casa. Quita uno para crear otro.';
async function propone(env, k, tipo, valor, pon) {
  const c = String(valor ?? '').replace(/\s/g, ''); if (!c) return { codigo: await alAzar(tipo, pon) };
  if (!/^\d+$/.test(c) || c.length !== largo(tipo)) return { error: mal(`Tienen que ser ${largo(tipo)} dígitos.`) };
  const { n } = await env.DB.prepare('INSERT INTO intentos (depto, dia, n) VALUES (?,?,1) ON CONFLICT (depto, dia) DO UPDATE SET n = n + 1 RETURNING n').bind(k, local().dia).first();
  if (n > MAX_INTENTOS) return { error: mal('Por hoy ya probaste muchos. Déjalo vacío y te damos uno.', 429) };
  const r = obvio(c) ? null : await pon(c); return r ? { codigo: r } : { error: mal(NO, 409) };
}

async function lista(env, k) {
  await vence(env);
  const { results } = await env.DB.prepare('SELECT id, tipo, nombre, codigo, desde, hasta, usos, (SELECT MAX(cuando) FROM visitas v WHERE v.depto = c.depto AND v.codigo = c.id) AS ultimo FROM codigos c WHERE depto = ? AND activo = 1 ORDER BY creado DESC').bind(k).all();
  return { casa: results.find((c) => c.tipo === 'casa') || null, personas: results.filter((c) => c.tipo === 'persona').reverse(), otros: results.filter((c) => !DE_CASA.includes(c.tipo)), maxPersonas: MAX_PERSONAS };
}

// `turno(dia)`: si ese día el rooftop es suyo, de cuándo a cuándo
export async function app(ruta, post, c, env, yo, hoy, turno) {
  if (ruta === 'codigos' && !post) return json(await lista(env, yo.k));
  if (ruta === 'codigo' && post) {
    const nombre = c.tipo === 'casa' ? 'El de siempre' : texto(c.nombre, 40), n = Date.now(), l = await lista(env, yo.k);
    if (!['casa', 'persona', 'visita', 'familiar', 'entrega', 'rooftop'].includes(c.tipo)) return mal('Elige para quién es el código.');
    if (nombre.length < 2) return mal(c.tipo === 'entrega' ? 'Escribe qué te van a traer.' : c.tipo === 'visita' ? 'Escribe quién viene.' : 'Escribe de quién es.');
    if (c.tipo === 'casa' && l.casa) return mal(YA_CASA, 409);
    if (c.tipo === 'persona' && l.personas.length >= MAX_PERSONAS) return mal(YA_CUATRO, 409);
    if (!DE_CASA.includes(c.tipo) && l.otros.length >= MAX_VISITAS) return mal(`Puedes tener ${MAX_VISITAS} códigos de visita a la vez. Quita uno para crear otro.`, 409);
    let de = n, a = SIEMPRE, tope = null;
    if (c.tipo === 'entrega') { a = n + 3600000; tope = 1; }
    if (c.tipo === 'visita') { if (!esDia(c.dia) || c.dia < hoy.dia || c.dia > masDias(hoy.dia, 60)) return mal('Elige un día entre hoy y los próximos 60.'); de = instante(c.dia); a = instante(c.dia, 24); }
    if (c.tipo === 'rooftop') { const t = await turno(c.dia); if (!t) return mal('Ese día no tienes turno.', 409); [de, a] = t; }
    const elige = DE_CASA.includes(c.tipo) || c.tipo === 'familiar', lleno = Symbol();
    try {
      const r = await propone(env, yo.k, c.tipo, elige ? c.codigo : '', async (x) => {
        const y = await mete(env, yo.k, c.tipo, nombre, de, a, tope, x); if (y || !DE_CASA.includes(c.tipo)) return y;
        const { n: van } = await env.DB.prepare('SELECT COUNT(*) AS n FROM codigos WHERE depto = ? AND tipo = ? AND activo = 1').bind(yo.k, c.tipo).first(); if (van >= (c.tipo === 'casa' ? 1 : MAX_PERSONAS)) throw lleno; return null;      // otro de la casa lo creó al mismo tiempo
      });
      return r.error || json({ codigo: r.codigo });
    } catch (e) { if (e === lleno) return mal(c.tipo === 'casa' ? YA_CASA : YA_CUATRO, 409); throw e; }
  }
  // Cambiar uno de casa: en un solo paso, para que nunca se quede sin ninguno
  if (ruta === 'codigo/cambiar' && post) {
    const v = await env.DB.prepare("SELECT id, tipo, nombre FROM codigos WHERE id = ? AND depto = ? AND activo = 1 AND tipo IN ('casa', 'persona')").bind(String(c.id), yo.k).first(); if (!v) return mal('Ese código ya no existe.', 404);
    await vence(env);
    const r = await propone(env, yo.k, v.tipo, c.codigo, async (x) => {
      const id = crypto.randomUUID(), u = await env.DB.prepare(`UPDATE OR IGNORE codigos SET id = ?1, codigo = ?2, usos = 0, creado = ?3 WHERE id = ?4 AND depto = ?5 AND activo = 1 AND NOT ${CHOCA('codigos.edificio', '?2', '?4')}`).bind(id, x, iso(), v.id, yo.k).run();
      return u.meta.changes ? { ...v, id, codigo: x } : null;
    });
    return r.error || json({ codigo: r.codigo });
  }
  if (ruta === 'codigo/quitar' && post) { const x = await env.DB.prepare('UPDATE codigos SET activo = 0 WHERE id = ? AND depto = ? AND activo = 1').bind(String(c.id), yo.k).run(); return x.meta.changes ? json({ ok: true }) : mal('Ese código ya no existe.', 404); }

  if (ruta === 'visitas' && !post) { const { results } = await env.DB.prepare('SELECT id, nombre, tipo, cuando, carro, foto FROM visitas WHERE depto = ? ORDER BY cuando DESC LIMIT 200').bind(yo.k).all(); return json({ visitas: results }); }
  if (ruta === 'visitas/borrar' && post) { await borraFotos(env, yo.k); await env.DB.prepare('DELETE FROM visitas WHERE depto = ?').bind(yo.k).run(); return json({ ok: true }); }
  if (ruta.startsWith('foto/') && !post) {
    const v = await env.DB.prepare('SELECT id FROM visitas WHERE id = ? AND depto = ? AND foto = 1').bind(ruta.slice(5), yo.k).first(), o = v && await env.EXPEDIENTES.get(llave(yo.k, v.id)); if (!o) return mal('No existe.', 404);
    return new Response(o.body, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', 'content-security-policy': "default-src 'none'; sandbox", 'cross-origin-resource-policy': 'same-origin', 'x-robots-tag': 'noindex' } });
  }
  return null;
}

// ── Fotos ────────────────────────────────────────────────────────────────────
const llave = (k, id) => `visitas/${k}/${id}`;
// La cabina la manda después de que el código abrió. Solo una por uso, y solo en los dos minutos siguientes
export async function guardaFoto(req, env, url) {
  if (Number(req.headers.get('content-length') || 0) > PESO) return mal('La foto pesa demasiado.', 413);
  const crudo = new Uint8Array(await req.arrayBuffer()); if (crudo.length > PESO) return mal('La foto pesa demasiado.', 413);
  const b = sinDatos(crudo); if (!b) return mal('No es una foto.');
  const v = await env.DB.prepare('SELECT id, depto FROM visitas WHERE id = ? AND foto = 0 AND cuando > ?').bind(String(url.searchParams.get('uso')), iso(Date.now() - 120000)).first(); if (!v) return mal('Ese uso ya no recibe foto.', 409);
  await env.EXPEDIENTES.put(llave(v.depto, v.id), b, { httpMetadata: { contentType: 'image/jpeg' } });
  const u = await env.DB.prepare('UPDATE visitas SET foto = 1 WHERE id = ?').bind(v.id).run(); if (!u.meta.changes) await env.EXPEDIENTES.delete(llave(v.depto, v.id));      // borraron la bitácora mientras subía
  return json({ ok: true });
}
export async function borraFotos(env, k) { let cursor; do { const l = await env.EXPEDIENTES.list({ prefix: llave(k, ''), cursor }); if (l.objects.length) await env.EXPEDIENTES.delete(l.objects.map((o) => o.key)); cursor = l.truncated ? l.cursor : null; } while (cursor); }
// Cada noche: primero el archivo y luego su registro, por si algo falla a la mitad
export async function limpieza(env) {
  const antes = iso(Date.now() - 90 * 86400000);
  for (let i = 0; i < 20; i++) {
    const { results } = await env.DB.prepare('SELECT id, depto FROM visitas WHERE foto = 1 AND cuando < ? LIMIT 90').bind(antes).all(); if (!results.length) break;
    await env.EXPEDIENTES.delete(results.map((v) => llave(v.depto, v.id))); await env.DB.batch(results.map((v) => env.DB.prepare('DELETE FROM visitas WHERE id = ?').bind(v.id)));
  }
  await env.DB.batch([env.DB.prepare('DELETE FROM visitas WHERE foto = 0 AND cuando < ?').bind(antes), env.DB.prepare('DELETE FROM codigos WHERE hasta < ?1 OR (activo = 0 AND creado < ?1)').bind(iso(Date.now() - 7 * 86400000)), env.DB.prepare('DELETE FROM intentos WHERE dia < ?').bind(masDias(local().dia, -2))]);
}
