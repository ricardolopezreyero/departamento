// ─────────────────────────────────────────────────────────────────────────────
//  TEXTURAS · hechas con código, sin una sola imagen
//  Cada textura se dibuja una vez en un lienzo pequeño y se repite en metros
//  reales (un ladrillo mide 24 cm en el modelo porque mide 24 cm en la textura).
//  Las "de detalle" son casi blancas: el color lo pone el material.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { cartel } from './qr.js';

const azar = semilla => { let s = semilla >>> 0; return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296); };
const lienzo = (w, h = w) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };

// Rectángulo que reaparece del otro lado al cruzar el borde: el mosaico no tiene costura
function rect(g, W, H, x, y, w, h) { for (const dx of [0, -W]) for (const dy of [0, -H]) g.fillRect(x + dx, y + dy, w, h); }

function moteado(g, W, H, R, n, alfa, tam = [1, 3]) {
  for (let i = 0; i < n; i++) {
    const t = tam[0] + R() * (tam[1] - tam[0]);
    g.fillStyle = R() < 0.55 ? `rgba(0,0,0,${alfa * R()})` : `rgba(255,255,255,${alfa * R()})`;
    rect(g, W, H, R() * W, R() * H, t, t);
  }
}
function nubes(g, W, H, R, n, alfa, r0, r1) {
  for (let i = 0; i < n; i++) {
    const x = R() * W, y = R() * H, r = r0 + R() * (r1 - r0), c = R() < 0.5 ? '0,0,0' : '255,255,255';
    for (const dx of [0, -W, W]) for (const dy of [0, -H, H]) {
      if (x + dx + r < 0 || x + dx - r > W || y + dy + r < 0 || y + dy - r > H) continue;
      const gr = g.createRadialGradient(x + dx, y + dy, 0, x + dx, y + dy, r);
      gr.addColorStop(0, `rgba(${c},${alfa})`); gr.addColorStop(1, `rgba(${c},0)`);
      g.fillStyle = gr; g.fillRect(x + dx - r, y + dy - r, 2 * r, 2 * r);
    }
  }
}

// Granos de mármol de un terrazo
function granos(g, W, R, cuantos, r0, r1) {
  const tonos = ['#B9B2A6', '#8E877C', '#D9CDB8', '#6B655D', '#C8A97A', '#FFFFFF', '#A39A8D', '#D8C9B0'];
  for (let i = 0; i < cuantos; i++) {
    const x = R() * W, y = R() * W, r = r0 + R() * (r1 - r0), n = 3 + Math.floor(R() * 3), a0 = R() * 6.28;
    g.fillStyle = tonos[Math.floor(R() * tonos.length)]; g.globalAlpha = 0.5 + R() * 0.45;
    for (const dx of [0, -W]) for (const dy of [0, -W]) {
      g.beginPath();
      for (let k = 0; k < n; k++) { const a = a0 + k * 6.28 / n, rr = r * (0.6 + 0.4 * ((k * 7 + i) % 3) / 2); g.lineTo(x + dx + Math.cos(a) * rr, y + dy + Math.sin(a) * rr); }
      g.fill();
    }
  }
  g.globalAlpha = 1;
}
// Juntas de una loseta, en el color y en el relieve
function juntas(g, gb, W, xs, ys, ancho, color) {
  for (const [q, tono] of [[g, color], [gb, '#303030']]) if (q) { q.fillStyle = tono; for (const k of xs) q.fillRect(k, 0, ancho, W); for (const k of ys) q.fillRect(0, k, W, ancho); }
}

// ── Materia prima: ruido que se repite sin costura, madera de verdad y relieve ──
const TELEFONO = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 800px)').matches, Q = TELEFONO ? 0.5 : 1;
function ruido(nx, ny, R) {
  const v = Float32Array.from({ length: nx * ny }, () => R()), s = (t) => t * t * (3 - 2 * t);
  return (u, w) => {                                                     // u, w de 0 a 1
    const x = u * nx, y = w * ny, i = Math.floor(x), j = Math.floor(y), a = s(x - i), b = s(y - j), i0 = ((i % nx) + nx) % nx, i1 = (i0 + 1) % nx, j0 = (((j % ny) + ny) % ny) * nx, j1 = (j0 + nx) % (nx * ny);
    return (v[j0 + i0] * (1 - a) + v[j0 + i1] * a) * (1 - b) + (v[j1 + i0] * (1 - a) + v[j1 + i1] * a) * b;
  };
}
// Canto de una pieza: baja hacia la junta, como un porcelanato rectificado o una duela biselada
function canto(gb, W, H, x, y, w, h, b) {
  for (let i = 0; i < b; i++) { gb.fillStyle = `rgba(20,20,20,${0.55 * (1 - i / b) ** 1.5})`; rect(gb, W, H, x + i, y + i, w - 2 * i, 1); rect(gb, W, H, x + i, y + h - 1 - i, w - 2 * i, 1); rect(gb, W, H, x + i, y + i, 1, h - 2 * i); rect(gb, W, H, x + w - 1 - i, y + i, 1, h - 2 * i); }
}
// De alturas (blanco = alto) a mapa de normales. `fuerza` es cuánto sobresale
function normales(lz, fuerza) {
  const W = Math.round(lz.width * Q), H = Math.round(lz.height * Q), [c, g] = lienzo(W, H); g.drawImage(lz, 0, 0, W, H);
  const s = g.getImageData(0, 0, W, H).data, o = g.createImageData(W, H), d = o.data, k = fuerza / 255 * Q;
  for (let y = 0; y < H; y++) {
    const a = ((y + H - 1) % H) * W, b = ((y + 1) % H) * W, m = y * W;
    for (let x = 0; x < W; x++) {
      const i = (x + W - 1) % W, j = (x + 1) % W;
      const dx = (s[(m + i) * 4] - s[(m + j) * 4]) * k, dy = (s[(b + x) * 4] - s[(a + x) * 4]) * k, l = 1 / Math.sqrt(dx * dx + dy * dy + 1), q = (m + x) * 4;
      d[q] = 127.5 + 127.5 * dx * l; d[q + 1] = 127.5 + 127.5 * dy * l; d[q + 2] = 127.5 + 127.5 * l; d[q + 3] = 255;
    }
  }
  g.putImageData(o, 0, 0); return c;
}

const RECETAS = {
  // Cantera clara en sillares de 1.40 × 0.50 m, con su poro
  cantera() {
    const W = 1024, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(3);
    g.fillStyle = '#F7F3EB'; g.fillRect(0, 0, W, W); gb.fillStyle = '#B4B4B4'; gb.fillRect(0, 0, W, W);
    nubes(g, W, W, R, 46, 0.026, 60, 260); moteado(g, W, W, R, 15000, 0.07, [1, 3]);
    nubes(gb, W, W, R, 60, 0.05, 20, 120); moteado(gb, W, W, R, 16000, 0.22, [1, 3]);
    for (let i = 0; i < 900; i++) { const x = R() * W, y = R() * W, w = 1.5 + R() * 5, h = 1 + R() * 2; g.fillStyle = `rgba(110,86,60,${0.10 + R() * 0.16})`; rect(g, W, W, x, y, w, h); gb.fillStyle = `rgba(20,20,20,${0.35 + R() * 0.4})`; rect(gb, W, W, x, y, w, h); }
    for (const [x, y] of [[0, 0], [512, 512]]) canto(gb, W, W, x, y, W, 512, 5);
    g.fillStyle = 'rgba(95,75,55,0.26)'; gb.fillStyle = '#383838';
    for (const q of [g, gb]) { for (const y of [0, 512]) q.fillRect(0, y, W, 3); q.fillRect(0, 0, 3, 512); q.fillRect(512, 512, 3, 512); }
    return { c, b: cb, f: 2.2, m: [1.4, 1.0] };
  },
  // Loseta de 40 × 40 cm: el módulo de todo el edificio. Porcelanato con veta suave, canto rectificado y junta hundida
  loseta() {
    const W = 1024, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(17), t2 = W / 2;
    gb.fillStyle = '#D0D0D0'; gb.fillRect(0, 0, W, W);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const t = 255 - R() * 8, x = i * t2, y = j * t2; g.save(); g.beginPath(); g.rect(x, y, t2, t2); g.clip(); g.fillStyle = `rgb(${t},${t},${t - 2})`; g.fillRect(x, y, t2, t2);
      for (let k = 0; k < 7; k++) { let px = x + R() * t2, py = y - 20; const dx = (R() - 0.5) * 60; g.strokeStyle = `rgba(120,116,108,${0.04 + R() * 0.09})`; g.lineWidth = 0.8 + R() * 3; g.beginPath(); g.moveTo(px, py); while (py < y + t2 + 20) { px += dx + (R() - 0.5) * 46; py += 34 + R() * 26; g.lineTo(px, py); } g.stroke(); }
      g.restore(); canto(gb, W, W, x + 2, y + 2, t2 - 4, t2 - 4, 6);
    }
    nubes(g, W, W, R, 40, 0.030, 50, 220); nubes(gb, W, W, R, 40, 0.05, 40, 160);
    juntas(g, gb, W, [0, t2], [0, t2], 4, 'rgba(96,92,84,0.50)');
    return { c, b: cb, f: 1.7, m: [0.8, 0.8] };
  },
  // Porcelanato de alberca, 40 × 40 cm, con veta de piedra verde agua y relieve de piedra partida
  mosaico() {
    const W = 1024, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(19), t2 = W / 2;
    gb.fillStyle = '#B8B8B8'; gb.fillRect(0, 0, W, W);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
      const x = i * t2, y = j * t2; g.save(); g.beginPath(); g.rect(x, y, t2, t2); g.clip(); g.fillStyle = `hsl(${186 + R() * 8},${40 + R() * 10}%,${42 + R() * 6}%)`; g.fillRect(x, y, t2, t2);
      for (let k = 0; k < 16; k++) { let px = x + R() * t2, py = y - 20; const dx = (R() - 0.5) * 90, cl = R() < 0.55; g.strokeStyle = cl ? `rgba(214,244,240,${0.05 + R() * 0.16})` : `rgba(8,60,72,${0.05 + R() * 0.16})`; g.lineWidth = 1 + R() * 7; g.beginPath(); g.moveTo(px, py); while (py < y + t2 + 20) { px += dx * 0.6 + (R() - 0.5) * 60; py += 26 + R() * 30; g.lineTo(px, py); } g.stroke(); }
      g.restore(); canto(gb, W, W, x + 3, y + 3, t2 - 6, t2 - 6, 8);
    }
    nubes(g, W, W, R, 90, 0.07, 20, 150); moteado(g, W, W, R, 9000, 0.10); nubes(gb, W, W, R, 90, 0.10, 14, 90); moteado(gb, W, W, R, 9000, 0.12);
    juntas(g, gb, W, [0, t2], [0, t2], 6, 'rgba(225,244,246,0.80)');
    return { c, b: cb, f: 2.4, m: [0.8, 0.8] };
  },
  // Porcelanato tipo terrazo, 40 × 40 cm
  terrazo40() {
    const W = 1024, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(61);
    gb.fillStyle = '#D0D0D0'; gb.fillRect(0, 0, W, W);
    g.fillStyle = '#F6F2EA'; g.fillRect(0, 0, W, W); granos(g, W, R, 4200, 1.2, 5); granos(g, W, R, 420, 5, 12); moteado(g, W, W, R, 7000, 0.05, [1, 2]);
    for (const x of [0, 512]) for (const y of [0, 512]) canto(gb, W, W, x + 2, y + 2, 508, 508, 5);
    juntas(g, gb, W, [0, 512], [0, 512], 4, 'rgba(96,88,76,0.44)');
    return { c, b: cb, f: 1.5, m: [0.8, 0.8] };
  },
  // Porcelanato exterior de 40 × 80 cm, rugoso para no resbalar: junta abierta, el agua se va por abajo
  placa() {
    const W = 1024, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(71);
    gb.fillStyle = '#C0C0C0'; gb.fillRect(0, 0, W, W);
    for (let i = 0; i < 2; i++) { const t = 252 - R() * 12; g.fillStyle = `rgb(${t},${t - 2},${t - 6})`; g.fillRect(0, i * 512, W, 512); }
    nubes(g, W, W, R, 60, 0.05, 30, 220); moteado(g, W, W, R, 16000, 0.10, [1, 3]); nubes(gb, W, W, R, 60, 0.07, 10, 70); moteado(gb, W, W, R, 22000, 0.30, [1, 3]);
    for (const y of [0, 512]) canto(gb, W, W, 3, y + 3, W - 6, 506, 6);
    juntas(g, gb, W, [0], [0, 512], 6, 'rgba(50,43,36,0.72)');
    return { c, b: cb, f: 2.0, m: [0.8, 0.8] };
  },
  // Terrazo: granos de mármol sobre base crema
  terrazo() {
    const W = 1024, [c, g] = lienzo(W), R = azar(23);
    g.fillStyle = '#F6F2EA'; g.fillRect(0, 0, W, W);
    granos(g, W, R, 5200, 1.5, 6); granos(g, W, R, 700, 6, 14);
    return { c, m: [1.0, 1.0] };
  },
  concreto() {
    const W = 512, [c, g] = lienzo(W), R = azar(29);
    g.fillStyle = '#F3F2F0'; g.fillRect(0, 0, W, W);
    nubes(g, W, W, R, 70, 0.06, 30, 170); moteado(g, W, W, R, 6000, 0.10, [1, 2]);
    for (let i = 0; i < 320; i++) { g.fillStyle = `rgba(0,0,0,${0.10 + R() * 0.2})`; rect(g, W, W, R() * W, R() * W, 1 + R() * 2, 1 + R() * 2); }
    g.fillStyle = 'rgba(0,0,0,0.09)'; g.fillRect(0, 0, W, 2); g.fillRect(0, 0, 2, W); g.fillRect(256, 0, 1, W);
    const [cb, gb] = lienzo(W); gb.fillStyle = '#A8A8A8'; gb.fillRect(0, 0, W, W); nubes(gb, W, W, R, 60, 0.07, 20, 120); moteado(gb, W, W, R, 9000, 0.16, [1, 3]);
    for (let i = 0; i < 260; i++) { gb.fillStyle = `rgba(0,0,0,${0.3 + R() * 0.4})`; gb.beginPath(); gb.arc(R() * W, R() * W, 0.8 + R() * 2, 0, 7); gb.fill(); }
    return { c, b: cb, f: 1.6, m: [2.4, 2.4] };
  },
  asfalto() {
    const W = 256, [c, g] = lienzo(W), R = azar(31);
    g.fillStyle = '#E6E6E6'; g.fillRect(0, 0, W, W); moteado(g, W, W, R, 9000, 0.26, [1, 3]);
    return { c, b: c, f: 2.4, m: [1.2, 1.2] };
  },
  tejido() {                                                      // trama de lino: hilos que pasan por arriba y por abajo, unos más gruesos que otros
    const W = 512, N = 40, p = W / N, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(37);
    g.fillStyle = '#D9D6D0'; g.fillRect(0, 0, W, W); gb.fillStyle = '#202020'; gb.fillRect(0, 0, W, W);
    const gu = Array.from({ length: N }, () => 0.74 + R() * 0.26), gv = Array.from({ length: N }, () => 0.74 + R() * 0.26);
    for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
      const hor = (i + j) % 2 === 0, e = (hor ? gv[j] : gu[i]) * p, x = i * p, y = j * p, t = 236 + R() * 19, [w, h] = hor ? [p * 1.16, e] : [e, p * 1.16], ox = x + (p - w) / 2, oy = y + (p - h) / 2;
      g.fillStyle = `rgb(${t},${t - 2},${t - 5})`; rect(g, W, W, ox, oy, w, h);
      for (let k = 0; k < 4; k++) { const f = 1 - k / 4, v = 90 + k * 50; gb.fillStyle = `rgb(${v},${v},${v})`; rect(gb, W, W, ox + w * (1 - f) / 2, oy + h * (1 - f) / 2, w * f, h * f); }
    }
    moteado(g, W, W, R, 5000, 0.10, [1, 2]);
    return { c, b: cb, f: 1.5, m: [0.12, 0.12] };
  },
  // Tapete de lana: rizo grueso, visto de cerca
  lana() {
    const W = 512, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(83);
    g.fillStyle = '#C9C4BB'; g.fillRect(0, 0, W, W); gb.fillStyle = '#181818'; gb.fillRect(0, 0, W, W);
    for (let i = 0; i < 5200; i++) {
      const x = R() * W, y = R() * W, r = 4 + R() * 4, t = 222 + R() * 33;
      for (const dx of [0, -W, W]) for (const dy of [0, -W, W]) { if (x + dx < -9 || x + dx > W + 9 || y + dy < -9 || y + dy > W + 9) continue;
        g.fillStyle = `rgb(${t - 26},${t - 30},${t - 36})`; g.beginPath(); g.arc(x + dx + 1, y + dy + 1.4, r, 0, 7); g.fill(); g.fillStyle = `rgb(${t},${t - 3},${t - 7})`; g.beginPath(); g.arc(x + dx, y + dy, r * 0.8, 0, 7); g.fill();
        gb.fillStyle = '#6A6A6A'; gb.beginPath(); gb.arc(x + dx, y + dy, r, 0, 7); gb.fill(); gb.fillStyle = '#D8D8D8'; gb.beginPath(); gb.arc(x + dx, y + dy, r * 0.5, 0, 7); gb.fill(); }
    }
    return { c, b: cb, f: 2.6, m: [0.42, 0.42] };
  },
  // Estuco fino: el muro pintado no es plástico, trae la huella de la llana
  estuco() {
    const W = 512, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(89);
    g.fillStyle = '#FDFDFC'; g.fillRect(0, 0, W, W); nubes(g, W, W, R, 30, 0.014, 60, 190);
    gb.fillStyle = '#9A9A9A'; gb.fillRect(0, 0, W, W); nubes(gb, W, W, R, 70, 0.05, 14, 90); moteado(gb, W, W, R, 12000, 0.10, [1, 3]);
    return { c, b: cb, f: 0.9, m: [1.1, 1.1] };
  },
  // Acero cepillado
  cepillado() {
    const W = 512, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(97);
    g.fillStyle = '#FAFAFA'; g.fillRect(0, 0, W, W); gb.fillStyle = '#909090'; gb.fillRect(0, 0, W, W);
    for (let i = 0; i < 5000; i++) { const y = R() * W, x = R() * W, w = 60 + R() * 320, o = R() < 0.5; g.fillStyle = o ? `rgba(0,0,0,${R() * 0.05})` : `rgba(255,255,255,${R() * 0.2})`; rect(g, W, W, x, y, w, 1); gb.fillStyle = o ? `rgba(0,0,0,${R() * 0.22})` : `rgba(255,255,255,${R() * 0.22})`; rect(gb, W, W, x, y, w, 1); }
    return { c, b: cb, f: 0.7, m: [0.5, 0.25] };
  },
  pasto() {
    const W = 1024, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(41);
    g.fillStyle = '#B9C3A2'; g.fillRect(0, 0, W, W); gb.fillStyle = '#1A1A1A'; gb.fillRect(0, 0, W, W); nubes(g, W, W, R, 40, 0.10, 40, 200);
    for (let i = 0; i < 26000; i++) {                             // cada hoja de pasto, de abajo hacia arriba
      const x = R() * W, y = R() * W, a = R() * 6.28, l = 9 + R() * 16, t = i / 26000, v = 120 + t * 135 * (0.75 + R() * 0.25), dx = Math.cos(a) * l, dy = Math.sin(a) * l, seco = R() < 0.05;
      g.strokeStyle = seco ? `rgba(${v},${v * 0.92},${v * 0.62},0.8)` : `rgba(${v * 0.90},${v},${v * 0.72},0.85)`; g.lineWidth = 1.2 + R() * 1.4; g.beginPath(); g.moveTo(x, y); g.lineTo(x + dx, y + dy); g.stroke();
      gb.strokeStyle = `rgb(${v * 0.85},${v * 0.85},${v * 0.85})`; gb.lineWidth = 1.6; gb.beginPath(); gb.moveTo(x, y); gb.lineTo(x + dx, y + dy); gb.stroke();
    }
    return { c, b: cb, f: 1.6, m: [1.7, 1.7] };
  },
  // Llano: tierra clara con manchones de pasto seco (el suelo del barrio, visto de lejos)
  llano() {
    const W = 512, [c, g] = lienzo(W), R = azar(53);
    g.fillStyle = '#F1EEE7'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 9000; i++) { g.fillStyle = R() < 0.5 ? `rgba(70,90,40,${0.03 + R() * 0.05})` : `rgba(120,95,60,${0.03 + R() * 0.05})`; rect(g, W, W, R() * W, R() * W, 1 + R() * 3, 1 + R() * 3); }
    return { c, m: [9, 9] };
  },
  // Veta de mármol para cubiertas de cuarzo
  veta() {
    const W = 512, [c, g] = lienzo(W), R = azar(43);
    g.fillStyle = '#FDFCFA'; g.fillRect(0, 0, W, W); nubes(g, W, W, R, 14, 0.04, 60, 200);
    for (let i = 0; i < 11; i++) {
      g.strokeStyle = `rgba(120,110,100,${0.10 + R() * 0.14})`; g.lineWidth = 0.6 + R() * 1.6;
      const x0 = R() * W, y0 = R() * W, dx = (R() - 0.5) * 60, dy = 40 + R() * 40;
      for (const ox of [0, -W, W]) for (const oy of [0, -W, W]) {
        g.beginPath(); let x = x0 + ox, y = y0 + oy; g.moveTo(x, y);
        for (let k = 0; k < 9; k++) { x += dx + ((k * 37 + i * 11) % 23 - 11) * 2.2; y += dy; g.lineTo(x, y); }
        g.stroke();
      }
    }
    return { c, m: [1.6, 1.6] };
  },
};

// Devuelve { nombre: { map, normal } } con texturas de three listas para repetirse en metros
// ── Imágenes especiales (no se repiten como mosaico) ─────────────────────────

// Halos de luz: a la izquierda un charco redondo, a la derecha el cono que deja una lámpara sobre un muro
function halos() {
  const W = 256, [c, g] = lienzo(2 * W, W);
  g.fillStyle = '#000'; g.fillRect(0, 0, 2 * W, W);
  let gr = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2);
  for (const [t, v] of [[0, 255], [0.18, 190], [0.42, 92], [0.7, 26], [1, 0]]) gr.addColorStop(t, `rgb(${v},${v},${v})`);
  g.fillStyle = gr; g.fillRect(0, 0, W, W);
  const d = g.getImageData(W, 0, W, W);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) {
    const v = y / (W - 1), u = (x / (W - 1) - 0.5) * 2;               // v = 0 junto a la lámpara
    const ancho = 0.16 + 0.84 * Math.min(1, v * 1.5), lado = Math.max(0, 1 - Math.pow(Math.abs(u) / ancho, 2.2));
    const k = Math.round(255 * lado * Math.pow(1 - v, 1.5) * Math.min(1, v * 22)), i = ((W - 1 - y) * W + x) * 4;
    d.data[i] = d.data[i + 1] = d.data[i + 2] = k; d.data[i + 3] = 255;
  }
  g.putImageData(d, W, 0);
  return c;
}

// Las tres teles encendidas: un tigre, un elefante y un oso polar, como en un documental
// El tablero de la cabina: pantalla, teclado con braille y los botones de siempre. Proporción 0.30 × 1
function panel() {
  const W = 360, H = 1200, [c, g] = lienzo(W, H), T = (t, x, y, px, col = '#F4EBDC', peso = 600) => { g.fillStyle = col; g.font = `${peso} ${px}px "Space Grotesk", "Helvetica Neue", Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x, y); };
  const gr = g.createLinearGradient(0, 0, W, H); gr.addColorStop(0, '#3B2E20'); gr.addColorStop(0.5, '#2C2218'); gr.addColorStop(1, '#241B13'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
  const caja = (x, y, w, h, r, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  // Pantalla
  caja(26, 26, W - 52, 330, 22, '#08090C'); T('Hola, Ana', W / 2, 82, 34, '#AAB1BC', 500); T('6', W / 2, 190, 150, '#F7931A'); T('Vas a tu casa', W / 2, 306, 36);
  // Teclado: diez dígitos, borrar y lobby. Los puntos son braille
  const B = { 1: [1], 2: [1, 2], 3: [1, 4], 4: [1, 4, 5], 5: [1, 5], 6: [1, 2, 4], 7: [1, 2, 4, 5], 8: [1, 2, 5], 9: [2, 4], 0: [2, 4, 5] };
  const boton = (x, y, r, t, px, tinta = '#2A2018', aro = '#E9C67A') => {
    g.fillStyle = '#120D09'; g.beginPath(); g.arc(x, y + 4, r + 5, 0, 7); g.fill();
    g.fillStyle = aro; g.beginPath(); g.arc(x, y, r + 3, 0, 7); g.fill();
    const b = g.createRadialGradient(x - r * 0.35, y - r * 0.45, r * 0.1, x, y, r); b.addColorStop(0, '#F6E3B4'); b.addColorStop(0.7, '#CFA65A'); b.addColorStop(1, '#A47C36'); g.fillStyle = b; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill();
    T(t, x, y - (B[t] ? 7 : 0), px, tinta, 700);
    if (B[t]) for (const p of B[t]) { g.fillStyle = tinta; g.beginPath(); g.arc(x - 6 + (p > 3 ? 12 : 0), y + 24 + ((p - 1) % 3) * 9 - 3, 3.1, 0, 7); g.fill(); }
  };
  ['1', '2', '3', '4', '5', '6', '7', '8', '9', '\u232B', '0', 'L'].forEach((t, i) => boton(76 + (i % 3) * 104, 442 + Math.floor(i / 3) * 112, 43, t, t === '\u232B' ? 38 : 46));
  // Abrir, cerrar y ayuda; bocina, y dónde acercar el celular
  boton(76, 908, 36, '\u25C2\u25B8', 32); boton(180, 908, 36, '\u25B8\u25C2', 32);
  g.fillStyle = '#120D09'; g.beginPath(); g.arc(284, 912, 42, 0, 7); g.fill(); g.fillStyle = '#FFC94A'; g.beginPath(); g.arc(284, 908, 38, 0, 7); g.fill(); g.fillStyle = '#2A2018'; g.beginPath(); g.arc(284, 903, 14, Math.PI, 0); g.lineTo(302, 921); g.lineTo(266, 921); g.closePath(); g.fill(); g.beginPath(); g.arc(284, 926, 5, 0, 7); g.fill();
  g.fillStyle = '#120D09'; for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { g.beginPath(); g.arc(W / 2 - 64 + i * 16, 982 + j * 14, 3.4, 0, 7); g.fill(); }
  caja(26, 1046, W - 52, 128, 20, '#1A130D'); g.strokeStyle = '#F7931A'; g.lineWidth = 6; g.lineCap = 'round'; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(62, 1110, 16 + i * 14, -0.75, 0.75); g.stroke(); } T('Acerca', 214, 1090, 32); T('tu celular', 214, 1130, 32);
  return c;
}
function teles() {
  const W = 768, H = 432, [c, g] = lienzo(W, 3 * H), R = azar(77);
  const cielo = (y, tonos) => { const gr = g.createLinearGradient(0, y, 0, y + H); tonos.forEach(([t, col]) => gr.addColorStop(t, col)); g.fillStyle = gr; g.fillRect(0, y, W, H); };
  const elipse = (x, y, rx, ry, rot = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, rot, 0, 7); g.fill(); };
  const vineta = y => { const gr = g.createRadialGradient(W / 2, y + H / 2, H * 0.35, W / 2, y + H / 2, H * 1.05); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.55)'); g.fillStyle = gr; g.fillRect(0, y, W, H); };

  // 1 · Tigre de perfil, caminando entre el pasto con la última luz del día
  let y = 0;
  cielo(y, [[0, '#13241A'], [0.45, '#2C4526'], [0.78, '#5B672B'], [1, '#7F7430']]);
  for (let i = 0; i < 46; i++) { g.fillStyle = `rgba(${170 + R() * 60},${190 + R() * 40},${90 + R() * 40},${0.03 + R() * 0.06})`; elipse(R() * W, y + R() * H * 0.75, 26 + R() * 80, 18 + R() * 55); }
  g.fillStyle = '#3A4320'; g.fillRect(0, y + 356, W, 76);
  const NAR = '#DB7B22', NAR2 = '#B5601B', CREMA = '#F6EBD6', TINTA = '#17120E';
  const pata = (x1, y1, a1, x2, y2, a2) => { const q = new Path2D(); q.moveTo(x1 - a1 / 2, y + y1); q.quadraticCurveTo((x1 + x2) / 2 - a1 * 0.62, y + (y1 + y2) / 2, x2 - a2 / 2, y + y2);
    q.quadraticCurveTo(x2 + a2 * 0.25, y + y2 + 12, x2 + a2 * 0.95, y + y2 + 2); q.quadraticCurveTo((x1 + x2) / 2 + a1 * 0.52, y + (y1 + y2) / 2, x1 + a1 / 2, y + y1); q.closePath(); return q; };
  const bandas = (q, x, y0, y1, n) => { g.save(); g.clip(q); g.strokeStyle = TINTA; g.lineWidth = 6; g.lineCap = 'round';
    for (let i = 0; i < n; i++) { const yy = y + y0 + (y1 - y0) * i / (n - 1); g.beginPath(); g.moveTo(x - 40, yy - 6); g.quadraticCurveTo(x, yy + 7, x + 40, yy - 5); g.stroke(); } g.restore(); };
  // cola
  g.lineCap = 'round'; g.strokeStyle = NAR; g.lineWidth = 19;
  g.beginPath(); g.moveTo(190, y + 238); g.bezierCurveTo(132, y + 246, 98, y + 300, 122, y + 344); g.stroke();
  g.strokeStyle = TINTA; g.lineWidth = 20; g.beginPath(); g.moveTo(113, y + 322); g.quadraticCurveTo(114, y + 336, 122, y + 345); g.stroke();
  g.lineWidth = 6; for (const [x1, y1, x2, y2] of [[150, 244, 160, 262], [128, 262, 144, 276], [112, 288, 131, 294], [108, 306, 128, 306]]) { g.beginPath(); g.moveTo(x1, y + y1); g.lineTo(x2, y + y2); g.stroke(); }
  // patas del lado lejano (más oscuras)
  g.fillStyle = NAR2; for (const q of [pata(498, 286, 40, 512, 388, 30), pata(268, 290, 46, 300, 388, 30)]) g.fill(q);
  // cuerpo
  const cuerpo = new Path2D();
  cuerpo.moveTo(182, y + 234); cuerpo.bezierCurveTo(214, y + 190, 330, y + 190, 430, y + 197); cuerpo.bezierCurveTo(470, y + 199, 500, y + 187, 528, y + 187);
  cuerpo.bezierCurveTo(552, y + 171, 590, y + 165, 612, y + 177); cuerpo.bezierCurveTo(640, y + 187, 662, y + 206, 668, y + 226);
  cuerpo.bezierCurveTo(671, y + 244, 652, y + 256, 630, y + 258); cuerpo.bezierCurveTo(604, y + 264, 582, y + 272, 568, y + 292);
  cuerpo.bezierCurveTo(540, y + 320, 470, y + 324, 400, y + 318); cuerpo.bezierCurveTo(330, y + 313, 282, y + 320, 232, y + 308); cuerpo.bezierCurveTo(190, y + 297, 172, y + 268, 182, y + 234); cuerpo.closePath();
  const piel = g.createLinearGradient(0, y + 170, 0, y + 330); piel.addColorStop(0, '#C96C1C'); piel.addColorStop(0.55, NAR); piel.addColorStop(1, '#E9A24C');
  g.fillStyle = '#B5601B'; elipse(578, y + 171, 12, 16, -0.3);                                // oreja lejana
  g.fillStyle = piel; g.fill(cuerpo);
  g.save(); g.clip(cuerpo);
  g.fillStyle = CREMA; elipse(400, y + 334, 200, 30); elipse(580, y + 292, 34, 30); elipse(640, y + 246, 34, 17); elipse(602, y + 256, 26, 16);
  g.fillStyle = TINTA;
  for (let i = 0; i < 14; i++) {                                                             // rayas: cuñas que bajan del lomo
    const x = 208 + i * 23.5, largo = 62 + ((i * 37) % 5) * 9, c = 8 + (i % 3) * 5;
    g.beginPath(); g.moveTo(x - 6, y + 178); g.quadraticCurveTo(x + c + 5, y + 190 + largo * 0.5, x - 3, y + 190 + largo); g.quadraticCurveTo(x + c - 3, y + 190 + largo * 0.5, x + 5, y + 178); g.fill();
    if (i % 2) { g.beginPath(); g.moveTo(x + 8, y + 326); g.quadraticCurveTo(x + 16, y + 300, x + 11, y + 276); g.quadraticCurveTo(x + 21, y + 300, x + 17, y + 326); g.fill(); }
  }
  for (const [x1, y1, x2, y2] of [[556, 180, 566, 200], [574, 174, 580, 190], [606, 180, 612, 196], [590, 222, 604, 236], [578, 236, 596, 246]]) { g.beginPath(); g.moveTo(x1, y + y1); g.quadraticCurveTo(x2 + 6, y + (y1 + y2) / 2, x2, y + y2); g.quadraticCurveTo(x1 + 8, y + (y1 + y2) / 2 + 2, x1, y + y1); g.fill(); }
  g.restore();
  // patas del lado cercano, con sus bandas
  const muslo = new Path2D(); muslo.ellipse(246, y + 262, 60, 66, 0.25, 0, 7);
  const trasera = pata(232, 290, 54, 212, 388, 32), delantera = pata(538, 280, 48, 574, 388, 34);
  g.fillStyle = piel; g.fill(muslo); g.fillStyle = NAR; g.fill(trasera); g.fill(delantera);
  bandas(muslo, 246, 226, 300, 4); bandas(trasera, 222, 318, 372, 3); bandas(delantera, 556, 304, 368, 3);
  g.fillStyle = CREMA; elipse(228, y + 392, 20, 8); elipse(592, y + 392, 21, 8);
  // cabeza: oreja, ojo, nariz, bigotes
  g.fillStyle = TINTA; elipse(597, y + 170, 13, 17, 0.15); g.fillStyle = CREMA; elipse(598, y + 172, 5, 7, 0.15);
  g.fillStyle = CREMA; elipse(630, y + 207, 11, 5, -0.25);
  g.fillStyle = '#F2C84B'; elipse(630, y + 213, 8, 5, -0.2); g.fillStyle = TINTA; elipse(631, y + 213, 2.8, 3.6);
  g.strokeStyle = TINTA; g.lineWidth = 2.5; g.beginPath(); g.moveTo(618, y + 212); g.quadraticCurveTo(630, y + 205, 641, y + 213); g.stroke();
  g.fillStyle = '#8A4636'; elipse(665, y + 229, 6, 5); g.lineWidth = 2; g.beginPath(); g.moveTo(664, y + 234); g.quadraticCurveTo(654, y + 246, 636, y + 249); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 1.2; for (const dy of [-6, 0, 7]) { g.beginPath(); g.moveTo(650, y + 241); g.lineTo(700, y + 241 + dy * 1.6); g.stroke(); }
  g.strokeStyle = 'rgba(255,222,140,0.55)'; g.lineWidth = 3; g.beginPath(); g.moveTo(200, y + 214); g.bezierCurveTo(240, y + 190, 340, y + 191, 430, y + 197); g.bezierCurveTo(470, y + 199, 500, y + 188, 528, y + 188); g.stroke();   // luz de contorno
  for (let i = 0; i < 150; i++) {                                                            // pasto en primer plano
    const x = R() * W, h = 40 + R() * 120, osc = R() < 0.6; g.strokeStyle = osc ? `rgba(${30 + R() * 30},${50 + R() * 30},${18 + R() * 14},0.95)` : `rgba(${130 + R() * 60},${140 + R() * 50},${50 + R() * 30},0.85)`; g.lineWidth = 2 + R() * 5;
    g.beginPath(); g.moveTo(x, y + H); g.quadraticCurveTo(x + (R() - 0.5) * 40, y + H - h * 0.6, x + (R() - 0.5) * 80, y + H - h); g.stroke();
  }
  vineta(y);

  // 2 · Elefante al atardecer en la sabana
  y = H;
  cielo(y, [[0, '#3B2450'], [0.35, '#C24A3E'], [0.62, '#F29A3F'], [0.8, '#FBD27A'], [1, '#F2B25A']]);
  g.fillStyle = '#FFF1C2'; elipse(520, y + 255, 70, 70);
  g.fillStyle = 'rgba(255,220,150,0.25)'; elipse(520, y + 255, 130, 130);
  g.fillStyle = '#1A1210'; g.fillRect(0, y + 340, W, 92);
  elipse(300, y + 235, 130, 82); elipse(190, y + 215, 70, 66);                               // cuerpo y cabeza
  elipse(232, y + 215, 52, 70, 0.2);                                                         // oreja
  for (const x of [225, 270, 345, 395]) g.fillRect(x, y + 270, 34, 82);
  g.lineWidth = 26; g.strokeStyle = '#1A1210'; g.lineCap = 'round';
  g.beginPath(); g.moveTo(140, y + 225); g.bezierCurveTo(108, y + 270, 120, y + 320, 96, y + 346); g.stroke();   // trompa
  g.lineWidth = 6; g.beginPath(); g.moveTo(425, y + 215); g.quadraticCurveTo(452, y + 250, 442, y + 290); g.stroke();
  g.strokeStyle = '#F6E8CC'; g.lineWidth = 8; g.beginPath(); g.moveTo(150, y + 252); g.quadraticCurveTo(120, y + 275, 104, y + 262); g.stroke();   // colmillo
  g.strokeStyle = '#1A1210'; g.lineWidth = 12; g.beginPath(); g.moveTo(640, y + 345); g.quadraticCurveTo(646, y + 270, 628, y + 215); g.stroke();   // acacia
  g.fillStyle = '#1A1210'; elipse(626, y + 200, 110, 20); elipse(668, y + 184, 70, 16); elipse(580, y + 186, 60, 14);
  for (let i = 0; i < 60; i++) { const x = R() * W; g.fillRect(x, y + 340 - R() * 16, 2, 18); }
  vineta(y);

  // 3 · Oso polar sobre el hielo
  y = 2 * H;
  cielo(y, [[0, '#0E2A47'], [0.45, '#3D7FA6'], [0.7, '#A9D6E5'], [1, '#EAF6FA']]);
  for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(${90 + i * 20},255,${190 - i * 10},0.10)`; g.beginPath(); g.ellipse(180 + i * 110, y + 80 + (i % 2) * 30, 200, 26, -0.25, 0, 7); g.fill(); }   // aurora
  g.fillStyle = '#8FB8CE'; g.beginPath(); g.moveTo(0, y + 300); for (const [x, h] of [[90, 215], [180, 262], [300, 190], [420, 255], [560, 205], [690, 250], [768, 225]]) g.lineTo(x, y + h); g.lineTo(W, y + 300); g.fill();
  g.fillStyle = '#F4FAFC'; g.fillRect(0, y + 296, W, 136);
  g.fillStyle = '#17486B'; g.beginPath(); g.moveTo(0, y + H); g.lineTo(0, y + 388); g.bezierCurveTo(200, y + 372, 330, y + 420, 520, y + 404); g.lineTo(W, y + 414); g.lineTo(W, y + H); g.fill();   // mar
  g.fillStyle = 'rgba(120,160,185,0.35)'; elipse(390, y + 362, 230, 16);                       // sombra
  g.fillStyle = '#FBF8EE'; elipse(380, y + 268, 170, 74); elipse(250, y + 276, 70, 66); elipse(520, y + 262, 66, 60);
  for (const x of [235, 290, 470, 525]) g.fillRect(x - 24, y + 290, 48, 74);
  elipse(596, y + 236, 56, 40, 0.25); elipse(648, y + 256, 30, 18, 0.2);                       // cabeza y hocico
  elipse(566, y + 204, 12, 11); elipse(604, y + 198, 12, 11);
  g.fillStyle = 'rgba(190,200,205,0.35)'; elipse(380, y + 318, 150, 22);
  g.fillStyle = '#15181B'; elipse(672, y + 258, 8, 6); elipse(618, y + 232, 5, 5);
  for (let i = 0; i < 90; i++) { g.fillStyle = 'rgba(255,255,255,0.8)'; elipse(R() * W, y + R() * H, 1.2 + R() * 1.6, 1.2 + R() * 1.6); }   // nieve
  vineta(y);
  return c;
}

// Follaje: cuatro ramos recortados en una hoja (el tallo nace abajo de cada casilla). Los usa fino.js → ramos()
function follaje() {
  const W = 1024, m = W / 2, [c, g] = lienzo(W), R = azar(101);
  const hoja = (x, y, largo, ancho, ang, claro, punta = 0.5) => {
    g.save(); g.translate(x, y); g.rotate(ang);                    // la hoja crece hacia −y
    const b = 150 + claro * 80, gr = g.createLinearGradient(-ancho, 0, ancho, 0); gr.addColorStop(0, `rgb(${b * 0.86},${b},${b * 0.74})`); gr.addColorStop(0.49, `rgb(${b * 0.98},${b * 1.1},${b * 0.84})`); gr.addColorStop(0.51, `rgb(${b * 0.74},${b * 0.88},${b * 0.62})`); gr.addColorStop(1, `rgb(${b * 0.84},${b * 0.98},${b * 0.70})`);
    g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-ancho, -largo * 0.18, -ancho * 0.95, -largo * punta, 0, -largo); g.bezierCurveTo(ancho * 0.95, -largo * punta, ancho, -largo * 0.18, 0, 0); g.fill();
    g.strokeStyle = `rgba(240,255,214,0.55)`; g.lineWidth = Math.max(1, ancho * 0.07); g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -largo * 0.94); g.stroke();
    g.lineWidth = Math.max(0.6, ancho * 0.035); g.strokeStyle = 'rgba(235,250,205,0.32)'; for (let i = 1; i < 6; i++) { const t = -largo * (0.10 + i * 0.13), a = ancho * 0.62 * Math.sin(Math.PI * (0.16 + i * 0.13)); for (const s of [-1, 1]) { g.beginPath(); g.moveTo(0, t); g.quadraticCurveTo(s * a * 0.5, t - largo * 0.05, s * a, t - largo * 0.12); g.stroke(); } }
    g.restore();
  };
  const rama = (x0, y0, x1, y1, w) => { g.strokeStyle = 'rgb(120,100,74)'; g.lineWidth = w; g.lineCap = 'round'; g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo((x0 + x1) / 2 + (R() - 0.5) * 30, (y0 + y1) / 2, x1, y1); g.stroke(); };
  const en = (cx, cy, fn) => { g.save(); g.beginPath(); g.rect(cx, cy, m, m); g.clip(); g.translate(cx, cy); fn(); g.restore(); };
  en(0, 0, () => {                                                 // 0 · árbol de sombra: rama con brotes a los lados
    for (let k = 0; k < 7; k++) { const a = -0.95 + k * 0.317, l = 300 + 150 * Math.cos(a * 1.1), x1 = m / 2 + Math.sin(a) * l * 0.62, y1 = m - 8 - Math.cos(a) * l; rama(m / 2, m - 4, x1, y1, 4);
      for (let i = 0; i < 9; i++) { const t = 0.24 + i * 0.095, x = m / 2 + (x1 - m / 2) * t, y = m - 4 + (y1 - m + 4) * t; hoja(x, y, 62 + R() * 26, 17 + R() * 6, a + (i % 2 ? 0.9 : -0.9) + (R() - 0.5) * 0.5, R()); } hoja(x1, y1, 66, 18, a, R()); }
  });
  en(m, 0, () => { for (const [a, l, w] of [[-1.05, 330, 52], [1.0, 340, 54], [-0.62, 400, 60], [0.58, 410, 62], [-0.2, 440, 60], [0.22, 455, 64], [0, 380, 58]]) { const x = m / 2 + Math.sin(a) * 40, y = m - 10 - Math.cos(a) * 34; rama(m / 2, m - 4, x, y, 6); hoja(x, y, l * 0.92, w, a, 0.25 + R() * 0.75, 0.62); } });   // 1 · hoja ancha
  en(0, m, () => {                                                 // 2 · arbusto: mucha hoja chica
    for (let k = 0; k < 11; k++) { const a = -1.15 + k * 0.23, l = 250 + 200 * Math.cos(a), x1 = m / 2 + Math.sin(a) * l * 0.68, y1 = m - 8 - Math.cos(a) * l; rama(m / 2, m - 4, x1, y1, 3);
      for (let i = 0; i < 13; i++) { const t = 0.16 + i * 0.066, x = m / 2 + (x1 - m / 2) * t, y = m - 4 + (y1 - m + 4) * t; hoja(x, y, 34 + R() * 16, 12 + R() * 5, a + (i % 2 ? 1 : -1) * (0.6 + R() * 0.6), R(), 0.7); } hoja(x1, y1, 40, 14, a, 1, 0.7); }
  });
  en(m, m, () => { for (let i = 0; i < 70; i++) { const a = (R() - 0.5) * 2.0, l = 260 + R() * 230 * Math.cos(a), x = m / 2 + (R() - 0.5) * 70, w = 5 + R() * 6, x1 = x + Math.sin(a) * l * 0.8, y1 = m - Math.cos(a) * l, b = 130 + R() * 110;      // 3 · mata de tiras
    g.fillStyle = `rgb(${b * 0.88},${b},${b * 0.66})`; g.beginPath(); g.moveTo(x - w, m); g.quadraticCurveTo(x + Math.sin(a) * l * 0.12 - w, m - l * 0.6, x1, y1); g.quadraticCurveTo(x + Math.sin(a) * l * 0.12 + w, m - l * 0.6, x + w, m); g.fill(); } });
  // Los pixeles transparentes también llevan verde: así no sale un filo negro alrededor de cada hoja
  const d = g.getImageData(0, 0, W, W).data, o = new Uint8Array(W * W * 4);
  for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const i = (y * W + x) * 4, j = ((W - 1 - y) * W + x) * 4, a = d[i + 3]; if (a > 8) { o[j] = d[i]; o[j + 1] = d[i + 1]; o[j + 2] = d[i + 2]; } else { o[j] = 150; o[j + 1] = 172; o[j + 2] = 122; } o[j + 3] = a; }
  const t = new THREE.DataTexture(o, W, W); t.colorSpace = THREE.SRGBColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 8; t.needsUpdate = true; return t;
}
// Detalle fino: lo que se ve a 30 cm. Rojo: poro · verde: fibra · azul: hilo. Se multiplica sobre cualquier material (materiales.js)
function micro() {
  const W = 512, R = azar(131), a = ruido(128, 128, R), b = ruido(256, 256, R), f = ruido(10, 256, R), f2 = ruido(40, 512, R), h = ruido(170, 170, R), o = new Uint8Array(W * W * 4);
  for (let y = 0, i = 0; y < W; y++) for (let x = 0; x < W; x++, i += 4) { const u = x / W, v = y / W; o[i] = 255 * (a(u, v) * 0.5 + b(u, v) * 0.5); o[i + 1] = 255 * (f(u, v) * 0.55 + f2(u, v) * 0.45); o[i + 2] = 255 * h(u, v); o[i + 3] = 255; }
  const t = new THREE.DataTexture(o, W, W); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.anisotropy = 4; t.needsUpdate = true; return t;
}

export function crearTexturas(alCargar) {

  const out = {};
  if (typeof document === 'undefined') return out;          // sin navegador (pruebas): materiales lisos
  const tex = (lienzo, m, color) => {
    const t = new THREE.CanvasTexture(lienzo);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / m[0], 1 / m[1]); t.anisotropy = TELEFONO ? 4 : 16;
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  for (const [k, receta] of Object.entries(RECETAS)) {
    const r = receta();
    out[k] = { map: tex(r.c, r.m, true), normal: r.b ? tex(normales(r.b, (r.f || 1) * r.b.width / 512), r.m, false) : null };
  }
  const suelta = (lienzo, color) => { const t = new THREE.CanvasTexture(lienzo); t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; };
  out._follaje = follaje(); out._micro = micro();
  out._halos = suelta(halos(), false);
  out._teles = suelta(teles(), true);
  out._panel = suelta(panel(), true);
  // El cuadro de ayuda: se pinta otra vez cuando llega la letra de la marca
  const cuadro = document.createElement('canvas'); cuadro.width = 1000; cuadro.height = 1400; cartel(cuadro.getContext('2d'), 1000); out._ayuda = suelta(cuadro, true);
  document.fonts?.load('700 20px "Space Grotesk"').then((l) => { if (!l.length) return; cartel(cuadro.getContext('2d'), 1000); out._ayuda.needsUpdate = true; alCargar?.(); }).catch(() => {});
  // La galería de cuadros y los tableros son las únicas imágenes del modelo: las portadas de los escritos, en una sola hoja
  out._arte = new THREE.TextureLoader().load('/arte/portadas.jpg', () => alCargar && alCargar());
  out._arte.colorSpace = THREE.SRGBColorSpace; out._arte.anisotropy = 8;
  // Los tres tableros del administrador, tomados de /monitores con números de ejemplo (herramientas/monitores.mjs)
  out._monitores = new THREE.TextureLoader().load('/arte/monitores.webp', () => alCargar && alCargar());
  out._monitores.colorSpace = THREE.SRGBColorSpace; out._monitores.anisotropy = 8;
  return out;
}
