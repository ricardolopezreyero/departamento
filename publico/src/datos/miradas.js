// ─────────────────────────────────────────────────────────────────────────────
//  MIRADAS · los mejores ángulos del proyecto, cada uno con su link
//  https://departamento.capitaltorreon.com/#sala  abre el modelo parado ahí.
//
//  `de` = dónde estás parado, `a` = a dónde miras: [nivel, x, y, altura], en
//  metros, marco de la planta tipo. La altura va sobre el piso del nivel, o
//  sobre la calle si el nivel es null. `fov` = qué tan abierto es el lente.
//  `adentro` prende la luz de ese piso sin quitarle el techo; `nivel` lo destapa.
// ─────────────────────────────────────────────────────────────────────────────
export const MIRADAS = {
  // El edificio
  edificio:     { titulo: 'El edificio al atardecer',        de: [null, 52, -46, 17], a: [null, 5, 8, 27], fov: 50, hora: 18.7 },
  entrada:      { titulo: 'La entrada, llegando a pie',      de: [null, 3, -15, 1.8], a: [null, 9, 1, 4.5], fov: 58, hora: 18.9 },
  parque:       { titulo: 'Desde la fuente del parque',      de: [null, 8.4, -58, 2.2], a: [null, 8.4, 0, 19], fov: 56, hora: 18.6 },
  corona:       { titulo: 'La corona del edificio',          de: [null, 32, -23, 57], a: [null, 9, 8, 49], fov: 36, hora: 18.7 },
  terrazas:     { titulo: 'Las terrazas y sus celosías',     de: [null, 20, -16, 27], a: [null, 8.5, 2, 26], fov: 40, hora: 18.5 },
  julietas:     { titulo: 'Las cortinas de Julietas',        de: [null, 30, 2, 12], a: [null, 15, 12, 26], fov: 52, hora: 9.5 },
  noche:        { titulo: 'El edificio de noche',            de: [null, -34, -36, 66], a: [null, 9, 8, 31], fov: 44, hora: 20.4 },
  corte:        { titulo: 'El edificio por dentro',          cortes: { x: [9.025] }, de: [null, 56, 5, 47], a: [null, 9, 12.3, 41], fov: 34, hora: 18.6 },
  // El departamento
  sala:         { titulo: 'La sala',                         adentro: 'P6', de: ['P6', 8.0, 7.9, 1.6], a: ['P6', 4.9, 4.6, 1.2], fov: 62, hora: 10.5 },
  'sala-noche': { titulo: 'La sala de noche',                adentro: 'P6', de: ['P6', 7.35, 4.0, 1.6], a: ['P6', 5.5, 7.6, 1.2], fov: 64, hora: 19.6 },
  cocina:       { titulo: 'La cocina con isla',              adentro: 'P6', de: ['P6', 4.9, 4.9, 1.6], a: ['P6', 7.8, 1.6, 1.0], fov: 60, hora: 10.5 },
  recamara:     { titulo: 'La recámara principal',           adentro: 'P6', de: ['P6', 4.1, 4.1, 1.6], a: ['P6', 1.0, 1.9, 1.0], fov: 62, hora: 10.5 },
  'recamara-tele': { titulo: 'La recámara y su terraza',     adentro: 'P6', de: ['P6', 0.9, 4.1, 1.6], a: ['P6', 4.2, 2.0, 1.2], fov: 62, hora: 10.5 },
  closet:       { titulo: 'El clóset abierto, con su luz',   nivel: 'P6', abrir: true, cortes: { z: [7.30] }, de: ['P6', 1.9, 11.4, 2.3], a: ['P6', 1.5, 6.4, 1.5], fov: 42, hora: 10.5 },
  'departamento-noche': { titulo: 'El departamento de noche', nivel: 'P6', de: ['P6', 3.2, -6.4, 13.6], a: ['P6', 4.4, 5.0, 0.6], fov: 40, hora: 19.6 },
  boton:        { titulo: 'El elevador se pide desde adentro', adentro: 'P6', de: ['P6', 5.36, 8.10, 1.6], a: ['P6', 5.50, 9.24, 1.50], fov: 40, hora: 18.4 },
  // Lo que comparten
  elevador:     { titulo: 'El elevador te recibe abierto',   adentro: 'L', de: ['L', 11.15, 10.55, 1.6], a: ['L', 8.4, 9.95, 1.15], fov: 58, hora: 18.4 },
  'elevador-banca':   { titulo: 'La banca y el espejo',      adentro: 'L', cortes: { z: [10.40] }, de: ['L', 8.42, 13.6, 1.35], a: ['L', 8.42, 9.6, 1.20], fov: 34, hora: 18.4 },
  'elevador-teclado': { titulo: 'El teclado y los ganchos',  adentro: 'L', personas: true, cortes: { z: [9.85, true] }, de: ['L', 8.42, 6.7, 1.35], a: ['L', 8.42, 10.6, 1.20], fov: 34, hora: 18.4 },
  ayuda:        { titulo: 'El cuadro para pedir ayuda',      adentro: 'P6', cerca: true, de: ['P6', 8.05, 13.05, 1.6], a: ['P6', 9.00, 11.10, 1.45], fov: 54, hora: 18.4 },
  monitores:    { titulo: 'La oficina del administrador',    adentro: 'L', de: ['L', 14.05, 16.55, 1.62], a: ['L', 14.80, 14.00, 1.02], fov: 56, hora: 10.5 },
  atardecer:    { titulo: 'El mirador del atardecer',        adentro: 'PQ', de: ['PQ', 8.4, 19.3, 1.9], a: ['PQ', 7.4, 24.5, 1.45], fov: 64, hora: 18.4 },
  amanecer:     { titulo: 'El mirador del amanecer',         adentro: 'PQ', de: ['PQ', 2.9, 5.3, 1.65], a: ['PQ', 1.7, 0, 1.45], fov: 62, hora: 6.7 },
  alberca:      { titulo: 'La alberca del rooftop',          de: ['RT', 15.7, 4.5, 1.7], a: ['RT', 9.6, 2.1, 0.95], fov: 62, hora: 18.4 },
  'alberca-dentro': { titulo: 'Desde el agua, a la altura de los ojos', de: ['RT', 9.0, 1.7, 1.36], a: ['RT', 14.2, 4.6, 1.05], fov: 66, hora: 18.4 },
  'alberca-alturas': { titulo: 'La alberca a la altura de los ojos', personas: true, cortes: { z: [1.90, true] }, de: ['RT', 4.6, -7.4, 1.35], a: ['RT', 4.6, 4.0, 0.80], fov: 36, hora: 10.5 },
  'rooftop-aereo': { titulo: 'Las terrazas del rooftop',     nivel: 'RT', de: ['RT', 21, -9, 10], a: ['RT', 10.6, 5.0, 0], fov: 44, hora: 18.7 },
  'terraza-atardecer': { titulo: 'La terraza del atardecer', de: ['RT', 12.9, 17.2, 1.65], a: ['RT', 10.7, 24.3, 0.5], fov: 68, hora: 18.4 },
  cafe:         { titulo: 'El café, con vista al jardín',    adentro: 'L', de: ['L', 8.4, 15.9, 1.65], a: ['L', 8.0, 23.4, 1.05], fov: 66, hora: 10 },
};
