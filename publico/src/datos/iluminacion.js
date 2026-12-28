// ─────────────────────────────────────────────────────────────────────────────
//  ILUMINACIÓN · qué lámpara va en cada lugar
//  Mismo marco que la planta (x, y en metros). Cada renglón es una familia:
//
//    foco       empotrado en plafón, haz cerrado. p = puntos · r = radio del charco de luz
//    riel       perfil lineal de LED empotrado, de a hasta b
//    cortinero  LED oculto en el plafón que baña un muro o una cortina, de a hasta b
//    cortesia   luz baja de muro (30 cm del piso) para caminar de noche sin encender nada
//
//  k: 'calido' (2700 K, donde se descansa) o 'neutro' (4000 K, donde se trabaja o se entrena).
//  Las lámparas de mesa, los colgantes y las tiras de los muebles viven en piezas.js,
//  pegadas a su mueble: si mueves la cama, su luz se va con ella.
// ─────────────────────────────────────────────────────────────────────────────

// Departamento tipo (cuadrante A; los otros tres son espejo)
export const LUZ_DEPTO = [
  // Habitación principal: tres focos de ambiente, uno de trabajo y la cortina bañada
  { t: 'foco', p: [[1.63, 1.75], [3.30, 2.79], [3.58, 3.92]] },
  { t: 'foco', p: [[3.58, 1.55]], r: 0.8 },
  { t: 'cortinero', a: [0.80, 1.315], b: [4.25, 1.315] },
  // Vestidores y baños: un foco al centro; lo demás lo hacen las tiras del clóset y el espejo
  { t: 'foco', p: [[1.47, 5.23], [1.47, 6.90], [3.05, 4.95], [3.05, 7.20]], r: 0.9 },
  { t: 'foco', p: [[3.95, 5.18], [3.95, 6.95]], r: 0.7 },                          // uno sellado (IP65) sobre cada regadera: el vidrio y el lavabo le hacían sombra
  // Habitación multiusos
  { t: 'foco', p: [[1.63, 10.38], [3.30, 9.36], [3.58, 8.22], [3.58, 10.55]] },
  // Cocina y comedor: focos sobre el paso; la isla tiene sus colgantes y la cocina su tira
  { t: 'foco', p: [[5.15, 2.30], [6.40, 2.35], [7.60, 2.35], [5.30, 3.85]] },
  // Sala: nada de luz pareja. Tres acentos, y dos bañadores para el cuadro
  { t: 'foco', p: [[5.62, 5.10], [5.62, 7.60], [6.47, 6.28]], r: 1.2 },
  { t: 'foco', p: [[7.95, 5.90], [7.95, 6.90], [7.60, 7.85]], r: 0.7 },
  // Vestíbulo, lavandería, medio baño y lobby privado
  { t: 'foco', p: [[5.20, 8.66], [6.25, 8.66], [7.60, 8.64], [5.10, 10.20], [6.58, 9.80], [6.58, 10.50]], r: 0.9 },
  { t: 'cortesia', p: [[4.52, 8.35], [5.82, 9.42], [4.37, 3.45], [4.37, 10.60]] },
];

// Núcleo del piso tipo: corredor, bicis, aseo y escalera
export const LUZ_NUCLEO = [
  { t: 'foco', p: [[6.45, 12.34], [7.45, 12.34], [8.42, 12.34], [9.40, 12.34], [10.40, 12.34]], r: 0.95 },
  { t: 'cortesia', p: [[6.90, 11.11], [9.90, 11.11], [6.90, 13.57], [9.90, 13.57]] },
  { t: 'foco', p: [[2.40, 12.00], [4.95, 12.80]], k: 'neutro' },
  { t: 'foco', p: [[12.40, 12.34], [14.90, 12.34]], k: 'neutro' },
];

// Niveles comunes: una retícula de focos por cuarto, más lo especial de cada nivel
//   paso → separación de la retícula · neutro → cuartos con luz de trabajo · sin → cuartos sin retícula
export const LUZ_NIVEL = {
  lobby: {
    paso: 2.2, neutro: ['deposito', 'mtto', 'aseo', 'esc'], sin: ['acceso'],
    extra: [
      { t: 'cortinero', a: [8.52, 1.40], b: [8.52, 10.80] }, { t: 'cortinero', a: [12.33, 1.40], b: [12.33, 10.80] },   // foseado: los muros del lobby bañados
      { t: 'foco', p: [[10.40, 2.20], [10.40, 8.60], [9.40, 5.40], [11.40, 5.40]], r: 1.4 },
      { t: 'riel', a: [5.20, 2.60], b: [5.20, 9.80] },                                                                  // pasillo de la tienda
    ],
  },
  amenidades: {
    paso: 2.2, neutro: ['cardio', 'piernas', 'spin', 'cowork', 'j1', 'j2', 'j3', 'aseo', 'esc'], sin: ['cine', 'yoga1', 'yoga2', 'gym'],
    extra: [
      { t: 'cortinero', a: [12.47, 1.30], b: [16.15, 1.30] }, { t: 'cortinero', a: [0.70, 8.02], b: [4.35, 8.02] },    // yoga: solo luz indirecta
      { t: 'foco', p: [1.9, 3.4, 4.9, 6.4].flatMap(y => [[5.30, y], [7.72, y]]), k: 'neutro', r: 1.2 }, { t: 'foco', p: [[5.10, 8.50], [8.30, 8.40], [9.70, 8.40]], r: 1.2 },   // sala de fuerza: focos a los lados del plafón de listones
      { t: 'foco', p: [[14.30, 2.40], [2.50, 9.50]], r: 1.5 },
      { t: 'cortesia', p: [[12.47, 21.40], [12.47, 22.40], [16.18, 21.40], [16.18, 22.40]] },                           // cine: luz de pasillo
    ],
  },
};

// Parque y rooftop: afuera la luz es baja; bajo techo (vestíbulo, bodegas, escalera) hacen falta focos, con sensor de presencia
export const LUZ_PARQUE = [
  { t: 'foco', p: [[5.30, 12.34], [8.42, 12.34], [10.30, 12.34]], r: 1.1 },
  { t: 'foco', p: [[2.20, 12.00], [12.40, 12.34], [14.90, 12.34]], k: 'neutro', r: 1.2 },
];
export const LUZ_ROOFTOP = [
  { t: 'foco', p: [[2.30, 11.70], [4.60, 11.70], [6.90, 12.34], [9.90, 12.34]], r: 1.1 },
  { t: 'foco', p: [[12.40, 12.34], [14.90, 12.34]], k: 'neutro', r: 1.2 },
];

// Cisterna y cuarto de bombas: luz de trabajo
export const LUZ_CISTERNA = [
  ...[12.4, 14.6, 16.5].map(y => ({ t: 'riel', a: [1.60, y], b: [6.40, y], k: 'neutro' })),
  { t: 'riel', a: [8.20, 16.50], b: [15.40, 16.50], k: 'neutro' }, { t: 'riel', a: [10.40, 14.70], b: [15.40, 14.70], k: 'neutro' },
  { t: 'foco', p: [[9.20, 12.34], [3.85, 20.90], [9.90, 20.90], [14.45, 20.90]], k: 'neutro', r: 2.4 },
];

// Estacionamiento: líneas de LED neutro sobre el pasillo, una cada 3 m, y un punto sobre cada cajón
export const LUZ_ESTACIONAMIENTO = [
  ...[1.6, 4.6, 7.6].map(y => ({ t: 'riel', a: [6.60, y], b: [10.20, y], k: 'neutro' })),
  ...[16.6, 19.6, 22.6].map(y => ({ t: 'riel', a: [6.60, y], b: [10.20, y], k: 'neutro' })),
  ...[10.2, 12.3, 14.4].map(y => ({ t: 'riel', a: [2.20, y], b: [6.00, y], k: 'neutro' })),
  { t: 'foco', p: [[3.2, 1.7], [3.2, 4.2], [3.2, 6.7], [3.2, 17.9], [3.2, 20.4], [3.2, 22.9], [13.7, 7.35], [13.7, 17.0]], k: 'neutro', r: 2.2 },   // un punto sobre cada cajón
];
