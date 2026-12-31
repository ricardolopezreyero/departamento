// Hasta dónde ve una cámara: se corta con los muros, y los cuartos cerrados (baños, vestidores, departamentos) cuentan como muro
import { medidas } from './dibujo.mjs';
const P = 0.05, X0 = -12, Y0 = -6, W = 640, H = 660;
export function vista(rec, { cerrados = [], fuera = false } = {}) {
  const m = new Uint8Array(W * H), llena = ([x1, y1, x2, y2]) => { for (let j = Math.max(0, Math.round((y1 - Y0) / P)); j < Math.min(H, Math.round((y2 - Y0) / P)); j++) m.fill(1, j * W + Math.max(0, Math.round((x1 - X0) / P)), j * W + Math.min(W, Math.round((x2 - X0) / P))); };
  if (fuera) llena([-0.15, 0, 17.0, 24.6]); else { llena([X0, Y0, 0.05, 27]); llena([16.8, Y0, 20, 27]); llena([X0, Y0, 20, 0.05]); llena([X0, 24.6, 20, 27]); for (const r of rec) { if (r.k !== 'caja' || !['estructura', 'fachada', 'muebles'].includes(r.capa)) continue; const q = medidas(r); if (q.z0 < 1.9 && q.z1 > 2.25) llena([q.x1, q.y1, q.x2, q.y2]); } }
  cerrados.forEach((c) => llena(c.r));
  return ([x, y, g], abre, alcance) => { const L = [[x, y]]; for (let i = 0; i <= 200; i++) { const a = (g - abre / 2 + abre * i / 200) * Math.PI / 180, dx = Math.cos(a) * P / 2, dy = Math.sin(a) * P / 2; let d = 0, sale = fuera ? 0 : 0.15; for (; d < alcance; d += P / 2) { const s = d / (P / 2), c = Math.floor((x + dx * s - X0) / P), f = Math.floor((y + dy * s - Y0) / P); if (c < 0 || f < 0 || c >= W || f >= H || (d > sale && m[f * W + c])) break; } L.push([x + Math.cos(a) * d, y + Math.sin(a) * d]); } return L; };
}
