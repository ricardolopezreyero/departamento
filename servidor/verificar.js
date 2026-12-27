// Verifica un pase del Login de CapitalTorreon (copia de login-capitaltorreon/publico/verificar.js).
// `jwksPrueba` solo existe en .dev.vars, para probar en local sin la llave real.
const EMISOR = 'https://login.capitaltorreon.com';
let cache = null, cuando = 0;
async function jwks() {
  if (!cache || Date.now() - cuando > 3600000) { cache = await (await fetch(EMISOR + '/.well-known/jwks.json')).json(); cuando = Date.now(); }
  return cache;
}
const de = (x) => Uint8Array.from(atob(x.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
export async function verificarPase(pase, aud, jwksPrueba) {
  try {
    const [h, p, s] = String(pase || '').split('.'); if (!h || !p || !s) return null;
    const cab = JSON.parse(new TextDecoder().decode(de(h))), cuerpo = JSON.parse(new TextDecoder().decode(de(p)));
    if (cab.alg !== 'ES256' || cuerpo.iss !== EMISOR || !(cuerpo.exp > Date.now() / 1000) || cuerpo.aud !== aud || !cuerpo.email) return null;
    const jwk = ((jwksPrueba ? JSON.parse(jwksPrueba) : await jwks()).keys || []).find((k) => k.kid === cab.kid); if (!jwk) return null;
    const llave = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['verify']);
    return await crypto.subtle.verify({ name: 'ECDSA', hash: 'SHA-256' }, llave, de(s), new TextEncoder().encode(h + '.' + p)) ? cuerpo : null;
  } catch { return null; }
}
