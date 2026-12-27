// ─────────────────────────────────────────────────────────────────────────────
//  TEXTURAS · hechas con código, sin una sola imagen
//  Cada textura se dibuja una vez en un lienzo pequeño y se repite en metros
//  reales (un ladrillo mide 24 cm en el modelo porque mide 24 cm en la textura).
//  Las "de detalle" son casi blancas: el color lo pone el material.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';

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

const RECETAS = {
  // Ladrillo arena, aparejo a soga. 8 ladrillos × 16 hiladas = 2.00 × 1.12 m
  // (un mosaico grande y tonos muy cercanos: de lejos se lee como un paño, no como parches)
  ladrillo() {
    const W = 1024, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(7);
    g.fillStyle = '#DDD0BC'; g.fillRect(0, 0, W, W); gb.fillStyle = '#3A3A3A'; gb.fillRect(0, 0, W, W);
    for (let r = 0; r < 16; r++) for (let i = 0; i < 8; i++) {
      const x = (i * 128 + (r % 2) * 64 + 3) % W, y = r * 64 + 3, d = (R() - 0.5) * 16, d2 = (R() - 0.5) * 6;
      g.fillStyle = `rgb(${Math.round(203 + d)},${Math.round(170 + d + d2)},${Math.round(132 + d - d2)})`; rect(g, W, W, x, y, 122, 58);
      if (R() < 0.10) { g.fillStyle = `rgba(90,60,35,${0.05 + R() * 0.06})`; rect(g, W, W, x, y, 122, 58); }
      const v = 190 + Math.floor(R() * 40); gb.fillStyle = `rgb(${v},${v},${v})`; rect(gb, W, W, x, y, 122, 58);
    }
    moteado(g, W, W, R, 14000, 0.09); moteado(gb, W, W, R, 8000, 0.15);
    return { c, b: cb, m: [2.0, 1.12] };
  },
  // Celosía de ladrillo: los huecos son transparentes
  celosia() {
    const W = 256, H = 128, [c, g] = lienzo(W, H), R = azar(11);
    const tonos = ['#C9A680', '#D1B08C', '#BF9B74', '#C4A07A'];
    for (let r = 0; r < 2; r++) { g.fillStyle = tonos[r * 2]; rect(g, W, H, r * 128 + 1, r * 64 + 2, 140, 60); }
    g.globalCompositeOperation = 'source-atop'; moteado(g, W, H, R, 900, 0.14);
    return { c, m: [0.44, 0.16] };
  },
  // Cantera clara en sillares de 1.40 × 0.50 m
  cantera() {
    const W = 512, [c, g] = lienzo(W), R = azar(3);
    g.fillStyle = '#F7F3EB'; g.fillRect(0, 0, W, W);
    nubes(g, W, W, R, 30, 0.022, 60, 170); moteado(g, W, W, R, 4200, 0.05);
    g.fillStyle = 'rgba(95,75,55,0.24)';
    for (const y of [0, 256]) g.fillRect(0, y, W, 2);
    g.fillRect(0, 0, 2, 256); g.fillRect(256, 256, 2, 256);
    return { c, m: [1.4, 1.0] };
  },
  // Duela de encino: tablas de 12 cm
  duela() {
    const W = 512, [c, g] = lienzo(W), R = azar(5);
    for (let r = 0; r < 8; r++) {
      const j = Math.floor(R() * W), j2 = j + 180 + Math.floor(R() * 150);
      for (const [a, b] of [[j, j2], [j2, j + W]]) {
        const t = 255 - R() * 40; g.fillStyle = `rgb(${t},${t - R() * 7},${t - R() * 16})`;
        rect(g, W, W, a % W, r * 64, b - a, 64);
      }
      for (let k = 0; k < 16; k++) { g.fillStyle = `rgba(70,40,15,${0.03 + R() * 0.07})`; g.fillRect(0, r * 64 + R() * 63, W, 1); }
      g.fillStyle = 'rgba(40,24,10,0.38)'; g.fillRect(0, r * 64, W, 1);
      g.fillRect(j % W, r * 64, 1, 64); g.fillRect(j2 % W, r * 64, 1, 64);
    }
    return { c, m: [2.4, 0.96] };
  },
  // Deck: tablas de 14 cm con separación
  deck() {
    const W = 512, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(9);
    gb.fillStyle = '#D0D0D0'; gb.fillRect(0, 0, W, W);
    for (let r = 0; r < 4; r++) {
      const t = 255 - R() * 34; g.fillStyle = `rgb(${t},${t - 4},${t - 10})`; g.fillRect(0, r * 128, W, 128);
      for (let k = 0; k < 26; k++) { g.fillStyle = `rgba(60,35,12,${0.04 + R() * 0.08})`; g.fillRect(0, r * 128 + R() * 127, W, 1); }
      g.fillStyle = 'rgba(25,15,8,0.8)'; g.fillRect(0, r * 128, W, 5); gb.fillStyle = '#202020'; gb.fillRect(0, r * 128, W, 5);
    }
    return { c, b: cb, m: [2.0, 0.56] };
  },
  // Plafón de listones de madera de 4 cm
  listones() {
    const W = 256, [c, g] = lienzo(W), R = azar(13);
    for (let r = 0; r < 8; r++) {
      const t = 255 - R() * 30; g.fillStyle = `rgb(${t},${t - 4},${t - 10})`; g.fillRect(0, r * 32, W, 32);
      g.fillStyle = 'rgba(20,12,6,0.85)'; g.fillRect(0, r * 32, W, 9);
    }
    return { c, m: [1.5, 0.48] };
  },
  // Loseta de 40 × 40 cm: el módulo de todo el edificio
  loseta() {
    const W = 512, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(17);
    gb.fillStyle = '#D8D8D8'; gb.fillRect(0, 0, W, W);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const t = 255 - R() * 9; g.fillStyle = `rgb(${t},${t},${t - 1})`; g.fillRect(i * 256, j * 256, 256, 256); }
    nubes(g, W, W, R, 30, 0.035, 30, 120);
    juntas(g, gb, W, [0, 256], [0, 256], 2, 'rgba(80,78,72,0.42)');
    return { c, b: cb, m: [0.8, 0.8] };
  },
  // Porcelanato de alberca, 40 × 40 cm, con veta de piedra verde agua: 6 % de la junta que tiene un mosaico chico
  mosaico() {
    const W = 512, [c, g] = lienzo(W), R = azar(19);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { g.fillStyle = `hsl(${187 + R() * 7},${42 + R() * 8}%,${43 + R() * 5}%)`; g.fillRect(i * 256, j * 256, 256, 256); }
    nubes(g, W, W, R, 60, 0.07, 14, 90); moteado(g, W, W, R, 2600, 0.10);
    juntas(g, null, W, [0, 256], [0, 256], 3, 'rgba(225,244,246,0.75)');
    return { c, m: [0.8, 0.8] };
  },
  // Porcelanato tipo terrazo, 40 × 40 cm
  terrazo40() {
    const W = 512, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(61);
    gb.fillStyle = '#D8D8D8'; gb.fillRect(0, 0, W, W);
    g.fillStyle = '#F6F2EA'; g.fillRect(0, 0, W, W); granos(g, W, R, 1700, 1.2, 4.6);
    juntas(g, gb, W, [0, 256], [0, 256], 2, 'rgba(96,88,76,0.40)');
    return { c, b: cb, m: [0.8, 0.8] };
  },
  // Porcelanato tipo madera, duelas de 20 × 120 cm a un tercio
  duela20() {
    const W = 1024, H = 512, [c, g] = lienzo(W, H), R = azar(67), a = 128, L = W / 2;                       // 2.40 × 0.80 m
    for (let r = 0; r < 4; r++) for (let i = 0; i < 2; i++) {
      const x = (i * L + [0, 1, 2, 1][r] * L / 3) % W, t = 255 - R() * 34; g.fillStyle = `rgb(${t},${t - R() * 7},${t - R() * 15})`; rect(g, W, H, x, r * a, L, a);
      for (let k = 0; k < 20; k++) { g.fillStyle = `rgba(70,40,15,${0.03 + R() * 0.06})`; rect(g, W, H, x, r * a + R() * (a - 2), L, 1); }
      g.fillStyle = 'rgba(40,24,10,0.32)'; rect(g, W, H, x, r * a, 2, a); rect(g, W, H, x, r * a, L, 2);
    }
    return { c, m: [2.4, 0.8] };
  },
  // Porcelanato exterior de 40 × 80 cm: junta abierta, el agua se va por abajo
  placa() {
    const W = 512, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(71);
    gb.fillStyle = '#D0D0D0'; gb.fillRect(0, 0, W, W);
    for (let i = 0; i < 2; i++) { const t = 252 - R() * 10; g.fillStyle = `rgb(${t},${t - 2},${t - 5})`; g.fillRect(0, i * 256, W, 256); }
    nubes(g, W, W, R, 36, 0.045, 24, 130); moteado(g, W, W, R, 5200, 0.09, [1, 2]);
    juntas(g, gb, W, [0], [0, 256], 3, 'rgba(60,52,44,0.62)');
    return { c, b: cb, m: [0.8, 0.8] };
  },
  // Terrazo: granos de mármol sobre base crema
  terrazo() {
    const W = 512, [c, g] = lienzo(W), R = azar(23);
    g.fillStyle = '#F6F2EA'; g.fillRect(0, 0, W, W);
    granos(g, W, R, 2100, 1.5, 7);
    return { c, m: [1.0, 1.0] };
  },
  concreto() {
    const W = 512, [c, g] = lienzo(W), R = azar(29);
    g.fillStyle = '#F3F2F0'; g.fillRect(0, 0, W, W);
    nubes(g, W, W, R, 70, 0.06, 30, 170); moteado(g, W, W, R, 6000, 0.10, [1, 2]);
    for (let i = 0; i < 320; i++) { g.fillStyle = `rgba(0,0,0,${0.10 + R() * 0.2})`; rect(g, W, W, R() * W, R() * W, 1 + R() * 2, 1 + R() * 2); }
    g.fillStyle = 'rgba(0,0,0,0.09)'; g.fillRect(0, 0, W, 2); g.fillRect(0, 0, 2, W); g.fillRect(256, 0, 1, W);
    return { c, m: [2.4, 2.4] };
  },
  asfalto() {
    const W = 256, [c, g] = lienzo(W), R = azar(31);
    g.fillStyle = '#E6E6E6'; g.fillRect(0, 0, W, W); moteado(g, W, W, R, 9000, 0.26, [1, 3]);
    return { c, m: [1.2, 1.2] };
  },
  tejido() {
    const W = 128, [c, g] = lienzo(W), R = azar(37);
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < W; i += 4) { g.fillStyle = 'rgba(0,0,0,0.08)'; g.fillRect(0, i, W, 2); g.fillStyle = 'rgba(0,0,0,0.055)'; g.fillRect(i, 0, 2, W); }
    moteado(g, W, W, R, 700, 0.07, [1, 2]);
    return { c, m: [0.10, 0.10] };
  },
  pasto() {
    const W = 256, [c, g] = lienzo(W), R = azar(41);
    g.fillStyle = '#EEEEEE'; g.fillRect(0, 0, W, W); nubes(g, W, W, R, 26, 0.09, 20, 70);
    for (let i = 0; i < 8000; i++) { g.fillStyle = R() < 0.6 ? `rgba(0,20,0,${0.05 + R() * 0.16})` : `rgba(255,255,170,${0.05 + R() * 0.14})`; rect(g, W, W, R() * W, R() * W, 1, 2 + R() * 4); }
    return { c, m: [2.0, 2.0] };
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
  // Fibra de madera para muebles
  fibra() {
    const W = 256, [c, g] = lienzo(W), R = azar(47);
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, W, W); nubes(g, W, W, R, 10, 0.05, 40, 110);
    for (let i = 0; i < 120; i++) { g.fillStyle = R() < 0.75 ? `rgba(50,28,10,${0.04 + R() * 0.11})` : `rgba(255,240,215,${0.05 + R() * 0.1})`; g.fillRect(0, R() * W, W, 1 + R() * 1.5); }
    return { c, m: [0.9, 0.45] };
  },
};

// Devuelve { nombre: { map, bump } } con texturas de three listas para repetirse en metros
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

export function crearTexturas(alCargar) {

  const out = {};
  if (typeof document === 'undefined') return out;          // sin navegador (pruebas): materiales lisos
  const tex = (lienzo, m, color) => {
    const t = new THREE.CanvasTexture(lienzo);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(1 / m[0], 1 / m[1]); t.anisotropy = 8;
    if (color) t.colorSpace = THREE.SRGBColorSpace;
    return t;
  };
  for (const [k, receta] of Object.entries(RECETAS)) {
    const r = receta();
    out[k] = { map: tex(r.c, r.m, true), bump: r.b ? tex(r.b, r.m, false) : null };
  }
  const suelta = (lienzo, color) => { const t = new THREE.CanvasTexture(lienzo); t.anisotropy = 8; if (color) t.colorSpace = THREE.SRGBColorSpace; return t; };
  out._halos = suelta(halos(), false);
  out._teles = suelta(teles(), true);
  out._panel = suelta(panel(), true);
  // La galería de cuadros es la única imagen del modelo: las portadas de los escritos, en una sola hoja
  out._arte = new THREE.TextureLoader().load('/arte/portadas.jpg', () => alCargar && alCargar());
  out._arte.colorSpace = THREE.SRGBColorSpace; out._arte.anisotropy = 8;
  return out;
}
