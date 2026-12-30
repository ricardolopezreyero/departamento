// ─────────────────────────────────────────────────────────────────────────────
//  FIRMA · el contrato de renta se publica en la aplicación y cada persona aceptada lo firma una sola vez
//
//    El administrador publica una versión (/fideicomiso#firmas): es el texto de hoy, con lo corregido a mano y sin datos faltantes. Ya no se cambia.
//    Cada persona autorizada tiene su liga personal, /firma#<solicitud>.<sello>. Se le manda por WhatsApp y abre directo en su contrato:
//    lo lee, dibuja su firma o escribe su nombre, marca una casilla y firma. No necesita entrar con su cuenta.
//    La firma se guarda con la cuenta de su solicitud, no con la solicitud: sirve para todas sus estancias. Si después se publica otra versión,
//    ve qué cambió y la acepta antes de contratar otra vez. Nada se borra: cada firma guarda la huella del texto exacto que aceptó.
//    Firmado el contrato, en su aplicación aparece el pago de la cuota de ingreso (servidor/seleccion.js).
//
//  Es una firma electrónica simple: el trazo, el nombre, la liga personal, la fecha, la hora, la dirección de internet y el navegador.
//  No lleva sello de tiempo de un tercero (NOM-151). Si se contrata un proveedor de firma, entra en `porLiga()`.
//  El sello de la liga sale de un secreto que vive en KV (`firma:llave`): si se cambia, todas las ligas entregadas dejan de servir.
// ─────────────────────────────────────────────────────────────────────────────
import { renta, pendientesRenta, CUOTA, IVA } from '../publico/fideicomiso/renta.js';
import { claves, aplica, paraFirmar, plano } from '../publico/fideicomiso/iteracion.js';

export const ACEPTADOS = ['autorizada', 'espera', 'invitada', 'acepta', 'vive'];        // desde que lo autorizamos puede firmar
const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const mal = (error, estado = 400) => json({ error }, estado);
const texto = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max), iso = (t = Date.now()) => new Date(t).toISOString(), lee = (t) => { try { return JSON.parse(t) || null; } catch { return null; } };
const huella = async (t) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)))].map((b) => b.toString(16).padStart(2, '0')).join('');
const pesos = (x) => '$' + Math.round(x).toLocaleString('en-US'), plural = (n, uno, varios) => `${n} ${n === 1 ? uno : varios}`;
const ZONA = { timeZone: 'America/Monterrey' }, dia = (t) => new Date(t).toLocaleDateString('es-MX', { ...ZONA, day: 'numeric', month: 'long', year: 'numeric' });
const momento = (t) => `${dia(t)}, a las ${new Date(t).toLocaleTimeString('es-MX', { ...ZONA, hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })} horas del centro de México`;
const cuenta = (s) => s.cuenta || s.correo;

// La cuota de ingreso: los meses de renta que dice el contrato, más IVA. El monto lo pone el servidor
export const cuota = (r) => { const importe = Math.round(r * CUOTA), iva = Math.round(importe * IVA); return { meses: CUOTA, renta: r, importe, iva, total: importe + iva }; };

// ── La liga personal ────────────────────────────────────────────────────────
const LLAVE = 'firma:llave', TRAMO = 27, b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const secreto = async (env) => { let s = await env.ACCESO.get(LLAVE); if (!s) { s = b64(crypto.getRandomValues(new Uint8Array(32))); await env.ACCESO.put(LLAVE, s); } return s; };
const sella = async (s, id) => { const t = new TextEncoder(), k = await crypto.subtle.importKey('raw', t.encode(s), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return b64(await crypto.subtle.sign('HMAC', k, t.encode('firma:' + id))).slice(0, TRAMO); };
// La liga de cada solicitud, como ruta: quien la arma le pone adelante el dominio
export async function ligas(env, ids) { if (!ids.length) return {}; const s = await secreto(env); return Object.fromEntries(await Promise.all(ids.map(async (id) => [id, `/firma#${id}.${await sella(s, id)}`]))); }
async function deLiga(env, clave) {
  const m = /^([0-9a-f-]{36})\.([\w-]{27})$/.exec(String(clave ?? '')), s = m && await env.ACCESO.get(LLAVE); if (!s) return null;
  const f = await sella(s, m[1]); let d = 0; for (let i = 0; i < TRAMO; i++) d |= f.charCodeAt(i) ^ m[2].charCodeAt(i);
  return d ? null : env.DB.prepare('SELECT * FROM solicitudes WHERE id = ?').bind(m[1]).first();
}

// El contrato como está hoy en el tablero: los datos, más lo corregido a mano. Es lo que se publicaría
async function arma(env) {
  const [cfg, corrida, p, c] = await Promise.all([env.ACCESO.get('fideicomiso', 'json'), env.ACCESO.get('inversion', 'json'), env.DB.prepare('SELECT lado, nombre FROM partes').all(), env.DB.prepare("SELECT id, ancla, antes, texto FROM fid_cambios WHERE doc = 'renta' ORDER BY id").all()]);
  if (!corrida) return null;
  const d = { cfg: cfg || {}, corrida, partes: p.results }, { bloques: base } = renta(d, iso().slice(0, 10)); claves(base);
  const { bloques, revisar } = aplica(base, c.results), B = paraFirmar(bloques).map(({ cambio, original, nuevo, ...b }) => b), t = plano(B), falta = pendientesRenta(d);
  if (revisar.length) falta.push(`Revisar en el Historial ${plural(revisar.length, 'cambio a mano que ya no encuentra su párrafo', 'cambios a mano que ya no encuentran su párrafo')}`);
  if (!falta.length && t.includes('[FALTA: ')) falta.push('Llenar los datos marcados en amarillo');
  return { B, texto: t, renta: Math.round(corrida.renta), falta };
}
// Qué le falta al contrato para poder publicarse, con palabras. Lo usa la lista de salida
export const pendientes = async (env) => (await arma(env))?.falta ?? ['Guardar la corrida del inversionista: de ahí sale la renta'];
export const publicado = async (env) => { const p = await ultima(env); return p ? meta(p) : null; };
const ultima = (env) => env.DB.prepare('SELECT * FROM renta_publicadas ORDER BY id DESC LIMIT 1').first();
const meta = (p) => ({ id: p.id, nombre: p.nombre, hecha: p.hecha, huella: p.huella });

// Cómo va una persona: si hay contrato publicado, cuál firmó, si es el de hoy y cuánto es la cuota de ingreso. Lo usan la selección y el tablero
export async function estado(env, correo) {
  const [p, f] = await env.DB.batch([env.DB.prepare('SELECT id, renta FROM renta_publicadas ORDER BY id DESC LIMIT 1'), env.DB.prepare('SELECT version, cuando FROM firmas WHERE correo = ? ORDER BY version DESC LIMIT 1').bind(correo)]);
  const pub = p.results[0], mia = f.results[0];
  return { hay: !!pub, version: pub?.id ?? null, firmada: mia ? { version: mia.version, cuando: mia.cuando } : null, vigente: !!pub && mia?.version === pub.id, cuota: pub ? cuota(pub.renta) : null };
}

// Antes de pagar, de escoger un departamento o de recibirlo: el contrato tiene que estar publicado y firmado en su versión de hoy
export const falta = async (env, correo) => !(await estado(env, correo)).vigente;

// ── La Carátula ─────────────────────────────────────────────────────────────
// Lo que la aplicación ya sabe de la persona el día que firma. El departamento se anota cuando lo escoge; el mes y el pago, con cada Estancia
const datosDe = (s, pub, nombre) => { const p = lee(s.prec); return { nombre: nombre || s.nombre, correo: cuenta(s), telefono: s.telefono || '', zona: s.zona || s.ciudad || '', personas: p ? `${plural(p.adultos, 'adulto', 'adultos')}${p.menores ? ` y ${plural(p.menores, 'menor', 'menores')}` : ''}, contándote a ti` : '', renta: pub.renta, folio: s.folio }; };
const LUEGO = 'Se anota al contratar tu Estancia';
// En el orden de las filas de la Carátula de publico/fideicomiso/renta.js
const CARATULA = [
  (c) => `${c.nombre}. Tu identificación y, si pides factura, tu RFC se agregan al contratar tu primera Estancia`,
  (c) => [c.correo, c.telefono].filter(Boolean).join(' · '),
  (c) => c.personas || 'Las registras en la aplicación',
  (c) => (c.depto ? `${c.edificio}, departamento ${c.depto}. ${c.direccion}` : c.zona ? `${c.zona}. El departamento lo escoges en la aplicación al pagar tu cuota de ingreso` : LUEGO),
  () => LUEGO,
  (c) => `Hoy, ${pesos(c.renta)} más IVA. Vale la vigente el día que contratas`,
  (c) => `${pesos(c.renta * CUOTA)} más IVA`,
  () => LUEGO,
  () => 'La registras al pagar',
  (c, f, p) => `Versión ${p.id}${p.id ? `, publicada el ${dia(p.hecha)}` : ', todavía sin publicar'}. ${f ? `Firmada el ${momento(f.cuando)}` : 'La fecha y la hora se anotan al firmar'}`,
];
const conCaratula = (B, c, f, p) => B.map((b) => (b.t === 'tabla' && b.sec === 'caratula' ? { ...b, cab: [b.cab[0], 'En tu contrato'], filas: b.filas.map((x, i) => [x[0], CARATULA[i]?.(c, f, p) ?? x[1]]) } : b));
// El departamento que ya escogió o que ya le entregamos
const suDepto = async (env, s) => (s && await env.DB.prepare("SELECT v.depto, e.nombre AS edificio, COALESCE(e.direccion, e.zona || ', ' || e.ciudad) AS direccion FROM ofertas o JOIN vacantes v ON v.id = o.vacante JOIN edificios e ON e.clave = v.edificio WHERE o.solicitud = ? AND o.estado IN ('aceptada','entregada') ORDER BY o.creada DESC LIMIT 1").bind(s.id).first()) || {};

// ── Qué cambió entre dos versiones ──────────────────────────────────────────
const dice = (b) => (b.t === 'tabla' ? [b.cab, ...b.filas, ...(b.pie ? [b.pie] : [])].map((f) => f.join(' | ')).join('\n') : b.titulo || !b.x ? '' : (b.t === 'inciso' ? b.n + ' ' : '') + b.x);
function difiere(A, B) {
  const donde = (L) => new Map(L.filter((b) => b.titulo).map((b) => [b.sec, (b.c || b.x).replace(/\.$/, '')])), a = new Set(A.map(dice)), b = new Set(B.map(dice));
  const lista = (L, otro, n) => L.filter((x) => dice(x) && !otro.has(dice(x))).map((x) => ({ donde: n.get(x.sec) || 'Encabezado', x: dice(x) }));
  return { nuevos: lista(B, a, donde(B)), quitados: lista(A, b, donde(A)) };
}

// ── Lo que ve quien firma ───────────────────────────────────────────────────
const propia = (f) => f && { version: f.version, cuando: f.cuando, nombre: f.nombre, correo: f.correo, modo: f.modo, trazo: f.trazo, huella: f.huella, sello: f.sello };
// Así se ve sin poder firmar: el administrador revisa el borrador de hoy o la versión publicada
async function muestra(env, pub) {
  const a = pub ? { B: lee(pub.bloques), renta: pub.renta, falta: [] } : await arma(env); if (!a) return mal('Primero guarda la corrida del inversionista: de ahí sale la renta.', 404);
  const p = pub ? meta(pub) : { id: 0, nombre: 'Borrador de hoy', hecha: iso(), huella: await huella(a.texto) };
  return json({ muestra: true, version: p, falta: a.falta, nombre: 'Nombre de quien firma', cuota: cuota(a.renta), bloques: conCaratula(a.B, { nombre: 'Nombre de quien firma', correo: 'su correo', telefono: 'su celular', zona: 'La zona de su solicitud', personas: 'Las de su solicitud', renta: a.renta }, null, p) });
}
// El contrato de una persona: firmado (el de hoy, uno anterior con `v`, o el último si ya no tiene una solicitud aceptada) o por firmar
async function vista(env, pub, correo, s, v = 0) {
  const mias = (await env.DB.prepare('SELECT * FROM firmas WHERE correo = ? ORDER BY version DESC').bind(correo).all()).results, puede = !!s && ACEPTADOS.includes(s.estado);
  const f = v ? mias.find((x) => x.version === v) : mias[0]?.version === pub.id || !puede ? mias[0] : null; if (!f && (v || !puede)) return mal('No existe.', 404);
  if (f) {
    const p = f.version === pub.id ? pub : await env.DB.prepare('SELECT * FROM renta_publicadas WHERE id = ?').bind(f.version).first();
    return json({ version: meta(p), firma: propia(f), nueva: puede && f.version !== pub.id, estado: s?.estado || '', cuota: cuota(p.renta), bloques: conCaratula(lee(p.bloques), { ...lee(f.caratula), ...await suDepto(env, s) }, f, p) });
  }
  // Por firmar. Si ya había firmado una versión anterior, se le dice qué cambió
  const B = lee(pub.bloques), a = mias[0], antes = a && await env.DB.prepare('SELECT bloques FROM renta_publicadas WHERE id = ?').bind(a.version).first();
  return json({ version: meta(pub), firma: null, nombre: s.nombre, cuota: cuota(pub.renta), anterior: a ? { version: a.version, cuando: a.cuando } : null, cambios: antes ? difiere(lee(antes.bloques), B) : null, bloques: conCaratula(B, { ...datosDe(s, pub), ...await suDepto(env, s) }, null, pub) });
}
// «Mi contrato», con su cuenta: el último que firmó. Para firmar se va a su liga
export async function contrato(env, yo, s) {
  const correo = s ? cuenta(s) : yo.correo, f = await env.DB.prepare('SELECT MAX(version) AS v FROM firmas WHERE correo = ?').bind(correo).first();
  return f?.v ? vista(env, await ultima(env), correo, s, f.v) : mal('Todavía no has firmado ningún contrato.', 404);
}

// La liga personal: sin `a` abre el contrato y con `a: 'firmar'` lo firma. La liga «muestra» es del administrador, con su cuenta
export async function porLiga(req, env, yo) {
  const c = await req.json(), pub = await ultima(env);
  if (c.k === 'muestra') return yo?.admin ? muestra(env, pub) : mal('Esta liga es solo para el administrador.', 404);
  const s = await deLiga(env, c.k); if (!s || !ACEPTADOS.includes(s.estado)) return mal('Esta liga ya no sirve. Pídenos una nueva por WhatsApp.', 404);
  if (!pub) return json({ espera: true, nombre: s.nombre });
  if (c.a !== 'firmar') return vista(env, pub, cuenta(s), s, Number(c.v) || 0);

  if (Number(c.version) !== pub.id) return mal('El contrato cambió mientras lo leías. Vuelve a cargar la página y léelo otra vez.', 409);
  const nombre = texto(c.nombre, 120), trazo = String(c.trazo ?? ''), modo = c.modo === 'escrita' ? 'escrita' : 'dibujada';
  if (nombre.length < 5 || !/\p{L}{2,}\s+\p{L}{2,}/u.test(nombre)) return mal('Escribe tu nombre completo, con apellidos.');
  if (!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(trazo) || trazo.length < 1500) return mal('Falta tu firma: dibújala en el recuadro o toca «Escribir mi nombre».');
  if (trazo.length > 300000) return mal('La firma pesa demasiado. Bórrala y dibújala otra vez.', 413);
  if (c.acepto !== true) return mal('Falta marcar que leíste el contrato y que lo aceptas.');
  const id = crypto.randomUUID(), cuando = iso(), correo = cuenta(s), sello = await huella([id, correo, pub.id, pub.huella, nombre, modo, await huella(trazo), cuando].join('|'));
  // Una firma por persona y por versión: si aprieta dos veces, vale la primera
  const r = await env.DB.prepare('INSERT INTO firmas (id, correo, version, huella, nombre, trazo, modo, sesion, folio, caratula, cuando, ip, agente, sello) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?) ON CONFLICT (correo, version) DO NOTHING')
    .bind(id, correo, pub.id, pub.huella, nombre, trazo, modo, yo?.correo || null, s.folio, JSON.stringify(datosDe(s, pub, nombre)), cuando, req.headers.get('cf-connecting-ip') || null, texto(req.headers.get('user-agent'), 300) || null, sello).run();
  if (r.meta.changes) await env.DB.prepare('INSERT INTO historial (solicitud, cuando, quien, estado, detalle) VALUES (?,?,?,?,?)').bind(s.id, cuando, 'quien solicita', s.estado, `Firmó el contrato de renta, versión ${pub.id}`).run();
  return json({ ok: true });
}

// ── El tablero ──────────────────────────────────────────────────────────────
export async function admin(ruta, post, req, env, yo) {
  if (ruta === 'renta/firmas' && !post) {
    const [p, f] = await env.DB.batch([env.DB.prepare('SELECT id, nombre, huella, renta, autor, hecha, (SELECT COUNT(*) FROM firmas f WHERE f.version = renta_publicadas.id) AS firmas FROM renta_publicadas ORDER BY id DESC'), env.DB.prepare('SELECT id, correo, version, nombre, modo, sesion, folio, cuando, ip, agente, huella, sello FROM firmas ORDER BY cuando DESC LIMIT 2000')]);
    return json({ publicadas: p.results, firmas: f.results });
  }
  if (ruta.startsWith('renta/trazo/') && !post) { const f = await env.DB.prepare('SELECT trazo FROM firmas WHERE id = ?').bind(ruta.slice(12)).first(); return f ? json(f) : mal('Esa firma no existe.', 404); }
  if (ruta.startsWith('renta/publicada/') && !post) { const p = await env.DB.prepare('SELECT nombre, texto, hecha FROM renta_publicadas WHERE id = ?').bind(Number(ruta.slice(16)) || 0).first(); return p ? json(p) : mal('Esa versión no existe.', 404); }
  if (ruta === 'renta/publicar' && post) {
    const c = await req.json(), nombre = texto(c.nombre, 100), a = await arma(env); if (!a) return mal('Primero guarda la corrida del inversionista: de ahí sale la renta.', 409);
    if (a.falta.length) return mal(`Todavía no se puede publicar. Falta: ${a.falta[0].toLowerCase()}${a.falta.length > 1 ? `, y ${a.falta.length - 1} más` : ''}.`, 409);
    // Se publica exactamente lo que el administrador tiene enfrente
    if (String(c.texto ?? '') !== a.texto) return mal('El contrato cambió desde que abriste esta página. Vuelve a cargarla y revísalo antes de publicar.', 409);
    if (nombre.length < 2) return mal('Ponle nombre a la versión.'); if (c.confirmo !== true) return mal('Falta confirmar que ya está revisado.');
    const h = await huella(a.texto), u = await ultima(env); if (u?.huella === h) return mal('Ese texto ya es el que está publicado.', 409);
    await env.DB.prepare('INSERT INTO renta_publicadas (nombre, texto, bloques, huella, renta, autor, hecha) VALUES (?,?,?,?,?,?,?)').bind(nombre, a.texto, JSON.stringify(a.B), h, a.renta, yo?.nombre || yo?.correo || 'Administrador', iso()).run();
    return json({ ok: true });
  }
  return null;
}
