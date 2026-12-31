// ─────────────────────────────────────────────────────────────────────────────
//  EQUIPO · lo que contesta el tablero del personal: tickets, mudanzas y quién entra.
//  Quien es del personal tiene en KV rol:<correo> = personal; quien administra el edificio, gerente: ve lo mismo y además los monitores. Ve el departamento y el primer nombre; nunca correos, códigos, visitas ni rentas.
// ─────────────────────────────────────────────────────────────────────────────
import * as ayuda from './ayuda.js';
import * as mudanzas from './mudanzas.js';
import * as avisos from './avisos.js';
import { leLleva } from './elevador.js';
import { PRIMERO } from './edificios.js';
import { local } from './turnos.js';
const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const ROLES = ['personal', 'gerente'];
const mal = (error, estado = 400) => json({ error }, estado);

export async function api(ruta, post, req, env, url, yo) {
  if (!yo.personal) return mal('Tu cuenta no tiene acceso.', 403);
  const c = post ? await req.json() : null;
  if (ruta === 'tablero' && !post) {
    const { results: e } = await env.DB.prepare('SELECT clave, nombre FROM edificios ORDER BY clave').all(), cual = e.find((x) => x.clave === url.searchParams.get('edificio')) || e[0]; if (!cual) return mal('Todavía no hay edificios.', 404);
    const muestra = yo.admin && cual.clave === PRIMERO, [t, m] = await Promise.all([ayuda.tablero(env, cual.clave, muestra), mudanzas.tablero(env, cual.clave, muestra)]);
    return json({ yo: { correo: yo.correo, nombre: yo.nombre, foto: yo.foto, admin: yo.admin, gerente: yo.gerente }, edificios: e, edificio: cual.clave, hoy: local(), tickets: t, ...m });
  }
  const r = await ayuda.equipo(ruta, post, c, env, yo) || await mudanzas.equipo(ruta, post, c, env, yo, leLleva) || await avisos.equipo(ruta, post, c, env, yo); if (r) return r;
  // Quién entra: solo el administrador lo ve y lo cambia
  if (!yo.admin) return mal('Tu cuenta no tiene acceso.', 403);
  if (ruta === 'accesos' && !post) {
    const { keys } = await env.ACCESO.list({ prefix: 'rol:', limit: 500 }), l = await Promise.all(keys.map(async (k) => [k.name.slice(4), await env.ACCESO.get(k.name)])); return json({ accesos: l.filter((x) => ROLES.includes(x[1])).map(([correo, rol]) => ({ correo, rol })) });
  }
  if (ruta === 'acceso' && post) {
    const correo = String(c.correo ?? '').trim().toLowerCase().slice(0, 120); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) return mal('Revisa el correo.');
    const rol = await env.ACCESO.get('rol:' + correo);
    if (c.quitar === true) { if (!ROLES.includes(rol)) return mal('Ese correo no es del personal.', 404); await env.ACCESO.delete('rol:' + correo); await env.DB.prepare('UPDATE avisos SET equipo = 0 WHERE correo = ?').bind(correo).run(); return json({ ok: true, correo }); }
    if (rol === 'dueno') return mal('Ese correo ya es administrador: ya puede entrar.', 409); if (rol && !ROLES.includes(rol)) return mal('Ese correo ya entra como inversionista. Usa otro.', 409);
    const nuevo = c.rol === 'gerente' ? 'gerente' : 'personal'; await env.ACCESO.put('rol:' + correo, nuevo); return json({ ok: true, correo, rol: nuevo });
  }
  return mal('No existe.', 404);
}
