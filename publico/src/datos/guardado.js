// ─────────────────────────────────────────────────────────────────────────────
//  GUARDADO · dónde cabe todo en un departamento de 88 m²
//
//  Una sola idea: el techo está a 3.00 m y los muebles se quedaban en 2.00 o 2.40.
//  Ese aire de arriba era espacio pagado y sin usar. Ahora todo mueble de guardar
//  va de piso a techo.
//
//  Reglas
//   1. De piso a techo. Arriba de 2.25 m va el maletero: lo que se usa una vez al año.
//   2. Lo de diario queda entre 0.40 y 1.90 m: a la mano, sin agacharse ni subirse.
//   3. Para colgar, 60 cm de fondo: el gancho entra derecho y la puerta cierra.
//   4. Ningún mueble estorba una puerta, un apagador ni un registro.
//   5. Herraje triple: lo que carga, carga con tres apoyos o más. Si fallan dos,
//      el mueble sigue funcionando mientras llega quien lo arregla.
//   6. Adentro hay luz: prende sola al abrir y se puede apagar con su botón.
//
//  Las medidas de cada mueble están en departamento.js; su forma, en piezas.js.
// ─────────────────────────────────────────────────────────────────────────────

import { E } from './edificio.js';
import { DEPARTAMENTO } from './departamento.js';

export const TECHO = E.entrepiso - E.losa - E.piso.camara - E.piso.plafon;     // 3.00 m de piso a plafón

export const MUEBLE = {
  zoclo: 0.08,                // rodapié remetido: ahí va la tira de luz de noche
  maletero: 2.25,             // de aquí para arriba, lo de temporada
  tope: TECHO - 0.01,         // el mueble llega al plafón; la junta se tapa con una moldura lisa
  tablero: 0.018,
};

// Herraje triple: nunca menos de tres apoyos, y más mientras más alta o más larga sea la pieza
export const HERRAJE = {
  bisagras: alto => (alto <= 1.0 ? 3 : alto <= 1.7 ? 4 : 5),             // por puerta
  soportes: largo => Math.max(3, Math.ceil(largo / 0.45) + 1),          // del tubo de colgar
  pernos: 6,                                                             // por entrepaño: tres de cada lado
  notas: [
    ['Bisagras', 'Tres en cada puerta chica, cuatro en las medianas y cinco en las de piso a 2.25 m. De cierre suave, de acero niquelado.'],
    ['Correderas', 'De extensión total, de tres tramos: el cajón sale completo. Para 45 kg, el triple de lo que pesa un cajón lleno de ropa.'],
    ['Tubos de colgar', 'Ovalados de acero, con un soporte cada 45 cm o menos: tres como mínimo, aunque el módulo sea corto.'],
    ['Entrepaños', 'Sobre seis pernos metálicos, tres de cada lado, no sobre cuatro.'],
    ['Muebles altos de pared', 'Colgados de un riel continuo de acero, atornillado a cada 30 cm, no de dos ménsulas.'],
  ],
};

export const ACABADOS = [
  ['Cuerpo', 'Tablero contrachapado de 18 mm con cara de melamina clara: no se hincha con la humedad y se limpia con un trapo.'],
  ['Frentes', 'Chapa natural con barniz mate de poliuretano: roble en vestidores, despensa y lavandería; nogal en los muros de tele y la entrada. Cantos de 2 mm.'],
  ['Jaladeras', 'Barra de bronce oscuro, atornillada por dentro con dos tornillos pasados.'],
  ['Zoclo', 'De aluminio, remetido 5 cm: el trapeador no moja la madera.'],
  ['Luz', 'Tira de LED cálida (2700 K) empotrada en un canal de aluminio, con sensor de puerta y un botón para dejarla apagada.'],
];

// Cuánto se guardaba antes, con las mismas reglas de medir (volumen bruto de mueble, en m³):
//   cuatro clósets de 40 cm × 2.40 m ........ 6.14      alacena de 32 cm × 2.40 m ........ 1.66
//   cocina ................................... 1.26      credenza de la tele ............... 0.17
//   dos libreros de 22 cm × 2.00 m ........... 1.30      burós y lavabos ................... 0.88
// De los 6.2 m de tubo que había, 1.5 m quedaban atravesados en las puertas de los vestidores.
export const ANTES = { m3: 11.4, tubo: 6.2, tuboUtil: 4.7 };

// Módulos de un clóset: cuántos caben y qué lleva cada uno
export function modulosCloset(m, L) {
  const util = L - (m.ciego || 0), n = Math.max(1, Math.round(util / 0.5));
  const plan = m.plan || ['doble', 'cajones', 'largo'];
  return { n, w: util / n, plan: Array.from({ length: n }, (_, i) => plan[i % plan.length]) };
}

const NICHO = 1.80 - 0.62;                                                      // alto del nicho de la pantalla: eso no guarda

export function guardado(variante = 'A') {
  const lista = [...DEPARTAMENTO.muebles, ...DEPARTAMENTO.variantes[variante].muebles];
  const filas = new Map(), suma = (k, v) => filas.set(k, (filas.get(k) || 0) + v);
  let tubo = 0, cajones = 0;
  for (const m of lista) {
    if (!m.r) continue;
    const [x1, y1, x2, y2] = m.r, alX = m.cara === 'N' || m.cara === 'S', L = alX ? x2 - x1 : y2 - y1, D = alX ? y2 - y1 : x2 - x1, area = L * D;
    if (m.t === 'closet' || m.t === 'torre') {
      const { w, plan } = modulosCloset(m, L), entrada = plan.includes('abrigos'), servicio = plan.includes('limpieza');
      suma(entrada ? 'Clóset de entrada' : servicio ? 'Lavandería' : 'Clósets de los vestidores', area * TECHO);
      for (const t of plan) { tubo += t === 'doble' ? 2 * w : t === 'largo' || t === 'cajones' ? w : 0; if (t === 'cajones' || t === 'comoda') cajones += 4; }
      tubo += m.ciego || 0;
    } else if (m.t === 'muebleTele') {
      const [a, b] = m.torres || [0, 0], bahia = L - a - b;
      suma('Muros de tele: sala y recámaras', area * TECHO - bahia * D * NICHO); cajones += 2 * Math.max(1, Math.round(bahia / 0.60));
    } else if (m.t === 'alacena') { suma('Despensa', area * TECHO - 0.60 * D * 1.10); cajones += Math.max(1, Math.round((L - 0.60) / 0.45)) + 1; }
    else if (m.t === 'puente') suma('Puentes sobre las camas', area * (MUEBLE.tope - MUEBLE.maletero));
    else if (m.t === 'gabinete') suma(m.barra ? 'Lavandería' : 'Burós, lavabos y gabinetes de baño', area * ((m.z1 || MUEBLE.maletero) - (m.z0 || 1.40)));
    else if (m.t === 'cocina') suma('Cocina', (L - 0.62) * (0.61 * 0.76 + 0.34 * 0.80) + 0.62 * D * (MUEBLE.tope - 1.95));
    else if (m.t === 'lavadoras') suma('Lavandería', area * (MUEBLE.tope - 1.76));
    else if (m.t === 'cama') { suma('Cajones bajo las camas', L * (D - 0.10) * 0.20); cajones += 5; }
    else if (m.t === 'buro') { suma('Burós, lavabos y gabinetes de baño', area * 0.38); cajones += 1; }
    else if (m.t === 'lavabo') suma('Burós, lavabos y gabinetes de baño', area * 0.50 + L * 0.13 * 0.85);
  }
  const m3 = [...filas.values()].reduce((a, b) => a + b, 0);
  return { filas: [...filas].sort((a, b) => b[1] - a[1]), m3, tubo, cajones, antes: ANTES, veces: m3 / ANTES.m3, techo: TECHO };
}
