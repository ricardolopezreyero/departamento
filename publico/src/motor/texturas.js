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
  // Loseta de 60 × 60 cm
  loseta() {
    const W = 512, [c, g] = lienzo(W), [cb, gb] = lienzo(W), R = azar(17);
    gb.fillStyle = '#D8D8D8'; gb.fillRect(0, 0, W, W);
    for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const t = 255 - R() * 9; g.fillStyle = `rgb(${t},${t},${t - 1})`; g.fillRect(i * 256, j * 256, 256, 256); }
    nubes(g, W, W, R, 30, 0.035, 30, 120);
    for (const k of [0, 256]) { g.fillStyle = 'rgba(80,78,72,0.42)'; g.fillRect(k, 0, 3, W); g.fillRect(0, k, W, 3); gb.fillStyle = '#303030'; gb.fillRect(k, 0, 3, W); gb.fillRect(0, k, W, 3); }
    return { c, b: cb, m: [1.2, 1.2] };
  },
  // Mosaico veneciano de alberca
  mosaico() {
    const W = 256, [c, g] = lienzo(W), R = azar(19);
    g.fillStyle = '#BFE3EA'; g.fillRect(0, 0, W, W);
    for (let i = 0; i < 16; i++) for (let j = 0; j < 16; j++) {
      g.fillStyle = `hsl(${188 + R() * 14},${48 + R() * 22}%,${44 + R() * 16}%)`; g.fillRect(i * 16 + 1, j * 16 + 1, 14, 14);
    }
    return { c, m: [0.4, 0.4] };
  },
  // Terrazo: granos de mármol sobre base crema
  terrazo() {
    const W = 512, [c, g] = lienzo(W), R = azar(23);
    g.fillStyle = '#F6F2EA'; g.fillRect(0, 0, W, W);
    const granos = ['#B9B2A6', '#8E877C', '#D9CDB8', '#6B655D', '#C8A97A', '#FFFFFF', '#A39A8D', '#D8C9B0'];
    for (let i = 0; i < 2100; i++) {
      const x = R() * W, y = R() * W, r = 1.5 + R() * 5.5, n = 3 + Math.floor(R() * 3), a0 = R() * 6.28;
      g.fillStyle = granos[Math.floor(R() * granos.length)]; g.globalAlpha = 0.5 + R() * 0.45;
      for (const dx of [0, -W]) for (const dy of [0, -W]) {
        g.beginPath();
        for (let k = 0; k < n; k++) { const a = a0 + k * 6.28 / n, rr = r * (0.6 + 0.4 * ((k * 7 + i) % 3) / 2); g.lineTo(x + dx + Math.cos(a) * rr, y + dy + Math.sin(a) * rr); }
        g.fill();
      }
    }
    g.globalAlpha = 1;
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
export function crearTexturas() {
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
  return out;
}
