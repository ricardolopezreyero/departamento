// ─────────────────────────────────────────────────────────────────────────────
//  PIEZAS · mobiliario y equipamiento hecho con cajas y cilindros
//  Cada pieza recibe (p, L, D, m, ctx):
//    p   → pluma para dibujar en coordenadas locales
//    L   → largo (a lo largo del muro)   u: 0 → L
//    D   → fondo (hacia el cuarto)       v: 0 → D   (v = 0 es el respaldo)
//    m   → el renglón de datos (por si trae opciones)
//  Para agregar un mueble nuevo: una función aquí y un renglón en los datos.
// ─────────────────────────────────────────────────────────────────────────────

const patas = (p, mat, L, D, h, g = 0.04, m = 0.04) => {
  for (const [u, v] of [[m, m], [L - m - g, m], [m, D - m - g], [L - m - g, D - m - g]]) p.c(mat, u, v, u + g, v + g, 0, h);
};

// Silla mirando hacia −v (hacia una mesa que está "atrás")
function silla(p, u, v, mat = 'telaGris', giro = 0) {
  // giro: 0 mira a −v, 1 mira a +v, 2 mira a −u, 3 mira a +u
  const s = 0.44, a = 0.44;
  p.c(mat, u - s / 2, v - s / 2, u + s / 2, v + s / 2, a - 0.05, a);
  for (const [du, dv] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) p.c('negro', u + du * 0.19 - 0.015, v + dv * 0.19 - 0.015, u + du * 0.19 + 0.015, v + dv * 0.19 + 0.015, 0, a - 0.05);
  const r = [[u - s / 2, v + s / 2 - 0.04, u + s / 2, v + s / 2], [u - s / 2, v - s / 2, u + s / 2, v - s / 2 + 0.04],
    [u + s / 2 - 0.04, v - s / 2, u + s / 2, v + s / 2], [u - s / 2, v - s / 2, u - s / 2 + 0.04, v + s / 2]][giro];
  p.c(mat, r[0], r[1], r[2], r[3], a, a + 0.42);
}

function banco(p, u, v) {
  p.cil('negro', u, v, 0.15, 0, 0.02);
  p.cil('inox', u, v, 0.025, 0.02, 0.64, 8);
  p.cil('nogal', u, v, 0.17, 0.64, 0.69);
}

function arbol(p, u, v, z, alto = 2.2, copa = 0.85) {
  const q = p.capa('vegetacion');
  q.cil('tronco', u, v, 0.07, z, z + alto * 0.7, 8, 0.05);
  q.esf('hoja', u, v, z + alto, copa, [1, 0.85, 1]);
  q.esf('hoja2', u + copa * 0.45, v + copa * 0.2, z + alto - 0.25, copa * 0.62);
  q.esf('hoja2', u - copa * 0.4, v - copa * 0.3, z + alto + 0.15, copa * 0.55);
}

const COLORES_ROPA = ['telaAzul', 'tela', 'telaTerra', 'telaGris', 'blanco', 'negro'];
const COLORES_PRODUCTO = ['telaTerra', 'hoja2', 'telaAzul', 'oro', 'blanco', 'fuego'];

export const PIEZAS = {
  // ── Recámara ──────────────────────────────────────────────────────────────
  cama(p, L, D) {
    p.c('nogal', 0, 0, L, 0.07, 0, 1.05);                        // cabecera
    p.c('nogal', 0.03, 0.07, L - 0.03, D, 0.08, 0.30);           // base
    p.c('blanco', 0.05, 0.09, L - 0.05, D - 0.02, 0.30, 0.52);   // colchón
    p.c('tela', 0.02, D * 0.42, L - 0.02, D - 0.01, 0.50, 0.565);// edredón
    p.c('telaTerra', 0.02, D - 0.42, L - 0.02, D - 0.18, 0.565, 0.585);
    const n = L > 1.2 ? 2 : 1, w = (L - 0.16) / n;
    for (let i = 0; i < n; i++) p.c('blanco', 0.10 + i * w, 0.13, 0.04 + (i + 1) * w, 0.50, 0.52, 0.65);
  },
  buro(p, L, D) {
    p.c('nogal', 0, 0, L, D, 0.10, 0.50);
    patas(p, 'negro', L, D, 0.10, 0.03, 0.03);
    p.cil('inox', L / 2, D / 2, 0.02, 0.50, 0.78, 8);
    p.cil('tela', L / 2, D / 2, 0.13, 0.76, 0.98, 14, 0.09);
  },
  escritorio(p, L, D) {
    p.c('roble', 0, 0, L, D, 0.72, 0.76);
    patas(p, 'negro', L, D, 0.72);
    p.c('inox', L / 2 - 0.17, 0.20, L / 2 + 0.17, 0.43, 0.76, 0.775);   // laptop
    p.c('negro', L / 2 - 0.17, 0.17, L / 2 + 0.17, 0.19, 0.775, 0.99);
    silla(p, L / 2, D + 0.30, 'telaGris', 0);
  },
  librero(p, L, D) {
    p.c('nogal', 0, 0, L, 0.02, 0, 2.0);
    p.c('nogal', 0, 0, 0.03, D, 0, 2.0); p.c('nogal', L - 0.03, 0, L, D, 0, 2.0);
    for (let i = 0; i < 6; i++) p.c('nogal', 0.03, 0, L - 0.03, D, i * 0.394, i * 0.394 + 0.03);
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
      const u = 0.08 + j * (L - 0.16) / 3 + (i % 2) * 0.05;
      p.c(COLORES_PRODUCTO[(i * 3 + j) % 6], u, 0.04, u + 0.22, D - 0.03, i * 0.394 + 0.03, i * 0.394 + 0.22 + (j % 2) * 0.06);
    }
  },
  closet(p, L, D) {
    p.c('blanco', 0, 0, L, 0.02, 0, 2.4);
    for (const u of [0, L / 2 - 0.01, L - 0.02]) p.c('blanco', u, 0, u + 0.02, D, 0, 2.4);
    for (const z of [0.0, 0.42, 1.95, 2.38]) p.c('blanco', 0, 0, L, D, z, z + 0.02);
    p.c('inox', 0.02, D / 2 - 0.01, L - 0.02, D / 2 + 0.01, 1.82, 1.84);
    const n = Math.floor((L - 0.1) / 0.11);
    for (let i = 0; i < n; i++) {
      if (i % 7 === 6) continue;
      const u = 0.05 + i * 0.11, largo = 0.75 + ((i * 37) % 5) * 0.09;
      p.c(COLORES_ROPA[(i * 5) % 6], u, 0.06, u + 0.07, D - 0.04, 1.80 - largo, 1.80);
    }
    for (let i = 0; i < 3; i++) p.c(COLORES_ROPA[(i + 2) % 6], 0.10 + i * (L / 3.3), 0.06, 0.10 + i * (L / 3.3) + 0.32, D - 0.06, 0.44, 0.58);
  },
  cuna(p, L, D) {
    for (const [u, v] of [[0, 0], [L - 0.05, 0], [0, D - 0.05], [L - 0.05, D - 0.05]]) p.c('blanco', u, v, u + 0.05, v + 0.05, 0, 0.95);
    p.c('blanco', 0.03, 0.03, L - 0.03, D - 0.03, 0.38, 0.44);
    p.c('tela', 0.05, 0.05, L - 0.05, D - 0.05, 0.44, 0.52);
    for (let i = 1; i < 9; i++) { const u = i * L / 9; p.c('blanco', u, 0, u + 0.02, 0.03, 0.44, 0.92); p.c('blanco', u, D - 0.03, u + 0.02, D, 0.44, 0.92); }
    p.c('blanco', 0, 0, L, 0.04, 0.90, 0.95); p.c('blanco', 0, D - 0.04, L, D, 0.90, 0.95);
    p.c('blanco', 0, 0, 0.03, D, 0.44, 0.95); p.c('blanco', L - 0.03, 0, L, D, 0.44, 0.95);
  },
  comoda(p, L, D) {
    p.c('nogal', 0, 0, L, D, 0.08, 0.86); p.c('roble', -0.01, 0, L + 0.01, D + 0.01, 0.86, 0.89);
    for (let i = 0; i < 3; i++) p.c('negro', L / 2 - 0.12, D, L / 2 + 0.12, D + 0.012, 0.22 + i * 0.25, 0.235 + i * 0.25);
  },

  // ── Baño ──────────────────────────────────────────────────────────────────
  regadera(p, L, D) {
    p.c('piedra', 0, 0, L, D, 0.0, 0.03);
    p.c('vidrio', 0, D - 0.02, L * 0.62, D, 0.03, 2.05);
    p.c('inox', L / 2 - 0.015, 0.02, L / 2 + 0.015, 0.05, 0.9, 2.15);
    p.c('inox', L / 2 - 0.11, 0.02, L / 2 + 0.11, 0.26, 2.13, 2.16);
    p.c('inox', L / 2 - 0.3, 0.0, L / 2 + 0.3, 0.02, 1.05, 1.10);
  },
  lavabo(p, L, D) {
    p.c('nogal', 0.02, 0.02, L - 0.02, D - 0.03, 0.28, 0.80);
    p.c('cuarzo', 0, 0, L, D, 0.80, 0.84);
    p.c('blanco', L / 2 - 0.20, 0.10, L / 2 + 0.20, D - 0.06, 0.84, 0.94);
    p.c('inox', L / 2 - 0.012, 0.04, L / 2 + 0.012, 0.16, 0.84, 1.02);
    p.c('inox', 0.04, 0, L - 0.04, 0.015, 1.08, 1.90);            // espejo
  },
  wc(p, L, D) {
    p.c('blanco', L / 2 - 0.19, 0, L / 2 + 0.19, 0.18, 0.36, 0.80);
    p.c('blanco', L / 2 - 0.17, 0.16, L / 2 + 0.17, D - 0.18, 0.05, 0.41);
    p.cil('blanco', L / 2, D - 0.20, 0.19, 0.05, 0.41, 18);
    p.cil('cuarzo', L / 2, D - 0.24, 0.20, 0.41, 0.44, 18);
  },

  // ── Cocina ────────────────────────────────────────────────────────────────
  alacena(p, L, D) {
    p.c('negro', 0, 0, L, D - 0.03, 0, 0.08);
    p.c('roble', 0, 0, L, D, 0.08, 2.40);
    const n = Math.round(L / 0.56);
    for (let i = 1; i < n; i++) p.c('negro', i * L / n - 0.004, D, i * L / n + 0.004, D + 0.004, 0.08, 2.40);
  },
  cocina(p, L, D) {
    const b = L - 0.62;                                        // tramo bajo; el resto es el refrigerador
    p.c('negro', 0, 0.06, b, D - 0.07, 0, 0.10);
    p.c('nogal', 0, 0.02, b, D - 0.03, 0.10, 0.86);
    p.c('cuarzo', 0, 0, b, D, 0.86, 0.90);
    p.c('cuarzo', 0, 0, b, 0.015, 0.90, 1.50);                 // salpicadero
    p.c('nogal', 0, 0, b, 0.34, 1.50, 2.25);                   // alacenas altas
    p.c('inox', 0.35, 0.14, 1.12, D - 0.12, 0.895, 0.906);     // tarja doble
    p.c('negro', 0.37, 0.16, 0.72, D - 0.14, 0.900, 0.908); p.c('negro', 0.75, 0.16, 1.10, D - 0.14, 0.900, 0.908);
    p.c('inox', 0.73, 0.06, 0.75, 0.10, 0.90, 1.16); p.c('inox', 0.73, 0.06, 0.75, 0.24, 1.14, 1.16);
    p.c('inox', 1.25, D - 0.035, 1.85, D - 0.02, 0.13, 0.85);  // lavavajillas
    p.c('inox', b + 0.01, 0, L, D + 0.04, 0, 1.92);            // refrigerador
    p.c('negro', b + 0.30, D + 0.04, b + 0.315, D + 0.05, 0.10, 1.90);
  },
  isla(p, L, D) {
    p.c('nogal', 0, 0.14, L, D - 0.14, 0, 0.88);
    p.c('cuarzo', -0.02, 0, L, D, 0.88, 0.93);
    p.c('negro', L / 2 - 0.40, D / 2 - 0.26, L / 2 + 0.40, D / 2 + 0.26, 0.93, 0.938);   // parrilla
    for (const [du, dv] of [[-0.2, -0.12], [0.2, -0.12], [-0.2, 0.12], [0.2, 0.12]]) p.cil('inox', L / 2 + du, D / 2 + dv, 0.085, 0.938, 0.946, 16);
    for (const u of [0.42, 1.07, 1.72]) { if (u < L - 0.2) { banco(p, u, -0.26); banco(p, u, D + 0.26); } }
  },
  lavadoras(p, L, D) {
    for (const z of [0, 0.87]) {
      p.c('blanco', 0, 0, L, D, z, z + 0.85);
      p.disco('negro', L / 2, D + 0.005, z + 0.42, 0.19, 0.02, 'v');
      p.c('inox', 0.06, D, L - 0.06, D + 0.008, z + 0.72, z + 0.80);
    }
  },

  // ── Estancia ──────────────────────────────────────────────────────────────
  tapete(p, L, D, m) { p.c(m.color || 'tela', 0, 0, L, D, 0.012, 0.022); },
  sofa(p, L, D) {
    p.c('telaGris', 0, 0, L, D, 0.08, 0.40);
    p.c('telaGris', 0, 0, L, 0.20, 0.40, 0.80);
    p.c('telaGris', 0, 0, 0.16, D, 0.40, 0.62); p.c('telaGris', L - 0.16, 0, L, D, 0.40, 0.62);
    const n = Math.max(1, Math.round((L - 0.32) / 0.8)), w = (L - 0.36) / n;
    for (let i = 0; i < n; i++) {
      p.c('tela', 0.18 + i * w, 0.22, 0.16 + (i + 1) * w, D - 0.02, 0.40, 0.50);
      p.c('tela', 0.20 + i * w, 0.20, 0.14 + (i + 1) * w, 0.36, 0.50, 0.78);
    }
    p.c('telaTerra', 0.22, 0.30, 0.56, 0.44, 0.50, 0.82);
    patas(p, 'negro', L, D, 0.08, 0.05, 0.05);
  },
  sillon(p, L, D) {
    p.c('tela', 0, 0, L, D, 0.14, 0.40);
    p.c('tela', 0, 0, L, 0.16, 0.40, 0.78);
    p.c('tela', 0, 0, 0.12, D, 0.40, 0.60); p.c('tela', L - 0.12, 0, L, D, 0.40, 0.60);
    p.c('telaTerra', 0.14, 0.18, L - 0.14, D - 0.02, 0.40, 0.47);
    patas(p, 'nogal', L, D, 0.14, 0.05, 0.05);
  },
  mesaCentro(p, L, D) {
    p.c('roble', 0, 0, L, D, 0.36, 0.40);
    patas(p, 'negro', L, D, 0.36, 0.03, 0.05);
    p.c('telaAzul', L * 0.2, D * 0.3, L * 0.55, D * 0.6, 0.40, 0.43);
  },
  tv(p, L, D) {
    p.c('nogal', 0, 0, L, 0.36, 0.22, 0.52);
    p.c('negro', 0.08, 0.015, L - 0.08, 0.05, 0.95, 1.72);
  },
  consola(p, L, D) {
    p.c('roble', 0, 0, L, D, 0.80, 0.84);
    patas(p, 'negro', L, D, 0.80, 0.03, 0.02);
    p.c('roble', 0.10, 0.03, 0.45, D - 0.03, 0.84, 1.05);          // un paquete esperando
    p.c('tela', 0.55, 0.05, 0.80, D - 0.05, 0.84, 0.98);
  },

  // ── Terraza y exterior ────────────────────────────────────────────────────
  camastro(p, L, D) {
    p.c('tela', 0.04, 0.04, L - 0.04, D - 0.04, 0.30, 0.38);
    p.c('tela', 0.04, 0, L - 0.04, 0.10, 0.38, 0.76);
    patas(p, 'nogal', L, D, 0.30, 0.04, 0.04);
  },
  mesaRedonda(p, L, D) {
    p.cil('negro', L / 2, D / 2, L * 0.3, 0, 0.02);
    p.cil('negro', L / 2, D / 2, 0.025, 0.02, 0.52, 8);
    p.cil('roble', L / 2, D / 2, L / 2, 0.52, 0.55, 22);
  },
  bebedero(p, L, D) {
    p.c('inox', 0, 0, L, D, 0, 0.16);
    p.c('agua', 0.03, 0.03, L - 0.03, D - 0.03, 0.16, 0.165);
  },
  maceta(p, L, D) {
    p.cil('blanco', L / 2, D / 2, L * 0.36, 0, 0.48, 16, L * 0.46);
    const q = p.capa('vegetacion');
    q.esf('hoja', L / 2, D / 2, 0.82, L * 0.62, [1, 1.15, 1]);
    q.esf('hoja2', L / 2 + 0.12, D / 2 - 0.08, 1.05, L * 0.42);
  },
  jardinera(p, L, D, m) {
    const h = m.alto || 0.45;
    p.c('concreto', 0, 0, L, D, 0, h - 0.06);
    p.c('tierra', 0.06, 0.06, L - 0.06, D - 0.06, h - 0.06, h - 0.02);
    const q = p.capa('vegetacion');
    const largo = Math.max(L, D), alLargo = L >= D, n = Math.max(1, Math.floor(largo / 0.62));
    for (let i = 0; i < n; i++) {
      const t = (i + 0.5) / n, r = 0.24 + ((i * 53) % 7) * 0.022, lado = Math.min(L, D);
      const u = alLargo ? t * L : lado / 2 + ((i % 2) - 0.5) * lado * 0.25, v = alLargo ? lado / 2 + ((i % 2) - 0.5) * lado * 0.25 : t * D;
      q.esf(i % 3 === 0 ? 'hoja2' : 'hoja', u, v, h + r * 0.55, r, [1, 0.8, 1]);
    }
    if (m.arbol) arbol(p, alLargo ? L * 0.5 : L / 2, alLargo ? D / 2 : D * 0.5, h - 0.02, 2.1, 0.8);
  },
  banca(p, L, D) {
    p.c('roble', 0, 0.04, L, D, 0.40, 0.46);
    p.c('roble', 0, 0, L, 0.05, 0.46, 0.82);
    for (const u of [0.08, L - 0.14]) p.c('negro', u, 0.02, u + 0.06, D - 0.02, 0, 0.40);
  },
  tumbona(p, L, D) {
    p.c('roble', 0, 0, L, D, 0.22, 0.28);
    p.c('tela', 0.03, 0.55, L - 0.03, D - 0.03, 0.28, 0.36);
    p.c('tela', 0.03, 0.02, L - 0.03, 0.55, 0.28, 0.52);
    patas(p, 'nogal', L, D, 0.22, 0.05, 0.05);
  },
  mesaComedor(p, L, D) {
    p.c('nogal', 0, 0, L, D, 0.72, 0.77);
    patas(p, 'negro', L, D, 0.72, 0.06, 0.12);
    const n = Math.max(2, Math.round(L / 0.85));
    for (let i = 0; i < n; i++) { const u = (i + 0.5) * L / n; silla(p, u, -0.24, 'tela', 1); silla(p, u, D + 0.24, 'tela', 0); }
    silla(p, -0.24, D / 2, 'tela', 3); silla(p, L + 0.24, D / 2, 'tela', 2);
  },
  asador(p, L, D) {
    p.c('concreto', 0, 0, L, D, 0, 0.86);
    p.c('negro', 0.06, 0.06, L - 0.06, D - 0.06, 0.86, 0.90);
    p.c('inox', 0.04, 0.04, L - 0.04, D - 0.04, 1.75, 2.05);       // campana
    p.c('concreto', L / 2 - 0.2, D / 2 - 0.2, L / 2 + 0.2, D / 2 + 0.2, 2.05, 3.60);   // chimenea
  },
  barra(p, L, D, m) {
    p.c('nogal', 0, 0, L, D - 0.06, 0, 1.04);
    p.c('cuarzo', -0.03, -0.02, L + 0.03, D + 0.03, 1.04, 1.09);
    if (m.bancos) { const n = Math.max(2, Math.floor(L / 0.7)); for (let i = 0; i < n; i++) banco(p, (i + 0.5) * L / n, D + 0.30); }
  },
  refri(p, L, D) {
    p.c('inox', 0, 0, L, D, 0, 1.95);
    p.c('vidrio', 0.04, D, L - 0.04, D + 0.01, 0.12, 1.85);
  },

  // ── Lobby y amenidades ────────────────────────────────────────────────────
  estante(p, L, D, m) {
    const h = m.doble ? 1.55 : 2.0;
    p.c('blanco', 0, m.doble ? D / 2 - 0.015 : 0, L, m.doble ? D / 2 + 0.015 : 0.03, 0, h);
    for (let i = 0; i < 5; i++) {
      const z = 0.12 + i * (h - 0.25) / 4;
      p.c('blanco', 0, 0, L, D, z, z + 0.025);
      const n = Math.floor(L / 0.24);
      for (let j = 0; j < n; j++) {
        if ((i + j) % 9 === 8) continue;
        p.c(COLORES_PRODUCTO[(i * 7 + j * 3) % 6], 0.03 + j * 0.24, 0.04, 0.21 + j * 0.24, D - 0.04, z + 0.025, z + 0.14 + ((i + j) % 3) * 0.035);
      }
    }
  },
  mostrador(p, L, D) {
    p.c('nogal', 0, 0, L, D, 0, 1.02);
    p.c('cuarzo', -0.03, -0.03, L + 0.03, D + 0.03, 1.02, 1.07);
    p.c('oro', 0, D, L, D + 0.008, 0.06, 0.10);
    p.c('negro', L / 2 - 0.2, 0.1, L / 2 + 0.2, 0.14, 1.07, 1.40);
  },
  mesaCafe(p, L, D) {
    p.cil('negro', L / 2, D / 2, 0.22, 0, 0.02);
    p.cil('negro', L / 2, D / 2, 0.035, 0.02, 0.72, 8);
    p.c('roble', 0, 0, L, D, 0.72, 0.75);
    silla(p, L / 2, -0.20, 'telaTerra', 1); silla(p, L / 2, D + 0.20, 'telaTerra', 0);
    silla(p, -0.20, D / 2, 'telaTerra', 3); silla(p, L + 0.20, D / 2, 'telaTerra', 2);
  },
  mesaJuntas(p, L, D) {
    p.c('nogal', 0, 0, L, D, 0.72, 0.76);
    p.c('negro', 0.3, D / 2 - 0.2, L - 0.3, D / 2 + 0.2, 0, 0.72);
    const n = Math.max(2, Math.round(L / 0.75));
    for (let i = 0; i < n; i++) { const u = (i + 0.5) * L / n; silla(p, u, -0.26, 'telaGris', 1); silla(p, u, D + 0.26, 'telaGris', 0); }
  },
  bancaTrabajo(p, L, D) {
    p.c('roble', 0, 0, L, D, 0.72, 0.75);
    for (const u of [0.05, L / 2 - 0.03, L - 0.11]) p.c('negro', u, 0.08, u + 0.06, D - 0.08, 0, 0.72);
    p.c('telaAzul', 0, D / 2 - 0.015, L, D / 2 + 0.015, 0.75, 1.15);
    const n = Math.max(2, Math.round(L / 1.1));
    for (let i = 0; i < n; i++) {
      const u = (i + 0.5) * L / n;
      silla(p, u, -0.28, 'telaGris', 1); silla(p, u, D + 0.28, 'telaGris', 0);
      p.c('negro', u - 0.26, D / 2 - 0.14, u + 0.26, D / 2 - 0.12, 0.82, 1.14);
      p.c('negro', u - 0.26, D / 2 + 0.12, u + 0.26, D / 2 + 0.14, 0.82, 1.14);
    }
  },
  caminadora(p, L, D) {
    p.c('negro', 0.25, 0.10, L, D - 0.10, 0.10, 0.20);
    p.c('caucho', 0.30, 0.16, L - 0.05, D - 0.16, 0.20, 0.215);
    for (const v of [0.10, D - 0.16]) { p.c('inox', 0.25, v, 0.31, v + 0.06, 0.20, 1.20); p.c('inox', 0.25, v, 0.95, v + 0.05, 0.95, 1.00); }
    p.c('negro', 0.16, 0.10, 0.34, D - 0.10, 1.15, 1.42);
  },
  maquinaGym(p, L, D) {
    p.c('negro', 0, 0.05, 0.10, D - 0.05, 0, 1.95);
    p.c('inox', 0.10, D / 2 - 0.16, 0.26, D / 2 + 0.16, 0.25, 1.35);       // pesas
    p.c('negro', 0, D / 2 - 0.03, 0.90, D / 2 + 0.03, 1.90, 1.96);
    p.c('telaGris', 0.45, D / 2 - 0.18, L, D / 2 + 0.18, 0.42, 0.50);      // banca
    p.c('telaGris', 0.38, D / 2 - 0.18, 0.48, D / 2 + 0.18, 0.50, 1.05);
    p.c('negro', 0.55, D / 2 - 0.05, L - 0.1, D / 2 + 0.05, 0, 0.42);
  },
  biciFija(p, L, D) {
    p.c('negro', 0.04, 0.05, L - 0.04, 0.13, 0, 0.06); p.c('negro', 0.04, D - 0.13, L - 0.04, D - 0.05, 0, 0.06);
    p.c('negro', L / 2 - 0.03, 0.10, L / 2 + 0.03, D - 0.10, 0.06, 0.14);
    p.disco('inox', L / 2, 0.30, 0.34, 0.23, 0.05, 'u');
    p.c('negro', L / 2 - 0.02, 0.26, L / 2 + 0.02, 0.32, 0.14, 1.02);
    p.c('negro', L / 2 - 0.20, 0.22, L / 2 + 0.20, 0.27, 1.00, 1.05);
    p.c('negro', L / 2 - 0.02, 0.72, L / 2 + 0.02, 0.78, 0.14, 0.88);
    p.c('telaGris', L / 2 - 0.09, 0.66, L / 2 + 0.09, 0.90, 0.88, 0.94);
  },

  // ── Núcleo y estacionamiento ──────────────────────────────────────────────
  bicis(p, L, D) {
    const n = Math.floor(L / 0.4);
    for (let i = 0; i < n; i++) {
      const u = 0.2 + i * 0.4;
      p.c('inox', u - 0.19, 0, u - 0.17, D, 0, 1.05);
      p.disco('negro', u, 0.24, 0.33, 0.31, 0.035, 'u'); p.disco('negro', u, D - 0.10, 0.33, 0.31, 0.035, 'u');
      p.c(COLORES_PRODUCTO[i % 6], u - 0.015, 0.24, u + 0.015, D - 0.10, 0.50, 0.55);
      p.c('negro', u - 0.015, 0.50, u + 0.015, 0.54, 0.55, 0.82);
    }
  },
  tarja(p, L, D) { p.c('inox', 0, 0, L, D, 0.3, 0.85); p.c('negro', 0.05, 0.05, L - 0.05, D - 0.05, 0.85, 0.855); },
  extintor(p, L) { p.cil('fuego', L / 2, 0.09, 0.07, 0.85, 1.35, 12); p.c('negro', L / 2 - 0.02, 0.07, L / 2 + 0.02, 0.11, 1.35, 1.44); },
  auto(p, L, D, m) {
    const c = m.color || 'autoA';
    p.c(c, 0.02, 0.05, L - 0.02, D - 0.05, 0.30, 0.78);
    p.c(c, 0.10, D * 0.30, L - 0.10, D * 0.80, 0.78, 0.86);
    p.c('negro', 0.14, D * 0.27, L - 0.14, D * 0.83, 0.86, 1.30);
    p.c(c, 0.20, D * 0.36, L - 0.20, D * 0.74, 1.30, 1.36);
    for (const v of [0.82, D - 0.85]) for (const u of [0.10, L - 0.10]) p.disco('negro', u, v, 0.33, 0.33, 0.22, 'u');
    p.c('blanco', 0.15, 0.03, 0.50, 0.06, 0.55, 0.68); p.c('blanco', L - 0.50, 0.03, L - 0.15, 0.06, 0.55, 0.68);
    p.c('fuego', 0.15, D - 0.06, 0.50, D - 0.03, 0.58, 0.68); p.c('fuego', L - 0.50, D - 0.06, L - 0.15, D - 0.03, 0.58, 0.68);
  },
  bodega(p, L, D) {
    p.c('inox', 0, 0, L, D, 0, 2.20);
    p.c('negro', L / 2 - 0.004, D, L / 2 + 0.004, D + 0.006, 0, 2.20);
  },
  montacoches(p, L, D) {
    p.c('inox', 0, 0, L, D, 0.02, 0.10);
    for (const [u, v] of [[0, 0], [L - 0.12, 0], [0, D - 0.12], [L - 0.12, D - 0.12]]) p.c('linea', u, v, u + 0.12, v + 0.12, 0.10, 2.70);
  },
  columna(p, L, D, m, ctx) { p.capa('estructura').c('concreto', 0, 0, L, D, 0, ctx.H); },
};
