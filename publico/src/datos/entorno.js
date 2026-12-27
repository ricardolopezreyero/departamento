// ─────────────────────────────────────────────────────────────────────────────
//  ENTORNO · lo que rodea al edificio (propuesta; el terreno real mandará)
//  Mismo marco que la planta: x 0 → 16.85, y 0 → 24.60. Lo que queda fuera de
//  esos números es el terreno. Las alturas se miden desde la banqueta.
//
//  Todo aquí trabaja para el silencio:
//   · el edificio se remete de la calle detrás de una plaza
//   · dos espejos de agua con borbollones tapan el ruido del tráfico
//   · una barda de ladrillo con seto encierra los jardines laterales
//   · pasto y árboles en vez de pavimento, que rebota el sonido
// ─────────────────────────────────────────────────────────────────────────────
const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i));
const ANCHO = 16.85, esp = x => ANCHO - x;                 // espejo oriente–poniente

export const ENTORNO = {
  // Superficies: material, rectángulo y altura sobre la banqueta
  superficies: [
    { mat: 'asfalto', r: [-16.5, -21.0, 33.35, -13.5], h: 0.02 },      // calle
    { mat: 'adoquin', r: [-12.0, -13.5, 28.85, 0.09], h: 0.15 },       // banqueta y plaza de acceso
    { mat: 'adoquin', r: [-1.5, 0.09, 0.50, 24.60], h: 0.15 },         // andadores laterales
    { mat: 'adoquin', r: [16.35, 0.09, 18.35, 24.60], h: 0.15 },
    { mat: 'adoquin', r: [-1.5, 24.60, 18.35, 31.0], h: 0.15 },        // terraza del café
    { mat: 'pasto', r: [-10.95, 0.34, -1.5, 41.0], h: 0.10 },          // jardines laterales
    { mat: 'pasto', r: [18.35, 0.34, 27.80, 41.0], h: 0.10 },
    { mat: 'pasto', r: [-1.5, 31.0, 18.35, 41.0], h: 0.10 },           // jardín del fondo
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
    // Árboles de banqueta, faroles y bancas de la plaza
    ...[-9.5, -2.6, 15.2, 22.4].map((x, i) => ({ t: 'arbol', c: [x, -11.6], tam: [1, 1], alto: 6.2, copa: 2.1, k: i })),
    ...[-6.0, 1.3, 11.5, 19.0].map(x => ({ t: 'farola', c: [x, -9.6], tam: [0.3, 0.3], alto: 3.6 })),
    { t: 'banca', r: [-7.0, -9.2, -5.0, -8.7], cara: 'S' }, { t: 'banca', r: [-3.0, -9.2, -1.0, -8.7], cara: 'S' },
    { t: 'banca', r: [16.0, -9.2, 18.0, -8.7], cara: 'S' }, { t: 'banca', r: [21.0, -9.2, 23.0, -8.7], cara: 'S' },
    // Jardines laterales: dos hileras de árboles entre la barda y el edificio
    ...rep(6, i => ({ t: 'arbol', c: [i % 2 ? -8.2 : -5.6, 3.6 + i * 6.4], tam: [1, 1], alto: 6.8 + (i % 3) * 0.7, copa: 2.3, k: i + 1 })),
    ...rep(6, i => ({ t: 'arbol', c: [esp(i % 2 ? -8.2 : -5.6), 3.6 + i * 6.4], tam: [1, 1], alto: 6.8 + ((i + 1) % 3) * 0.7, copa: 2.3, k: i + 4 })),
    ...[2.4, 8.4, 14.4].map((x, i) => ({ t: 'arbol', c: [x, 37.4], tam: [1, 1], alto: 7.4, copa: 2.5, k: i + 2 })),
    ...rep(3, i => ({ t: 'banca', r: [-3.6, 5.5 + i * 7, -3.1, 7.5 + i * 7], cara: 'O' })),
    ...rep(3, i => ({ t: 'banca', r: [esp(-3.1), 5.5 + i * 7, esp(-3.6), 7.5 + i * 7], cara: 'E' })),
    // Terraza del café, al atardecer
    ...[3.2, 8.4, 13.6].flatMap(x => [{ t: 'mesaCafe', c: [x, 28.3], tam: [0.8, 0.8] }, { t: 'sombrilla', c: [x, 28.3], tam: [2.6, 2.6] }]),
    ...[0.2, 16.6].map(x => ({ t: 'farola', c: [x, 30.4], tam: [0.3, 0.3], alto: 3.2 })),
    // La calle
    { t: 'auto', c: [-4.0, -14.7], tam: [1.86, 4.50], rot: 90, color: 'autoB' },
    { t: 'auto', c: [21.5, -14.7], tam: [1.86, 4.50], rot: 90, color: 'autoA' },
    { t: 'auto', c: [9.0, -19.0], tam: [1.86, 4.50], rot: -90, color: 'autoC' },
  ],
};
