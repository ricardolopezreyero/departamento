// ─────────────────────────────────────────────────────────────────────────────
//  GIMNASIO · los aparatos de «la vuelta»: una estación por ejercicio, casi todo sin motor ni corriente
//  La rutina y la lista de equipo salen del proyecto El gimnasio perfecto (gym.capitaltorreon.com).
//  Misma forma de llamarse que las demás piezas: (p, L, D, m, ctx). u a lo largo del muro, v hacia el cuarto, z hacia arriba.
//  GYM_FINO se ve de cerca; GYM_LEJOS es la misma pieza con cajas y cilindros.
// ─────────────────────────────────────────────────────────────────────────────
const { cos, sin, PI, min, max, round, floor } = Math;
const PT = 'pintado', TZ = 'tapiz', TELAS = ['telaTerra', 'telaVerde', 'telaAzul', 'negro', 'telaGris'];
const alto = ctx => (ctx && ctx.techo) || 3.0;

// Lo que se repite: disco olímpico, rodillo acojinado, pata con hule, perno de color y barra con mango
const pesa = (p, u, v, z, r = 0.225, eje = 'u', g = 0.034) => {
  const a = eje === 'u' ? [u - g / 2, v] : [u, v - g / 2];
  p.rodillo('goma', ...a, z, [[0.026, 0], [r * 0.42, 0], [r * 0.46, 0.007], [r * 0.80, 0.007], [r * 0.86, 0], [r - 0.006, 0], [r, 0.006], [r, g - 0.006], [r - 0.006, g], [r * 0.86, g], [r * 0.80, g - 0.007], [r * 0.46, g - 0.007], [r * 0.42, g], [0.026, g]], eje, 48);
  p.rodillo('cromo', ...(eje === 'u' ? [u - g / 2 - 0.001, v] : [u, v - g / 2 - 0.001]), z, [[0.026, 0], [0.038, 0], [0.038, g + 0.002], [0.026, g + 0.002]], eje, 26);
};
const rolo = (p, u, v, z, r = 0.055, w = 0.19) => p.rodillo(TZ, u - w / 2, v, z, [[0.012, 0], [r * 0.8, 0], [r, 0.012], [r * 1.02, w / 2], [r, w - 0.012], [r * 0.8, w], [0.012, w]], 'u', 28);
const pie = (p, u, v, w) => { p.viga(PT, [u - w / 2, v, 0.035], [u + w / 2, v, 0.035], 0.065, 0.05); for (const s of [-1, 1]) p.c('goma', u + s * w / 2 - 0.035, v - 0.040, u + s * w / 2 + 0.035, v + 0.040, 0, 0.012); };
const perno = (p, u, v, z, s = 1) => p.rodillo('acento', s > 0 ? u : u - 0.045, v, z, s > 0 ? [[0.006, 0], [0.006, 0.02], [0.016, 0.024], [0.016, 0.044], [1e-4, 0.045]] : [[1e-4, 0], [0.016, 0.001], [0.016, 0.021], [0.006, 0.025], [0.006, 0.045]], 'u', 14);
const eje = (p, u0, u1, v, z, r, mat = 'cromo') => p.rodillo(mat, min(u0, u1), v, z, [[1e-4, 0], [r, 0], [r, Math.abs(u1 - u0)], [1e-4, Math.abs(u1 - u0)]], 'u', 18);
const cojinete = (p, u, v, z, w, d, h, inc = 0) => p.acojinada(TZ, u, v, z, [w, d, h], [0, inc], { radio: 0.42, panza: 0.07 });

// Los números de las estaciones, de un solo trazo redondo
const TRAZO = {
  0: [[[0.5, 1], [0.08, 0.72], [0.08, 0.28], [0.5, 0], [0.92, 0.28], [0.92, 0.72], [0.5, 1]]], 1: [[[0.25, 0.80], [0.58, 1], [0.58, 0.5], [0.58, 0]]], 2: [[[0.10, 0.78], [0.48, 1], [0.88, 0.74], [0.55, 0.36], [0.08, 0.0]], [[0.08, 0], [0.5, 0], [0.92, 0]]],
  3: [[[0.10, 0.86], [0.52, 1], [0.86, 0.76], [0.44, 0.53]], [[0.44, 0.53], [0.92, 0.28], [0.50, 0], [0.06, 0.15]]], 4: [[[0.66, 0], [0.66, 0.5], [0.66, 1]], [[0.66, 1], [0.36, 0.64], [0.06, 0.28]], [[0.06, 0.28], [0.5, 0.28], [0.96, 0.28]]],
  5: [[[0.86, 1], [0.5, 1], [0.18, 1]], [[0.18, 1], [0.15, 0.8], [0.12, 0.56]], [[0.12, 0.56], [0.52, 0.66], [0.90, 0.33], [0.48, 0], [0.06, 0.13]]], 6: [[[0.76, 0.95], [0.30, 0.76], [0.10, 0.32], [0.48, 0], [0.88, 0.30], [0.50, 0.60], [0.12, 0.38]]],
  7: [[[0.08, 1], [0.5, 1], [0.92, 1]], [[0.92, 1], [0.60, 0.5], [0.34, 0]]], 8: [[[0.5, 0.54], [0.16, 0.77], [0.5, 1], [0.84, 0.77], [0.5, 0.54], [0.08, 0.26], [0.5, 0], [0.92, 0.26], [0.5, 0.54]]], 9: [[[0.24, 0.05], [0.70, 0.24], [0.90, 0.68], [0.52, 1], [0.12, 0.70], [0.50, 0.40], [0.88, 0.62]]],
};
function cifra(p, mat, n, u, v, z, h, r = h * 0.075) {                             // centrada en (u, z), pegada al plano v; se lee desde el cuarto
  const s = String(n), w = h * 0.56, paso = w + h * 0.24, t = s.length * paso - h * 0.24;
  [...s].forEach((c, i) => { for (const l of TRAZO[c]) p.curva(mat, l.map(([x, y]) => [u - t / 2 + i * paso + x * w, v, z - h / 2 + y * h]), r, 6, 0.5, max(8, l.length * 7)); });
}

export const GYM_FINO = {
  // La placa de cada estación: disco naranja con su número
  estacion(p, L, D, m) {
    const u = L / 2, z = m.alt || 2.20, r = 0.115; p.rodillo('acento', u, 0, z, [[1e-4, 0], [r, 0], [r, 0.012], [r - 0.004, 0.016], [1e-4, 0.016]], 'v', 48); cifra(p, 'blanco', m.n, u, 0.017, z, 0.105);
  },
  // El tablero de la vuelta, frente al elevador: las 18 estaciones en su orden, sobre un aro de luz
  tableroVuelta(p, L, D, m) {
    const c = L / 2, z = m.alt || 1.52, R = min(L * 0.40, 0.56), n = m.n || 18; p.capa('luces').toro('ledMueble', c, 0.012, z, R, 0.010, 'v'); p.toro('oro', c, 0.030, z, R, 0.011, 'v');
    for (let i = 0; i < n; i++) { const a = PI / 2 - i * 2 * PI / n, u = c + cos(a) * R, y = z + sin(a) * R; p.rodillo(i ? 'blanco' : 'acento', u, 0.028, y, [[1e-4, 0], [0.066, 0], [0.066, 0.012], [0.063, 0.015], [1e-4, 0.015]], 'v', 40); cifra(p, i ? 'negro' : 'blanco', i + 1, u, 0.0435, y, 0.052, 0.0042); p.rodillo('oro', u, 0, y, [[0.010, 0], [0.010, 0.028]], 'v', 10); }
    const k = R * 0.42, hx = (u0, d, r) => p.loft('acento', [[u0, 0.022, z, 0.016, r * 0.9], [u0 + d * 0.12, 0.024, z, 0.018, r], [u0 + d * 0.88, 0.024, z, 0.018, r], [u0 + d, 0.022, z, 0.016, r * 0.9]], { eje: 'u', seg: 24, e: 6 });
    for (const s of [-1, 1]) { hx(c + s * k - 0.030, 0.060, 0.120); hx(c + s * (k + 0.068) - 0.022, 0.044, 0.078); } p.rodillo('oro', c - k, 0.024, z, [[1e-4, 0], [0.017, 0], [0.017, 2 * k], [1e-4, 2 * k]], 'u', 20);
  },
  // Pista de pasto sintético: rayas cada metro y los números del recorrido
  pistaTrineo(p, L, D) {
    const u = D > L, l = u ? D : L, w = u ? L : D, c = (mat, a, b, x, y, z0, z1) => u ? p.c(mat, b, a, y, x, z0, z1, [0, 0, 0]) : p.c(mat, a, b, x, y, z0, z1, [0, 0, 0]);
    c('pistaVerde', 0, 0, l, w, 0.012, 0.024); for (const s of [0.05, w - 0.09]) c('pintura', 0.05, s, l - 0.05, s + 0.04, 0.0235, 0.0252);
    for (let i = 1; i < l; i++) { const q = i % 5 ? 0.13 : w - 0.18; c('pintura', i, 0.09, i + 0.035, 0.09 + q, 0.0235, 0.0252); if (i % 5) c('pintura', i, w - 0.09 - q, i + 0.035, w - 0.09, 0.0235, 0.0252); }
    for (const a of [0, l - 0.02]) c('inox', a, 0, a + 0.02, w, 0.012, 0.026);
  },
  trineo(p, L, D) {                                                                 // patines curvos, cinco postes y dos discos ya puestos
    const c = L / 2; for (const s of [-1, 1]) {
      const x = c + s * (L / 2 - 0.05); p.viga(PT, [x, 0.10, 0.045], [x, D - 0.10, 0.045], 0.075, 0.045); p.curva(PT, [[x, D - 0.12, 0.045], [x, D - 0.04, 0.060], [x, D, 0.115]], 0.022, 10); p.curva(PT, [[x, 0.12, 0.045], [x, 0.04, 0.060], [x, 0, 0.115]], 0.022, 10); p.c('negro', x - 0.036, 0.10, x + 0.036, D - 0.10, 0.024, 0.030);
      for (const v of [0.16, D - 0.16]) { p.cil('cromo', x, v, 0.0235, 0.06, 0.96, 26); p.cil('goma', x, v, 0.0265, 0.80, 0.965, 26); p.cil(PT, x, v, 0.036, 0.05, 0.14, 24); }
    }
    for (const v of [0.26, D / 2, D - 0.26]) p.viga(PT, [c - L / 2 + 0.05, v, 0.075], [c + L / 2 - 0.05, v, 0.075], 0.05, 0.04);
    p.cil('cromo', c, D / 2, 0.0245, 0.09, 0.52, 26); for (let i = 0; i < 2; i++) { const z = 0.100 + i * 0.043; p.torno('goma', c, D / 2, [[0.027, z], [0.095, z], [0.105, z + 0.007], [0.18, z + 0.007], [0.193, z], [0.219, z], [0.225, z + 0.006], [0.225, z + 0.034], [0.219, z + 0.040], [0.193, z + 0.040], [0.18, z + 0.033], [0.105, z + 0.033], [0.095, z + 0.040], [0.027, z + 0.040]], 54); }
    p.torno('acento', c, D / 2, [[0.027, 0.188], [0.045, 0.188], [0.045, 0.206], [0.027, 0.206]], 30);
    const q = []; for (let i = 0; i <= 40; i++) { const a = i * 0.62, r = 0.20 - i * 0.0018; q.push([c + 0.02 + cos(a) * r, D + 0.36 + sin(a) * r * 0.82, 0.045 + (i / 40) * 0.075 + sin(i * 1.7) * 0.004]); } p.curva('negro', [[c, D - 0.02, 0.085], [c + 0.05, D + 0.06, 0.050], ...q], 0.0175, 9, 0.5, 260);          // la cuerda, enrollada
  },
  bancoPlano(p, L, D) {                                                             // banco plano: dos patas en A y su cojín
    const c = L / 2; cojinete(p, c, D / 2, 0.435, L, D, 0.075); p.viga(PT, [c, 0.14, 0.375], [c, D - 0.14, 0.375], 0.06, 0.05);
    for (const v of [0.18, D - 0.18]) { const s = v < D / 2 ? -1 : 1; p.viga(PT, [c, v - s * 0.12, 0.36], [c, v + s * 0.03, 0.05], 0.05, 0.075); p.girada(PT, c, v - s * 0.06, 0.315, [0.006, 0.17, 0.10], [0, 0]); pie(p, c, v + s * 0.03, L + 0.14); }
  },
  espaldera(p, L, D, m, ctx) {                                                      // espaldera sueca de madera: catorce barrotes
    const h = min(2.48, alto(ctx) - 0.10); for (const u of [0.022, L - 0.022]) { p.c('roble', u - 0.022, 0, u + 0.022, D, 0.02, h); for (const z of [0.35, h - 0.25]) p.cil('inox', u, D, 0.006, z, z + 0.004); }
    for (let i = 0; i < 14; i++) { const z = 0.16 + i * (h - 0.40) / 13; p.rodillo('roble', 0.02, D - 0.040, z, [[1e-4, 0], [0.0185, 0], [0.0205, L / 2 - 0.02], [0.0185, L - 0.04], [1e-4, L - 0.04]], 'u', 18); } p.rodillo('roble', 0.02, D + 0.045, h - 0.06, [[1e-4, 0], [0.0205, 0], [0.0205, L - 0.04], [1e-4, L - 0.04]], 'u', 18);
    for (const u of [0.022, L - 0.022]) p.c('roble', u - 0.022, D, u + 0.022, D + 0.075, h - 0.11, h - 0.01);
  },
  dominadas(p, L, D, m) {                                                           // barra de dominadas a muro, con sus tornapuntas y las anillas de madera
    const z = m.z0 || 2.30, V = D - 0.06; for (const u of [0.10, L - 0.10]) { p.viga(PT, [u, 0.03, z - 0.95], [u, 0.03, z + 0.12], 0.075, 0.05); p.viga(PT, [u, 0.04, z], [u, V, z], 0.055, 0.075); p.viga(PT, [u, 0.05, z - 0.80], [u, V * 0.72, z - 0.03], 0.045, 0.055); for (const q of [z - 0.90, z - 0.55, z + 0.07]) p.rodillo('cromo', u, 0.055, q, [[0.011, 0], [0.011, 0.008], [1e-4, 0.009]], 'v', 8); p.girada(PT, u, V, z, [0.012, 0.09, 0.11], [0, 0]); }
    eje(p, 0.06, L - 0.06, V, z, 0.0165); for (const s of [0.24, 0.62]) for (const k of [0, 1]) { const u = k ? L * (1 - s * 0.62) : L * s * 0.62; if (s < 0.3) eje(p, u - 0.07, u + 0.07, V, z, 0.021, 'goma'); }
    for (const k of [-1, 1]) { const u = L / 2 + k * 0.20, za = 1.52; p.c('negro', u - 0.014, V - 0.0185, u + 0.014, V - 0.0170, za + 0.10, z); p.c('negro', u - 0.014, V + 0.0170, u + 0.014, V + 0.0185, za + 0.10, z); p.c('inox', u - 0.022, V - 0.022, u + 0.022, V + 0.022, za + 0.40, za + 0.45); p.toro('roble', u, V, za, 0.103, 0.0155, 'v'); }
  },
  cajonSalto(p, L, D, m) {                                                          // cajón de madera con los cantos a la vista y su asa
    const h = m.h || 0.50, e = 0.018; p.c('negro', e, e, L - e, D - e, 0.004, h - 0.002); for (const [u, v] of [[0, 0], [L - e, 0], [0, D - e], [L - e, D - e]]) p.c('roble', u, v, u + e, v + e, 0, h);
    for (const z of [0, h - e]) { p.c('roble', e, 0, L - e, e, z, z + e); p.c('roble', e, D - e, L - e, D, z, z + e); p.c('roble', 0, e, e, D - e, z, z + e); p.c('roble', L - e, e, L, D - e, z, z + e); }
    for (const v of [e - 0.0015, D - e + 0.0002]) p.c('tierra', L / 2 - 0.06, v, L / 2 + 0.06, v + 0.0014, h * 0.70, h * 0.70 + 0.036); p.c('goma', e + 0.01, e + 0.01, L - e - 0.01, D - e - 0.01, h - 0.003, h + 0.002);
  },
  repisaPesas(p, L, D, m) {                                                         // repisa de nogal: balones, pesas rusas y toallas
    for (const u of [0, L - 0.03]) p.c('nogal', u, 0, u + 0.03, D, 0, 1.36); for (const z of [0.10, 0.52, 0.94, 1.33]) { p.c('nogal', 0.03, 0.01, L - 0.03, D, z, z + 0.028); if (z > 0.2) p.capa('luces').c('ledMueble', 0.06, 0.035, L - 0.06, 0.045, z - 0.008, z - 0.001); }
    for (const [z, r, n] of [[0.548, 0.135, 3], [0.968, 0.115, 4]]) for (let i = 0; i < n; i++) { const u = 0.03 + (i + 0.5) * (L - 0.06) / n, v = D * 0.52; p.esf(['negro', 'telaTerra', 'telaVerde', 'telaAzul'][(i + (n > 3 ? 1 : 0)) % 4], u, v, z + r, min(r, (L - 0.06) / n / 2 - 0.004), [1, 1, 1], 4); }
    const n = 5; for (let i = 0; i < n; i++) { const u = 0.03 + (i + 0.5) * (L - 0.06) / n, v = D * 0.50, r = 0.066 + i * 0.006, z = 0.128 + r; p.torno('goma', u, v, [[1e-4, z - r], [r * 0.62, z - r], [r * 0.93, z - r * 0.55], [r, z], [r * 0.86, z + r * 0.55], [r * 0.45, z + r * 0.86], [1e-4, z + r * 0.90]], 30); p.curva('goma', [[u - r * 0.50, v, z + r * 0.62], [u - r * 0.66, v, z + r * 1.25], [u - r * 0.40, v, z + r * 1.72], [u + r * 0.40, v, z + r * 1.72], [u + r * 0.66, v, z + r * 1.25], [u + r * 0.50, v, z + r * 0.62]], 0.0145, 12, 0.5, 34); p.torno(TELAS[i % 3], u, v, [[r * 0.90, z + r * 0.50], [r * 0.885, z + r * 0.56], [r * 0.80, z + r * 0.62]], 30); }
    for (let i = 0; i < 6; i++) p.cojin(i % 2 ? 'blanco' : 'tela', L * 0.10, 0.05, L * 0.10 + 0.30, D - 0.03, 1.358 + i * 0.030, 1.390 + i * 0.030, { radio: 0.45, panza: 0.02 });
  },
  hiper(p, L, D) {                                                                  // banco de espalda a 45°: la persona recarga la cadera y engancha los tobillos
    const c = L / 2; pie(p, c, 0.10, 0.62); pie(p, c, D - 0.10, 0.62); p.viga(PT, [c, 0.10, 0.045], [c, D - 0.10, 0.045], 0.065, 0.055); p.viga(PT, [c, 0.26, 0.20], [c, D - 0.34, 0.80], 0.06, 0.075); p.viga(PT, [c, D - 0.16, 0.05], [c, D - 0.46, 0.68], 0.055, 0.065); p.viga(PT, [c, 0.14, 0.05], [c, 0.30, 0.26], 0.055, 0.06);
    for (const s of [-1, 1]) { p.acojinada(TZ, c + s * 0.125, D - 0.33, 0.885, [0.205, 0.30, 0.085], [0, -0.76], { radio: 0.42 }); p.curva(PT, [[c + s * 0.05, D - 0.40, 0.76], [c + s * 0.28, D - 0.34, 0.80], [c + s * 0.34, D - 0.12, 0.90]], 0.016, 12); p.rodilloA('goma', [c + s * 0.340, D - 0.12, 0.90], [c + s * 0.352, D - 0.03, 0.945], 0.021, 16); rolo(p, c + s * 0.13, 0.30, 0.42, 0.055, 0.17); rolo(p, c + s * 0.13, 0.46, 0.28, 0.050, 0.17); }
    eje(p, c - 0.22, c + 0.22, 0.30, 0.42, 0.012); eje(p, c - 0.22, c + 0.22, 0.46, 0.28, 0.012); p.girada('negro', c, 0.22, 0.17, [0.44, 0.28, 0.014], [0, -0.80]); perno(p, c + 0.034, 0.62, 0.52); pesa(p, c - 0.31, 0.10 + 0.02, 0.235, 0.17);
  },
  nordico(p, L, D) {                                                                // banco nórdico: cojín largo y rodillos para los talones
    const c = L / 2; cojinete(p, c, D * 0.56, 0.300, L * 0.66, D * 0.86, 0.085); p.c(PT, c - L * 0.24, 0.12, c + L * 0.24, D - 0.05, 0.205, 0.250); for (const v of [0.20, D - 0.16]) { p.viga(PT, [c, v, 0.05], [c, v, 0.22], 0.30, 0.05); pie(p, c, v, L * 0.92); }
    p.girada('negro', c, 0.06, 0.42, [L * 0.80, 0.016, 0.46], [0, 0]); p.viga(PT, [c, 0.10, 0.24], [c, 0.10, 0.60], 0.06, 0.06); eje(p, c - 0.25, c + 0.25, 0.17, 0.545, 0.012); for (const s of [-1, 1]) { rolo(p, c + s * 0.14, 0.17, 0.545, 0.062, 0.20); p.rodillo('goma', c + s * 0.27 - 0.02, 0.03, 0.055, [[1e-4, 0], [0.055, 0], [0.055, 0.04], [1e-4, 0.04]], 'u', 28); } perno(p, c + 0.034, 0.12, 0.40);
  },
  pantorrilla(p, L, D) {                                                            // pantorrilla sentado: el disco ya está puesto
    const c = L / 2; pie(p, c, 0.08, 0.60); pie(p, c, D - 0.10, 0.60); p.viga(PT, [c, 0.08, 0.055], [c, D - 0.10, 0.055], 0.065, 0.055); cojinete(p, c, D - 0.24, 0.485, 0.36, 0.36, 0.075); p.viga(PT, [c, D - 0.24, 0.06], [c, D - 0.24, 0.44], 0.06, 0.06);
    p.viga(PT, [c, 0.16, 0.62], [c, D - 0.34, 0.40], 0.055, 0.075); p.viga(PT, [c, D - 0.42, 0.06], [c, D - 0.42, 0.42], 0.05, 0.06); p.viga(PT, [c, 0.52, 0.52], [c, 0.52, 0.72], 0.05, 0.05); for (const s of [-1, 1]) p.acojinada(TZ, c + s * 0.12, 0.52, 0.745, [0.20, 0.15, 0.085], [0, 0], { radio: 0.42 });
    eje(p, c - 0.33, c + 0.33, 0.18, 0.61, 0.024); for (const s of [-1, 1]) { pesa(p, c + s * 0.10, 0.18, 0.61); pesa(p, c + s * 0.137, 0.18, 0.61, 0.17, 'u', 0.028); } p.girada('negro', c, 0.42, 0.19, [0.44, 0.16, 0.018], [0, 0.22]); for (let i = 0; i < 4; i++) p.girada('goma', c, 0.37 + i * 0.032, 0.206 - i * 0.007, [0.42, 0.012, 0.006], [0, 0.22]);
    p.rodilloA('goma', [c, 0.66, 0.70], [c, 0.70, 0.92], 0.017, 16); perno(p, c + 0.032, 0.52, 0.60);
  },
  tibial(p, L, D) {                                                                 // tibial sentado: empeine bajo el rodillo
    const c = L / 2; cojinete(p, c, D - 0.24, 0.440, 0.42, 0.40, 0.080); p.c('negro', c - 0.19, D - 0.42, c + 0.19, D - 0.06, 0.02, 0.395); p.viga(PT, [c, 0.16, 0.045], [c, D - 0.30, 0.045], 0.075, 0.055); pie(p, c, 0.12, 0.58);
    for (const s of [-1, 1]) p.viga(PT, [c + s * 0.21, 0.24, 0.04], [c + s * 0.21, 0.24, 0.27], 0.045, 0.055); eje(p, c - 0.33, c + 0.33, 0.24, 0.25, 0.022); rolo(p, c, 0.24, 0.25, 0.072, 0.36); for (const s of [-1, 1]) pesa(p, c + s * 0.275, 0.24, 0.25, 0.18); p.girada('negro', c, 0.36, 0.075, [0.36, 0.20, 0.016], [0, -0.30]);
  },
  cunaSentadilla(p, L, D) {                                                         // tabla inclinada apilable y su escalón
    const c = L / 2, w = L * 0.92; for (let i = 0; i < 2; i++) p.c('negro', c - w / 2, 0.02, c + w / 2, D * 0.62, 0.012 + i * 0.058, 0.066 + i * 0.058); p.loft('goma', [[c - w / 2, D * 0.31, 0.205, D * 0.30, 0.001], [c + w / 2, D * 0.31, 0.205, D * 0.30, 0.001]], { eje: 'u', seg: 4, plano: true });
    p.girada('goma', c, D * 0.31, 0.205, [w, D * 0.62, 0.020], [0, 0.42]); for (let i = 0; i < 9; i++) { const k = (i - 4) * D * 0.066; p.girada('negro', c, D * 0.31 + k * cos(0.42) + 0.004, 0.217 - k * sin(0.42), [w * 0.96, 0.010, 0.004], [0, 0.42]); }
  },
  parDeMancuernas(p, L, D, m, ctx, B) { for (const s of [0, 1]) hexagonal(p, L * (0.27 + s * 0.46), D / 2, 0.012 + 0.058, 0.058, 0.27); },
  // Riel de madera con las ligas, la cuerda, los maneles y las correas: todo se ve y todo regresa a su gancho
  rielLigas(p, L, D) {
    p.c('roble', 0, 0, L, 0.022, 1.70, 1.80); p.c('roble', 0, 0, L, 0.022, 1.18, 1.26); const n = floor(L / 0.125);
    for (let i = 0; i < n; i++) {
      const u = 0.075 + i * (L - 0.15) / (n - 1), k = i % 7; p.rodillo('oro', u, 0.02, 1.75, [[0.008, 0], [0.008, 0.075], [0.014, 0.078], [0.014, 0.090], [1e-4, 0.092]], 'v', 14);
      if (k < 5) { const w = 0.010 + k * 0.0045, z = 0.86 + (k % 2) * 0.05, mat = TELAS[k]; for (const s of [-1, 1]) p.curva(mat, [[u + s * 0.010, 0.06, 1.752], [u + s * (0.020 + w), 0.055, 1.45], [u + s * (0.022 + w), 0.05, 1.10], [u + s * 0.018, 0.05, z + 0.03], [u, 0.05, z]], 0.0028 + k * 0.0011, 8, 0.5, 26); }
      else if (k === 5) { p.curva('negro', [[u, 0.06, 1.74], [u - 0.03, 0.055, 1.50], [u - 0.045, 0.05, 1.26]], 0.012, 10); p.curva('negro', [[u, 0.06, 1.74], [u + 0.03, 0.055, 1.50], [u + 0.045, 0.05, 1.26]], 0.012, 10); for (const s of [-1, 1]) p.esf('goma', u + s * 0.045, 0.05, 1.24, 0.024, [1, 1, 1.2], 3); }
      else { p.curva('negro', [[u - 0.045, 0.06, 1.50], [u - 0.02, 0.06, 1.62], [u, 0.06, 1.735], [u + 0.02, 0.06, 1.62], [u + 0.045, 0.06, 1.50]], 0.005, 8); eje(p, u - 0.05, u + 0.05, 0.06, 1.50, 0.015, 'goma'); }
    }
  },
  rodillos(p, L, D) {                                                               // canasta con rodillos de masaje, y colchonetas enrolladas
    const r = min(L, D) * 0.44, c = L / 2, v = D / 2; p.torno('nogal', c, v, [[1e-4, 0.01], [r * 0.90, 0.01], [r, 0.42], [r * 0.95, 0.42], [r * 0.86, 0.03], [1e-4, 0.03]], 40); for (const z of [0.10, 0.36]) p.torno('oro', c, v, [[r * 0.93 + z * 0.02, z], [r * 0.99 + z * 0.02, z], [r * 0.99 + z * 0.02, z + 0.012], [r * 0.93 + z * 0.02, z + 0.012]], 40);
    for (let i = 0; i < 4; i++) { const a = 0.5 + i * PI / 2, h = [0.78, 0.66, 0.84, 0.60][i], x = c + cos(a) * r * 0.42, y = v + sin(a) * r * 0.42; p.torno(['negro', 'telaTerra', 'telaVerde', 'telaAzul'][i], x, y, [[0.024, 0.04], [0.062, 0.04], [0.065, 0.05], [0.065, h - 0.01], [0.062, h], [0.024, h], [0.022, h - 0.10]], 30); if (i % 2 === 0) for (let j = 0; j < 7; j++) p.torno('negro', x, y, [[0.065, h - 0.06 - j * 0.045], [0.068, h - 0.066 - j * 0.045], [0.068, h - 0.080 - j * 0.045], [0.065, h - 0.086 - j * 0.045]], 30); }
  },
  biciAire(p, L, D) {                                                               // bici de aire: la rueda es un ventilador y los brazos empujan; no lleva motor ni corriente
    const c = L / 2, vr = 0.40, zr = 0.40, R = 0.335; for (const v of [0.12, D - 0.10]) { p.viga(PT, [c - 0.26, v, 0.05], [c + 0.26, v, 0.05], 0.055, 0.05); for (const s of [-1, 1]) p.rodillo('goma', c + s * 0.26 - 0.025, v, 0.042, [[1e-4, 0], [0.040, 0], [0.040, 0.05], [1e-4, 0.05]], 'u', 20); }
    p.viga(PT, [c, 0.12, 0.065], [c, D - 0.10, 0.065], 0.06, 0.05); for (const s of [-1, 1]) { p.toro(PT, c + s * 0.075, vr, zr, R, 0.0095, 'u'); p.toro(PT, c + s * 0.082, vr, zr, R * 0.62, 0.0035, 'u'); for (const k of [0.24, 0.43, 0.81]) p.toro(PT, c + s * 0.080, vr, zr, R * k, 0.0030, 'u'); for (let i = 0; i < 24; i++) { const a = i * PI / 12, b = a + 0.45; p.rodilloA(PT, [c + s * 0.088, vr + cos(a) * 0.05, zr + sin(a) * 0.05], [c + s * 0.076, vr + cos(b) * R, zr + sin(b) * R], 0.0026, 6); } p.rodillo('negro', c + (s > 0 ? 0.080 : -0.105), vr, zr, [[1e-4, 0], [0.060, 0], [0.060, 0.025], [1e-4, 0.025]], 'u', 30); }
    for (let i = 0; i < 10; i++) { const a = i * PI / 5 + 0.1; p.girada('inox', c, vr + cos(a) * R * 0.60, zr + sin(a) * R * 0.60, [0.105, R * 0.62, 0.003], [0, -a]); }
    for (const s of [-1, 1]) p.rodilloA('acento', [c + s * 0.0, vr + cos(0.9 + s) * R, zr + sin(0.9 + s) * R], [c + s * 0.0, vr + cos(0.9 + s) * R, zr + sin(0.9 + s) * R + 0.001], 0.004, 6);
    p.viga(PT, [c, vr + 0.36, 0.07], [c, vr + 0.42, 0.78], 0.055, 0.075); p.viga(PT, [c, 0.16, 0.08], [c, 0.20, 1.02], 0.05, 0.065); p.viga(PT, [c, 0.20, 0.84], [c, vr + 0.42, 0.62], 0.04, 0.05); p.loft('negro', [[c + 0.10, 0.62, 0.32, 0.23, 0.13], [c + 0.13, 0.62, 0.32, 0.22, 0.12]], { eje: 'u', seg: 40 });
    p.viga('cromo', [c, vr + 0.42, 0.72], [c, vr + 0.45, 0.93], 0.030, 0.034); perno(p, c + 0.028, vr + 0.42, 0.74); p.loft('goma', [[vr + 0.30, c, 0.968, 0.022, 0.014], [vr + 0.36, c, 0.968, 0.045, 0.026], [vr + 0.46, c, 0.970, 0.105, 0.036], [vr + 0.56, c, 0.975, 0.115, 0.036], [vr + 0.60, c, 0.975, 0.085, 0.024]], { eje: 'v', seg: 28, e: 2.4 });
    for (const s of [-1, 1]) {
      const d = s * 0.10; p.viga(PT, [c + s * 0.155, vr + 0.10, 0.34], [c + s * 0.175, vr - 0.10 + d, 1.10], 0.024, 0.045); p.curva(PT, [[c + s * 0.175, vr - 0.10 + d, 1.08], [c + s * 0.185, vr - 0.08 + d, 1.24], [c + s * 0.215, vr + 0.02 + d, 1.36]], 0.0155, 12); p.rodilloA('goma', [c + s * 0.215, vr + 0.02 + d, 1.36], [c + s * 0.220, vr + 0.13 + d, 1.375], 0.0205, 16);
      const a = s > 0 ? 0.5 : 0.5 + PI, V = 0.64 + cos(a) * 0.16, Z = 0.30 + sin(a) * 0.16; p.viga('inox', [c + s * 0.145, 0.64, 0.30], [c + s * 0.145, V, Z], 0.014, 0.026); p.c('negro', min(c + s * 0.15, c + s * 0.25), V - 0.048, max(c + s * 0.15, c + s * 0.25), V + 0.048, Z - 0.012, Z + 0.012); p.rodillo('negro', s > 0 ? c + 0.12 : c - 0.20, vr - 0.02, 0.20, [[1e-4, 0], [0.018, 0], [0.018, 0.08], [1e-4, 0.08]], 'u', 16);
    }
    p.girada('negro', c, 0.21, 1.13, [0.20, 0.022, 0.15], [0, -0.35], 0.007); p.girada('pantalla', c, 0.2235, 1.134, [0.17, 0.003, 0.115], [0, -0.35]); p.capa('luces').girada('luzNeutra', c, 0.2215, 1.145, [0.09, 0.0012, 0.026], [0, -0.35]);
  },
  // Muro de duela vertical: calienta el cuarto, esconde el anclaje de los aparatos y baja el ruido
  muroDuela(p, L, D, m, ctx) {
    const h = alto(ctx) - 0.005, paso = 0.062, n = floor(L / paso), g = (L - n * paso) / 2; p.c('negro', 0, 0, L, 0.010, 0, h); for (let i = 0; i < n; i++) p.c(m.mat || 'nogal', g + i * paso + 0.010, 0.010, g + (i + 1) * paso - 0.010, D, 0.02, h - 0.02);
    p.capa('luces').c('ledMueble', 0.02, 0.010, L - 0.02, 0.020, h - 0.016, h - 0.004);
  },
  // Plafón de listones sobre la pista, con una línea de luz a cada lado que guía hacia la ventana
  plafonGuia(p, L, D, m, ctx) {
    const t = alto(ctx), u = D > L, l = u ? D : L, w = u ? L : D, c = (q, mat, a, b, x, y, z0, z1) => u ? q.c(mat, b, a, y, x, z0, z1) : q.c(mat, a, b, x, y, z0, z1), n = floor((w - 0.20) / 0.085);
    c(p, 'negro', 0, 0, l, w, t - 0.012, t - 0.002); for (let i = 0; i < n; i++) { const b = 0.10 + (w - 0.20 - n * 0.085) / 2 + i * 0.085; c(p, 'roble', 0, b + 0.018, l, b + 0.067, t - 0.075, t - 0.012); }
    const q = p.capa('luces'); for (const b of [0.025, w - 0.065]) { c(p, 'negro', 0, b - 0.012, l, b, t - 0.075, t - 0.010); c(p, 'negro', 0, b + 0.040, l, b + 0.052, t - 0.075, t - 0.010); c(q, 'luz', 0, b, l, b + 0.040, t - 0.062, t - 0.052); }
  },
  bebedero(p, L, D) {                                                               // agua para la botella, toallas limpias y el cesto de las usadas
    const w = 0.46; p.c('inox', 0, 0, w, 0.36, 0.02, 0.94); p.c('negro', 0.02, 0.02, w - 0.02, 0.34, 0, 0.02); p.c('inox', 0, 0, w, 0.10, 0.94, 1.46); p.c('negro', 0.08, 0.10, w - 0.08, 0.104, 1.00, 1.38); p.c('inox', 0.10, 0.10, w - 0.10, 0.26, 1.385, 1.44); p.cil('negro', w / 2, 0.19, 0.014, 1.355, 1.386, 16); p.capa('luces').c('ledMueble', 0.12, 0.120, w - 0.12, 0.128, 1.376, 1.383); p.c('negro', 0.09, 0.10, w - 0.09, 0.30, 0.941, 0.948); p.c('pantalla', w - 0.14, 0.10, w - 0.08, 0.1035, 1.405, 1.43);
    const a = w + 0.06; if (L < a + 0.3) return; for (const u of [a, L - 0.028]) p.c('nogal', u, 0, u + 0.028, D, 0, 1.46); for (const z of [0.52, 0.98, 1.432]) p.c('nogal', a + 0.028, 0.01, L - 0.028, D, z, z + 0.028);
    for (const z of [0.548, 1.008]) for (let i = 0; i < 5; i++) { p.cojin('blanco', a + 0.05, 0.03, L - 0.05, D - 0.02, z + i * 0.060, z + 0.062 + i * 0.060, { radio: 0.45, panza: 0.03 }); } p.c('telaGris', a + 0.04, 0.02, L - 0.04, D - 0.02, 0.02, 0.44); p.c('roble', a + 0.032, 0.015, L - 0.032, D - 0.012, 0.44, 0.462);
  },
};
function hexagonal(p, u, v, z, r, w) {
  const e = w * 0.27, hex = (a, d) => [[a, r * 0.86], [a + d * 0.16, r], [a + d * 0.84, r], [a + d, r * 0.86]].map(([b, q]) => [b, u, z, q, q]); p.loft('goma', hex(v - w / 2, e), { eje: 'v', seg: 6, plano: true }); p.loft('goma', hex(v + w / 2 - e, e), { eje: 'v', seg: 6, plano: true });
  p.rodillo('cromo', u, v - w / 2 + e, z, [[0.013, 0], [0.0155, w * 0.12], [0.0165, w * 0.23], [0.0155, w * 0.34], [0.013, w * 0.46]], 'v', 14);
}

// ── De lejos: la misma silueta con pocas piezas ──────────────────────────────
const sencillo = (p, L, D, h, mat = PT) => { p.c(mat, L * 0.42, 0.06, L * 0.58, D - 0.06, 0.02, 0.10); p.c(mat, L * 0.44, 0.10, L * 0.56, 0.18, 0.05, h); };
export const GYM_LEJOS = {
  estacion(p, L, D, m) { p.disco('acento', L / 2, 0.008, m.alt || 2.20, 0.115, 0.016, 'v', 20); },
  tableroVuelta(p, L, D, m) { const c = L / 2, z = m.alt || 1.52, R = min(L * 0.40, 0.56); for (let i = 0; i < 18; i++) p.disco(i ? 'blanco' : 'acento', c + cos(PI / 2 - i * PI / 9) * R, 0.03, z + sin(PI / 2 - i * PI / 9) * R, 0.066, 0.03, 'v', 14); p.c('acento', c - R * 0.55, 0, c + R * 0.55, 0.04, z - 0.03, z + 0.03); },
  pistaTrineo(p, L, D) { p.c('pistaVerde', 0, 0, L, D, 0.012, 0.024); if (D > L) for (const u of [0.05, L - 0.09]) p.c('pintura', u, 0.05, u + 0.04, D - 0.05, 0.0235, 0.0255); else for (const v of [0.05, D - 0.09]) p.c('pintura', 0.05, v, L - 0.05, v + 0.04, 0.0235, 0.0255); },
  trineo(p, L, D) { for (const u of [0.02, L - 0.08]) { p.c(PT, u, 0, u + 0.06, D, 0.02, 0.10); for (const v of [0.16, D - 0.16]) p.cil('cromo', u + 0.03, v, 0.024, 0.06, 0.96, 10); } p.c(PT, 0.05, D / 2 - 0.03, L - 0.05, D / 2 + 0.03, 0.05, 0.10); p.cil('goma', L / 2, D / 2, 0.225, 0.10, 0.19, 20); },
  bancoPlano(p, L, D) { p.c(TZ, 0, 0, L, D, 0.40, 0.47); for (const v of [0.12, D - 0.18]) { p.c(PT, L / 2 - 0.03, v, L / 2 + 0.03, v + 0.06, 0.04, 0.40); p.c(PT, -0.05, v, L + 0.05, v + 0.06, 0, 0.05); } },
  espaldera(p, L, D, m, ctx) { const h = min(2.48, alto(ctx) - 0.10); for (const u of [0, L - 0.044]) p.c('roble', u, 0, u + 0.044, D, 0.02, h); for (let i = 0; i < 14; i++) { const z = 0.16 + i * (h - 0.40) / 13; p.c('roble', 0.04, D - 0.058, L - 0.04, D - 0.022, z - 0.018, z + 0.018); } },
  dominadas(p, L, D, m) { const z = m.z0 || 2.30; for (const u of [0.07, L - 0.13]) { p.c(PT, u, 0, u + 0.06, 0.05, z - 0.95, z + 0.10); p.c(PT, u, 0.04, u + 0.06, D - 0.04, z - 0.03, z + 0.03); } p.disco('cromo', L / 2, D - 0.06, z, 0.017, L - 0.12, 'u', 10); },
  cajonSalto(p, L, D, m) { p.c('roble', 0, 0, L, D, 0, m.h || 0.50); },
  repisaPesas(p, L, D) { for (const u of [0, L - 0.03]) p.c('nogal', u, 0, u + 0.03, D, 0, 1.36); for (const z of [0.10, 0.52, 0.94, 1.33]) p.c('nogal', 0.03, 0.01, L - 0.03, D, z, z + 0.028); for (const [z, r, n] of [[0.548, 0.13, 3], [0.968, 0.11, 4], [0.128, 0.08, 5]]) for (let i = 0; i < n; i++) p.esf(['negro', 'telaTerra', 'telaVerde', 'telaAzul'][i % 4], 0.03 + (i + 0.5) * (L - 0.06) / n, D / 2, z + r, r, [1, 1, 1], 1); },
  hiper(p, L, D) { sencillo(p, L, D, 0.42); p.c(TZ, L / 2 - 0.22, D - 0.48, L / 2 + 0.22, D - 0.20, 0.80, 0.95); p.c(PT, L / 2 - 0.03, D - 0.40, L / 2 + 0.03, D - 0.32, 0.08, 0.82); },
  nordico(p, L, D) { p.c(TZ, L * 0.17, D * 0.12, L * 0.83, D, 0.25, 0.34); p.c(PT, L * 0.2, D * 0.12, L * 0.8, D - 0.05, 0.05, 0.25); p.c('negro', L * 0.1, 0.05, L * 0.9, 0.07, 0.19, 0.65); },
  pantorrilla(p, L, D) { sencillo(p, L, D, 0.62); p.c(TZ, L / 2 - 0.18, D - 0.42, L / 2 + 0.18, D - 0.06, 0.45, 0.52); p.c(TZ, L / 2 - 0.22, 0.45, L / 2 + 0.22, 0.60, 0.70, 0.79); for (const s of [-1, 1]) p.disco('goma', L / 2 + s * 0.12, 0.18, 0.61, 0.22, 0.05, 'u', 20); },
  tibial(p, L, D) { p.c('negro', L / 2 - 0.20, D - 0.44, L / 2 + 0.20, D - 0.04, 0, 0.48); p.c(PT, L / 2 - 0.04, 0.10, L / 2 + 0.04, D - 0.30, 0.02, 0.08); for (const s of [-1, 1]) p.disco('goma', L / 2 + s * 0.27, 0.24, 0.25, 0.18, 0.04, 'u', 18); },
  cunaSentadilla(p, L, D) { p.c('negro', L * 0.04, 0.02, L * 0.96, D * 0.62, 0.012, 0.18); },
  parDeMancuernas(p, L, D) { for (const s of [0.27, 0.73]) p.disco('goma', L * s, D / 2, 0.07, 0.055, 0.27, 'v', 6); },
  rielLigas(p, L) { p.c('roble', 0, 0, L, 0.022, 1.70, 1.80); for (let i = 0, n = floor(L / 0.125); i < n; i++) p.c(TELAS[i % 5], 0.06 + i * 0.125, 0.04, 0.10 + i * 0.125, 0.06, 0.90, 1.75); },
  rodillos(p, L, D) { const r = min(L, D) * 0.44; p.cil('nogal', L / 2, D / 2, r * 0.9, 0.01, 0.42, 20, r); p.cil('telaTerra', L / 2 - r * 0.3, D / 2, 0.065, 0.1, 0.76, 14); p.cil('telaVerde', L / 2 + r * 0.3, D / 2, 0.065, 0.1, 0.66, 14); },
  biciAire(p, L, D) { const c = L / 2; for (const v of [0.12, D - 0.10]) p.c(PT, c - 0.26, v - 0.03, c + 0.26, v + 0.03, 0.02, 0.08); p.c(PT, c - 0.03, 0.12, c + 0.03, D - 0.10, 0.05, 0.10); p.disco('inox', c, 0.40, 0.40, 0.335, 0.14, 'u', 24); p.c(PT, c - 0.03, 0.76, c + 0.03, 0.84, 0.08, 0.93); p.c('goma', c - 0.11, 0.72, c + 0.11, 0.98, 0.94, 1.0); for (const s of [-1, 1]) p.c(PT, c + s * 0.18 - 0.012, 0.28, c + s * 0.18 + 0.012, 0.33, 0.34, 1.36); },
  muroDuela(p, L, D, m, ctx) { p.c(m.mat || 'nogal', 0, 0, L, D, 0.02, alto(ctx) - 0.02); p.capa('luces').c('ledMueble', 0.02, D, L - 0.02, D + 0.004, alto(ctx) - 0.03, alto(ctx) - 0.02); },
  plafonGuia(p, L, D, m, ctx) { const t = alto(ctx); p.c('roble', 0.09, 0, L - 0.09, D, t - 0.075, t - 0.002); const q = p.capa('luces'); for (const u of [0.025, L - 0.065]) q.c('luz', u, 0, u + 0.04, D, t - 0.062, t - 0.052); },
  bebedero(p, L, D) { p.c('inox', 0, 0, 0.46, 0.36, 0, 0.94); p.c('inox', 0, 0, 0.46, 0.10, 0.94, 1.46); if (L > 0.8) { p.c('nogal', 0.52, 0, L, D, 0, 0.50); p.c('blanco', 0.55, 0.03, L - 0.03, D - 0.02, 0.55, 0.85); p.c('nogal', 0.52, 0, L, 0.02, 0.5, 1.46); } },
};
