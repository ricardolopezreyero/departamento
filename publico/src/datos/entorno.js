// ─────────────────────────────────────────────────────────────────────────────
//  ENTORNO · el predio y el barrio (propuesta; el terreno real mandará)
//  Mismo marco que la planta: x 0 → 16.85, y 0 → 24.60. Lo que queda fuera de
//  esos números es el terreno. Las alturas se miden desde la banqueta.
//
//  Todo aquí trabaja para el silencio:
//   · el edificio se remete de la calle detrás de una plaza
//   · dos espejos de agua con borbollones tapan el ruido del tráfico
//   · una barda de ladrillo con seto encierra los jardines laterales
//   · pasto y árboles en vez de pavimento, que rebota el sonido
//
//  Alrededor, un barrio tranquilo de casas bajas: el edificio es el único alto.
//  Enfrente, cruzando la calle, un parquecito. Al poniente, un lote vacío.
// ─────────────────────────────────────────────────────────────────────────────
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const serie = (a, b, paso) => rep(Math.floor((b - a) / paso) + 1, i => a + i * paso);

// Calles (8 m: dos carriles y estacionamiento) y manzanas. Cada manzana lleva banqueta de 2 m alrededor.
const LEJOS = 420;
const CALLES = [
  { r: [-LEJOS, -21.5, LEJOS, -13.5], eje: 'x' },      // la del frente: entre el edificio y el parque
  { r: [-LEJOS, -85, LEJOS, -77], eje: 'x' },          // detrás del parque
  { r: [-LEJOS, 50, LEJOS, 58], eje: 'x' },            // la de atrás
  { r: [-34, -LEJOS, -26, LEJOS], eje: 'y' },          // poniente
  { r: [37, -LEJOS, 45, LEJOS], eje: 'y' },            // oriente
];
const BX = [[-96, -36], [-24, 35], [47, 107]], BY = [[-139, -87], [-75, -23.5], [-11.5, 48], [60, 112]];
const MANZANAS = BX.flatMap(([x1, x2]) => BY.map(([y1, y2]) => [x1, y1, x2, y2]));
const PARQUE = [-24, -75, 35, -23.5], PX = 8.425, PY = -49.25;      // el parque y su centro (alineado con el eje del edificio)

// Casas: frente de ~10 m hacia su calle. `cara` = hacia dónde mira la puerta.
const YS = [-110.6, -99, -74.8, -64.6, -54.4, -44.2, -34.0, -11.2, -1.3, 8.6, 18.5, 28.4, 38.3, 60.4, 70.6, 80.8];
const CASAS = [
  ...[-23, -11.4, 0.2, 11.8, 23.4].map((x, i) => ({ t: 'casa', r: [x, -101.5, x + 10, -87.5], cara: 'S', k: i + 1 })),       // al fondo del parque
  ...[-23, -11.4, 0.2, 11.8, 23.4].map((x, i) => ({ t: 'casa', r: [x, 60.5, x + 10, 74.5], cara: 'N', k: i + 3 })),          // detrás del edificio
  ...YS.map((y, i) => ({ t: 'casa', r: [47.5, y, 61.5, y + 9.3], cara: 'O', k: i })),                                        // acera oriente
  ...YS.map((y, i) => ({ t: 'casa', r: [-49.5, y, -36.5, y + 9.3], cara: 'E', k: i + 2 })),                                  // acera poniente
];

const ANCHO = 16.85, esp = x => ANCHO - x;                 // espejo oriente–poniente

export const ENTORNO = {
  calles: CALLES, manzanas: MANZANAS, parque: { r: PARQUE, centro: [PX, PY], plaza: 6.5 },
  // Superficies: material, rectángulo y altura sobre la banqueta
  superficies: [
    { mat: 'adoquin', r: [-12.0, -13.5, 28.85, 0.09], h: 0.15 },       // banqueta y plaza de acceso
    { mat: 'adoquin', r: [-1.5, 0.09, 0.50, 24.60], h: 0.15 },         // andadores laterales
    { mat: 'adoquin', r: [16.35, 0.09, 18.35, 24.60], h: 0.15 },
    { mat: 'adoquin', r: [-1.5, 24.60, 18.35, 31.0], h: 0.15 },        // terraza del café
    { mat: 'pasto', r: [-10.95, 0.34, -1.5, 41.0], h: 0.10 },          // jardines laterales
    { mat: 'pasto', r: [18.35, 0.34, 27.80, 41.0], h: 0.10 },
    { mat: 'pasto', r: [-1.5, 31.0, 18.35, 41.0], h: 0.10 },           // jardín del fondo
    { mat: 'pasto', r: [28.85, -11.5, 35, 48], h: 0.10 },              // camellón entre la barda y la banqueta oriente
    { mat: 'pasto', r: [-12.0, 42.0, 28.85, 48], h: 0.10 },
    // El parquecito de enfrente: pasto, dos andadores en cruz y una plazoleta con fuente
    { mat: 'pasto', r: PARQUE, h: 0.10 },
    { mat: 'adoquin', r: [PX - 1.25, -75, PX + 1.25, -23.5], h: 0.13 },
    { mat: 'adoquin', r: [-24, PY - 1.25, 35, PY + 1.25], h: 0.13 },
  ],
  // Barda perimetral de ladrillo (1.90 m) y el seto que la acompaña por dentro
  barda: { alto: 1.90, tramos: [
    [-12.0, 0.09, -11.75, 42.0], [28.60, 0.09, 28.85, 42.0], [-11.75, 41.75, 28.60, 42.0],
    [-11.75, 0.09, -3.0, 0.34], [19.85, 0.09, 28.60, 0.34],             // regreso al frente: deja paso junto al edificio
  ] },
  setos: [
    { r: [-11.75, 0.34, -10.95, 41.0], alto: 1.6 }, { r: [27.80, 0.34, 28.60, 41.0], alto: 1.6 },
    { r: [-11.75, 41.0, 28.60, 41.75], alto: 1.6 },
  ],
  // Espejos de agua a los lados de la entrada
  espejos: [[-8.5, -7.6, 0.6, -3.0], [14.6, -7.6, 25.35, -3.0]],

  piezas: [
    // ── El barrio ──
    ...CASAS,
    // Luminarias de calle, alternadas a los dos lados
    ...serie(-86, 106, 24).map(x => ({ t: 'farolaCalle', c: [x, -12.9], tam: [0.3, 0.3], rot: 180 })),
    ...serie(-74, 118, 24).map(x => ({ t: 'farolaCalle', c: [x, -22.1], tam: [0.3, 0.3], rot: 0 })),
    ...serie(-80, 100, 30).map(x => ({ t: 'farolaCalle', c: [x, -76.4], tam: [0.3, 0.3], rot: 180 })),
    ...serie(-80, 100, 30).map(x => ({ t: 'farolaCalle', c: [x, 49.4], tam: [0.3, 0.3], rot: 0 })),
    ...serie(-104, 100, 26).filter(y => !CALLES.some(c => c.eje === 'x' && y > c.r[1] - 3 && y < c.r[3] + 3)).flatMap(y => [
      { t: 'farolaCalle', c: [-25.4, y], tam: [0.3, 0.3], rot: 90 }, { t: 'farolaCalle', c: [36.4, y + 13], tam: [0.3, 0.3], rot: -90 }]),
    // Cruces peatonales: del edificio al parque, y en la esquina
    { t: 'cebra', r: [6.4, -21.5, 10.4, -13.5], cara: 'O' }, { t: 'cebra', r: [32.5, -21.5, 35.5, -13.5], cara: 'O' },
    { t: 'cebra', r: [37, -12.9, 45, -9.9], cara: 'N' }, { t: 'cebra', r: [37, -25.1, 45, -22.1], cara: 'N' },
    // Autos: dos circulando frente al edificio, otros estacionados del lado del parque
    { t: 'auto', c: [-10.0, -15.4], tam: [1.86, 4.50], rot: 90, color: 'autoB', faros: true },
    { t: 'auto', c: [25.0, -18.3], tam: [1.86, 4.50], rot: -90, color: 'autoA', faros: true },
    ...[[-15, 'autoC'], [-1.5, 'autoD'], [18, 'autoA'], [28.5, 'autoB']].map(([x, color]) => ({ t: 'auto', c: [x, -20.45], tam: [1.86, 4.50], rot: -90, color })),
    { t: 'auto', c: [43.0, 22], tam: [1.86, 4.50], rot: 180, color: 'autoD', faros: true },
    { t: 'auto', c: [38.1, -41], tam: [1.86, 4.50], rot: 0, color: 'autoC' }, { t: 'auto', c: [-27.1, 30], tam: [1.86, 4.50], rot: 180, color: 'autoA' },
    { t: 'auto', c: [-60, -78.1], tam: [1.86, 4.50], rot: 90, color: 'autoB' }, { t: 'auto', c: [70, 56.9], tam: [1.86, 4.50], rot: -90, color: 'autoD' },
    // Árboles de banqueta
    ...serie(-22, 34, 9.5).map((x, i) => ({ t: 'arbol', c: [x, -22.6], tam: [1, 1], alto: 5.6 + (i % 3) * 0.5, copa: 1.9, k: i })),
    ...serie(-90, 100, 19).filter(x => x < -38 || x > 49).map((x, i) => ({ t: 'arbol', c: [x, -12.4], tam: [1, 1], alto: 5.2, copa: 1.7, k: i + 2 })),
    ...serie(-8, 44, 13).map((y, i) => ({ t: 'arbol', c: [31.8, y], tam: [1, 1], alto: 6.0, copa: 2.0, k: i + 1, luz: i % 2 === 0 })),
    ...serie(-8, 26, 8.5).map((x, i) => ({ t: 'arbol', c: [x, 45.2], tam: [1, 1], alto: 5.6, copa: 1.9, k: i + 3 })),
    // Lote vacío al poniente: mezquites bajos y matorral
    ...[[-20, -4, 3.2], [-15.5, 9, 2.6], [-21, 22, 3.6], [-16, 33, 2.4], [-19.5, 41, 3.0], [-14.5, -9, 2.2]].map(([x, y, a], i) => ({ t: 'arbol', c: [x, y], tam: [1, 1], alto: a, copa: a * 0.42, k: i + 4 })),

    // ── El parquecito ──
    { t: 'fuente', c: [PX, PY], tam: [5.4, 5.4] },
    { t: 'juegos', r: [-16.5, -68.5, -6.5, -60.5], cara: 'N' },
    ...rep(4, i => ({ t: 'banca', c: [PX + [-4.6, 4.6, 0, 0][i], PY + [0, 0, -4.6, 4.6][i]], tam: [2.0, 0.5], rot: [90, -90, 180, 0][i] })),
    ...[-66, -58, -40, -32].flatMap(y => [{ t: 'banca', r: [PX - 2.0, y, PX - 1.5, y + 2], cara: 'O' }, { t: 'banca', r: [PX + 1.5, y, PX + 2.0, y + 2], cara: 'E' }]),
    ...[-17, -5, 22, 30].flatMap(x => [{ t: 'banca', r: [x, PY - 2.0, x + 2, PY - 1.5], cara: 'N' }]),
    ...[[PX - 5.6, PY - 5.6], [PX + 5.6, PY - 5.6], [PX - 5.6, PY + 5.6], [PX + 5.6, PY + 5.6], [PX - 2.2, -70], [PX + 2.2, -29], [-18, PY + 2.2], [-4, PY - 2.2], [20, PY + 2.2], [31, PY - 2.2], [PX + 2.2, -62], [PX - 2.2, -37]]
      .map(c => ({ t: 'farola', c, tam: [0.3, 0.3], alto: 4.0 })),
    ...serie(-21, 33, 9).flatMap((x, i) => [{ t: 'arbol', c: [x, -72.5], tam: [1, 1], alto: 6.4 + (i % 3) * 0.6, copa: 2.3, k: i }, { t: 'arbol', c: [x + 4, -26.4], tam: [1, 1], alto: 6.0 + (i % 2) * 0.8, copa: 2.1, k: i + 3 }]),
    ...serie(-66, -32, 8.5).flatMap((y, i) => [{ t: 'arbol', c: [-21.5, y], tam: [1, 1], alto: 6.6, copa: 2.3, k: i + 1 }, { t: 'arbol', c: [32.5, y], tam: [1, 1], alto: 6.2, copa: 2.2, k: i + 5 }]),
    ...[[-12, -40, 7.6], [-3, -34, 6.8], [-9, -56, 7.2], [1.5, -64, 7.8], [17, -39, 7.4], [25, -33, 6.6], [16, -60, 7.8], [26, -66, 7.0], [22, -55, 6.4], [-15, -31, 6.2]]
      .map(([x, y, a], i) => ({ t: 'arbol', c: [x, y], tam: [1, 1], alto: a, copa: a * 0.36, k: i + 2, luz: i % 2 === 0 })),

    // ── El predio ──
    // Árboles de banqueta, faroles y bancas de la plaza
    ...[-9.5, -2.6, 15.2, 22.4].map((x, i) => ({ t: 'arbol', c: [x, -11.6], tam: [1, 1], alto: 6.2, copa: 2.1, k: i, luz: true })),
    ...[-6.0, 1.3, 11.5, 19.0].map(x => ({ t: 'farola', c: [x, -9.6], tam: [0.3, 0.3], alto: 3.6 })),
    { t: 'banca', r: [-7.0, -9.2, -5.0, -8.7], cara: 'S' }, { t: 'banca', r: [-3.0, -9.2, -1.0, -8.7], cara: 'S' },
    { t: 'banca', r: [16.0, -9.2, 18.0, -8.7], cara: 'S' }, { t: 'banca', r: [21.0, -9.2, 23.0, -8.7], cara: 'S' },
    // Jardines laterales: dos hileras de árboles entre la barda y el edificio
    ...rep(6, i => ({ t: 'arbol', c: [i % 2 ? -8.2 : -5.6, 3.6 + i * 6.4], tam: [1, 1], alto: 6.8 + (i % 3) * 0.7, copa: 2.3, k: i + 1, luz: i % 2 === 0 })).filter((_, i) => i !== 1 && i !== 2),   // ahí va el patio de transformadores y baterías
    ...rep(6, i => ({ t: 'arbol', c: [esp(i % 2 ? -8.2 : -5.6), 3.6 + i * 6.4], tam: [1, 1], alto: 6.8 + ((i + 1) % 3) * 0.7, copa: 2.3, k: i + 4, luz: i % 2 === 0 })),
    ...[2.4, 8.4, 14.4].map((x, i) => ({ t: 'arbol', c: [x, 37.4], tam: [1, 1], alto: 7.4, copa: 2.5, k: i + 2, luz: true })),
    ...rep(3, i => ({ t: 'banca', r: [-3.6, 5.5 + i * 7, -3.1, 7.5 + i * 7], cara: 'O' })).filter((_, i) => i !== 1),
    ...rep(3, i => ({ t: 'banca', r: [esp(-3.1), 5.5 + i * 7, esp(-3.6), 7.5 + i * 7], cara: 'E' })),
    // Terraza del café, al atardecer
    ...[3.2, 8.4, 13.6].flatMap(x => [{ t: 'mesaCafe', c: [x, 28.3], tam: [0.8, 0.8] }, { t: 'sombrilla', c: [x, 28.3], tam: [2.6, 2.6] }]),
    ...[0.2, 16.6].map(x => ({ t: 'farola', c: [x, 30.4], tam: [0.3, 0.3], alto: 3.2 })),
    // Balizas bajas en los andadores laterales y proyectores al pie de los espejos de agua
    ...rep(5, i => ({ t: 'baliza', c: [-2.2, 3 + i * 5.2], tam: [0.2, 0.2] })), ...rep(5, i => ({ t: 'baliza', c: [esp(-2.2), 3 + i * 5.2], tam: [0.2, 0.2] })),
    ...[1.5, 6.0, 10.8, 15.3].map(x => ({ t: 'baliza', c: [x, 31.6], tam: [0.2, 0.2] })),
  ],
};
