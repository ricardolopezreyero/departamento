// ─────────────────────────────────────────────────────────────────────────────
//  TUBERÍAS · traza agua, agua caliente, drenaje, lluvia y contra incendio
//  Los puntos salen de datos/instalaciones.js. Aquí solo se tienden los tubos:
//  verticales de azotea a sótano, ramales cortos dentro de cada departamento
//  y, bajo la losa del lobby, los troncos que sacan todo a la calle por gravedad.
//  z se mide sobre el piso terminado de cada nivel.
// ─────────────────────────────────────────────────────────────────────────────
import { E } from '../datos/edificio.js';
import { COLUMNAS as C, NUCLEO_TUBOS as N, FRENTE, RIEGO } from '../datos/instalaciones.js';
import { ROOFTOP } from '../datos/niveles.js';
import { ALBERCA, alturas } from '../datos/alberca.js';

const P = E.planta;
const mx = x => 2 * P.cx - x, my = y => 2 * P.cy - y, igual = v => v;
const D = 'drenaje', A = 'ventila', F = 'aguaFria', Q = 'aguaCaliente', RET = 'retorno', LL = 'pluvial', INC = 'incendio', RG = 'riego';

// Radios de dibujo, en metros (diámetro nominal ÷ 2)
const R = {
  baj: 0.055,     // bajante de 110 mm
  ven: 0.028,     // ventilación de 50 mm
  r50: 0.026, r40: 0.020,
  pex: 0.014,     // líneas del colector a cada mueble
  piso: 0.018,    // del medidor al departamento
  fria: 0.050, cal: 0.038, ret: 0.022, inc: 0.050, llen: 0.030, imp: 0.038,
  tronco: 0.10, tronco2: 0.08,
  reto: 0.011,    // retorno de agua caliente de cada departamento
  rie: 0.014,     // riego
  gota: 0.009,    // goteo de un clima
};
const BAJANTES = ['banos', 'medio', 'lavado', 'cocina'];
// En lobby y amenidades las columnas cruzan cuartos abiertos: van dentro de una pilastra
const CAJAS = { banos: [2.40, 5.92, 2.85, 6.22], medio: [4.50, 10.40, 4.75, 10.94], lavado: [7.95, 8.84, P.cx, 9.14], cocina: [8.10, 1.19, P.cx, 1.90] };

const sube = (l, mat, [x, y], z0, z1, r) => l.tubo(mat, [x, y, z0], [x, y, z1], r);
// Dos clases de tubo: los OCULTOS (en muros, plafones y ductos; capa 'instalaciones', solo se ven al pedirlos o en rayos X)
// y los que van A LA VISTA en cuartos de máquinas y sótanos (capa 'equipos', siempre visibles, como en la obra real)
const visto = l => ({
  tubo: (mat, a, b, r) => l.tubo(mat, a, b, r, 'equipos'), ruta: (mat, pts, r) => l.ruta(mat, pts, r, 'equipos'),
  caja: (...a) => l.caja(...a), cilindro: (...a) => l.cilindro(...a),
});
// Altura de las tres capas que caben en la cámara del plafón: fría abajo, caliente en medio, ventilas arriba
const camara = h => { const z = h - E.losa - 0.075; return { zf: z - 0.04, zq: z, zv: z + 0.045 }; };

// ── Un departamento (cuadrante A; los otros tres salen por espejo) ───────────
function depto(l, h) {
  const { zf, zq } = camara(h);
  // Goteo de los climas: sale por el costado, baja detrás de la cortina y entra por abajo a la reserva de cada jardinera.
  // Cruza la repisa pegado al barandal del extremo, donde nadie pisa.
  const [j1, j2] = E.costado.jardineras, xw = E.muroLateral[0] - 0.03, ya = j1[0] + 0.04, yb = j2[1] - 0.04;
  // Va dentro del muro, desde abajo de cada unidad y con 1 % de caída: nunca sube, así que no necesita bomba.
  l.ruta(RG, [[4.60, 4.31, 2.46], [4.60, ya, 2.45], [xw, ya, 2.405], [xw, ya, 0.08], [0, ya, 0.08]], R.gota);       // clima de la estancia
  l.tubo(RG, [4.28, 4.28, 2.46], [4.28, ya, 2.447], R.gota);                                                        // clima de la habitación principal
  l.ruta(RG, [[4.28, 8.70, 2.46], [4.28, 9.00, 2.457], [0.47, 9.00, 2.417], [0.47, yb, 2.41], [xw, yb, 2.405], [xw, yb, 0.08], [0, yb, 0.08]], R.gota);   // clima de la habitación multiusos
  for (const k of BAJANTES) {
    const [px, py] = C[k].p, [vx, vy] = C[k].v;
    sube(l, D, C[k].p, 0, h, R.baj); sube(l, A, C[k].v, 0, h, R.ven);
    l.tubo(A, [vx, vy, 1.30], [px, py, 1.08], R.r40);                    // cada piso, la bajante se une a su ventilación
  }
  sube(l, LL, C.pluvial.p, 0, h, R.baj);
  for (const x of [4.02, 4.87]) l.tubo(LL, [x, 0.56, -0.03], [C.pluvial.p[0], 0.40, -0.07], R.r40);   // coladeras de la logia

  // Baños: los seis muebles desaguan dentro del muro técnico, a menos de 1.40 m de la bajante
  const [bx, by] = C.banos.p;
  for (const s of [-1, 1]) {
    l.tubo(D, [3.33, by + s * 0.27, 0.25], [3.33, by, 0.24], R.baj);     // WC suspendido
    l.tubo(D, [2.76, by + s * 0.27, 0.50], [2.76, by, 0.49], R.r40);     // lavabo
    l.tubo(D, [4.00, by + s * 0.20, -0.045], [4.00, by, -0.05], R.r50);  // regadera: sale por el muro, dentro del firme del propio baño
  }
  l.tubo(D, [3.33, by, 0.24], [bx, by, 0.22], R.baj);
  l.tubo(D, [2.76, by, 0.49], [bx, by, 0.47], R.r40);
  l.tubo(D, [4.00, by, -0.05], [bx, by, -0.078], R.r50);
  l.tubo(D, [bx, by, 0.68], [bx, by - 0.155, 0.68], 0.05); l.disco('inox', bx, by - 0.158, 0.68, 0.062, 0.012, 'v', 'instalaciones', null, 12);   // registro, dentro del mueble del lavabo

  // Medio baño
  const [qx, qy] = C.medio.p;
  l.ruta(D, [[5.30, 10.74, 0.25], [5.30, 10.87, 0.24], [qx + 0.04, 10.87, 0.225]], R.baj);
  l.tubo(D, [4.70, 10.14, 0.50], [4.70, qy - 0.02, 0.46], R.r40);

  // Cocina: la tarja y el lavavajillas corren por detrás del mueble hasta su propia columna
  const [kx, ky] = C.cocina.p;
  l.ruta(D, [[6.50, 1.50, 0.45], [6.50, 1.27, 0.43], [kx, 1.27, 0.395], [kx, ky - 0.03, 0.39]], R.r50);

  // Lavandería: lavadora y una coladera de piso, por si una manguera truena
  const [lx, ly] = C.lavado.p;
  l.ruta(D, [[8.26, 8.74, 0.62], [8.26, ly, 0.58], [lx + 0.04, ly, 0.55]], R.r50);
  l.ruta(D, [[7.25, 8.62, -0.04], [7.70, ly, -0.055], [lx, ly, -0.07]], R.r40);
  l.caja('inox', 7.19, 8.56, 7.31, 8.68, 0.012, 0.017, 'instalaciones');

  // Agua: del medidor (en el pasillo) llega por el plafón al colector de la lavandería,
  // y de ahí sale una línea sin uniones a cada grupo de muebles
  const ym = 9.08, linea = (mat, x, z0, z, pts) => l.ruta(mat, [[x, ym, z0], [x, ym, z], ...pts.map(([a, b, c = z]) => [a, b, c])], R.pex);
  l.ruta(F, [[7.20, 11.20, zf], [7.20, 9.10, zf], [7.20, 9.10, 1.10]], R.piso);
  l.ruta(Q, [[7.26, 11.20, zq], [7.26, 9.10, zq], [7.26, 9.10, 1.38]], R.piso);
  // Retorno: el agua caliente no se queda quieta en el ramal. Da la vuelta por el colector y regresa al pasillo,
  // así llega caliente al abrir la llave, sin tirar la fría que estaba en el tubo.
  l.ruta(RET, [[7.32, 9.10, 1.52], [7.32, 9.10, zq], [7.32, 11.20, zq]], R.reto);
  // · baños
  linea(F, 7.04, 1.24, zf, [[7.04, 8.93], [4.30, 8.93], [4.30, by - 0.03], [2.76, by - 0.03]]);
  linea(Q, 7.10, 1.52, zq, [[7.10, 8.88], [4.25, 8.88], [4.25, by + 0.03], [2.82, by + 0.03]]);
  for (const [x, z] of [[4.00, 1.10], [3.33, 1.00], [2.76, 0.55]]) l.tubo(F, [x, by - 0.03, zf], [x, by - 0.03, z], R.pex);
  for (const [x, z] of [[4.06, 1.10], [2.82, 0.55]]) l.tubo(Q, [x, by + 0.03, zq], [x, by + 0.03, z], R.pex);
  // · medio baño
  linea(F, 6.98, 1.24, zf, [[6.98, 8.98], [4.60, 8.98], [4.60, 10.50], [4.60, 10.50, 0.55]]);
  linea(Q, 6.92, 1.52, zq, [[6.92, 9.03], [4.66, 9.03], [4.66, 10.50], [4.66, 10.50, 0.55]]);
  l.ruta(F, [[4.60, 10.50, 0.62], [4.72, 10.50, 0.62], [4.72, 10.90, 0.62], [5.30, 10.90, 0.62], [5.30, 10.90, 1.00]], R.pex);
  // · cocina (y el bebedero de la terraza)
  linea(F, 7.40, 1.24, zf, [[7.40, 8.60], [8.17, 8.60], [8.17, 1.60], [8.17, 1.60, 0.55], [8.17, 1.23, 0.55], [6.45, 1.23, 0.55]]);
  linea(Q, 7.46, 1.52, zq, [[7.46, 8.55], [8.33, 8.55], [8.33, 1.60], [8.33, 1.60, 0.62], [8.33, 1.21, 0.62], [6.55, 1.21, 0.62]]);
  l.ruta(F, [[8.17, 1.23, 0.55], [8.17, 1.10, 0.55], [8.17, 1.10, 0.10], [8.17, 0.40, 0.10], [8.05, 0.40, 0.10]], R.pex);
  // · lavandería
  l.ruta(F, [[7.30, ym, 1.24], [7.30, ym, 0.95], [8.22, ym, 0.95], [8.22, 8.86, 0.95]], R.pex);
}

export function tubosCuadrante(l, tipo, ctx) {
  const h = ctx.nv.h, pl = C.pluvial.p;
  if (tipo === 'depto') depto(l, h);
  else if (tipo === 'lobby' || tipo === 'amenidades') {
    for (const k of BAJANTES) { sube(l, D, C[k].p, 0, h, R.baj); sube(l, A, C[k].v, 0, h, R.ven); l.caja('muroInt', ...CAJAS[k], 0, ctx.H); }
    sube(l, LL, pl, 0, h, R.baj);
  } else if (tipo === 'parque') sube(l, LL, pl, 0, ctx.H, R.baj);
  else if (tipo === 'rooftop') {                                         // la lluvia de las terrazas entra por una coladera al pie del pretil
    sube(l, LL, pl, -1.20, -0.01, R.baj);
    l.cilindro('inox', pl[0], pl[1], 0.11, -0.005, 0.02, 'instalaciones', null, 12);
  }
}

// ── Núcleo de un piso de departamentos: medidores y líneas a los cuatro ──────
function nucleoDepto(l, h) {
  const { zf, zq } = camara(h);
  l.ruta(F, [[...N.fria, 1.70], [4.24, N.fria[1], 1.70], [4.24, 12.84, 1.70]], R.ret);
  l.ruta(Q, [[...N.caliente, 1.90], [4.24, N.caliente[1], 1.90], [4.24, 12.84, 1.90]], R.ret);
  l.ruta(RET, [[...N.retorno, 2.02], [4.22, N.retorno[1], 2.02], [4.22, 12.21, 2.02]], R.pex);
  //            fx      fy     carril
  for (const [fx, fy, c] of [[igual, igual, 12.15], [mx, igual, 12.25], [mx, my, 12.55], [igual, my, 12.65]]) {
    l.ruta(F, [[4.27, c, 1.70], [4.27, c, zf], [fx(7.20), c, zf], [fx(7.20), fy(11.20), zf]], R.piso);
    l.ruta(Q, [[4.27, c + 0.03, 1.90], [4.27, c + 0.03, zq], [fx(7.26), c + 0.03, zq], [fx(7.26), fy(11.20), zq]], R.piso);
    const cr = c + (fy === igual ? 0.06 : -0.03);                        // el retorno de cada departamento vuelve por fuera de sus dos líneas: no las cruza
    l.ruta(RET, [[fx(7.32), fy(11.20), zq], [fx(7.32), cr, zq], [4.30, cr, zq], [4.30, cr, 2.02], [4.22, cr, 2.02]], R.reto);
  }
  l.tubo(D, [5.30, 13.40, 0.45], [N.drenaje[0] + 0.05, N.drenaje[1], 0.42], R.r40);     // tarja del cuarto de aseo
}

// ── Cisterna y cuarto de bombas ──────────────────────────────────────────────
function cisternaTubos(l0) {
  const l = visto(l0);
  const zh = 3.27;                                                       // el cabezal de llenado corre arriba de los registros
  // Llega de la calle → filtro → suavizador → celdas
  l.ruta(F, [[...N.llenado, 3.0], [1.30, N.llenado[1], 3.0], [1.30, 14.30, 3.0], [1.30, 14.30, 1.95]], R.llen);
  l.ruta(F, [[1.50, 14.30, 1.95], [1.50, 14.30, 2.40], [1.50, 16.80, 2.40], [1.50, 16.80, 2.04]], R.llen);
  l.tubo(F, [1.50, 16.00, 2.40], [1.50, 16.00, 2.04], R.llen);
  l.tubo(F, [1.30, 16.00, 2.04], [1.30, 16.00, 2.75], R.llen);
  l.ruta(F, [[1.30, 16.80, 2.04], [1.30, 16.80, 2.75], [1.30, 16.00, 2.75]], R.llen);
  l.ruta(F, [[1.30, 16.80, 2.75], [1.30, 17.26, 2.75], [1.30, 17.26, zh], [15.20, 17.26, zh], [15.20, 17.95, zh], [15.20, 17.95, 2.85]], R.llen);
  for (const x of [3.85, 9.90]) l.ruta(F, [[x, 17.26, zh], [x, 17.95, zh], [x, 17.95, 2.85]], R.llen);
  l.tubo(F, [12.70, 21.0, 2.60], [13.15, 21.0, 2.60], R.fria);           // la reserva contra incendio rebosa hacia el consumo: su agua nunca se estanca
  l.tubo(F, [6.65, 21.0, 0.30], [7.10, 21.0, 0.30], R.fria);             // las dos celdas de consumo se igualan por abajo (con válvula)
  // Succión inundada → equipo de presión → columna
  l.tubo(F, [5.60, 17.95, 0.30], [5.60, 16.70, 0.40], R.fria);
  l.ruta(F, [[7.12, 17.95, 0.30], [7.12, 16.70, 0.40], [6.98, 16.70, 0.40]], R.fria);
  l.ruta(F, [[5.08, 16.10, 0.60], [N.fria[0], 16.10, 0.60], [N.fria[0], 16.10, 2.60], [...N.fria, 2.60]], R.fria);
  // Contra incendio
  l.tubo(INC, [14.45, 17.95, 0.30], [14.45, 16.45, 0.42], R.inc);
  l.ruta(INC, [[13.80, 16.25, 0.62], [13.80, 16.25, 2.60], [N.incendio[0], 16.25, 2.60], [...N.incendio, 2.60]], R.inc);
  // Cárcamo: recibe las coladeras de los sótanos y lo sube a la calle
  l.ruta(D, [[...N.sotano, 2.80], [1.85, N.sotano[1], 2.74], [1.85, N.sotano[1], 0.15]], R.baj);
  l.ruta(D, [[1.85, 13.06, 0.30], [1.85, 13.06, 2.90], [1.85, 12.75, 2.90], [N.impulsion[0], 12.75, 2.90], [...N.impulsion, 2.90]], R.imp);
}

// ── Calor de las albercas: cada una tiene su circuito. Del filtro sube por el baño a su propio equipo en la azotea y regresa caliente
const ESPEJOS = [['A', igual, igual], ['B', mx, igual], ['C', igual, my], ['D', mx, my]];
const CIRCUITOS_ALBERCA = ESPEJOS.filter(([id]) => ROOFTOP.conAlberca.includes(id));
function circuitoAlberca(l, h) {
  const [xi, xr, y] = ALBERCA.subida, zi = -0.32, zr = -0.40;
  for (const [, fx, fy] of CIRCUITOS_ALBERCA) {
    const T = pts => pts.map(([a, b, z]) => [fx(a), fy(b), z]);
    l.ruta(F, T([[6.95, 5.40, alturas.fondo - 0.22], [6.95, 5.40, -0.80], [6.95, 7.62, -0.80], [7.13, 7.62, -0.80]]), R.ret);      // del fondo de la alberca a la bomba
    l.ruta(F, T([[7.95, 7.62, zi], [xi, 7.62, zi], [xi, y, zi], [xi, y, h]]), R.ret);                                               // del filtro al calentador
    l.ruta(Q, T([[xr, y, h], [xr, y, zr], [xr, 6.80, zr], [xr, 6.80, 0.10], [xr, 6.68, 0.10]]), R.ret);                              // y de regreso al agua
  }
}
function azoteaAlbercas(l) {
  const [xi, xr, y] = ALBERCA.subida, z = 0.16;
  CIRCUITOS_ALBERCA.forEach(([, fx, fy], i) => {
    const bx = 2.00 + i * 1.60;
    [[F, xi, 0, 0.35, 0.30], [Q, xr, 0.05, 0.75, 0.55]].forEach(([mat, x0, d, zf, du]) => {
      const xl = 8.24 + i * 0.10 + d, yw = 11.78 + i * 0.10 + d, xw = 6.95 - i * 0.10 - d, yb = 12.42 + i * 0.09 + d * 0.9;
      l.ruta(mat, [[fx(x0), fy(y), 0], [fx(x0), fy(y), z], [xl, fy(y), z], [xl, yw, z], [xw, yw, z], [xw, yb, z], [bx + du, yb, z], [bx + du, yb, zf], [bx + du, 12.28, zf]], R.ret);
    });
  });
}

// ── Azotea técnica: bombas de calor, tanques y sus cabezales ─────────────────
function azoteaTubos(l0) {
  const l = visto(l0);
  azoteaAlbercas(l);
  const tanques = [2.75, 4.35, 5.95], bombas = [2.60, 4.20, 5.80, 7.40];
  // Agua fría: del ducto a los tanques, y de los tanques a las bombas de calor
  l.ruta(F, [[...N.fria, 0], [...N.fria, 0.35], [4.10, N.fria[1], 0.35], [4.10, 14.40, 0.35]], R.cal);
  l.tubo(F, [tanques[0], 14.40, 0.35], [tanques[2], 14.40, 0.35], R.cal);
  for (const x of tanques) l.tubo(F, [x, 14.40, 0.35], [x, 14.72, 0.35], R.ret);
  l.tubo(F, [3.55, 14.40, 0.35], [3.55, 9.75, 0.35], R.ven);
  l.tubo(F, [bombas[0], 9.75, 0.35], [bombas[3], 9.75, 0.35], R.ven);
  for (const x of bombas) l.tubo(F, [x, 9.75, 0.35], [x, 9.44, 0.35], R.ret);
  // Agua caliente: de las bombas de calor a los tanques
  l.tubo(Q, [bombas[0], 10.00, 0.60], [bombas[3], 10.00, 0.60], R.ven);
  for (const x of bombas) l.tubo(Q, [x, 10.00, 0.60], [x, 9.44, 0.60], R.ret);
  l.tubo(Q, [5.15, 10.00, 0.60], [5.15, 14.15, 0.60], R.ven);
  l.tubo(Q, [tanques[0], 14.15, 0.60], [tanques[2], 14.15, 0.60], R.ven);
  for (const x of tanques) l.tubo(Q, [x, 14.15, 0.60], [x, 14.72, 0.60], R.ret);
  // …y de los tanques al edificio. El retorno regresa lo que se enfrió en la columna.
  for (const x of tanques) l.ruta(Q, [[x, 15.30, 2.44], [x, 15.30, 2.62], [x, 14.55, 2.62]], R.ven);
  l.tubo(Q, [tanques[0], 14.55, 2.62], [tanques[2], 14.55, 2.62], R.cal);
  l.ruta(Q, [[N.caliente[0], 14.55, 2.62], [...N.caliente, 2.62], [...N.caliente, 0]], R.cal);
  l.ruta(RET, [[...N.retorno, 0], [...N.retorno, 0.90], [4.55, 13.90, 0.90], [4.55, 14.72, 0.90]], R.ret);
  // Riego: el retrolavado de las albercas pasa por carbón activado, se guarda en su tanque y baja por gravedad a los dos costados
  const [bx, by] = RIEGO.bajada;
  l.ruta(RG, [[...N.retro, 0], [...N.retro, 0.20], [7.00, N.retro[1], 0.20], [7.00, 13.90, 0.20], [7.38, 13.90, 0.20]], R.rie);
  l.tubo(RG, [7.65, 13.62, 0.50], [7.65, 13.28, 0.50], R.rie);
  l.ruta(RG, [[7.65, 12.22, 0.06], [7.65, by, 0.06], [bx, by, 0.06], [bx, by, 0]], R.rie);
  l.ruta(RG, [[7.65, by, 0.06], [mx(bx), by, 0.06], [mx(bx), by, 0]], R.rie);
  l.ruta(F, [[N.fria[0], N.fria[1], 0.35], [N.fria[0], 12.75, 0.35], [7.12, 12.75, 0.35]], R.ret);       // relleno de respaldo, con flotador
  l.caja('equipoAzul', 4.46, 13.78, 4.64, 14.02, 0.78, 1.02, 'equipos');     // bomba de recirculación
  l.caja('equipoAzul', 4.46, 14.14, 4.64, 14.38, 0.78, 1.02, 'equipos');     // …y su gemela de reserva
  l.caja('inox', N.caliente[0] - 0.09, 13.86, N.caliente[0] + 0.09, 14.04, 2.53, 2.71, 'equipos');   // válvula mezcladora: guarda a 60 °C, entrega a 50 °C
  sube(l, A, N.ventila, 0, 1.10, R.ven); l.cilindro('inox', ...N.ventila, 0.06, 1.10, 1.16, 'equipos', null, 10);   // por aquí respira todo el drenaje
}

// ── Centro de cada nivel: el ducto del núcleo y lo que es propio del nivel ───
export function tubosCentro(l, tipo, ctx) {
  const h = ctx.nv.h, cis = tipo === 'cisterna', sot = tipo === 'estacionamiento';
  if (tipo === 'cubierta') return azoteaTubos(l);

  if (tipo === 'rooftop' || tipo === 'parque')                           // riego: baja detrás de la celosía de ladrillo de cada costado
    for (const x of [RIEGO.bajada[0], mx(RIEGO.bajada[0])]) sube(l, RG, [x, RIEGO.bajada[1]], 0, h, R.rie);
  if (tipo === 'rooftop') {                                              // retrolavado de las albercas: corre por la cámara del podio y sube al tanque
    const z = -0.60;
    circuitoAlberca(l, h);
    for (const [id, fx, fy] of [['A', igual, igual], ['B', mx, igual], ['C', igual, my], ['D', mx, my]]) if (ROOFTOP.conAlberca.includes(id)) l.tubo(RG, [fx(7.95), fy(7.86), z], [fx(7.95), 12.10, z], R.rie);
    l.ruta(RG, [[mx(7.95), 12.10, z], [N.retro[0], 12.10, z], [...N.retro, z], [...N.retro, h]], R.rie);
  }

  if (tipo !== 'depto' && tipo !== 'rooftop')                            // el ducto se cierra donde no hay cuarto de medidores
    for (const r of [[4.15, 12.85, 4.85, 12.90], [4.80, 12.90, 4.85, 13.64], [4.15, 13.59, 4.80, 13.64], [4.15, 12.90, 4.20, 13.59]]) l.caja(sot || cis ? 'concreto' : 'muroInt', ...r, 0, ctx.H);

  sube(l, F, N.fria, cis ? 2.60 : 0, h, R.fria);
  sube(l, A, N.ventila, cis ? 1.20 : 0, h, R.ven);
  sube(l, INC, N.incendio, cis ? 2.60 : 0, tipo === 'rooftop' ? 1.50 : h, R.inc);
  if (!cis) l.caja(INC, 11.20, 11.145, 11.60, 11.31, 0.85, 1.55, 'equipos');   // gabinete con manguera, junto a la escalera

  if (sot) {
    // Lo que cuelga bajo esta losa (queda en el nivel de abajo)
    const fondo = ctx.abajo === 'cisterna', ya = fondo ? FRENTE + 0.9 : 3.0, zb = -0.45;
    const T = ctx.hAbajo;                                                // hasta el piso del nivel de abajo
    sube(l, F, N.llenado, fondo ? -0.70 : -T, 0, R.llen);
    sube(l, D, N.impulsion, fondo ? -0.80 : -T, 0, R.imp);
    sube(l, D, N.sotano, fondo ? -0.90 : -T + zb, zb - 0.08, R.baj);
    visto(l).ruta(D, [[6.90, 21.5, zb], [6.90, N.sotano[1], zb - 0.06], [N.sotano[0], N.sotano[1], zb - 0.08]], R.r50);
    visto(l).tubo(D, [6.90, ya, zb], [6.90, N.sotano[1], zb - 0.06], R.r50);
    for (const y of [ya, 8.2, 16.6, 21.5]) if (y >= ya) {                // coladeras del pasillo
      sube(l, D, [6.90, y], zb, 0, R.r40); l.caja('negro', 6.78, y - 0.12, 7.02, y + 0.12, 0.012, 0.022, 'pisos');
    }
  } else if (!cis) {
    sube(l, D, N.drenaje, 0, tipo === 'rooftop' ? 0.45 : h, R.baj);
    if (tipo !== 'lobby') {                                              // agua caliente: baja de la azotea y regresa por el retorno
      const z0 = tipo === 'amenidades' ? 0.40 : 0;
      sube(l, Q, N.caliente, z0, h, R.cal); sube(l, RET, N.retorno, z0, h, R.ret);
      l.caja('lana', 4.27, N.caliente[1] - 0.078, 4.47, N.caliente[1] - 0.062, z0, h, 'instalaciones');   // mampara aislante: la fría sube de un lado y la caliente del otro
      if (z0) l.tubo(RET, [...N.caliente, z0], [...N.retorno, z0], R.ret);
    }
  }
  if (tipo === 'depto') nucleoDepto(l, h);
  if (cis) cisternaTubos(l);
}

// ── Bajo la losa del lobby: todo sale a la calle por gravedad ────────────────
// Se dibuja en el nivel E1 (su techo). `w` son metros respecto al piso del lobby.
export function colectores(l0) {
  const l = visto(l0);
  const z = w => E.entrepiso + w;
  const zT = y => z(-0.80 - 0.015 * (23.0 - y));                         // troncos sanitarios: 1.5 % de pendiente hacia la calle
  const zP = y => z(-0.48 - 0.0075 * (24.4 - y));                        // colectores de lluvia
  const SALIDA = -1.45;

  // Ramal colgado: baja de la columna, corre perpendicular al tronco y entra con una yee a 45°
  const ramal = (mat, [sx, sy], X, r, z0 = z(0)) => {
    const s = Math.sign(sx - X), xw = X + s * 0.40, yj = sy - 0.40, zw = zT(yj) + 0.012, en = x => zw + 0.02 * Math.abs(x - xw);
    l.ruta(mat, [[sx, sy, z0], [sx, sy, en(sx)], [xw, sy, zw], [X, yj, zT(yj)]], r);
    return en;
  };
  const tronco = (X, y0, r) => {
    l.tubo(D, [X, y0, zT(y0)], [X, SALIDA, zT(SALIDA)], r);
    l.caja('concreto', X - 0.35, SALIDA - 0.70, X + 0.35, SALIDA, z(-1.62), z(-0.47), 'equipos');          // registro en la banqueta
    l.caja('inox', X - 0.30, SALIDA - 0.65, X + 0.30, SALIDA - 0.05, z(-0.47), z(-0.44), 'equipos');
    l.tubo(D, [X, SALIDA - 0.70, zT(SALIDA - 0.7)], [X, -3.6, zT(-3.6) - 0.04], r);                         // a la red municipal
  };

  // Tronco poniente: baños y medios baños de A y C, y el núcleo
  const XP = C.banos.p[0];
  tronco(XP, my(C.banos.p[1]), R.tronco2);
  for (const y of [C.banos.p[1], my(C.banos.p[1])]) sube(l, D, [XP, y], zT(y), z(0), R.baj);
  for (const p of [C.medio.p, [C.medio.p[0], my(C.medio.p[1])], N.drenaje]) ramal(D, p, XP, R.baj);
  ramal(D, N.impulsion, XP, R.imp, 0);                                    // lo que bombea el cárcamo entra aquí, ya por gravedad

  // Tronco central: cocinas y lavanderías de los cuatro, y los baños de B y D
  const XC = 9.90;
  tronco(XC, my(C.cocina.p[1]) - 0.40, R.tronco);
  for (const k of ['lavado', 'cocina']) for (const y of [C[k].p[1], my(C[k].p[1])]) {
    const en = ramal(D, [C[k].p[0], y], XC, R.baj);                      // el par de columnas (A|B o C|D) comparte ramal
    sube(l, D, [mx(C[k].p[0]), y], en(mx(C[k].p[0])), z(0), R.baj);
  }
  for (const k of ['medio', 'banos']) for (const y of [C[k].p[1], my(C[k].p[1])]) ramal(D, [mx(C[k].p[0]), y], XC, R.baj);

  // Lluvia: las bajantes del frente salen directo; las de atrás cruzan colgadas hasta el frente
  const [px, py] = C.pluvial.p, fin = -2.6;
  l.ruta(LL, [[px, my(py), z(0)], [px, my(py), zP(my(py))], [3.95, my(py) - 0.495, zP(my(py) - 0.5)], [3.95, fin, zP(fin)]], R.tronco2);
  l.ruta(LL, [[px, py, z(0)], [px, py, zP(0.2) + 0.02], [3.95, py - 0.495, zP(py - 0.5)]], R.baj);
  l.ruta(LL, [[mx(px), my(py), z(0)], [mx(px), my(py), zP(my(py))], [10.40, my(py) - 2.005, zP(my(py) - 2)], [10.40, fin, zP(fin)]], R.tronco2);
  l.ruta(LL, [[mx(px), py, z(0)], [mx(px), py, z(-0.62)], [mx(px), fin, z(-0.66)]], R.baj);

  // Toma de la calle: entra por el frente y baja por el ducto a la cisterna
  l.ruta(F, [[5.20, -3.6, z(-0.95)], [5.20, 0.45, z(-0.95)], [5.20, 0.45, z(-0.55)], [5.20, N.llenado[1], z(-0.55)], [N.llenado[0], N.llenado[1], z(-0.55)], [...N.llenado, 0]], R.llen);
  l.caja('equipoAzul', 5.08, -2.05, 5.32, -1.65, z(-0.92), z(-0.62), 'equipos');                              // medidor general

  // Toma siamesa: por aquí los bomberos inyectan agua a la columna contra incendio
  l.ruta(INC, [[...N.incendio, z(-0.45)], [10.62, N.incendio[1], z(-0.45)], [10.62, 0.20, z(-0.45)], [10.62, 0.20, z(0.50)], [10.62, 0.04, z(0.50)]], R.inc);
  l.caja(INC, 10.46, -0.03, 10.78, 0.06, z(0.38), z(0.62), 'equipos');
}

// ── Plafón del último piso: todas las ventilaciones se juntan y salen por un solo tubo ──
// Así ninguna atraviesa el parque ni las terrazas.
export function ventilas(l, h) {
  const { zv } = camara(h), r = 0.025, X0 = 6.00, YC = N.ventila[1];
  for (const [fx, fy] of [[igual, igual], [mx, igual], [igual, my], [mx, my]]) {
    const p = (x, y) => [fx(x), fy(y), zv];
    l.ruta(A, [p(...C.banos.v), p(C.banos.v[0], 6.32), p(X0, 6.32)], r);
    l.tubo(A, p(...C.medio.v), p(X0, C.medio.v[1]), r);
    l.ruta(A, [p(...C.lavado.v), p(C.lavado.v[0], 8.70), p(X0, 8.70)], r);
    l.tubo(A, p(...C.cocina.v), p(X0, C.cocina.v[1]), r);
    l.tubo(A, p(X0, C.cocina.v[1]), [fx(X0), YC, zv], r * 1.2);
  }
  l.tubo(A, [mx(X0), YC, zv], [N.ventila[0], YC, zv], r * 1.4);
}

// ── Riego: de la bajada de cada costado a la jardinera más alta de cada cortina (bajo la cornisa del parque) ──
export function riegoCabezal(l, h) {
  const K = E.costado, zr = h - 0.50, [bx, by] = RIEGO.bajada, xf = E.muroLateral[0] - 0.025, xj = E.muroLateral[0] - K.vuelo + 0.30;
  const centros = K.jardineras.map(([a, b]) => (a + b) / 2);
  for (const fx of [igual, mx]) {
    l.tubo(RG, [fx(bx), by, zr], [fx(bx), by, h], R.rie);
    for (const fy of [igual, my]) {
      l.ruta(RG, [[fx(bx), by, zr], [fx(bx), fy(11.15), zr], [fx(xf), fy(11.15), zr], [fx(xf), fy(centros[0]), zr]], R.rie);
      for (const yc of centros) l.ruta(RG, [[fx(xf), fy(yc), zr], [fx(xj), fy(yc), zr], [fx(xj), fy(yc), h + 0.30]], R.gota * 1.3);
    }
  }
}
