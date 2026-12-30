// ─────────────────────────────────────────────────────────────────────────────
//  SALIDA · qué está listo y qué falta para abrir, en tres momentos: recibir solicitudes, firmar y cobrar, y entregar llaves.
//  Lo que la app puede comprobar lo comprueba en el momento. Lo que depende de una persona se marca a mano y queda quién lo marcó.
// ─────────────────────────────────────────────────────────────────────────────
import * as firma from './firma.js';
import { PROVEEDOR } from './pago.js';
import { REAL } from './elevador.js';

const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
// id · qué hay que confirmar · por qué importa
const A_MANO = {
  marca: ['El nombre del edificio se puede usar', 'Un abogado de marcas lo confirma antes de usarlo en anuncios o en contratos.'],
  abogado: ['Un abogado de Nuevo León revisó el contrato', 'También la firma con el dedo, la cuota que no se devuelve y si hay que registrarlo en la Profeco.'],
  iva: ['El fiscalista confirmó el IVA y las facturas', 'La renta de un departamento amueblado y la cuota de ingreso llevan IVA. Falta que lo confirme.'],
  responsable: ['El aviso de privacidad dice quién es la empresa', 'Hoy el responsable es una persona. Cambia cuando la empresa esté constituida.'],
  obra: ['El edificio está terminado y recibido', 'Con la licencia de construcción y la terminación de obra.'],
  seguros: ['Los seguros del edificio están vigentes', ''],
  personal: ['El personal está contratado y probó la app', 'Recepción, limpieza y mantenimiento.'],
};
export async function admin(ruta, post, req, env, yo) {
  if (ruta === 'salida' && post) {
    const c = await req.json(); if (!Object.hasOwn(A_MANO, String(c.id))) return json({ error: 'Ese punto no existe.' }, 404);
    if (c.listo === true) await env.DB.prepare('INSERT INTO salida (id, quien, cuando) VALUES (?,?,?) ON CONFLICT (id) DO NOTHING').bind(c.id, yo.correo, new Date().toISOString()).run(); else await env.DB.prepare('DELETE FROM salida WHERE id = ?').bind(c.id).run();
    return json({ ok: true });
  }
  if (ruta !== 'salida') return null;
  const [[e, u, d, s], corrida, contacto, faltan, pub] = await Promise.all([env.DB.batch(['SELECT * FROM edificios WHERE ofrece = 1 ORDER BY clave', 'SELECT edificio, COUNT(*) AS n FROM departamentos GROUP BY edificio', "SELECT edificio, COUNT(*) AS n FROM vacantes WHERE estado = 'abierta' GROUP BY edificio", 'SELECT * FROM salida'].map((q) => env.DB.prepare(q))).then((l) => l.map((x) => x.results)), env.ACCESO.get('inversion', 'json'), env.ACCESO.get('contacto'), firma.pendientes(env), firma.publicado(env)]);
  const n = (l, k) => l.find((x) => x.edificio === k)?.n || 0, si = (listo, que, porque = '', ir = '') => ({ listo: !!listo, que, porque, ir }), mano = (id) => { const x = s.find((y) => y.id === id); return { id, listo: !!x, que: A_MANO[id][0], porque: x ? '' : A_MANO[id][1], quien: x?.quien, cuando: x?.cuando }; };
  const cada = (f) => e.map(f), hayEdificio = e.length ? [] : [si(false, 'Hay un edificio que se ofrece', 'Agrégalo y marca que se ofrece a quien solicita.', '#edificios')];
  return json({ grupos: [
    { titulo: 'Recibir y revisar solicitudes', l: [...hayEdificio, ...cada((x) => si(n(u, x.clave) === 44, `${x.nombre}: ${n(u, x.clave)} departamentos cargados`, '', '#edificios')), si(contacto, 'El aviso de privacidad tiene un correo de contacto'), si(corrida?.renta, corrida?.renta ? `La renta está definida: $${corrida.renta.toLocaleString('en-US')} al mes más IVA` : 'La renta está definida', '', '/inversionista')] },
    { titulo: 'Firmar y cobrar', l: [...cada((x) => si(n(d, x.clave), n(d, x.clave) ? `${x.nombre}: ${n(d, x.clave)} departamentos abiertos para escoger` : `${x.nombre}: abrir departamentos`, '', '#lista')), ...cada((x) => si(x.direccion && /\d/.test(x.direccion.replace(/manzana \d+/i, '')), `${x.nombre}: dirección con número oficial`, 'Va en la Carátula de cada contrato.', '#edificios')), ...cada((x) => si(x.entrega, x.entrega ? `${x.nombre}: se entrega en ${x.entrega}` : `${x.nombre}: fecha de entrega`, 'Quien paga tiene que saber cuándo entra.', '#edificios')),
      ...faltan.map((t) => si(false, `Contrato: ${t.charAt(0).toLowerCase()}${t.slice(1)}`, '', /empresa/i.test(t) ? '/fideicomiso#personas' : '/fideicomiso#banco')), si(pub, pub ? `Contrato publicado, versión ${pub.id}` : 'Publicar el contrato', pub ? '' : 'Mientras no se publique, nadie puede firmar ni pagar.', '/fideicomiso#firmas'), si(PROVEEDOR !== 'demo', 'El cobro es real', PROVEEDOR === 'demo' ? 'Hoy es una demostración. Falta la cuenta de cobro de la empresa.' : ''), ...['abogado', 'iva', 'marca', 'responsable'].map(mano)] },
    { titulo: 'Entregar llaves', l: [...['obra', 'seguros', 'personal'].map(mano), si(REAL, 'El elevador está conectado a la app', REAL ? '' : 'Hoy la app calcula los tiempos. Se conecta cuando esté instalado.')] },
  ] });
}
