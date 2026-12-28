// ─────────────────────────────────────────────────────────────────────────────
//  SERVIDOR · quién entra a dónde, y las solicitudes
//    Todos             /  ·  /privacidad  ·  /fotos
//    Con cuenta        /ingreso  (portal del solicitante)  ·  /brochure
//    Residente         /app  (elevador, códigos, gimnasio y rooftop de su departamento; quién vive dónde está en D1)  ·  también el administrador
//    Inversionista     /inversionista  (la corrida; los montos viven en KV)  ·  también el administrador
//    Con su liga       /constancia  (cada parte del fideicomiso sube la suya; la liga trae la clave)
//    Con su liga       /invitacion  (el brochure del accionista, del dueño del terreno o del comercializador; ahí mismo contesta)
//    Administrador     /admin  ·  /fideicomiso  (quién participa y el contrato)  ·  /cabina (el teclado del elevador)  ·  /molde  ·  /anuncios  y todo el código del modelo
//  Quién es quién vive en KV (ACCESO, llave rol:<correo> = dueno o inversionista), no aquí: el repo es público.
// ─────────────────────────────────────────────────────────────────────────────
import { verificarPase } from './verificar.js';
import * as residente from './residente.js';
import * as fideicomiso from './fideicomiso.js';
import * as invitaciones from './invitaciones.js';

const AVISO = '2026-12-27', GALLETA = 'di_pase';
const ESTADOS = ['recibida', 'revision', 'espera', 'invitada', 'cerrada'];
const SOLO_ADMIN = /^\/(molde|cuadros|src\/|vendor\/|arte\/|estilos\.css|anuncios\/|admin|cabina|fideicomiso)/;
const DE_RESIDENTE = /^\/app(\/|$)/;
const DE_INVERSION = /^\/(inversionista|inversion\/)/;
const CON_CUENTA = /^\/(ingreso|brochure|capturas)/;

const json = (d, estado = 200, extra = {}) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const mal = (error, estado = 400) => json({ error }, estado);
const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const huella = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');

async function quienEs(req, env, url) {
  const m = (req.headers.get('cookie') || '').match(/(?:^|;\s*)di_pase=([^;]+)/); if (!m) return null;
  const q = await verificarPase(m[1], url.hostname, env.JWKS_PRUEBA); if (!q) return null;
  const correo = q.email.toLowerCase();
  const rol = await env.ACCESO.get('rol:' + correo);
  return { correo, nombre: q.name || '', foto: q.picture || '', admin: rol === 'dueno', inversion: rol === 'dueno' || rol === 'inversionista' };
}
const deQuien = (env, correo) => env.DB.prepare('SELECT * FROM solicitudes WHERE cuenta = ?1 OR correo = ?1 ORDER BY (cuenta = ?1) DESC, creada LIMIT 1').bind(correo).first();
const publica = (s) => s && { folio: s.folio, creada: s.creada, nombre: s.nombre, correo: s.correo, telefono: s.telefono, ciudad: s.ciudad, personas: s.personas, mudanza: s.mudanza, mensaje: s.mensaje, estado: s.estado };

async function solicitar(req, env, yo) {
  const c = await req.json();
  if (c.sitio) return json({ ok: true });                                     // campo trampa: solo lo llena un robot
  const d = { nombre: texto(c.nombre, 90), correo: yo ? yo.correo : texto(c.correo, 120).toLowerCase(), telefono: texto(c.telefono, 25), ciudad: texto(c.ciudad, 80), personas: texto(c.personas, 20), mudanza: texto(c.mudanza, 40), mensaje: texto(c.mensaje, 600) };
  if (d.nombre.length < 3) return mal('Escribe tu nombre completo.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.correo)) return mal('Revisa tu correo.');
  if (d.telefono.replace(/\D/g, '').length < 10) return mal('Tu WhatsApp necesita 10 dígitos.');
  if (d.ciudad.length < 3) return mal('Escribe tu ciudad.');
  if (c.acepto !== true) return mal('Falta aceptar el aviso de privacidad.');
  const id = crypto.randomUUID(), clave = crypto.randomUUID() + crypto.randomUUID(), hoy = new Date().toISOString(), folio = 'SL01-' + id.slice(0, 5).toUpperCase();
  // Si el correo ya tenía solicitud, se queda la primera. La respuesta es la misma: nadie puede averiguar quién está registrado
  await env.DB.prepare(`INSERT INTO solicitudes (id, folio, creada, actualizada, correo, cuenta, clave, nombre, telefono, ciudad, personas, mudanza, mensaje, origen, medio, campana, anuncio, aviso)
    VALUES (?1,?2,?3,?3,?4,?5,?6,?7,?8,?9,?10,?11,?12,?13,?14,?15,?16,?17) ON CONFLICT (correo) DO NOTHING`)
    .bind(id, folio, hoy, d.correo, yo ? yo.correo : null, await huella(clave), d.nombre, d.telefono, d.ciudad, d.personas, d.mudanza, d.mensaje, texto(c.origen, 60), texto(c.medio, 60), texto(c.campana, 80), texto(c.anuncio, 80), AVISO).run();
  return json({ ok: true, clave });
}

// La corrida que guarda el administrador: se arma campo por campo, nada pasa sin revisar
const num = (v, min, max) => { const n = Number(v); if (v === null || v === '' || !Number.isFinite(n) || n < min || n > max) throw new RangeError('numero'); return n; };
const lista = (v, max) => { if (!Array.isArray(v) || !v.length || v.length > max) throw new RangeError('lista'); return v; };
const limpia = (c) => ({
  fecha: new Date().toISOString().slice(0, 10), obra: num(c.obra, 0, 120), partidas: lista(c.partidas, 20).map((x) => [texto(x[0], 90), num(x[1], 0, 1e10)]), colchon: num(c.colchon, 0, 1),
  deptos: num(c.deptos, 1, 5000), renta: num(c.renta, 0, 1e7), ocupacion: num(c.ocupacion, 0, 1), arranque: (c.arranque || []).slice(0, 24).map((x) => num(x, 0, 1)), garantia: num(c.garantia, 0, 12), parte: num(c.parte, 0, 1), despues: num(c.despues ?? c.parte, 0, 1), salida: { veces: num(c.salida?.veces ?? 6, 0, 30) },
  valor: { m2: num(c.valor?.m2 ?? 0, 0, 1e6), precio: num(c.valor?.precio ?? 0, 0, 1e6), sube: num(c.valor?.sube ?? 0, -0.2, 0.3) },
  alzas: { renta: num(c.alzas?.renta, -0.2, 0.3), gastos: num(c.alzas?.gastos, -0.2, 0.3), sueldos: num(c.alzas?.sueldos, -0.2, 0.3) },
  iva: { usar: c.iva?.usar === true, tasa: num(c.iva?.tasa, 0, 0.3), obra: num(c.iva?.obra, 0, 1e10), regresa: num(c.iva?.regresa ?? 0, 0, 36) }, carga: num(c.carga, 1, 3),
  usa: num(c.usa ?? c.colchon, 0, 1), series: { parte: num(c.series?.parte ?? 0, 0, 0.6), tasa: num(c.series?.tasa ?? 0, 0, 0.3), toma: num(c.series?.toma ?? 1, 0, 1), mes: num(c.series?.mes ?? 120, 12, 240), banco: { tasa: num(c.series?.banco?.tasa ?? 0.1, 0, 0.4), meses: num(c.series?.banco?.meses ?? 120, 12, 300), cubre: num(c.series?.banco?.cubre ?? 1.3, 1, 5) } },
  sueldos: lista(c.sueldos, 40).map((x) => ({ puesto: texto(x.puesto, 80), n: num(x.n, 0, 500), sueldo: num(x.sueldo, 0, 1e6), nota: texto(x.nota, 160) })),
  gastos: lista(c.gastos, 40).map((x) => ({ nombre: texto(x.nombre, 80), ...(x.pct ? { pct: num(x.pct, 0, 1) } : { monto: num(x.monto, 0, 1e8) }), iva: x.iva ? 1 : 0, nota: texto(x.nota, 160) })),
  referencia: { nombre: texto(c.referencia?.nombre, 90), tasa: num(c.referencia?.tasa ?? 0, 0, 1) },
});

async function api(req, env, url) {
  const ruta = url.pathname.slice(5), post = req.method === 'POST';
  if (post && req.headers.get('origin') !== url.origin) return mal('Origen no permitido.', 403);
  if (post && !(req.headers.get('content-type') || '').startsWith('application/json')) return mal('Formato no permitido.', 415);
  if (post && !(await env.LIMITE.limit({ key: ruta + (req.headers.get('cf-connecting-ip') || '') })).success) return mal('Recibimos muchos envíos seguidos. Espera un minuto e inténtalo otra vez.', 429);

  if (ruta === 'sesion' && post) {
    const { pase, clave } = await req.json(), q = await verificarPase(pase, url.hostname, env.JWKS_PRUEBA);
    if (!q) return mal('Tu sesión no es válida. Entra otra vez.', 401);
    const correo = q.email.toLowerCase();
    // Si se registró con otro correo en este mismo navegador, su solicitud se liga a la cuenta con la que entró
    if (clave && !(await deQuien(env, correo))) await env.DB.prepare('UPDATE solicitudes SET cuenta = ?1 WHERE clave = ?2 AND cuenta IS NULL').bind(correo, await huella(String(clave))).run();
    const seguro = url.protocol === 'https:' ? '; Secure' : '';
    return json({ ok: true }, 200, { 'set-cookie': `${GALLETA}=${pase}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${Math.max(0, Math.floor(q.exp - Date.now() / 1000))}${seguro}` });
  }
  if (ruta === 'salir' && post) return json({ ok: true }, 200, { 'set-cookie': `${GALLETA}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0` });

  if (ruta === 'constancia' && post) return fideicomiso.constancia(req, env);
  if (ruta === 'invitacion' && post) return invitaciones.invitacion(req, env);
  const yo = await quienEs(req, env, url);
  if (ruta === 'solicitud' && post) return solicitar(req, env, null);
  if (!yo) return mal('Entra con tu cuenta.', 401);
  if (ruta === 'mia') return json({ yo, solicitud: publica(await deQuien(env, yo.correo)) || null });
  if (ruta === 'mia/solicitud' && post) return (await deQuien(env, yo.correo)) ? mal('Ya tienes una solicitud.', 409) : solicitar(req, env, yo);
  if (ruta === 'mia/borrar' && post) { const s = await deQuien(env, yo.correo); if (s) await env.DB.prepare('DELETE FROM solicitudes WHERE id = ?').bind(s.id).run(); return json({ ok: true }); }

  if (ruta.startsWith('app/')) return residente.app(ruta.slice(4), post, req, env, url, yo);
  if (ruta === 'inversion') {
    if (!yo.inversion) return mal('Tu cuenta no tiene acceso.', 403);
    const datos = await env.ACCESO.get('inversion', 'json'); if (!datos) return mal('Todavía no hay una corrida guardada.', 404);
    if (!yo.admin) delete datos.referencia;
    return json({ yo, datos });
  }
  if (!yo.admin) return mal('Tu cuenta no tiene acceso.', 403);
  if (ruta.startsWith('cabina/')) return residente.cabina(ruta.slice(7), post, req, env, url);
  const r = ruta.startsWith('admin/') && (await residente.admin(ruta.slice(6), post, req, env) || await fideicomiso.admin(ruta.slice(6), post, req, env) || await invitaciones.admin(ruta.slice(6), post, req, env)); if (r) return r;
  if (ruta === 'admin/inversion' && post) {
    let datos; try { datos = limpia(await req.json()); } catch { return mal('Hay un número vacío o fuera de rango. Revísalo y guarda otra vez.'); }
    await env.ACCESO.put('inversion', JSON.stringify(datos)); return json({ ok: true, datos });
  }
  if (ruta === 'admin/accesos') {
    const { keys } = await env.ACCESO.list({ prefix: 'rol:', limit: 500 }), l = await Promise.all(keys.map(async (k) => [k.name.slice(4), await env.ACCESO.get(k.name)]));
    return json({ accesos: l.filter((x) => x[1] === 'inversionista').map((x) => x[0]) });
  }
  if (ruta === 'admin/acceso' && post) {
    const c = await req.json(), correo = texto(c.correo, 120).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) return mal('Revisa el correo.');
    if ((await env.ACCESO.get('rol:' + correo)) === 'dueno') return mal('Ese correo ya es administrador: ya puede ver la página.', 409);
    if (c.quitar === true) await env.ACCESO.delete('rol:' + correo); else await env.ACCESO.put('rol:' + correo, 'inversionista');
    return json({ ok: true, correo });
  }
  if (ruta === 'admin/solicitudes') {
    const { results } = await env.DB.prepare('SELECT id, folio, creada, correo, cuenta, nombre, telefono, ciudad, personas, mudanza, mensaje, estado, nota, origen, medio, campana, anuncio FROM solicitudes ORDER BY creada DESC LIMIT 2000').all();
    return json({ yo, solicitudes: results });
  }
  if (ruta === 'admin/solicitud' && post) {
    const c = await req.json(); if (!ESTADOS.includes(c.estado)) return mal('Ese estado no existe.');
    const r = await env.DB.prepare('UPDATE solicitudes SET estado = ?2, nota = ?3, actualizada = ?4 WHERE id = ?1').bind(String(c.id), c.estado, String(c.nota ?? '').trim().slice(0, 2000), new Date().toISOString()).run();
    return r.meta.changes ? json({ ok: true }) : mal('Esa solicitud ya no existe.', 404);
  }
  if (ruta === 'admin/borrar' && post) { const { id } = await req.json(); await env.DB.prepare('DELETE FROM solicitudes WHERE id = ?').bind(String(id)).run(); return json({ ok: true }); }
  return mal('No existe.', 404);
}

const PAGINAS = { '/': '/inicio.html', '/ingreso': '/ingreso.html', '/admin': '/admin.html', '/app': '/app.html', '/cabina': '/cabina.html', '/inversionista': '/inversionista.html', '/fideicomiso': '/fideicomiso.html', '/constancia': '/constancia.html', '/invitacion': '/invitacion.html', '/molde': '/molde.html', '/privacidad': '/privacidad.html', '/cuadros': '/cuadros.html' };
const pagina = (env, url, ruta) => env.ASSETS.fetch(new Request(url.origin + ruta));

export default {
  // Cada noche: lo que promete el aviso de privacidad, borrar lo que cumplió 24 meses
  async scheduled(evento, env) { await residente.limpieza(env); await fideicomiso.limpieza(env); await invitaciones.limpieza(env); await env.DB.prepare("DELETE FROM solicitudes WHERE creada < strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-24 months')").run(); },
  async fetch(req, env) {
    const url = new URL(req.url); let ruta;
    try { ruta = decodeURIComponent(url.pathname); } catch { return mal('Dirección no válida.'); }
    if (ruta.includes('..') || ruta.includes('//') || ruta.includes('\\')) return mal('Dirección no válida.');
    try {
      if (ruta.startsWith('/api/')) return await api(req, env, url);
      if (req.method !== 'GET' && req.method !== 'HEAD') return mal('Método no permitido.', 405);
      if (ruta.length > 1 && ruta.endsWith('/')) return Response.redirect(url.origin + ruta.slice(0, -1) + url.search, 301);
      if (/^\/(inicio|index|ingreso|admin|app|cabina|inversionista|fideicomiso|constancia|invitacion|molde|privacidad|cuadros)\.html$/.test(ruta)) return Response.redirect(url.origin + (/inicio|index/.test(ruta) ? '/' : ruta.slice(0, -5)) + url.search, 301);
      if (ruta === '/puerta.html') return Response.redirect(url.origin + '/ingreso', 302);

      const admin = SOLO_ADMIN.test(ruta), socio = DE_INVERSION.test(ruta), cuenta = CON_CUENTA.test(ruta), vive = DE_RESIDENTE.test(ruta), esPagina = !!PAGINAS[ruta];
      let yo = null;
      if (admin || socio || cuenta || vive) {
        yo = await quienEs(req, env, url);
        if (!yo || (admin && !yo.admin) || (socio && !yo.inversion) || (vive && !(await residente.residencia(env, yo)))) {
          if (vive && yo && esPagina) return new Response(null, { status: 302, headers: { location: url.origin + '/ingreso#elevador', 'cache-control': 'no-store' } });       // todavía no vive aquí: ve cómo va a ser
          if (!esPagina) return new Response('Sin acceso', { status: yo ? 403 : 401, headers: { 'cache-control': 'no-store' } });
          const r = await pagina(env, url, '/puerta.html');
          return new Response((await r.text()).replace('data-motivo=""', `data-motivo="${yo ? (socio ? 'sininvitacion' : 'sinacceso') : admin ? 'admin' : vive ? 'app' : socio ? 'inversionista' : 'ingreso'}"`), { status: yo ? 403 : 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-frame-options': 'DENY' } });
        }
      }
      let r = await env.ASSETS.fetch(esPagina ? new Request(url.origin + PAGINAS[ruta], { headers: req.headers }) : req);
      if (ruta === '/privacidad' && r.ok) { const contacto = (await env.ACCESO.get('contacto')) || ''; r = new Response((await r.text()).replaceAll('{{contacto}}', contacto), { headers: { 'content-type': 'text/html; charset=utf-8' } }); }
      const h = new Headers(r.headers);
      h.set('x-content-type-options', 'nosniff'); h.set('referrer-policy', 'strict-origin-when-cross-origin'); h.set('x-frame-options', 'SAMEORIGIN');
      if (admin || socio || cuenta || vive) { h.set('cache-control', 'private, no-cache'); h.set('x-robots-tag', 'noindex'); h.set('vary', 'cookie'); }
      else if (ruta === '/constancia' || ruta === '/invitacion') { h.set('x-robots-tag', 'noindex'); h.set('referrer-policy', 'no-referrer'); h.set('x-frame-options', 'DENY'); }
      else if (ruta.startsWith('/fotos/') && r.ok) h.set('cache-control', 'public, max-age=604800');
      return new Response(r.body, { status: r.status, headers: h });
    } catch (e) { console.error(e && e.message); return ruta.startsWith('/api/') ? mal('Algo falló de nuestro lado. Inténtalo otra vez.', 500) : new Response('Algo falló. Inténtalo otra vez.', { status: 500 }); }
  },
};
