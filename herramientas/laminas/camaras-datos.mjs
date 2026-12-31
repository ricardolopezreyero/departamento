// ─────────────────────────────────────────────────────────────────────────────
//  CÁMARAS · la menor cantidad que cubre lo importante. NINGUNA dentro de un departamento ni en sus pisos:
//  solo alrededor del edificio y en lo común. Quien sube a un piso ya pasó por un elevador o una escalera con cámara.
//  Los lugares salen de probar miles de posiciones contra los muros del modelo; se dejó de agregar
//  cuando una más sumaba menos de 10 % de lo que se ve en ese nivel.
//  [x, y, hacia dónde mira en grados (0 = derecha, 90 = hacia el atardecer), qué cuida]
// ─────────────────────────────────────────────────────────────────────────────
export const LENTE = { grados: 100, reconoce: 8.6, dentro: 12, fuera: 25 };          // 2.8 mm y 4 megapixeles: hasta 8.6 m se reconoce una cara
export const CAMARAS = {
  calle: [[-0.30, -0.35, 340, 'Entrada, escalones y rampa'], [17.10, 0.20, 70, 'Costado derecho'], [17.10, 24.95, 160, 'Parte de atrás y salida del café'], [-0.35, 24.40, 250, 'Costado izquierdo y transformadores']],
  lobby: [[9.25, 8.95, 270, 'Cara de quien entra y recepción'], [4.45, 12.55, 330, 'Elevadores y escalera'], [8.05, 2.95, 165, 'Tienda y repartidores'], [15.85, 7.75, 135, 'Enfermería y farmacia'], [4.75, 23.35, 315, 'Café']],
  estacionamiento: [[4.15, 12.55, 330, 'Elevadores, escalera y bicicletas'], [2.65, 0.55, 60, 'Montacoches y cajones del frente'], [12.25, 24.25, 225, 'Cajones de atrás y bodegas']],
  amenidades: [[4.45, 12.55, 330, 'Elevadores y escalera'], [0.85, 1.45, 45, 'Cardio y fuerza'], [11.35, 10.75, 285, 'Piernas y bicicletas'], [4.75, 23.35, 315, 'Work space']],
  parque: [[5.05, 11.35, 30, 'Elevadores y escalera'], [0.85, 10.75, 315, 'Jardín y costado izquierdo'], [5.05, 1.15, 30, 'Mirador del amanecer'], [15.85, 14.05, 135, 'Jardín y costado derecho'], [12.25, 23.35, 210, 'Mirador del atardecer']],
  rooftop: [[1.15, 13.45, 315, 'Corredor, bodegas y escalera']],
  cisterna: [[7.10, 17.25, 225, 'Bombas y puerta']],
};
export const SOTANOS = 6;                                                             // en los elevadores no se agrega: la pantalla del teclado ya trae cámara
const n = (k) => CAMARAS[k].length;
export const CUANTAS = n('calle') + n('lobby') + n('estacionamiento') * SOTANOS + n('amenidades') + n('parque') + n('rooftop') + n('cisterna');
