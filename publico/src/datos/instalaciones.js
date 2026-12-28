// ─────────────────────────────────────────────────────────────────────────────
//  INSTALACIONES · agua, agua caliente, drenaje, lluvia y contra incendio
//  Mismo marco que la planta (x, y en metros). Es un prediseño: fija el acomodo
//  y el orden de magnitud; el cálculo fino lo cierra el proyecto ejecutivo.
//
//  Las reglas con las que se trazó todo (por eso hay tan poco que mantener):
//   1. Las bajantes son verticales de la azotea al sótano: ni un quiebre.
//   2. Ningún tubo va ahogado en la losa ni cuelga del plafón del vecino:
//      cada mueble desagua por el muro, dentro de su propio departamento.
//   3. Del mueble a la bajante hay menos de 2 m, con 2 % de pendiente.
//   4. La grasa (cocinas) baja por su propia columna, lejos de los excusados.
//   5. Todo lo que está arriba de la calle sale por gravedad. Solo se bombea
//      lo que cae en los sótanos.
//   6. Cada departamento se cierra y se mide desde el pasillo, sin entrar.
//   7. El agua se filtra y se suaviza antes de guardarla: sin sarro no hay
//      tubos tapados ni calentadores quemados.
// ─────────────────────────────────────────────────────────────────────────────
import { E, niveles } from './edificio.js';
import { CALOR } from './alberca.js';

// Criterios de diseño (cámbialos y la ficha se recalcula sola)
export const AGUA = {
  habitantes: 5,        // por departamento, para diseño: 2 recámaras × 2 + 1
  dotacion: 150,        // litros por habitante al día
  servicios: 7000,      // litros al día: amenidades, albercas, riego, tienda y café
  tirante: 2.70,        // profundidad del agua en la cisterna, m
  incendio: 5,          // litros de reserva por m² construido
  caliente: 40,         // litros de agua a 60 °C por habitante al día
  tanques: 3, tanque: 2500,          // tanques de agua caliente en la azotea, litros cada uno
  bombasCalor: 4, kW: 18,            // bombas de calor (una siempre de reserva)
  presion: 3.0,         // kg/cm² que recibe cada departamento, del piso 1 al 11
  residual: 2.0,        // kg/cm² que debe sobrar arriba, antes de la reductora
  muebles: 20,          // unidades mueble por departamento: dos baños y medio, cocina y lavandería
  bombas: 3, hp: 15,    // equipo de presión: dos trabajan (con variador) y una descansa
  guarda: 60, entrega: 50, calle: 22,   // °C: el tanque, la llave y la cisterna
  cop: 3.5,             // lo que rinde una bomba de calor: 3.5 de calor por 1 de luz
};

// Cisterna: tres celdas independientes. Se vacía y se lava una mientras las otras dan servicio.
export const CELDAS = [
  { id: 'c1', nombre: 'Cisterna · celda 1', r: [0.95, 17.65, 6.75, 24.15], registro: 2.30 },
  { id: 'c2', nombre: 'Cisterna · celda 2', r: [7.00, 17.65, 12.80, 24.15], registro: 8.40 },
  { id: 'ci', nombre: 'Reserva contra incendio', r: [13.05, 17.65, 15.90, 24.15], registro: 13.25, incendio: true },
];
const m3 = c => (c.r[2] - c.r[0]) * (c.r[3] - c.r[1]) * AGUA.tirante;

// Los números del prediseño
// Hora pico: cuánta agua pide el edificio a la vez (método de Hunter) y qué bombas hacen falta para subirla
function pico(deptos, kg) {
  const um = deptos * AGUA.muebles + 120, gasto = 0.1163 * um ** 0.6875;               // litros por segundo
  const kW = 9.81 * gasto * kg * 10 / 0.65 / 1000;                                     // potencia en la flecha, con bombas al 65 %
  return { um, gasto, kWBombeo: kW, kWBomba: AGUA.hp * 0.746, bombasNecesarias: Math.ceil(kW / (AGUA.hp * 0.746)) };
}
// Agua caliente: cuántas horas al día trabajan las bombas de calor (con una de reserva) y cuánto tarda en salir caliente
function calor(hab) {
  const kWh = l => l * 4.186 * (AGUA.guarda - AGUA.calle) / 3600, kW = (AGUA.bombasCalor - 1) * AGUA.kW;
  const ramal = 10.5 * 0.113;                                                           // litros en la línea más larga, del colector a la regadera (PEX de 16 mm)
  return { horasCalor: kWh(hab * AGUA.caliente) / kW, recuperacion: kWh(AGUA.tanques * AGUA.tanque) / kW, kWLuzCalor: kW / AGUA.cop, espera: ramal / 0.13 };
}

export function calculo(e = E) {
  const deptos = e.pisos * 4, hab = deptos * AGUA.habitantes;
  const diario = (hab * AGUA.dotacion + AGUA.servicios) / 1000;                       // m³ al día
  const consumo = CELDAS.filter(c => !c.incendio).reduce((s, c) => s + m3(c), 0);
  const reserva = CELDAS.filter(c => c.incendio).reduce((s, c) => s + m3(c), 0);
  const lista = niveles(e), area = e.planta.ancho * e.planta.largo * (lista.length - 1.5);   // sin la cubierta y con media planta de cisterna
  const fondo = lista[0].y0, cima = lista.at(-1).y0 + 1;
  const columna = cima - fondo;                                                       // m de agua que hay que subir
  return {
    deptos, hab, diario, consumo, reserva, total: consumo + reserva, dias: consumo / diario,
    area, reservaMinima: area * AGUA.incendio / 1000,
    columna, bombeo: columna / 10 + AGUA.residual + 1.0,                              // kg/cm² a la salida de las bombas (1 de pérdidas)
    caliente: hab * AGUA.caliente, almacenCaliente: AGUA.tanques * AGUA.tanque,
    ...pico(deptos, columna / 10 + AGUA.residual + 1.0), ...calor(hab),
  };
}

// Columnas (bajantes) de un departamento; se repiten, espejadas, en los otros tres.
// Cada departamento tiene las suyas: ninguna atraviesa el muro que lo separa del vecino.
//   p = bajante · v = su ventilación
export const COLUMNAS = {
  banos:   { p: [2.62, 6.07], v: [2.45, 6.07] },        // dentro del muro técnico, entre los dos baños
  medio:   { p: [4.625, 10.82], v: [4.625, 10.66] },    // esquina del medio baño, contra el núcleo
  lavado:  { p: [8.12, 8.97], v: [7.82, 8.97] },        // ducto de servicio, pegado al fondo del elevador
  cocina:  { p: [8.25, 1.45], v: [8.25, 1.72] },        // ducto al final de la cocina, junto al refrigerador
  pluvial: { p: [4.445, 0.36] },                        // dentro de la pilastra de ladrillo de la fachada
};

// Ducto del núcleo: sube y baja todo lo común. Se abre desde el cuarto de medidores de cada piso.
export const DUCTO = [4.20, 12.90, 4.80, 13.59];
export const NUCLEO_TUBOS = {
  retro: [4.50, 13.52],        // retrolavado de las albercas: sube del podio del rooftop al tanque de riego
  fria: [4.34, 13.20],         // columna de agua fría: una sola para todo el edificio
  llenado: [4.30, 13.02],      // la toma de la calle baja a la cisterna (solo sótanos)
  caliente: [4.34, 13.34],     // baja de la azotea
  retorno: [4.34, 13.47],      // recirculación: el agua caliente siempre está a la puerta
  drenaje: [4.64, 13.42],      // tarjas de aseo, bodegas del rooftop y coladeras de pasillo
  sotano: [4.34, 13.40],       // coladeras de los estacionamientos: bajan al cárcamo
  ventila: [4.64, 13.08],      // por aquí respiran todas las bajantes
  impulsion: [4.52, 13.24],    // lo que bombea el cárcamo sube a la calle
  incendio: [11.40, 11.18],    // columna contra incendio, en la escalera, con gabinete en cada nivel
};

// Nivel de cisterna y cuarto de bombas: media planta, bajo el último estacionamiento.
// La otra mitad queda como terreno: no se excava de más.
export const FRENTE = 10.90;   // hasta aquí llega el terreno sin excavar
export const CISTERNA = {
  cuartos: [
    { id: 'bombas',   nombre: 'Cuarto de bombas y tratamiento', r: [0.70, 11.10, 7.25, 17.40], piso: 'concreto', nota: 'Las bombas quedan abajo del nivel del agua: nunca se descargan ni hay que cebarlas' },
    { id: 'vest',     nombre: 'Vestíbulo',                      r: [7.35, 11.10, 11.05, 13.59], piso: 'concreto' },
    { id: 'tableros', nombre: 'Tableros',                       r: [9.60, 13.70, 16.15, 15.50], piso: 'concreto' },
    { id: 'galeria',  nombre: 'Galería de válvulas',            r: [7.35, 15.60, 16.15, 17.40], piso: 'concreto', nota: 'Aquí está la bomba contra incendio, pegada a su reserva' },
    { id: 'esc',      nombre: 'Escalera',                       r: [11.15, 11.10, 16.15, 13.59], piso: 'concreto' },
    ...CELDAS.map(c => ({ id: c.id, nombre: c.nombre, r: c.r, piso: false, nota: `${Math.round(m3(c))} m³ · tirante de ${AGUA.tirante.toFixed(2)} m` })),
  ],
  muros: [
    [0.70, 17.40, 16.15, 17.65], [0.70, 17.65, 0.95, 24.40], [6.75, 17.65, 7.00, 24.40], [12.80, 17.65, 13.05, 24.40], [15.90, 17.65, 16.15, 24.40], [0.95, 24.15, 15.90, 24.40],   // vasos
    [7.25, 11.10, 7.35, 12.00], [7.25, 12.90, 7.35, 15.60],                              // bombas | vestíbulo (con su puerta)
    [9.47, 13.59, 10.10, 13.70], [11.00, 13.59, 11.15, 13.70], [9.47, 13.70, 9.60, 15.50],   // tableros (con su puerta)
    [9.47, 15.50, 10.20, 15.60], [11.10, 15.50, 16.15, 15.60],                           // tableros | galería (con su puerta)
    [11.05, 11.10, 11.15, 12.00], [11.05, 12.90, 11.15, 13.59], [11.15, 13.59, 16.15, 13.70],   // escalera
  ],
  muebles: [
    { t: 'carcamo',       r: [0.95, 12.10, 2.75, 13.70] },
    { t: 'filtro',        r: [1.05, 13.95, 1.75, 14.65] },
    { t: 'suavizador',    r: [1.00, 14.80, 1.80, 17.20], cara: 'O' },
    { t: 'hidro',         r: [3.90, 15.90, 7.10, 16.90], cara: 'S' },
    { t: 'tablero',       r: [5.30, 11.12, 6.90, 11.44], cara: 'N' },
    { t: 'bombaIncendio', r: [13.30, 15.75, 15.70, 16.75], cara: 'N' },
    { t: 'tablero',       r: [10.20, 13.72, 13.20, 14.04], cara: 'N' },
    { t: 'extintor',      r: [7.36, 13.00, 7.54, 13.40], cara: 'O' },
  ],
};

// Azotea técnica: las bombas de calor toman el aire caliente de la calle y los tanques guardan el agua a 60 °C
export const AZOTEA = {
  mampara: [1.60, 8.30, 8.60, 16.40],
  muebles: [
    ...[0, 1, 2].map(i => ({ t: 'tanqueACS', r: [2.10 + i * 1.60, 14.65, 3.40 + i * 1.60, 15.95] })),
    ...[0, 1, 2, 3].map(i => ({ t: 'bombaCalor', r: [2.00 + i * 1.60, 8.90, 3.20 + i * 1.60, 9.45], cara: 'N' })),
    ...Array.from({ length: CALOR.equipos }, (_, i) => ({ t: 'bombaCalor', r: [2.00 + i * 1.60, 11.75, 3.20 + i * 1.60, 12.30], cara: 'N' })),   // una por alberca
    { t: 'tanqueRiego', r: [7.10, 12.20, 8.20, 13.30] },
    { t: 'filtro', r: [7.35, 13.60, 7.95, 14.20] },                                  // carbón activado: le quita el cloro al agua de alberca
  ],
};

// ── Riego de las Julietas de los costados ────────────────────────────────────
// Tres fuentes, de la más limpia a la de respaldo:
//   1. el goteo de los climas de cada departamento cae directo en la reserva de sus dos jardineras
//   2. el retrolavado de las albercas sube a un tanque en la azotea pasando por carbón activado, que le quita el cloro
//   3. si faltara, el tanque se rellena solo con agua de la red
// Del tanque baja por gravedad, detrás de la celosía de ladrillo, a la jardinera más alta de cada cortina.
// Lo que sobra escurre a la jardinera de abajo por un tubito amarrado a un cable, y al final riega el jardín.
export const RIEGO = {
  bajada: [0.64, 12.05],       // detrás de la celosía de ladrillo del núcleo (y su espejo al otro costado)
  tanque: 1000,                // litros
  porMetro: 1.2,               // litros al día por metro de jardinera, en verano (estimado)
};
export function riego(e = E) {
  const k = e.costado, largo = k.jardineras.reduce((s, [a, b]) => s + b - a, 0);
  const cortinas = 4 * k.jardineras.length, jardineras = cortinas * (e.pisos + 1);
  return { cortinas, jardineras, metros: largo * 4 * (e.pisos + 1), diario: largo * 4 * (e.pisos + 1) * RIEGO.porMetro };
}
