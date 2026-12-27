// ─────────────────────────────────────────────────────────────────────────────
//  ELEVADORES · cuánto se espera en la hora más pesada, con distintas velocidades y con uno en mantenimiento
//  node herramientas/elevadores.mjs
//  Con los dos, cada viaje va solo: la puerta abre directo en tu lobby privado. Con uno en mantenimiento, el que queda junta viajes.
// ─────────────────────────────────────────────────────────────────────────────
import { ELEVADOR, trayecto, dondeEspera } from '../publico/src/datos/elevador.js';
const HORAS = 4000, HOGARES = 44, azar = ((s) => () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 4294967296; })(7);
const COMUN = [['L', 0.45], ['E3', 0.33], ['A', 0.12], ['PQ', 0.06], ['RT', 0.04]], elige = () => { let r = azar(); for (const [k, p] of COMUN) if ((r -= p) < 0) return k; return 'L'; };
// `viajes`: por departamento, en la hora pico. `bajan`: qué parte sale de casa (mañana) y qué parte regresa (tarde)
function corre({ velocidad, viajes, bajan, hora}) {
  const e = { ...ELEVADOR, velocidad }, puertas = e.abre + e.espera + e.cierra, esperas = [], C = Array.from({ length: 2 }, () => ({ libre: 0, en: 'L' })), base = dondeEspera(hora);
  let t = 0; const fin = HORAS * 3600, ritmo = HOGARES * viajes / 3600, ocupado = [0, 0];
  while ((t += -Math.log(1 - azar()) / ritmo) < fin) {
    const h = Math.floor(azar() * HOGARES), casa = 'P' + (Math.floor(h / 4) + 1), k = h % 4 < 2 ? 0 : 1, c = C[k], otro = elige(), [de, a] = azar() < bajan ? [casa, otro] : [otro, casa];
    if (t > c.libre + e.descanso) c.en = base;
    const sale = Math.max(t, c.libre), llega = sale + trayecto(c.en, de, e) + e.abre; esperas.push(llega - t);
    c.libre = llega + e.espera + e.cierra + trayecto(de, a, e) + puertas; ocupado[k] += c.libre - sale; c.en = a;
  }
  esperas.sort((x, y) => x - y); const q = (p) => esperas[Math.floor(p * esperas.length)];
  return { media: esperas.reduce((s, x) => s + x, 0) / esperas.length, p90: q(0.9), p99: q(0.99), ocupado: (ocupado[0] + ocupado[1]) / 2 / fin };
}
// Un solo elevador que junta a quienes esperan (hasta 4 llamadas por vuelta): siempre va a la parada más cercana que le toca
function junta({ velocidad, viajes, bajan }) {
  const e = { ...ELEVADOR, velocidad }, puertas = e.abre + e.espera + e.cierra, ritmo = HOGARES * viajes / 3600, L = [], esperas = []; let t = 0, reloj = 0, en = 'L', i = 0;
  while ((t += -Math.log(1 - azar()) / ritmo) < HORAS * 3600) { const casa = 'P' + (Math.floor(azar() * 11) + 1), otro = elige(), [de, a] = azar() < bajan ? [casa, otro] : [otro, casa]; L.push({ t, de, a }); }
  while (i < L.length) {
    reloj = Math.max(reloj, L[i].t); const van = []; while (i < L.length && L[i].t <= reloj && van.length < 4) van.push({ ...L[i++] });
    while (van.length) {
      const sig = van.map((v) => (v.arriba ? v.a : v.de)).sort((x, y) => trayecto(en, x, e) - trayecto(en, y, e))[0]; reloj += trayecto(en, sig, e) + e.abre; en = sig;
      for (const v of [...van]) if (v.arriba && v.a === en) van.splice(van.indexOf(v), 1); else if (!v.arriba && v.de === en) { v.arriba = true; esperas.push(reloj - v.t); }
      reloj += puertas - e.abre;
    }
  }
  esperas.sort((x, y) => x - y); const q = (p) => esperas[Math.floor(p * esperas.length)];
  return { media: esperas.reduce((s, x) => s + x, 0) / esperas.length, p90: q(0.9), p99: q(0.99), ocupado: NaN };
}
const pinta = (n, r) => console.log(n.padEnd(46), `promedio ${r.media.toFixed(0)} s · 9 de cada 10 en ${r.p90.toFixed(0)} s · 99 de 100 en ${r.p99.toFixed(0)} s ${r.ocupado ? `· trabajando ${(r.ocupado * 100).toFixed(0)} %` : ''}`);
for (const [n, o] of [['Mañana', { viajes: 1.6, bajan: 0.8, hora: 8 }], ['Tarde', { viajes: 1.5, bajan: 0.35, hora: 19 }]]) {
  for (const v of [1.0, 1.6, 1.75, 2.5]) pinta(`${n}, a ${v} m/s`, corre({ ...o, velocidad: v }));
  pinta(`${n}, a 1.75 m/s, uno en mantenimiento`, junta({ ...o, velocidad: 1.75 }));
}
