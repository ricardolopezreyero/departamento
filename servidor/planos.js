// ─────────────────────────────────────────────────────────────────────────────
//  CENTRO DE PLANOS · cada plano se ve y se descarga con cuenta de administrador o con su propia liga (?k=…)
//  La liga es una firma del plano con un secreto que vive en KV: abre ese plano y ningún otro.
//  Si se cambia el secreto, todas las ligas entregadas dejan de servir.
// ─────────────────────────────────────────────────────────────────────────────
const LLAVE = 'planos:llave';
const json = (d, estado = 200) => new Response(JSON.stringify(d), { status: estado, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const b64 = (b) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const nueva = async (env) => { const s = b64(crypto.getRandomValues(new Uint8Array(32))); await env.ACCESO.put(LLAVE, s); return s; };
const firma = async (secreto, id) => { const t = new TextEncoder(), k = await crypto.subtle.importKey('raw', t.encode(secreto), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); return b64(await crypto.subtle.sign('HMAC', k, t.encode('plano:' + id))).slice(0, 27); };

export const RUTA = /^\/(?:plano\/([a-z0-9-]{1,60})|planos\/([a-z0-9-]{1,60})\.(?:svg|pdf|webp))$/;
export async function vale(env, id, k) {
  if (!/^[\w-]{27}$/.test(k || '')) return false;
  const s = await env.ACCESO.get(LLAVE); if (!s) return false;
  const f = await firma(s, id); let d = 0; for (let i = 0; i < 27; i++) d |= f.charCodeAt(i) ^ k.charCodeAt(i);
  return d === 0;
}
export async function admin(ruta, post, req, env, url) {
  if (ruta !== 'planos') return null;
  if (post) { const c = await req.json(); if (c.renueva !== true) return json({ error: 'No existe.' }, 404); await nueva(env); }
  const r = await env.ASSETS.fetch(new Request(url.origin + '/planos/indice.json')); if (!r.ok) return json({ error: 'Todavía no hay planos. Se generan con «npm run planos» y se publican otra vez.' }, 404);
  const d = await r.json(), s = (await env.ACCESO.get(LLAVE)) || await nueva(env);
  d.k = await firma(s, d.completo); await Promise.all(d.grupos.flatMap((g) => [g, ...g.planos]).map(async (x) => { x.k = await firma(s, x.id); }));
  return json(d);
}
