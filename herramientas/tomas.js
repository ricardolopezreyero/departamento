// ─────────────────────────────────────────────────────────────────────────────
//  TOMAS · los renders del sitio, el portal y los anuncios.
//  Las que ya son una mirada (datos/miradas.js) llevan solo su nombre; las demás, su ajuste.
// ─────────────────────────────────────────────────────────────────────────────
const en = (nivel, de, a, fov = 68, hora = 10.5) => ({ adentro: nivel, de: [nivel, ...de], a: [nivel, ...a], fov, hora });
export const TOMAS = {
  // El edificio
  edificio: {}, entrada: {}, parque: {}, corona: {}, terrazas: {}, julietas: {}, noche: {}, corte: {},
  dia: { de: [null, 46, -44, 9], a: [null, 6, 8, 27], fov: 50, hora: 9.5 },
  portada: { de: [null, 50, -44, 13], a: [null, 21, 4, 27], fov: 50, hora: 18.75 },
  'portada-alta': { de: [null, 40, -46, 5], a: [null, 9, 8, 24], fov: 62, hora: 18.75 },
  // El departamento
  sala: { hora: 17.9 }, 'sala-noche': {}, cocina: { hora: 17.9 }, recamara: { hora: 17.9 }, 'recamara-tele': {}, closet: {}, 'departamento-noche': {},
  multiusos: en('P6', [4.1, 8.2, 1.6], [1.2, 10.2, 0.9], 68, 17.9),
  llegada: en('P6', [6.6, 10.8, 1.6], [6.3, 6.0, 1.2], 72, 18.4),
  // Amenidades
  gym: en('A', [6.05, 7.9, 1.6], [6.75, 1.2, 1.05], 68, 17.9),
  maquinas: en('A', [11.6, 7.3, 1.6], [9.7, 1.4, 0.9], 72, 17.9),
  yoga: en('A', [16.0, 3.4, 1.55], [12.8, 1.6, 0.8], 68, 8.5),
  bicicletas: en('A', [16.0, 10.7, 1.6], [11.0, 8.6, 0.8], 68, 17.9),
  workspace: en('A', [4.9, 23.1, 1.65], [10.5, 17.2, 0.9], 68, 17.9),
  juntas: en('A', [4.2, 16.8, 1.6], [1.2, 14.3, 0.9], 70, 17.9),
  cine: en('A', [15.9, 23.2, 1.6], [12.9, 20.9, 1.0], 72, 20),
  lobby: en('L', [11.9, 1.7, 1.65], [9.3, 9.0, 1.0], 70, 17.9),
  recepcion: en('L', [12.7, 4.2, 1.6], [15.2, 1.7, 0.95], 74, 17.9),
  tienda: en('L', [7.2, 9.0, 1.65], [7.1, 1.5, 1.1], 70, 17.9),
  farmacia: en('L', [13.1, 7.95, 1.6], [15.8, 10.4, 0.95], 74, 17.9),
  repartidores: en('L', [4.2, 4.2, 1.6], [1.0, 1.6, 0.9], 72, 9.5),
  cafe: { hora: 17.9 },
  elevador: {}, 'elevador-banca': {}, 'elevador-teclado': {}, boton: {},
  // Parque y rooftop
  amanecer: {}, atardecer: {}, jardin: en('PQ', [1.2, 9.8, 1.4], [8.0, 7.6, 1.3], 58, 17.6),
  columpio: en('PQ', [3.7, 4.6, 1.5], [1.7, 0.8, 1.1], 54, 6.9),
  alberca: {}, 'rooftop-aereo': {}, 'terraza-atardecer': {},
  'alberca-noche': { de: ['RT', 13.9, 4.2, 1.65], a: ['RT', 9.3, 1.5, 0.95], fov: 66, hora: 20.2 }, 'alberca-dentro': {},
  estacionamiento: en('E1', [8.4, 23.8, 1.7], [8.4, 6.0, 1.0], 66),
};

// Verticales (1080 × 1920) para anuncios y celular: mismo punto, lente más abierto
export const VERTICALES = {
  edificio: { de: [null, 43, -54, 10], a: [null, 9, 8, 38], fov: 72 }, entrada: { de: [null, 1, -22, 1.7], a: [null, 9, 4, 12], fov: 74 },
  parque: { a: [null, 8.4, 0, 34], fov: 84 }, sala: { fov: 80 }, recamara: { fov: 84 }, alberca: { de: ['RT', 12.9, 4.3, 1.8], a: ['RT', 10.2, 1.0, 0.75], fov: 80 }, maquinas: { fov: 84 }, gym: { fov: 84 },
  workspace: { fov: 82 }, amanecer: { fov: 80 }, atardecer: { fov: 82 }, 'recamara-tele': { fov: 84, hora: 19.6 }, closet: { fov: 58 }, jardin: { fov: 80 }, noche: { fov: 56 }, multiusos: { fov: 84 },
};
