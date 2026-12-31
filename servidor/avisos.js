// ─────────────────────────────────────────────────────────────────────────────
//  AVISOS · le recuerda a cada quien que le toca el rooftop: la tarde anterior y la mañana de su día, en su celular.
//  También los del personal (tickets y mudanzas) y los de cada ticket, cuando ya quedó.
//  También su calendario: una liga personal que trae sus turnos de todo el año y lo que tenga apartado.
//  Los avisos van cifrados de aquí al celular (RFC 8291) y firmados (RFC 8292). No pasan por ningún proveedor nuestro.
// ─────────────────────────────────────────────────────────────────────────────
import { TERRAZAS, instante, leToca, local, masDias, ventana } from './turnos.js';
import { DEMO, lugar } from './edificios.js';

const SITIO = 'https://departamento.capitaltorreon.com', json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (error, estado = 400) => json({ error }, estado), T = new TextEncoder(), iso = () => new Date().toISOString();
const a64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const de64 = (t) => Uint8Array.from(atob(String(t).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const junta = (...l) => { const r = new Uint8Array(l.reduce((n, x) => n + x.length, 0)); let i = 0; for (const x of l) { r.set(x, i); i += x.length; } return r; };
const EC = { name: 'ECDSA', namedCurve: 'P-256' }, DH = { name: 'ECDH', namedCurve: 'P-256' };

// Solo los servicios de avisos de los navegadores: nadie puede usar esto para que el servidor llame a otra dirección
const SERVICIOS = /(^|\.)(fcm\.googleapis\.com|push\.services\.mozilla\.com|push\.apple\.com|notify\.windows\.com)$/;
const sirve = (u) => { try { const x = new URL(u); return x.protocol === 'https:' && !x.port && u.length < 1000 && SERVICIOS.test(x.hostname); } catch { return false; } };

async function llave(env) {
  const lee = () => env.DB.prepare("SELECT valor FROM llaves WHERE id = 'avisos'").first();
  let x = await lee(); if (!x) { const k = await crypto.subtle.generateKey(EC, true, ['sign', 'verify']); await env.DB.prepare("INSERT INTO llaves (id, valor) VALUES ('avisos', ?) ON CONFLICT DO NOTHING").bind(JSON.stringify(await crypto.subtle.exportKey('jwk', k.privateKey))).run(); x = await lee(); }
  const { kty, crv, x: X, y, d } = JSON.parse(x.valor); return { publica: a64(junta(new Uint8Array([4]), de64(X), de64(y))), privada: await crypto.subtle.importKey('jwk', { kty, crv, x: X, y, d }, EC, false, ['sign']) };
}
const hkdf = async (sal, base, info, n) => new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, await crypto.subtle.importKey('raw', base, 'HKDF', false, ['deriveBits']), n * 8));
async function cifra(s, texto) {
  const suya = de64(s.p256dh), mia = await crypto.subtle.generateKey(DH, true, ['deriveBits']), pub = new Uint8Array(await crypto.subtle.exportKey('raw', mia.publicKey)), sal = crypto.getRandomValues(new Uint8Array(16));
  const comun = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', suya, DH, false, []) }, mia.privateKey, 256));
  const base = await hkdf(de64(s.auth), comun, junta(T.encode('WebPush: info\0'), suya, pub), 32), k = await crypto.subtle.importKey('raw', await hkdf(sal, base, T.encode('Content-Encoding: aes128gcm\0'), 16), 'AES-GCM', false, ['encrypt']);
  const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: await hkdf(sal, base, T.encode('Content-Encoding: nonce\0'), 12) }, k, junta(T.encode(texto), new Uint8Array([2])));
  return junta(sal, new Uint8Array([0, 0, 16, 0, 65]), pub, new Uint8Array(c));
}
async function manda(env, s, aviso, nueva) {
  const k = await llave(env), t = `${a64(T.encode('{"typ":"JWT","alg":"ES256"}'))}.${a64(T.encode(JSON.stringify({ aud: new URL(s.endpoint).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: SITIO })))}`, firma = a64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.privada, T.encode(t)));
  const r = await fetch(s.endpoint, { method: 'POST', headers: { authorization: `vapid t=${t}.${firma}, k=${k.publica}`, 'content-encoding': 'aes128gcm', 'content-type': 'application/octet-stream', ttl: '43200', urgency: 'normal' }, body: await cifra(s, JSON.stringify(aviso)) });
  if (nueva && r.status === 410) return null;                                      // recién hecha, tarda unos segundos en existir: no se borra
  if (r.status === 404 || r.status === 410) await env.DB.prepare('DELETE FROM avisos WHERE endpoint = ?').bind(s.endpoint).run();      // quitó la app o apagó los avisos
  else if (!r.ok) console.error('aviso', r.status, new URL(s.endpoint).hostname);
  return r.ok;
}

// A los celulares de una persona. `ruta` es a dónde lleva al tocarlo
const reparteA = (env, l, aviso) => Promise.all(l.map((s) => manda(env, s, aviso).catch((e) => console.error('aviso', e.message))));
export async function aPersona(env, correo, aviso) { if (!correo) return; await reparteA(env, (await env.DB.prepare('SELECT * FROM avisos WHERE correo = ?').bind(correo).all()).results, aviso); }
// Al personal que lo pidió desde su tablero. Lo del departamento de muestra solo le llega al administrador
export async function alEquipo(env, aviso, muestra = false) {
  const { results } = await env.DB.prepare('SELECT * FROM avisos WHERE equipo = 1').all(), roles = new Map(await Promise.all([...new Set(results.map((s) => s.correo))].map(async (c) => [c, await env.ACCESO.get('rol:' + c)])));
  await reparteA(env, results.filter((s) => roles.get(s.correo) === 'dueno' || (!muestra && ['personal', 'gerente'].includes(roles.get(s.correo)))), aviso);
}

const leeSub = (c) => { const s = { endpoint: String(c.endpoint), p256dh: String(c.keys?.p256dh), auth: String(c.keys?.auth) }; try { return sirve(s.endpoint) && de64(s.p256dh).length === 65 && de64(s.auth).length === 16 ? s : null; } catch { return null; } };
export async function equipo(ruta, post, c, env, yo) {
  if (ruta === 'avisos' && !post) return json({ llave: (await llave(env)).publica });
  if (ruta === 'avisos/estado' && post) return json({ si: !!(await env.DB.prepare('SELECT 1 FROM avisos WHERE endpoint = ? AND correo = ? AND equipo = 1').bind(String(c.endpoint), yo.correo).first()) });
  if (ruta === 'avisos/quitar' && post) { await env.DB.prepare('UPDATE avisos SET equipo = 0 WHERE endpoint = ? AND correo = ?').bind(String(c.endpoint), yo.correo).run(); return json({ ok: true }); }
  if (ruta !== 'avisos' || !post) return null;
  const s = leeSub(c); if (!s) return mal('Este navegador no recibe avisos.');
  await env.DB.prepare('INSERT INTO avisos (endpoint, correo, p256dh, auth, creado, equipo) VALUES (?1,?2,?3,?4,?5,1) ON CONFLICT (endpoint) DO UPDATE SET correo = ?2, p256dh = ?3, auth = ?4, equipo = 1').bind(s.endpoint, yo.correo, s.p256dh, s.auth, iso()).run();
  let llego = null; for (let i = 0; i < 5 && llego === null; i++) { if (i) await new Promise((si) => setTimeout(si, 1500)); llego = await manda(env, s, { titulo: 'Listo, así te vamos a avisar', texto: 'Cuando entre un ticket o se agende una mudanza.', ruta: '/equipo#tickets', tag: 'equipo' }, true).catch(() => false); }
  return json({ ok: true, llego: !!llego });
}

const h12 = (h) => `${h % 12 || 12} ${h % 24 < 12 ? 'a.m.' : 'p.m.'}`, bonito = (dia) => new Date(dia + 'T12:00:00Z').toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long', timeZone: 'UTC' }).replace(',', '');
export async function app(ruta, post, c, env, yo, hoy, turnos) {
  if (ruta === 'avisos' && !post) return json({ llave: (await llave(env)).publica });
  if (ruta === 'avisos' && post) {
    const s = leeSub(c); if (!s) return mal('Este navegador no recibe avisos.');
    await env.DB.prepare('INSERT INTO avisos (endpoint, correo, p256dh, auth, creado) VALUES (?1,?2,?3,?4,?5) ON CONFLICT (endpoint) DO UPDATE SET equipo = CASE WHEN correo = ?2 THEN equipo ELSE 0 END, correo = ?2, p256dh = ?3, auth = ?4').bind(s.endpoint, yo.correo, s.p256dh, s.auth, iso()).run();
    if (c.callado === true) return json({ ok: true });
    // El primero sale en este momento: así se ve que sí llegan
    const t = (await turnos(env, yo)).turnos.find((x) => x.estado === 'tuyo' && !x.cedido);
    const aviso = { titulo: 'Listo, así te vamos a avisar', texto: t ? `Tu próximo rooftop es el ${bonito(t.dia)}: ${t.terraza}.` : 'Cuando te toque el rooftop y cuando quede un ticket.' };
    let llego = null; for (let i = 0; i < 5 && llego === null; i++) { if (i) await new Promise((si) => setTimeout(si, 1500)); llego = await manda(env, s, aviso, true).catch(() => false); }
    return json({ ok: true, llego: !!llego });
  }
  if (ruta === 'avisos/quitar' && post) { await env.DB.prepare('DELETE FROM avisos WHERE endpoint = ? AND correo = ?').bind(String(c.endpoint), yo.correo).run(); return json({ ok: true }); }
  if (ruta === 'calendario' && post) {
    const clave = a64(crypto.getRandomValues(new Uint8Array(24)));
    await env.DB.prepare(`INSERT INTO calendarios (correo, clave, creado) VALUES (?1,?2,?3) ON CONFLICT (correo) DO ${c.nueva === true ? 'UPDATE SET clave = ?2, creado = ?3' : 'NOTHING'}`).bind(yo.correo, clave, iso()).run();
    return json({ ruta: `/calendario/${(await env.DB.prepare('SELECT clave FROM calendarios WHERE correo = ?').bind(yo.correo).first()).clave}.ics` });
  }
  return null;
}

// Dos veces al día. A las 6 de la tarde, a quien le toca mañana; a las 9 de la mañana, a quien le toca hoy
export async function reparte(env, cuando, residencia, turnos) {
  const hoy = local().dia, dia = cuando === 'mañana' ? masDias(hoy, 1) : hoy, marca = `${dia} ${cuando}`;
  const [s, r] = (await env.DB.batch([env.DB.prepare('SELECT a.*, r.depto FROM avisos a LEFT JOIN residentes r ON r.correo = a.correo WHERE a.ultimo IS NOT ?').bind(marca), env.DB.prepare('SELECT tomo FROM rooftop WHERE dia = ? AND tomo IS NOT NULL').bind(dia)])).map((x) => x.results), tomaron = new Set(r.map((x) => x.tomo));
  await Promise.all(s.filter((x) => { const k = x.depto || DEMO; return tomaron.has(k) || leToca(lugar(k).depto, dia); }).map(async (x) => {
    try {
      const yo = await residencia(env, { correo: x.correo, admin: (await env.ACCESO.get('rol:' + x.correo)) === 'dueno' }); if (!yo) return;
      const t = (await turnos(env, { correo: x.correo, ...yo })).turnos.find((y) => y.dia === dia && y.estado === 'tuyo' && !y.cedido); if (!t) return;
      // Se marca antes de mandarlo: si la tarea se repite, no llega dos veces
      if (!(await env.DB.prepare('UPDATE avisos SET ultimo = ?1 WHERE endpoint = ?2 AND ultimo IS NOT ?1').bind(marca, x.endpoint).run()).meta.changes) return;
      await manda(env, x, { titulo: cuando === 'mañana' ? 'Mañana te toca el rooftop' : 'Hoy te toca el rooftop', texto: `${t.terraza}. Desde las ${h12(new Date(ventana(dia)[0] - 6 * 3600000).getUTCHours())}${t.alberca ? `, con el agua a ${t.grados} °C` : ''}.` });
    } catch (e) { console.error('aviso', e.message); }
  }));
}

// ── Calendario ──────────────────────────────────────────────────────────────
const sello = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, ''), limpio = (t) => String(t).replace(/([\\;,])/g, '\\$1').replace(/\n/g, '\\n');
export async function calendario(env, clave, residencia, turnos, mios) {
  const x = /^[\w-]{32}$/.test(clave) && await env.DB.prepare('SELECT correo FROM calendarios WHERE clave = ?').bind(clave).first(), r = x && await residencia(env, { correo: x.correo, admin: (await env.ACCESO.get('rol:' + x.correo)) === 'dueno' });
  if (!r) return new Response('No existe', { status: 404, headers: { 'cache-control': 'no-store' } });
  const yo = { correo: x.correo, ...r }, [t, a] = await Promise.all([turnos(env, yo, 34), mios(env, yo)]), ya = sello(Date.now());
  const evento = (id, de, hasta, que, nota, antes) => ['BEGIN:VEVENT', `UID:${id}@departamento.capitaltorreon.com`, `DTSTAMP:${ya}`, `DTSTART:${sello(de)}`, `DTEND:${sello(hasta)}`, `SUMMARY:${limpio(que)}`, `DESCRIPTION:${limpio(nota)}`, 'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${limpio(que)}`, `TRIGGER:-PT${antes}H`, 'END:VALARM', 'END:VEVENT'];
  const l = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Departamento Ideal//App//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'X-WR-CALNAME:Mi departamento', 'REFRESH-INTERVAL;VALUE=DURATION:PT6H', 'X-PUBLISHED-TTL:PT6H',
    ...t.turnos.filter((y) => y.estado === 'tuyo' && !y.cedido).flatMap((y) => evento(`rooftop-${y.dia}-${y.de}`, ...ventana(y.dia), 'Te toca el rooftop', TERRAZAS.includes(y.terraza) ? y.terraza : '', 16)),
    ...a.flatMap((y) => evento(y.id, instante(y.dia, y.hora), instante(y.dia, y.hora + 1), y.nombre, 'Lo apartaste en la app.', 1)), 'END:VCALENDAR', ''];
  return new Response(l.join('\r\n'), { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'inline; filename="mi-departamento.ics"', 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex', 'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer' } });
}
