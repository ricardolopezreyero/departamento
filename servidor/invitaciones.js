// ─────────────────────────────────────────────────────────────────────────────
//  INVITACIONES · los dos brochures: accionista y dueño del terreno
//  Cada persona recibe su propia liga. Aquí se hacen las cuentas y solo se le manda lo que le toca ver:
//  nadie recibe los sueldos ni las partidas.
// ─────────────────────────────────────────────────────────────────────────────
import { corrida, conTerreno, terreno, venta } from '../publico/inversion/corrida.js';
import { PEORES, comun, datos } from '../publico/inversion/accionista.js';

export const TIPOS = ['accionista', 'terreno'], RESPUESTAS = ['interesa', 'pregunta', 'no'];
const TOPE = 60, DIAS = 90;                                     // una oferta privada es a menos de 100 personas; aquí nos quedamos lejos
const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (error, estado = 400) => json({ error }, estado);
const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const iso = (t = Date.now()) => new Date(t).toISOString();
const huella = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');

// ── Las cuentas de cada brochure ────────────────────────────────────────────
// El accionista lee lo mismo que en /inversionista. El dueño del terreno, lo suyo
export const cuentas = {
  accionista: (p) => datos(p),
  terreno(p0, cfg, inv) {
    const base = cfg?.valorTerreno || 0, vale = inv.valor || base, p = conTerreno(p0, base, vale), r = corrida(p), k = vale / r.pone;
    return { ...comun(p), duenos: inv.duenos || 1, superficie: cfg?.superficie || 0, pago: r.pago, t: { ...terreno(p, vale, r), puso: undefined },
      ventas: [5, 10, 20].map((a) => { const v = venta(p, r, a * 12); return { anio: a, recibio: v.recibio * k, precio: v.precio * k }; }),
      peor: PEORES(p).map(([n, c]) => { const q = { ...p, ...c }, y = terreno(q, vale, corrida(q)); return [n, y.junto * vale, y.final * vale, y.tasa]; }) };
  },
};
async function arma(env, inv) {
  const [p, cfg] = await Promise.all([env.ACCESO.get('inversion', 'json'), env.ACCESO.get('fideicomiso', 'json')]); if (!p) return null;
  return { tipo: inv.tipo, alias: inv.alias, d: cuentas[inv.tipo](p, cfg, inv) };
}

// ── Lo que contesta la liga ─────────────────────────────────────────────────
export async function invitacion(req, env) {
  const c = await req.json(), clave = /^[\w-]{40,}$/.test(c.clave || '') ? await huella(c.clave) : null;
  const v = clave && await env.DB.prepare('SELECT * FROM invitaciones WHERE clave = ?').bind(clave).first();
  if (!v || v.vence < iso()) return mal('Esta liga ya venció o ya no existe. Pide una nueva a quien te la mandó.', 404);
  if (c.respuesta === undefined) {
    const b = await arma(env, v); if (!b) return mal('Todavía no hay números guardados.', 404);
    await env.DB.prepare('UPDATE invitaciones SET abierta = COALESCE(abierta, ?2), veces = veces + 1 WHERE id = ?1').bind(v.id, iso()).run();
    return json({ ...b, contesto: v.respuesta ? { respuesta: v.respuesta, mensaje: v.mensaje || '', contacto: v.contacto || '', inauguracion: !!v.inauguracion } : null });
  }
  if (!RESPUESTAS.includes(c.respuesta)) return mal('Elige una respuesta.');
  await env.DB.prepare('UPDATE invitaciones SET respuesta = ?2, mensaje = ?3, contacto = ?4, inauguracion = ?5, respondida = ?6 WHERE id = ?1').bind(v.id, c.respuesta, texto(c.mensaje, 600) || null, texto(c.contacto, 120) || null, c.inauguracion === true ? 1 : 0, iso()).run();
  return json({ ok: true });
}

// ── El tablero ──────────────────────────────────────────────────────────────
export async function admin(ruta, post, req, env) {
  if (ruta === 'invitaciones' && !post) {
    const [{ results }, cfg, t] = await Promise.all([env.DB.prepare('SELECT id, tipo, alias, creada, valor, duenos, (clave IS NOT NULL) AS liga, vence, abierta, veces, respuesta, mensaje, contacto, inauguracion, respondida FROM invitaciones ORDER BY COALESCE(respondida, creada) DESC').all(), env.ACCESO.get('fideicomiso', 'json'), env.DB.prepare("SELECT COUNT(*) AS n FROM partes WHERE lado = 'terreno'").first()]);
    return json({ invitaciones: results, valor: cfg?.valorTerreno || 0, duenos: t.n || 1 });
  }
  if (ruta === 'brochure' && post) { const c = await req.json(); if (!TIPOS.includes(c.tipo)) return mal('Ese brochure no existe.'); const b = await arma(env, { tipo: c.tipo, alias: '', valor: null, duenos: (await env.DB.prepare("SELECT COUNT(*) AS n FROM partes WHERE lado = 'terreno'").first()).n || 1 }); return b ? json({ ...b, muestra: true }) : mal('Todavía no hay números guardados.', 404); }
  if (ruta !== 'invitacion' || !post) return null;
  const c = await req.json(), id = c.id ? String(c.id) : null;
  if (id && c.borrar === true) { const r = await env.DB.prepare('DELETE FROM invitaciones WHERE id = ?').bind(id).run(); return r.meta.changes ? json({ ok: true }) : mal('Esa invitación ya no está.', 404); }
  const clave = btoa(String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=/g, ''), vence = iso(Date.now() + DIAS * 864e5);
  if (id) { const r = await env.DB.prepare('UPDATE invitaciones SET clave = ?2, vence = ?3 WHERE id = ?1').bind(id, await huella(clave), vence).run(); return r.meta.changes ? json({ id, clave, vence }) : mal('Esa invitación ya no está.', 404); }
  const alias = texto(c.alias, 60), valor = Number(c.valor || 0), duenos = Number(c.duenos || 1);
  if (!TIPOS.includes(c.tipo)) return mal('Elige qué brochure va a recibir.'); if (!alias) return mal('Falta para quién es.');
  if (!Number.isInteger(valor) || valor < 0 || valor > 1e10) return mal('Revisa el valor del terreno.'); if (!Number.isInteger(duenos) || duenos < 1 || duenos > 40) return mal('Revisa cuántos dueños son.');
  if ((await env.DB.prepare('SELECT COUNT(*) AS n FROM invitaciones').first()).n >= TOPE) return mal(`Caben ${TOPE} invitados entre accionistas y dueños de terreno. Es una oferta privada y la ley pone un límite.`, 409);
  const nuevo = crypto.randomUUID(), suelo = c.tipo === 'terreno';
  await env.DB.prepare('INSERT INTO invitaciones (id, tipo, alias, creada, valor, duenos, clave, vence) VALUES (?,?,?,?,?,?,?,?)').bind(nuevo, c.tipo, alias, iso(), suelo && valor ? valor : null, suelo ? duenos : null, await huella(clave), vence).run();
  return json({ id: nuevo, clave, vence });
}
export const limpieza = (env) => env.DB.batch([env.DB.prepare('UPDATE invitaciones SET clave = NULL WHERE vence < ?').bind(iso()), env.DB.prepare('DELETE FROM invitaciones WHERE COALESCE(respondida, creada) < ?').bind(iso(Date.now() - 730 * 864e5))]);
