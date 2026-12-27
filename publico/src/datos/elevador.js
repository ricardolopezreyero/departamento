// ─────────────────────────────────────────────────────────────────────────────
//  ELEVADORES · medidas, detalles de la cabina y qué tan rápido llegan.
//  Lo usan el modelo 3D, la app del residente y el simulador (herramientas/elevadores.mjs): un solo dato para los tres.
//  Dos cabinas de paso: puertas en los dos costados, muros completos al frente y al fondo.
// ─────────────────────────────────────────────────────────────────────────────
import { E, niveles } from './edificio.js';

export const ELEVADOR = {
  carga: 630, personas: 8,                         // kg
  velocidad: 1.75, aceleracion: 0.8,               // m/s y m/s²
  abre: 2.0, cierra: 2.5, espera: 5, entrega: 45,  // segundos. `entrega`: la puerta espera a que dejen el paquete, y se regresa solo al lobby
  descanso: 60,                                    // sin llamadas, a los 60 s se va a esperar donde lo van a pedir
  cabina: { x: 0.25, y: 0.205, largo: 1.40, fondo: 1.10, alto: 2.40 },   // `x`, `y`: lo que queda entre la cabina y el cubo; ahí van puertas, rieles y contrapeso
  puerta: { y: [0.28, 1.23], alto: 2.13 },         // hueco en el costado, medido desde el fondo del cubo
  // Hacia dónde abre en cada nivel (O = poniente, E = oriente), como en los planos
  abre_en: { estacionamiento: 'E', lobby: 'E', amenidades: 'O', depto: 'OE', parque: 'OE', rooftop: 'OE' },
  // Lo que casi nadie pone. Alturas sobre el piso, en metros
  detalles: {
    banca: { ancho: 1.00, fondo: 0.34, alto: 0.46 },   // se dobla contra el muro y baja lento: con la banca arriba cabe una silla de ruedas
    espejo: [0.92, 2.12],                              // con luz a los lados de la cara, no desde arriba
    ganchos: 1.12,                                     // tres, para bolsas
    repisa: 1.26,                                      // café, llaves o celular; con borde para que no se resbalen
    correa: 0.72,                                      // para la correa de tu mascota
    alto: 2.05,                                        // vestido o traje: libre hasta el piso
    teclado: [0.92, 1.82],
  },
  boton: { alto: 1.42 },                               // el de adentro del departamento, junto a la puerta doble
};

export const PARADAS = niveles(E).filter(n => !['cisterna', 'cubierta'].includes(n.tipo));
const ALTURA = Object.fromEntries(PARADAS.map(n => [n.id, n.y0]));
export const existe = id => id in ALTURA;

// Segundos de un piso a otro, sin puertas: arranca, corre y frena
export function trayecto(de, a, e = ELEVADOR) {
  const d = Math.abs(ALTURA[a] - ALTURA[de]), v = e.velocidad, c = e.aceleracion;
  return d === 0 ? 0 : d >= v * v / c ? d / v + v / c : 2 * Math.sqrt(d / c);
}
// Cada elevador abre en los lobbies privados de dos departamentos: el 1 en A y B, el 2 en C y D
export const carroDe = letra => ('AB'.includes(letra) ? 1 : 2);
// Dónde espera cuando nadie lo pide: en la mañana la gente baja; el resto del día llega
export const dondeEspera = hora => (hora >= 5 && hora < 11 ? 'P6' : 'L');
