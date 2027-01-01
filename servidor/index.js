// ─────────────────────────────────────────────────────────────────────────────
//  SERVIDOR · quién entra a dónde, y las solicitudes
//    Todos             /  ·  /3d  (el edificio en 3D, con el código del modelo)  ·  /privacidad  ·  /fotos  ·  /recorrido  (el video, desde R2)
//    Con cuenta        /ingreso  (portal del solicitante: precalifica, manda su expediente, paga su cuota de ingreso y escoge su departamento)  ·  /brochure
//    Todos             /ayuda  (la liga del código QR: lleva a cada quien a pedir ayuda en su app, y al personal a su tablero)
//    Residente         /app  (elevador, códigos, rooftop, gimnasio, oficina, cine, consumos, ayuda y mudanza; quién vive dónde está en D1)  ·  también el administrador
//    Personal          /equipo  (tickets, mudanzas y uniformes)  ·  también el administrador, que además da acceso
//    Gerente           /monitores  (los tres tableros de su oficina: tickets, edificio y negocio)  ·  también el administrador, y cada pantalla de pared con su liga
//    Administrador     /galeria  (hasta que la publica; desde entonces, todos)
//    Inversionista     /inversionista  (la corrida; los montos viven en KV)  ·  también el administrador
//    Con su liga       /calendario/<clave>.ics  (los turnos del rooftop y los apartados de cada residente, para su calendario)
//    Con su liga       /constancia  (cada parte del fideicomiso sube la suya; la liga trae la clave)
//    Con su liga       /plano/<id>  (un plano, para el proveedor que lo va a cotizar)  ·  también el administrador, que los ve todos en /admin#planos
//    Con su liga       /invitacion  (el brochure del accionista o del dueño del terreno; ahí mismo contesta)
//    Con su liga       /firma  (el contrato de renta de cada persona autorizada: lo lee y lo firma sin entrar con su cuenta)
//    Administrador     /admin  ·  /fideicomiso  (quién participa y el contrato)  ·  /cabina (el teclado del elevador)  ·  /molde  (con planos, cortes y cuartos de máquinas)  ·  /anuncios
//  Quién es quién vive en KV (ACCESO, llave rol:<correo> = dueno, inversionista, gerente o personal), no aquí: el repo es público.
// ─────────────────────────────────────────────────────────────────────────────
import { verificarPase } from './verificar.js';
import * as residente from './residente.js';
import * as amenidades from './amenidades.js';
import * as avisos from './avisos.js';
import * as consumos from './consumos.js';
import * as codigos from './codigos.js';
import * as fideicomiso from './fideicomiso.js';
import * as invitaciones from './invitaciones.js';
import * as seleccion from './seleccion.js';
import * as firma from './firma.js';
import * as planos from './planos.js';
import * as edificios from './edificios.js';
import * as salida from './salida.js';
import * as equipo from './equipo.js';
import * as ayuda from './ayuda.js';
import * as mudanzas from './mudanzas.js';
import * as monitores from './monitores.js';
import { esDia } from './turnos.js';
import { PASOS, CALIFICA } from '../publico/admin-avance.js';

const AVISO = '2026-12-31', GALLETA = 'di_pase';
const SOLO_ADMIN = /^\/(molde|cuadros|estilos\.css|anuncios\/|admin|cabina|fideicomiso|plano)/;
const DE_RESIDENTE = /^\/app(\/(?!(sw\.js|app\.css)$)|$)/;                         // quien recibe los avisos (sw.js) y los estilos no traen datos: también los usa el tablero del personal
const DE_EQUIPO = /^\/equipo(\/|$)/;
const DE_GERENTE = /^\/monitores(\/|$)/;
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
  return { correo, nombre: q.name || '', foto: q.picture || '', admin: rol === 'dueno', gerente: rol === 'dueno' || rol === 'gerente', personal: rol === 'dueno' || rol === 'gerente' || rol === 'personal', inversion: rol === 'dueno' || rol === 'inversionista' };
}
const deQuien = (env, correo) => env.DB.prepare('SELECT * FROM solicitudes WHERE cuenta = ?1 OR correo = ?1 ORDER BY (cuenta = ?1) DESC, creada LIMIT 1').bind(correo).first();

async function solicitar(req, env, yo) {
  const c = await req.json();
  if (c.sitio) return json({ ok: true });                                     // campo trampa: solo lo llena un robot
  const d = { nombre: texto(c.nombre, 90), correo: yo ? yo.correo : texto(c.correo, 120).toLowerCase(), telefono: texto(c.telefono, 25), ciudad: texto(c.ciudad, 80), personas: texto(c.personas, 20), mudanza: texto(c.mudanza, 40), mensaje: texto(c.mensaje, 600) };
  if (d.nombre.length < 3) return mal('Escribe tu nombre completo.');
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(d.correo)) return mal('Revisa tu correo.');
  if (d.telefono.replace(/\D/g, '').length < 10) return mal('Tu WhatsApp necesita 10 dígitos.');
  if (d.ciudad.length < 3) return mal('Elige tu ciudad o escríbela.');
  if (c.acepto !== true) return mal('Falta aceptar el aviso de privacidad.');
  const id = crypto.randomUUID(), clave = crypto.randomUUID() + crypto.randomUUID(), hoy = new Date().toISOString(), folio = 'DI-' + id.slice(0, 5).toUpperCase();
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
  fecha: new Date(Date.now() - 6 * 3600000).toISOString().slice(0, 10), obra: num(c.obra, 0, 120), partidas: lista(c.partidas, 20).map((x) => [texto(x[0], 90), num(x[1], 0, 1e10)]), colchon: num(c.colchon, 0, 1),
  deptos: num(c.deptos, 1, 5000), renta: num(c.renta, 0, 1e7), ocupacion: num(c.ocupacion, 0, 1), arranque: (c.arranque || []).slice(0, 24).map((x) => num(x, 0, 1)), garantia: num(c.garantia, 0, 12), parte: num(c.parte, 0, 1), despues: num(c.despues ?? c.parte, 0, 1), salida: { veces: num(c.salida?.veces ?? 6, 0, 30) },
  valor: { m2: num(c.valor?.m2 ?? 0, 0, 1e6), precio: num(c.valor?.precio ?? 0, 0, 1e6), sube: num(c.valor?.sube ?? 0, -0.2, 0.3) },
  alzas: { renta: num(c.alzas?.renta, -0.2, 0.3), gastos: num(c.alzas?.gastos, -0.2, 0.3), sueldos: num(c.alzas?.sueldos, -0.2, 0.3) },
  iva: { usar: c.iva?.usar === true, tasa: num(c.iva?.tasa, 0, 0.3), obra: num(c.iva?.obra, 0, 1e10), regresa: num(c.iva?.regresa ?? 0, 0, 36) }, carga: num(c.carga, 1, 3),
  usa: num(c.usa ?? c.colchon, 0, 1),
  contable: { terreno: num(c.contable?.terreno ?? 0, 0, 1e10), edificio: num(c.contable?.edificio ?? 50, 1, 100), muebles: num(c.contable?.muebles ?? 12, 1, 100), fiscalEdificio: num(c.contable?.fiscalEdificio ?? 0.05, 0.01, 1), fiscalMuebles: num(c.contable?.fiscalMuebles ?? 0.1, 0.01, 1), renueva: num(c.contable?.renueva ?? 12, 1, 100), isr: num(c.contable?.isr ?? 0.3, 0, 0.6), arrastra: num(c.contable?.arrastra ?? 10, 0, 40) },
  sueldos: lista(c.sueldos, 40).map((x) => ({ puesto: texto(x.puesto, 80), n: num(x.n, 0, 500), sueldo: num(x.sueldo, 0, 1e6), nota: texto(x.nota, 160) })),
  gastos: lista(c.gastos, 40).map((x) => ({ nombre: texto(x.nombre, 80), ...(x.pct ? { pct: num(x.pct, 0, 1) } : { monto: num(x.monto, 0, 1e8) }), iva: x.iva ? 1 : 0, nota: texto(x.nota, 160) })),
  referencia: { nombre: texto(c.referencia?.nombre, 90), tasa: num(c.referencia?.tasa ?? 0, 0, 1) },
});

// En qué paso vamos con cada constructora. Se guarda aparte de su ficha, para poder cambiar la investigación sin perder lo escrito
async function constructores(post, req, env, yo) {
  if (!post) { const { results } = await env.DB.prepare('SELECT * FROM constructores').all(); return json({ avance: Object.fromEntries(results.map((x) => [x.id, x])) }); }
  const c = await req.json(), id = texto(c.id, 40), p = await env.ACCESO.get('proyecto', 'json'), dia = texto(c.dia, 10), notas = String(c.notas ?? '').replace(/\r/g, '').trim();
  if (!p?.constructores?.secciones.some((s) => s.b.some((b) => b.k === 'fichas' && b.l.some((x) => x.id === id)))) return mal('Esa constructora no existe.', 404);
  if (!PASOS.some(([k]) => k === c.paso)) return mal('Escoge en qué paso van.');
  if (dia && !esDia(dia)) return mal('Revisa la fecha.');
  if (notas.length > 4000) return mal('Las notas pasan de 4,000 letras.');
  let nota; try { nota = CALIFICA.map(([k]) => (c[k] ? num(c[k], 1, 5) : null)); } catch { return mal('La calificación va del 1 al 5.'); } if (nota.some((x) => x && !Number.isInteger(x))) return mal('La calificación va del 1 al 5.');
  const l = [id, c.paso, ...nota, texto(c.persona, 160), texto(c.sigue, 200), dia || null, notas, yo.correo, new Date().toISOString(), c.antes ? String(c.antes) : null], campos = ['paso', 'acabados', 'estructura', 'gente', 'respaldo', 'persona', 'sigue', 'dia', 'notas', 'quien', 'cuando'];
  const a = await env.DB.prepare(`INSERT INTO constructores (id, ${campos.join(', ')}) VALUES (?1${campos.map((_, i) => `, ?${i + 2}`).join('')}) ON CONFLICT (id) DO UPDATE SET ${campos.map((k) => `${k} = excluded.${k}`).join(', ')} WHERE constructores.cuando IS ?13 RETURNING *`).bind(...l).first();
  return a ? json({ avance: a }) : mal('Alguien más guardó esta ficha después de que la abriste. Copia lo que escribiste y vuelve a cargar la página.', 409);
}

// La galería la ve solo el administrador hasta que la publica
const galeriaAbierta = async (env) => (await env.ACCESO.get('galeria')) === 'publica';

async function api(req, env, url) {
  const ruta = url.pathname.slice(5), post = req.method === 'POST';
  if (ruta === 'sensores' && post) return monitores.sensores(req, env);
  if (ruta === 'lecturas' && post) return consumos.lecturas(req, env);              // lo manda el equipo del edificio, no un navegador: entra con su llave
  if (post && req.headers.get('origin') !== url.origin) return mal('Origen no permitido.', 403);
  if (post && ruta !== 'mia/archivo' && ruta !== 'cabina/foto' && !(req.headers.get('content-type') || '').startsWith('application/json')) return mal('Formato no permitido.', 415);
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
  if (ruta === 'galeria' && !post) { const publica = await galeriaAbierta(env); return publica || yo?.admin ? json({ publica, admin: !!yo?.admin }) : mal('Entra con tu cuenta.', yo ? 403 : 401); }
  if (ruta === 'firma' && post) return firma.porLiga(req, env, yo);                 // la liga personal de firma: quien la tiene lee y firma su contrato
  if (/^monitores(\/|$)/.test(ruta)) return monitores.api(ruta.slice(10), post, req, env, url, yo);      // también entra la pantalla de pared, con su liga
  if (!yo) return mal('Entra con tu cuenta.', 401);
  // Quien borró su solicitud conserva su contrato firmado: por eso se dice aparte si tiene uno
  if (ruta === 'mia') { await seleccion.avanza(env); const s = await deQuien(env, yo.correo); return json({ yo, solicitud: await seleccion.publica(env, s), ...(s ? {} : { contrato: await firma.estado(env, yo.correo) }) }); }
  if (ruta === 'mia/solicitud' && post) return (await deQuien(env, yo.correo)) ? mal('Ya tienes una solicitud.', 409) : solicitar(req, env, yo);
  if (ruta === 'mia/borrar' && post) { const s = await deQuien(env, yo.correo); if (s) await seleccion.borra(env, s.id); return json({ ok: true }); }
  if (ruta === 'mia/contrato' && !post) return firma.contrato(env, yo, await deQuien(env, yo.correo));
  if (ruta.startsWith('mia/') && post) return seleccion.mia(ruta.slice(4), req, env, url, yo, deQuien);
  if (ruta.startsWith('archivo/') && !post) return seleccion.archivo(ruta.slice(8), env, yo, deQuien);

  if (ruta.startsWith('app/')) return residente.app(ruta.slice(4), post, req, env, url, yo);
  if (ruta.startsWith('equipo/')) return equipo.api(ruta.slice(7), post, req, env, url, yo);
  if (ruta === 'inversion') {
    if (!yo.inversion) return mal('Tu cuenta no tiene acceso.', 403);
    const datos = await env.ACCESO.get('inversion', 'json'); if (!datos) return mal('Todavía no hay una corrida guardada.', 404);
    if (!yo.admin) delete datos.referencia;
    return json({ yo, datos });
  }
  if (!yo.admin) return mal('Tu cuenta no tiene acceso.', 403);
  if (ruta.startsWith('cabina/')) return residente.cabina(ruta.slice(7), post, req, env, url);
  const r = ruta.startsWith('admin/') && (await edificios.admin(ruta.slice(6), post, req, env) || await salida.admin(ruta.slice(6), post, req, env, yo) || await residente.admin(ruta.slice(6), post, req, env) || await amenidades.admin(ruta.slice(6), post, req, env, url) || await consumos.admin(ruta.slice(6), post, req, env, url) || await monitores.admin(ruta.slice(6), post, req, env, url) || await fideicomiso.admin(ruta.slice(6), post, req, env, yo) || await firma.admin(ruta.slice(6), post, req, env, yo) || await invitaciones.admin(ruta.slice(6), post, req, env) || await seleccion.admin(ruta.slice(6), post, req, env, url, yo) || await planos.admin(ruta.slice(6), post, req, env, url)); if (r) return r;
  // El lote, los constructores y sus fotos: en KV, nunca en el repositorio ni en la página pública
  if (ruta === 'admin/proyecto' && !post) return json({ proyecto: await env.ACCESO.get('proyecto', 'json') });
  if (ruta === 'admin/constructores') return constructores(post, req, env, yo);
  if (ruta.startsWith('admin/imagen/') && !post) {
    const n = ruta.slice(13), f = /^[a-z0-9-]{1,40}$/.test(n) && await env.ACCESO.get('imagen:' + n, 'arrayBuffer'); if (!f) return mal('No existe.', 404);
    return new Response(f, { headers: { 'content-type': 'image/jpeg', 'cache-control': 'private, no-store', 'x-content-type-options': 'nosniff', 'x-robots-tag': 'noindex' } });
  }
  if (ruta === 'admin/inversion' && post) {
    let datos; try { datos = limpia(await req.json()); } catch { return mal('Hay un número vacío o fuera de rango. Revísalo y guarda otra vez.'); }
    await env.ACCESO.put('inversion', JSON.stringify(datos)); return json({ ok: true, datos });
  }
  if (ruta === 'admin/galeria' && post) { const publica = (await req.json()).publica === true; if (publica) await env.ACCESO.put('galeria', 'publica'); else await env.ACCESO.delete('galeria'); return json({ publica, admin: true }); }
  if (ruta === 'admin/accesos') {
    const { keys } = await env.ACCESO.list({ prefix: 'rol:', limit: 500 }), l = await Promise.all(keys.map(async (k) => [k.name.slice(4), await env.ACCESO.get(k.name)]));
    return json({ accesos: l.filter((x) => x[1] === 'inversionista').map((x) => x[0]) });
  }
  if (ruta === 'admin/acceso' && post) {
    const c = await req.json(), correo = texto(c.correo, 120).toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(correo)) return mal('Revisa el correo.');
    const rol = await env.ACCESO.get('rol:' + correo); if (rol === 'dueno') return mal('Ese correo ya es administrador: ya puede ver la página.', 409); if (rol === 'personal' || rol === 'gerente') return mal('Ese correo es del personal. Usa otro.', 409);
    if (c.quitar === true) await env.ACCESO.delete('rol:' + correo); else await env.ACCESO.put('rol:' + correo, 'inversionista');
    return json({ ok: true, correo });
  }
  return mal('No existe.', 404);
}

const PAGINAS = { '/': '/inicio.html', '/ingreso': '/ingreso.html', '/admin': '/admin.html', '/app': '/app.html', '/equipo': '/equipo.html', '/cabina': '/cabina.html', '/inversionista': '/inversionista.html', '/fideicomiso': '/fideicomiso.html', '/constancia': '/constancia.html', '/invitacion': '/invitacion.html', '/firma': '/firma.html', '/molde': '/molde.html', '/3d': '/tresde.html', '/privacidad': '/privacidad.html', '/cuadros': '/cuadros.html', '/galeria': '/galeria.html', '/monitores': '/monitores.html' };
const pagina = (env, url, ruta) => env.ASSETS.fetch(new Request(url.origin + ruta));

// El recorrido y los clips de los anuncios salen de R2 por partes: arrancan rápido, dejan adelantar y el iPhone los acepta
async function video(req, env, ruta) {
  const m = /^\/(?:recorrido\/(celular|hd|4k)|anuncios\/(clips\/(?:c[1-9]-[a-z]+-(?:9x16|4x5)|ig\/v\d\d-(?:3x4|9x16))(?:-sin-musica)?))\.mp4$/.exec(ruta); if (!m) return new Response('No existe', { status: 404, headers: { 'cache-control': 'no-store' } });
  const llave = (m[1] || m[2]) + '.mp4', h = new Headers({ 'accept-ranges': 'bytes', 'content-type': 'video/mp4', 'cache-control': m[1] ? 'public, max-age=86400' : 'private, no-cache', 'x-content-type-options': 'nosniff' });
  if (m[2]) { h.set('x-robots-tag', 'noindex'); h.set('vary', 'cookie'); }
  const cabeza = await env.VIDEOS.head(llave); if (!cabeza) return new Response('No existe', { status: 404, headers: { 'cache-control': 'no-store' } });
  const total = cabeza.size, p = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') || ''); h.set('etag', cabeza.httpEtag);
  let de = 0, a = total - 1, estado = 200; const pedido = req.headers.get('if-range');
  if (p && (p[1] || p[2]) && (!pedido || pedido === cabeza.httpEtag)) {
    if (p[1]) { de = +p[1]; if (p[2]) a = Math.min(+p[2], total - 1); } else de = Math.max(0, total - +p[2]);
    if (de > a) { h.set('content-range', `bytes */${total}`); return new Response(null, { status: 416, headers: h }); }
    estado = 206; h.set('content-range', `bytes ${de}-${a}/${total}`);
  } else if (req.headers.get('if-none-match') === cabeza.httpEtag) return new Response(null, { status: 304, headers: h });
  h.set('content-length', String(a - de + 1));
  if (req.method === 'HEAD') return new Response(null, { status: estado, headers: h });
  const o = await env.VIDEOS.get(llave, { range: { offset: de, length: a - de + 1 } });
  return o ? new Response(o.body, { status: estado, headers: h }) : new Response('No existe', { status: 404 });
}

export default {
  // Cada noche, lo que promete el aviso de privacidad. A las 6 de la tarde y a las 9 de la mañana, a quién le toca el rooftop
  async scheduled(evento, env) {
    if (evento.cron === '0 0 * * *' || evento.cron === '0 15 * * *') {
      const cuando = evento.cron === '0 0 * * *' ? 'mañana' : 'hoy'; await avisos.reparte(env, cuando, residente.residencia, residente.turnos); return mudanzas.reparte(env, cuando);
    }
    await residente.limpieza(env); await codigos.limpieza(env); await consumos.limpieza(env); await fideicomiso.limpieza(env); await invitaciones.limpieza(env); await seleccion.limpieza(env); await ayuda.limpieza(env); await mudanzas.limpieza(env); await monitores.limpieza(env);
  },
  async fetch(req, env0, ctx) {
    const env = { ...env0, luego: (p) => ctx.waitUntil(p.catch((e) => console.error('aviso', e.message))) };        // lo que no tiene que esperar la persona
    const url = new URL(req.url); let ruta;
    try { ruta = decodeURIComponent(url.pathname); } catch { return mal('Dirección no válida.'); }
    if (ruta.includes('..') || ruta.includes('//') || ruta.includes('\\')) return mal('Dirección no válida.');
    try {
      if (ruta.startsWith('/api/')) return await api(req, env, url);
      if (req.method !== 'GET' && req.method !== 'HEAD') return mal('Método no permitido.', 405);
      if (ruta.startsWith('/recorrido/') && ruta.endsWith('.mp4')) return await video(req, env, ruta);
      if (ruta.startsWith('/calendario/')) return await avisos.calendario(env, ruta.slice(12).replace(/\.ics$/, ''), residente.residencia, residente.turnos, amenidades.mios);
      if (ruta.length > 1 && ruta.endsWith('/')) return Response.redirect(url.origin + ruta.slice(0, -1) + url.search, 301);
      if (/^\/(inicio|index|ingreso|admin|app|equipo|cabina|inversionista|fideicomiso|constancia|invitacion|firma|molde|tresde|privacidad|cuadros|galeria|monitores)\.html$/.test(ruta)) return Response.redirect(url.origin + (/inicio|index/.test(ruta) ? '/' : /tresde/.test(ruta) ? '/3d' : ruta.slice(0, -5)) + url.search, 301);
      // El código QR de los cuadros y los uniformes. Va en mayúsculas para que sus cuadritos sean más grandes y se lea de más lejos
      if (/^\/ayuda$/i.test(ruta)) {
        const yo = await quienEs(req, env, url), a = yo && ((await residente.residencia(env, yo)) ? '/app#ayuda' : yo.personal ? '/equipo#tickets' : ''); if (a) return new Response(null, { status: 302, headers: { location: url.origin + a, 'cache-control': 'no-store' } });
        return new Response((await (await pagina(env, url, '/puerta.html')).text()).replace('data-motivo=""', `data-motivo="${yo ? 'sinayuda' : 'ayuda'}"`), { status: yo ? 403 : 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-frame-options': 'DENY' } });
      }
      if (ruta === '/puerta.html' || ruta === '/plano.html') return Response.redirect(url.origin + '/ingreso', 302);

      const gal = /^\/galeria(\/|$)/.test(ruta), abierta = gal && await galeriaAbierta(env);
      const admin = SOLO_ADMIN.test(ruta) || (gal && !abierta), socio = DE_INVERSION.test(ruta), cuenta = CON_CUENTA.test(ruta), vive = DE_RESIDENTE.test(ruta), staff = DE_EQUIPO.test(ruta), jefe = DE_GERENTE.test(ruta), esPlano = planos.RUTA.exec(ruta), destino = esPlano?.[1] ? '/plano.html' : PAGINAS[ruta], esPagina = !!destino;
      const conLiga = !!esPlano && url.searchParams.has('k') && await planos.vale(env, esPlano[1] || esPlano[2], url.searchParams.get('k'));
      let yo = null;
      if (conLiga); else if (admin || socio || cuenta || vive || staff || jefe) {
        yo = await quienEs(req, env, url);
        if (jefe && !yo?.gerente && await monitores.pantalla(req, env)); else if (!yo || (admin && !yo.admin) || (socio && !yo.inversion) || (staff && !yo.personal) || (jefe && !yo.gerente) || (vive && !(await residente.residencia(env, yo)))) {
          if (vive && yo && esPagina) return new Response(null, { status: 302, headers: { location: url.origin + '/ingreso#elevador', 'cache-control': 'no-store' } });       // todavía no vive aquí: ve cómo va a ser
          if (!esPagina) return new Response('Sin acceso', { status: yo ? 403 : 401, headers: { 'cache-control': 'no-store' } });
          const r = await pagina(env, url, '/puerta.html');
          return new Response((await r.text()).replace('data-motivo=""', `data-motivo="${yo ? (socio ? 'sininvitacion' : staff ? 'sinequipo' : jefe ? 'sinmonitores' : 'sinacceso') : esPlano && url.searchParams.has('k') ? 'plano' : admin ? 'admin' : vive ? 'app' : staff ? 'equipo' : jefe ? 'monitores' : socio ? 'inversionista' : 'ingreso'}"`), { status: yo ? 403 : 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex', 'x-frame-options': 'DENY' } });
        }
      }
      if (ruta.startsWith('/anuncios/clips/')) return await video(req, env, ruta);          // ya pasó la revisión: solo administradores
      // Si el administrador quita la galería de la vista, la portada tampoco enseña su botón. Va sin etag: así nadie se queda con la versión anterior
      const sinGaleria = ruta === '/' && !(await galeriaAbierta(env));
      let r = await env.ASSETS.fetch(esPagina ? new Request(url.origin + destino, sinGaleria ? {} : { headers: req.headers }) : req);
      if (sinGaleria && r.ok) r = new HTMLRewriter().on('[data-galeria]', { element: (e) => { e.remove(); } }).transform(r);
      if (ruta === '/privacidad' && r.ok) { const contacto = (await env.ACCESO.get('contacto')) || ''; r = new Response((await r.text()).replaceAll('{{contacto}}', contacto), { headers: { 'content-type': 'text/html; charset=utf-8' } }); }
      const h = new Headers(r.headers);
      if (sinGaleria) { h.delete('etag'); h.delete('content-length'); }
      h.set('x-content-type-options', 'nosniff'); h.set('referrer-policy', 'strict-origin-when-cross-origin'); h.set('x-frame-options', 'SAMEORIGIN');
      if (admin || socio || cuenta || vive || staff || jefe) { h.set('cache-control', 'private, no-cache'); h.set('x-robots-tag', 'noindex'); h.set('vary', 'cookie'); if (esPlano) h.set('referrer-policy', 'no-referrer'); }
      else if (ruta === '/constancia' || ruta === '/invitacion' || ruta === '/firma') { h.set('x-robots-tag', 'noindex'); h.set('referrer-policy', 'no-referrer'); h.set('x-frame-options', 'DENY'); }
      else if (/^\/(src|vendor|arte)\//.test(ruta) && r.ok) h.set('cache-control', 'public, no-cache');          // se guarda, pero siempre pregunta si cambió: los módulos deben ir parejos
      else if (gal && r.ok) h.set('cache-control', 'no-cache');                               // si se quita de la vista, deja de verse ese mismo día
      else if (/^\/(fotos|giro|recorrido)\//.test(ruta) && r.ok) h.set('cache-control', 'public, max-age=604800');
      // El iPhone pide el video por partes y no lo reproduce si se le entrega completo
      const parte = ruta.endsWith('.mp4') && r.status === 200 && /^bytes=(\d+)-(\d*)$/.exec(req.headers.get('range') || '');
      if (parte) {
        const todo = await r.arrayBuffer(), de = +parte[1], a = Math.min(parte[2] ? +parte[2] : Infinity, todo.byteLength - 1); h.set('accept-ranges', 'bytes');
        if (de > a) { h.set('content-range', `bytes */${todo.byteLength}`); h.delete('content-length'); return new Response(null, { status: 416, headers: h }); }
        h.set('content-range', `bytes ${de}-${a}/${todo.byteLength}`); h.set('content-length', a - de + 1);
        return new Response(todo.slice(de, a + 1), { status: 206, headers: h });
      }
      return new Response(r.body, { status: r.status, headers: h });
    } catch (e) { console.error(e && e.message); return ruta.startsWith('/api/') ? mal('Algo falló de nuestro lado. Inténtalo otra vez.', 500) : new Response('Algo falló. Inténtalo otra vez.', { status: 500 }); }
  },
};
