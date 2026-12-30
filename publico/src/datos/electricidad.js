// ─────────────────────────────────────────────────────────────────────────────
//  ELECTRICIDAD E INTERNET · prediseño
//  Mismo marco que la planta (x, y en metros). Aquí viven las cargas, los
//  tableros con sus pastillas, los calibres y los puntos de cada circuito.
//  El trazo de cada tubo lo hace motor/cables.js a partir de estos datos.
//
//  Las reglas con las que se trazó todo (por eso hay tan poco que mantener):
//   1. La luz llega en media tensión y se baja afuera, en el patio del costado:
//      el cable grueso de baja tensión recorre menos de 8 m hasta el tablero.
//   2. Dos transformadores, uno para los departamentos y otro para lo común.
//      Si uno falla, el enlace deja al otro cargar con lo indispensable.
//   3. A los pisos sube un electroducto, no un mazo de cables: cada piso se
//      conecta con una caja enchufable y no hay nada que jalar ni que empalmar.
//   4. Luz y agua nunca comparten ducto. En el plafón los tubos eléctricos van
//      pegados a la losa, arriba del agua.
//   5. En los departamentos ningún tubo va ahogado en el piso ni ranura el muro del
//      vecino: sobre ese muro los contactos van en un zoclo técnico adosado.
//   6. Cada aparato grande tiene su propio circuito y cada circuito su pastilla.
//   7. Todo se corta, se mide y se repara desde el ducto del pasillo, sin entrar.
//   8. El edificio funciona sin baterías. Con ellas, además, aguanta los picos
//      y los apagones: su lugar ya está, afuera, junto a los transformadores.
// ─────────────────────────────────────────────────────────────────────────────
import { E } from './edificio.js';
import { LUZ_DEPTO } from './iluminacion.js';

export const RED = { volts: 220, neutro: 127, media: 13.2, fp: 0.90, caidaMax: 3 };

// Cobre THHW-LS a 75 °C: [amperes que aguanta, ohms por kilómetro]
export const CALIBRE = {
  '14': [20, 10.2], '12': [25, 6.6], '10': [35, 3.9], '8': [50, 2.56], '6': [65, 1.61], '4': [85, 1.02], '2': [115, 0.66],
  '1': [130, 0.52], '1/0': [150, 0.39], '2/0': [175, 0.33], '3/0': [200, 0.259], '4/0': [230, 0.207], '350': [310, 0.128], '500': [380, 0.095],
};
const nombreCal = c => (/^\d{3}$/.test(c) ? c + ' kcmil' : c + ' AWG');
// Corriente de una carga trifásica, y caída de tensión de un alimentador trifásico (en %)
export const amperes = (va, fases = 3) => (fases === 3 ? va / (Math.sqrt(3) * RED.volts) : va / (fases === 2 ? RED.volts : RED.neutro));
export const caida = (va, cal, metros, porFase = 1) => 100 * Math.sqrt(3) * amperes(va) * (CALIBRE[cal][1] / porFase) * metros / 1000 / RED.volts;

// ── El departamento ──────────────────────────────────────────────────────────
// Centro de carga empotrado en el muro del pasillo, del lado del lobby privado: a un paso de la puerta
// y a 4 m del ducto del piso. Debajo, el gabinete de red.
// El agua del departamento entra por el plafón en x = 7.20: el tablero queda a un lado, nunca debajo.
export const CENTRO = { r: [6.74, 10.925, 7.11, 11.03], z: [1.20, 1.95], red: { r: [6.76, 10.925, 7.09, 11.02], z: [0.40, 0.76] }, llega: 7.08, sale: 6.72 };

// Carriles del plafón (cuadrante A). Todo tubo corre por uno de estos tres y baja a plomo dentro del muro:
//   E  espina de la estancia (x fija)   ·   R  cruce a las recámaras (y fija)   ·   S  espina de las recámaras (x fija)
// Ninguno corre dentro de un muro: los cruzan de frente, por arriba de las puertas.
export const CARRIL = { E: 6.60, R: 8.05, S: 1.47, datos: 0.30, paso: 0.022, corte: 4.30 };

// Puntos: [x, y, altura, tipo]. Altura null = en el plafón.
//   c contacto doble · u contacto doble con dos cargadores USB-C · g contacto con protección de falla a tierra (baño, cocina, intemperie) · f toma de fuerza a 220 V
//   a apagador · l salida de luz · d toma de red (Cat 6A) · w repetidor wifi
const T = null;
const focos = LUZ_DEPTO.filter(a => a.t === 'foco').flatMap(a => a.p);
const luces = lado => focos.filter(([x]) => (x < 4.45) === lado).map(([x, y]) => [x, y, T, 'l']);
// Empotrados de la terraza: tres por vano, los mismos que dibuja el modelo
const F = E.fachada, VANOS = [[E.muroLateral[1], F.eje - F.pila / 2], [F.eje + F.pila / 2, E.planta.cx - F.medianera]];
const logia = v => [1, 3, 5].map(i => [VANOS[v][0] + (VANOS[v][1] - VANOS[v][0]) * i / 6, 0.56, T, 'l']);

export const CIRCUITOS = [
  { n: 1, uso: 'Alumbrado · recámaras, vestidores y baños', polos: 1, amp: 10, cal: '14', va: 460, mat: 'eLuz', puntos: [
    ...luces(true), [2.50, 1.315, T, 'l'], ...logia(0), [4.37, 3.45, 0.30, 'l'], [4.37, 10.60, 0.30, 'l'],
    [4.38, 3.43, 1.20, 'a'], [2.42, 4.33, 1.20, 'a'], [2.28, 5.34, 1.20, 'a'], [2.28, 6.79, 1.20, 'a'], [2.42, 7.80, 1.20, 'a'], [4.38, 8.72, 1.20, 'a'],
    [0.66, 1.80, 0.75, 'a'], [0.66, 3.80, 0.57, 'a'] ] },                                  // apagadores de escalera sobre los dos burós: la luz se apaga sin levantarse (el segundo, bajo el antepecho de la ventana)
  { n: 2, uso: 'Alumbrado · cocina, sala, vestíbulo y terraza', polos: 1, amp: 10, cal: '14', va: 560, mat: 'eLuz', puntos: [
    ...luces(false), [6.65, 3.34, T, 'l'], [7.26, 3.34, T, 'l'], [7.87, 3.34, T, 'l'], ...logia(1), [4.52, 8.35, 0.30, 'l'], [5.82, 9.42, 0.30, 'l'],
    [5.59, 9.23, 1.20, 'a'], [5.36, 9.23, 1.20, 'a'], [5.81, 10.85, 1.20, 'a'], [4.51, 3.45, 1.20, 'a'], [4.51, 1.40, 1.20, 'a'], [7.05, 8.08, 1.20, 'a'] ] },          // el último es el de la lavandería: afuera, junto a la puerta
  { n: 3, uso: 'Contactos · habitación principal', polos: 1, amp: 20, cal: '12', va: 1080, mat: 'eCont', puntos: [                       // uno en cada buró y otro en el escritorio, con USB-C. Los de los burós van arriba del mueble, junto al apagador: se conecta sin agacharse
    [0.66, 1.70, 0.75, 'u'], [0.66, 3.90, 0.57, 'u'], [4.38, 1.50, 1.05, 'u'], [4.38, 2.70, 1.10, 'c'], [3.20, 4.33, 0.40, 'c'], [2.28, 5.34, 0.40, 'c'] ] },
  { n: 4, uso: 'Contactos · habitación multiusos', polos: 1, amp: 20, cal: '12', va: 1260, mat: 'eCont', puntos: [                       // tres en el muro de la cabecera: en las cuatro distribuciones queda uno junto a cada buró o cuna, arriba del mueble y con USB-C
    [0.66, 8.20, 0.57, 'u'], [0.66, 9.64, 0.57, 'u'], [0.66, 10.50, 0.57, 'u'], [2.28, 6.79, 0.40, 'c'], [3.60, 10.93, 1.05, 'c'], [4.38, 9.45, 1.10, 'c'], [2.62, 7.80, 0.40, 'c'] ] },
  { n: 5, uso: 'Contactos de baños (falla a tierra)', polos: 1, amp: 20, cal: '12', va: 1500, mat: 'eCont', puntos: [
    [2.60, 5.91, 1.10, 'g'], [2.60, 6.23, 1.10, 'g'], [4.51, 10.14, 1.10, 'g'] ] },
  { n: 6, uso: 'Contactos · sala, vestíbulo y lobby privado', polos: 1, amp: 20, cal: '12', va: 1080, mat: 'eCont', puntos: [
    [4.51, 6.00, 1.10, 'c'], [4.51, 5.55, 0.78, 'c'], [4.51, 7.40, 0.40, 'c'], [8.31, 4.84, 0.40, 'c'], [8.31, 7.90, 0.40, 'c'], [5.81, 10.10, 0.40, 'c'] ] },
  { n: 7, uso: 'Cocina · barra (falla a tierra)', polos: 1, amp: 20, cal: '12', va: 1500, mat: 'eCont', puntos: [[5.95, 1.21, 1.10, 'g'], [7.05, 1.21, 1.10, 'g']] },
  { n: 8, uso: 'Cocina · isla y microondas (falla a tierra)', polos: 1, amp: 20, cal: '12', va: 1500, mat: 'eCont', puntos: [[8.31, 3.10, 0.45, 'g'], [4.51, 2.32, 1.76, 'g']] },
  { n: 9, uso: 'Refrigerador', polos: 1, amp: 20, cal: '12', va: 800, mat: 'eCont', puntos: [[7.80, 1.21, 1.00, 'c']] },
  { n: 10, uso: 'Horno eléctrico · 220 V', polos: 2, amp: 30, cal: '10', va: 3000, mat: 'eFza', puntos: [[4.51, 2.10, 0.32, 'f']] },
  { n: 11, uso: 'Parrilla de inducción · 220 V', polos: 2, amp: 50, cal: '8', va: 7200, mat: 'eFza', puntos: [[8.31, 3.34, 0.45, 'f']] },
  { n: 12, uso: 'Lavavajillas (falla a tierra)', polos: 1, amp: 20, cal: '12', va: 1500, mat: 'eCont', puntos: [[7.30, 1.21, 0.45, 'g']] },
  { n: 13, uso: 'Lavadora (falla a tierra)', polos: 1, amp: 20, cal: '12', va: 1200, mat: 'eCont', puntos: [[8.00, 8.15, 1.00, 'g']] },
  { n: 14, uso: 'Secadora · 220 V', polos: 2, amp: 30, cal: '10', va: 3000, mat: 'eFza', puntos: [[8.20, 8.15, 1.60, 'f']] },
  { n: 15, uso: 'Clima · unidad exterior en la repisa · 220 V', polos: 2, amp: 30, cal: '10', va: 4500, mat: 'eFza', puntos: [[0.66, 7.94, 1.30, 'f']] },
  { n: 16, uso: 'Terraza · intemperie (falla a tierra)', polos: 1, amp: 20, cal: '12', va: 600, mat: 'eCont', puntos: [[4.45, 0.56, 0.45, 'g'], [8.30, 0.60, 0.45, 'g']] },
  { n: 17, uso: 'Red, repetidores y cerradura', polos: 1, amp: 10, cal: '14', va: 300, mat: 'eLuz', puntos: [], directo: true },   // baja derecho al gabinete de red, en el mismo muro
];
// Internet dentro del departamento: sale del gabinete de red, no del centro de carga
export const DATOS_DEPTO = [
  [4.51, 6.08, 1.10, 'd'], [4.38, 2.78, 1.10, 'd'], [4.38, 1.58, 1.05, 'd'], [4.38, 9.53, 1.10, 'd'], [3.68, 10.93, 1.05, 'd'],
  [5.475, 9.23, 1.42, 'd'],                                                     // el botón del elevador: se alimenta por el mismo cable de red
  [6.10, 6.60, T, 'w'], [1.78, 4.96, T, 'w'],                                   // dos repetidores cableados: estancia y ala de recámaras
];
// Muros que corren a lo largo de y (para saber hacia dónde mira cada placa)
export const PARED_X = [0.66, 4.38, 4.51, 8.31, 2.28, 5.81, 4.37, 4.52, 5.82];

// Reparte los circuitos en las tres fases para que queden parejas
function fasear(lista) {
  const f = { A: 0, B: 0, C: 0 }, out = [];
  const pares = [['A', 'B'], ['B', 'C'], ['C', 'A']];
  for (const c of [...lista].sort((a, b) => b.polos - a.polos || b.va - a.va)) {
    if (c.polos === 2) { const p = [...pares].sort((a, b) => f[a[0]] + f[a[1]] - f[b[0]] - f[b[1]])[0]; f[p[0]] += c.va / 2; f[p[1]] += c.va / 2; out.push([c.n, p.join('')]); }
    else { const k = Object.keys(f).sort((a, b) => f[a] - f[b])[0]; f[k] += c.va; out.push([c.n, k]); }
  }
  return { fases: Object.fromEntries(out), carga: f };
}

// ── Los números del edificio ─────────────────────────────────────────────────
// Factor de demanda para varios departamentos (método opcional de la NOM-001-SEDE, tabla 220-84)
const FACTOR = [[3, 0.45], [6, 0.44], [8, 0.43], [11, 0.42], [12, 0.41], [14, 0.40], [16, 0.39], [18, 0.38], [21, 0.37], [22, 0.36], [24, 0.35], [26, 0.34], [28, 0.33], [31, 0.32], [32, 0.31], [34, 0.30], [37, 0.29], [39, 0.28], [43, 0.27], [46, 0.26], [51, 0.25], [56, 0.24], [62, 0.23]];
const factor = n => [...FACTOR].reverse().find(([k]) => n >= k)?.[1] ?? 1;

// Cargas comunes: [tablero, dónde, qué alimenta, kW instalados, factor de demanda, pastilla, calibre, metros desde el tablero general, nota]
export const SERVICIOS = [
  ['TS-BOM', 'Nivel C · cuarto de tableros', 'Equipo de presión (3 × 15 HP), cárcamo y tratamiento', 39.0, 0.72, 125, '1', 46, 'Dos bombas trabajan y una descansa'],
  ['BCI', 'Nivel C · galería de válvulas', 'Bomba contra incendio de 30 HP y su jockey', 24.0, 0, 500, '1/0', 50, 'Se toma antes del interruptor general. Su pastilla solo protege corto circuito'],
  ...Array.from({ length: E.sotanos }, (_, i) => [`TE-${i + 1}`, `Estacionamiento ${'ABCDEFGH'[i]}`, '8 cargadores de auto, alumbrado y extracción', 62.0, 0.34, 125, '1', 11 + i * E.hSotano, 'Los cargadores se reparten la potencia: nunca suman más de lo contratado']),
  ['MC-1', 'Estacionamiento A', 'Montacoches 1', 30.0, 0.80, 175, '1/0', 22, ''],
  ['MC-2', 'Estacionamiento A', 'Montacoches 2', 30.0, 0.40, 175, '1/0', 24, 'Uno sube mientras el otro baja'],
  ['TS-L', 'Lobby · cuarto eléctrico', 'Lobby, recepción, tienda, café y jardines', 44.0, 0.80, 150, '1/0', 6, ''],
  ['TS-A', 'Amenidades · ducto', 'Gym, work space, cine y salas de juntas', 44.0, 0.75, 150, '1/0', 10, ''],
  ['TS-N', 'Amenidades · ducto', 'Corredores, escalera y fachada de los 11 pisos', 12.0, 0.90, 50, '8', 10, 'Alumbrado de emergencia: va en el tablero que respaldan las baterías'],
  ['EL-1', 'Rooftop · cabeza del cubo', 'Elevador 1 (regenerativo)', 11.0, 0.80, 70, '4', 58, ''],
  ['EL-2', 'Rooftop · cabeza del cubo', 'Elevador 2 (regenerativo)', 11.0, 0.50, 70, '4', 60, ''],
  ['TS-PQ', 'Parque elevado · ducto', 'Alumbrado y contactos del parque', 6.0, 0.80, 50, '8', 52, ''],
  ['TS-RT', 'Rooftop · site', 'Tres albercas, cocinas de terraza y alumbrado', 21.0, 0.70, 100, '2', 57, ''],
  ['TS-AZ', 'Azotea técnica', 'Agua caliente, calor de las tres albercas, resistencias de respaldo y site de red', 73.5, 0.56, 225, '4/0', 62, 'Las resistencias solo entran si falla una bomba de calor. Cada alberca pide 6.5 kW'],
];

export function calculo(e = E) {
  const deptos = e.pisos * 4;
  const conectada = CIRCUITOS.reduce((s, c) => s + c.va, 0);                              // VA por departamento
  // Demanda de un departamento (método general): lo primero al 100 %, el resto al 35 %; aparatos fijos al 75 %; cocina 8 kW
  const general = CIRCUITOS.filter(c => c.polos === 1 && ![9, 12, 13].includes(c.n)).reduce((s, c) => s + c.va, 0);
  const fijos = CIRCUITOS.filter(c => [9, 12, 13].includes(c.n)).reduce((s, c) => s + c.va, 0);
  const demanda = 3000 + (general - 3000) * 0.35 + fijos * 0.75 + 8000 + 3000 + 4500;
  const piso = 4 * conectada * factor(4), vivienda = deptos * conectada * factor(deptos);
  const comunes = SERVICIOS.reduce((s, [, , , kW, fd]) => s + kW * fd, 0) / RED.fp * 1000;
  const balance = fasear(CIRCUITOS);
  return {
    deptos, conectada, demanda, ampDepto: amperes(demanda), piso, ampPiso: amperes(piso),
    vivienda, ampVivienda: amperes(vivienda), factor: factor(deptos), comunes, ampComunes: amperes(comunes),
    total: vivienda + comunes, trafo: 500, plena: amperes(500000), balance,
    usoT1: vivienda / 500000, usoT2: comunes / 500000,
  };
}

// ── Baterías ─────────────────────────────────────────────────────────────────
export const BATERIAS = { gabinetes: 4, instalados: 2, kW: 125, kWh: 261, indispensable: 120 };   // kW de lo que no puede apagarse: elevador, agua, luz común, red
export const autonomia = (n = BATERIAS.instalados) => n * BATERIAS.kWh * 0.9 / BATERIAS.indispensable;   // horas

// ── Internet ─────────────────────────────────────────────────────────────────
export const INTERNET = { antenas: 12, megasPorAntena: 150, fibrasPorDepto: 2, repetidores: 2 };
export const internet = (e = E) => {
  const total = INTERNET.antenas * INTERNET.megasPorAntena, deptos = e.pisos * 4;
  return { total, porDepto: total / deptos, deptos, repetidores: deptos * INTERNET.repetidores, fibras: deptos * INTERNET.fibrasPorDepto };
};

// ── Dónde está cada cosa (planta, metros) ────────────────────────────────────
// Ducto eléctrico: sube por todo el edificio, pegado al de agua pero separado por un muro. Se abre desde el cuarto de bicis.
export const DUCTO_E = {
  r: [2.95, 12.94, 3.76, 13.59],          // fuerza
  red: [3.80, 12.94, 4.15, 13.59],        // voz y datos: su propio ducto
  electroducto: [3.50, 13.44],            // 1,200 A, cobre: solo en los pisos de departamentos
  charola: [3.09, 13.54],                 // alimentadores de lo común, de la cisterna a la azotea
  tierra: [3.31, 13.55],
  fibra: [3.98, 13.45],
  tablero: [2.95, 12.98, 3.07, 13.40],    // tablero de piso, sobre el costado del ducto
  sotano: [2.75, 12.99, 2.90, 13.55],     // en los sótanos el tablero va por fuera, de cara a los cajones
  carril: 12.34,                          // por aquí cruzan el pasillo los cuatro alimentadores de departamento
  carrilRed: 11.60,
};
// Patio de transformadores y baterías: afuera, en el jardín del costado poniente, frente al cuarto eléctrico
export const PATIO = {
  r: [-10.6, 8.5, -4.3, 16.6],
  t1: [-6.0, 12.75, -4.5, 14.45], t2: [-6.0, 9.55, -4.5, 11.25],
  bt1: 13.33, bt2: 10.90,                 // y por donde sale la baja tensión de cada uno
  baterias: [9.0, 10.8, 12.6, 14.4].map(y => [-10.3, y, -9.1, y + 1.3]),
  tableroBat: [-8.45, 12.15, -7.95, 13.35],
  planta: [-9.0, 15.1, -6.0, 16.3],       // lugar reservado para una planta de emergencia, por si Protección Civil la pide
  medicion: [-4.5, 0.02, -3.3, 0.62],     // medición en media tensión: un nicho en la barda, con puerta a la calle
  media: -3.8,                            // x del banco de ductos de media tensión
};
// Cuarto eléctrico general: planta baja, contra la fachada poniente. Sin escalones ni sótanos: aquí no llega una inundación.
export const CUARTO_E = { r: [0.80, 11.09, 3.75, 13.59], tgd: [1.70, 13.09, 3.10, 13.57], tgs: [0.82, 11.20, 1.32, 12.60], tsl: [3.57, 12.00, 3.75, 12.80] };
// Azotea: doce antenas sobre mástiles lastrados (no perforan la losa)
export const ANTENAS = [10.6, 12.2, 13.8, 15.4].flatMap(x => [8.4, 12.3, 16.2].map(y => [x, y]));
export const SITE = { r: [2.90, 12.30, 3.85, 13.55], rack: [3.00, 12.80, 3.60, 13.40], tablero: [3.78, 12.45, 3.90, 12.95] };
// Repetidores de las áreas comunes, por tipo de nivel
export const WIFI = {
  lobby: [[10.4, 5.6], [8.4, 19.5], [2.5, 21.0], [6.4, 5.6]], amenidades: [[6.4, 4.5], [14.3, 9.4], [8.4, 19.5], [2.5, 15.3]],
  estacionamiento: [[8.4, 5.0], [8.4, 19.6]], parque: [[8.4, 4.0], [8.4, 20.7], [8.4, 12.3]], rooftop: [[8.4, 12.3]], depto: [[8.42, 12.0]],
};

// Contactos de lo común que no salen de la regla «uno a media pared»: donde de verdad se conecta algo.
//   [x, y, altura, tipo, ¿la placa mira a lo ancho?] · `piso` = sube por el piso hasta la mesa · `espejo` = se repite en los cuatro lados
const caminadoras = [2.175, 3.275, 4.375];
export const CONTACTOS = {
  depto: [[8.90, 11.12, 0.40, 'c', false], [8.90, 13.56, 0.40, 'c', false], [1.95, 13.56, 1.10, 'c', false], [2.55, 13.56, 1.10, 'c', false]],   // corredor · bicis eléctricas
  lobby: [[8.53, 4.70, 0.40, 'c', true], [8.80, 9.13, 0.40, 'c', false], [9.25, 11.12, 0.40, 'c', false]],                                          // junto a los sofás · limpieza
  amenidades: [...caminadoras.map(y => [0.68, y, 0.40, 'c', true]), [9.25, 11.12, 0.40, 'c', false]],                                               // uno por caminadora, cada una en su pastilla
  amenidadesPiso: [...[17.75, 20.15, 22.55].map(y => [8.42, y, 0.70, 'c', false]), ...[[2.40, 15.35], [2.40, 21.95], [14.40, 15.35]].map(([x, y]) => [x, y, 0.70, 'c', false])],   // bajo cada mesa del work space y de las salas de juntas
  // Red por cable: dos tomas en la misma caja de piso de cada mesa, y una atrás de la pantalla del cine
  amenidadesRed: [...[17.75, 20.15, 22.55].map(y => [8.54, y, 0.70, 'd', false]), ...[[2.52, 15.35], [2.52, 21.95], [14.52, 15.35]].map(([x, y]) => [x, y, 0.70, 'd', false]), [14.60, 20.37, 0.40, 'd', false]],
  parque: [[4.53, 7.40, 0.45, 'g', true], [3.70, 10.91, 0.45, 'g', false]],                                                                         // intemperie, con tapa · se espeja
  estacionamiento: [[5.02, 2.95, 1.10, 'c', true], [5.02, 21.65, 1.10, 'c', true], [0.72, 9.55, 1.10, 'c', true], [0.72, 15.05, 1.10, 'c', true]],
};

// ── Cuadros de carga ─────────────────────────────────────────────────────────
const pastilla = (polos, amp) => `${polos}P-${amp} A`;
const tubo = cal => ({ '14': '16 mm (½")', '12': '16 mm (½")', '10': '21 mm (¾")', '8': '21 mm (¾")', '6': '27 mm (1")', '4': '35 mm (1¼")', '2': '41 mm (1½")', '1': '53 mm (2")', '1/0': '53 mm (2")', '2/0': '53 mm (2")', '3/0': '63 mm (2½")', '4/0': '78 mm (3")', '350': '78 mm (3")', '500': '103 mm (4")' }[cal]);
const tierraDe = amp => (amp <= 20 ? '12' : amp <= 60 ? '10' : amp <= 100 ? '8' : amp <= 200 ? '6' : amp <= 400 ? '2' : amp <= 800 ? '1/0' : '4/0');

export function cuadros(e = E) {
  const k = calculo(e), kVA = v => (v / 1000).toFixed(1) + ' kVA', A = v => Math.round(v) + ' A';
  const depto = {
    id: 'CC', nombre: 'Centro de carga de cada departamento', cuantos: k.deptos + ' iguales',
    donde: 'Empotrado en el muro del pasillo, dentro del lobby privado',
    datos: ['3 fases, 4 hilos · 220/127 V', '30 espacios · barras de 125 A · 10 kA', `Interruptor principal ${pastilla(3, 70)}`, `Llega con 4 × ${nombreCal('4')} + tierra ${nombreCal('8')} en tubo de ${tubo('4')}`,
      `Carga conectada ${kVA(k.conectada)} · demanda ${kVA(k.demanda)} (${A(k.ampDepto)})`, `Fases: A ${kVA(k.balance.carga.A)} · B ${kVA(k.balance.carga.B)} · C ${kVA(k.balance.carga.C)}`],
    cols: ['N.º', 'Circuito', 'Pastilla', 'Cable', 'Tubo', 'Carga', 'Fase'],
    filas: [...CIRCUITOS.map(c => [c.n, c.uso, pastilla(c.polos, c.amp), `2 × ${nombreCal(c.cal)} + tierra ${nombreCal(tierraDe(c.amp))}`, tubo(c.cal), c.va.toLocaleString('es-MX') + ' VA', k.balance.fases[c.n]]),
      ['18–30', 'Libres (13 espacios), para lo que venga', '—', '—', '—', '—', '—']],
  };
  const piso = {
    id: 'TP', nombre: 'Tablero de piso', cuantos: e.pisos + ' iguales (TP-1 a TP-' + e.pisos + ')',
    donde: 'Ducto eléctrico del piso, junto al cuarto de bicis',
    datos: ['3 fases, 4 hilos · 220/127 V', 'Barras de 225 A · 22 kA', `Se enchufa al electroducto con una caja de ${pastilla(3, 200)}`, `Demanda del piso ${kVA(k.piso)} (${A(k.ampPiso)})`, 'Un medidor digital por departamento: se lee a distancia'],
    cols: ['N.º', 'Alimenta', 'Pastilla', 'Cable', 'Tubo', 'Demanda', 'Largo'],
    filas: ['A', 'B', 'C', 'D'].map((u, i) => [i + 1, 'Departamento ' + u, pastilla(3, 70), `4 × ${nombreCal('4')} + tierra ${nombreCal('8')}`, tubo('4'), kVA(k.demanda), ['9 m', '12 m', '9 m', '12 m'][i]]),
  };
  const tgd = {
    id: 'TG-D', nombre: 'Tablero general de departamentos', cuantos: 'Transformador T1 · 500 kVA',
    donde: 'Cuarto eléctrico general, planta baja',
    datos: ['3 fases, 4 hilos · 220/127 V', 'Barras de 1,600 A · 42 kA', `Interruptor principal ${pastilla(3, 1600)}, ajustable`, `Del transformador llega con 4 cables de ${nombreCal('500')} por fase, en 4 ductos de ${tubo('500')}`,
      `${k.deptos} departamentos × ${kVA(k.conectada)} × ${Math.round(k.factor * 100)} % = ${kVA(k.vivienda)} (${A(k.ampVivienda)}) · el transformador trabaja al ${Math.round(k.usoT1 * 100)} %`],
    cols: ['N.º', 'Alimenta', 'Pastilla', 'Conductor', 'Canalización', 'Demanda', 'Largo'],
    filas: [[1, 'Electroducto ED-1 · pisos 1 a 11', pastilla(3, 1200), 'Barras de cobre, 1,200 A', 'Electroducto IP55', kVA(k.vivienda), '50 m'],
      [2, 'Enlace con el tablero de servicios', pastilla(3, 1600), '4 × 500 kcmil por fase', 'Barras', 'Abierto', '2 m'], [3, 'Reserva', pastilla(3, 400), '—', '—', '—', '—']],
  };
  const tgs = {
    id: 'TG-S', nombre: 'Tablero general de servicios', cuantos: 'Transformador T2 · 500 kVA',
    donde: 'Cuarto eléctrico general, planta baja',
    datos: ['3 fases, 4 hilos · 220/127 V', 'Barras de 1,600 A · 42 kA', `Interruptor principal ${pastilla(3, 1600)}, ajustable`,
      `Demanda de lo común ${kVA(k.comunes)} (${A(k.ampComunes)}) · el transformador trabaja al ${Math.round(k.usoT2 * 100)} %`, 'Las baterías entran aquí: con ellas o sin ellas el tablero es el mismo'],
    cols: ['Tablero', 'Alimenta', 'Pastilla', 'Cable', 'Tubo', 'Demanda', 'Largo · caída'],
    filas: [...SERVICIOS.map(([id, , que, kW, fd, amp, cal, m]) => {
      const va = kW * (fd || 1) / RED.fp * 1000;
      return [id, que, pastilla(3, amp), `${id.startsWith('BCI') || id.startsWith('MC') || id.startsWith('EL') ? 3 : 4} × ${nombreCal(cal)} + tierra ${nombreCal(tierraDe(amp))}`, tubo(cal), fd ? kVA(va) : 'Aparte', `${Math.round(m)} m · ${caida(va, cal, m).toFixed(1)} %`];
    }), ['BAT', 'Baterías: 4 gabinetes de 125 kW (2 puestos, 2 por venir)', pastilla(3, 800), '2 × 500 kcmil por fase + tierra 1/0 AWG', '2 ductos de 103 mm (4")', 'Respaldo', '14 m']],
  };
  const te = {
    id: 'TE', nombre: 'Tablero de estacionamiento', cuantos: e.sotanos + ' iguales (TE-1 a TE-' + e.sotanos + ')',
    donde: 'Sobre el ducto eléctrico de cada sótano, de cara al andador',
    datos: ['3 fases, 4 hilos · 220/127 V', 'Barras de 125 A · 22 kA', `Interruptor principal ${pastilla(3, 125)}`, 'Un cargador por cajón. Entre todos se reparten la potencia disponible'],
    cols: ['N.º', 'Circuito', 'Pastilla', 'Cable', 'Tubo', 'Carga', 'Fase'],
    filas: [...Array.from({ length: 8 }, (_, i) => [i + 1, `Cargador del cajón ${i + 1} · 7.2 kW`, pastilla(2, 40), `2 × ${nombreCal('8')} + tierra ${nombreCal('10')}`, tubo('8'), '7,200 VA', ['AB', 'BC', 'CA'][i % 3]]),
      [9, 'Alumbrado del pasillo y los cajones', pastilla(1, 10), `2 × ${nombreCal('12')} + tierra ${nombreCal('12')}`, tubo('12'), '900 VA', 'A'],
      [10, 'Extractores de aire (2)', pastilla(3, 20), `3 × ${nombreCal('12')} + tierra ${nombreCal('12')}`, tubo('12'), '3,000 VA', 'ABC'],
      [11, 'Contactos de servicio (4): columnas y bicis eléctricas', pastilla(1, 20), `2 × ${nombreCal('12')} + tierra ${nombreCal('12')}`, tubo('12'), '720 VA', 'B']],
  };
  const media = {
    id: 'MT', nombre: 'Acometida y transformadores', cuantos: 'Media tensión · 13.2 kV',
    donde: 'Patio del costado poniente, a nivel de calle',
    datos: ['Una sola acometida para todo el edificio, medida en media tensión', 'Dentro, cada departamento tiene su medidor en el tablero de piso', `Demanda total ${kVA(k.total)} de 1,000 kVA instalados`],
    cols: ['Tramo', 'De → a', 'Protección', 'Conductor', 'Canalización', 'Carga', 'Largo'],
    filas: [['MT-1', 'Calle → medición → T2 → T1 (en anillo)', 'Fusibles de 65 A', '3 × 1/0 AWG, aluminio XLP 15 kV', 'Ducto de 103 mm (4") a 1 m de fondo', '1,000 kVA', '22 m'],
      ['T1', 'Transformador de pedestal → TG-D', pastilla(3, 1600), '4 × 500 kcmil por fase + neutro', '4 ductos de 103 mm (4")', '500 kVA · ' + A(k.plena), '8 m'],
      ['T2', 'Transformador de pedestal → TG-S', pastilla(3, 1600), '4 × 500 kcmil por fase + neutro', '4 ductos de 103 mm (4")', '500 kVA · ' + A(k.plena), '8 m'],
      ['TT', 'Malla de tierras del patio y barra del cuarto', '—', 'Cobre desnudo 4/0 AWG y 4 varillas', 'Enterrado', '≤ 5 ohms', '—'],
      ['PR', 'Pararrayos: 6 puntas en la azotea y 2 bajadas', '—', 'Cobre desnudo 2/0 AWG', 'Tras la celosía de ladrillo', '—', '55 m']],
  };
  return [media, tgd, tgs, piso, depto, te];
}

// Etiquetas que se imprimen en el plano descargable, por tipo de nivel
export const MARCAS = {
  depto: [[3.3, 13.15, 'TP · ED-1'], [6.92, 10.80, 'CC-A'], [9.93, 10.80, 'CC-B'], [6.92, 13.90, 'CC-C'], [9.93, 13.90, 'CC-D'], [3.98, 12.75, 'Fibra']],
  lobby: [[2.4, 12.95, 'TG-D'], [1.65, 11.9, 'TG-S'], [-5.25, 13.6, 'T1 · 500 kVA'], [-5.25, 10.4, 'T2 · 500 kVA'], [-9.7, 11.9, 'Baterías'], [-7.5, 15.7, 'Reserva: planta'], [-3.9, 1.0, 'Medición CFE']],
  estacionamiento: [[2.3, 13.27, 'TE']], amenidades: [[3.3, 13.2, 'TS-A · TS-N']], parque: [[3.3, 13.2, 'TS-PQ']], rooftop: [[3.4, 12.9, 'Site de red · TS-RT']],
  cisterna: [[11.7, 13.9, 'TS-BOM'], [14.5, 16.3, 'BCI']], cubierta: [[2.8, 13.45, 'TS-AZ'], [13.0, 12.3, '12 antenas']],
};
