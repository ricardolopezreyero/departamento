// ─────────────────────────────────────────────────────────────────────────────
//  LOS DEMÁS NIVELES (planos A100, A101, A104, A105, A106)
//  Los muros salen de muros-planos.js. Aquí van los cuartos (nombre + piso)
//  y lo que hay dentro. Mismo marco y mismas reglas que departamento.js.
// ─────────────────────────────────────────────────────────────────────────────
import { ALBERCA } from './alberca.js';
import { NUCLEO } from './departamento.js';
import { MUROS_LOBBY, MUROS_AMENIDADES, MUROS_PARQUE, MUROS_ROOFTOP, MUROS_ESTACIONAMIENTO } from './muros-planos.js';

const rep = (n, f) => Array.from({ length: n }, (_, i) => f(i));

const AYUDA = NUCLEO.muebles.filter((m) => m.t === 'cuadroAyuda');                       // el mismo cuadro y en el mismo muro que en los pisos de departamentos
export const LOBBY = {
  muros: MUROS_LOBBY,
  pisoGeneral: 'porcelanato',
  cuartos: [
    { id: 'repartidores', nombre: 'Área de repartidores', r: [0.65, 1.19, 4.39, 4.42], nota: 'Nunca saben el piso ni el departamento' },
    { id: 'deposito',  nombre: 'Depósito',            r: [0.65, 4.52, 4.39, 7.61], piso: 'concreto' },
    { id: 'tienda',    nombre: 'Tienda de básicos',   r: [4.49, 1.19, 8.35, 10.94] },
    { id: 'acceso',    nombre: 'Lobby',               r: [8.50, 1.19, 12.35, 10.94] },
    { id: 'recepcion', nombre: 'Recepción',           r: [12.45, 1.19, 16.20, 4.42] },
    { id: 'banos',     nombre: 'Baños',               r: [12.45, 4.52, 16.20, 7.61], piso: 'azulejo' },
    { id: 'farmacia',  nombre: 'Enfermería y farmacia', r: [12.45, 7.71, 16.20, 10.94] },
    { id: 'aseo',      nombre: 'Cuarto eléctrico general', r: [0.80, 11.09, 3.75, 13.59], piso: 'concreto', nota: 'Los dos tableros generales. A nivel de calle, a 5 m de los transformadores y al pie del ducto que sube' },
    { id: 'vestibulo', nombre: 'Vestíbulo de elevadores', r: [4.20, 11.09, 11.05, 13.59], cenefa: true },
    { id: 'esc',       nombre: 'Escalera',            r: [11.15, 11.09, 16.08, 13.59], piso: 'concreto' },
    { id: 'banosPub',  nombre: 'Baños públicos',      r: [0.65, 13.74, 4.39, 18.81], piso: 'azulejo' },
    { id: 'personal',  nombre: 'Zona de personal',    r: [0.65, 18.91, 4.39, 23.49] },
    { id: 'cafe',      nombre: 'Café Nespresso',      r: [4.49, 15.54, 12.35, 23.49], piso: 'duelaCeramica' },
    { id: 'admin',     nombre: 'Administración',      r: [12.45, 13.74, 16.20, 17.00] },
    { id: 'mtto',      nombre: 'Depósito y mantenimiento', r: [12.45, 18.67, 16.20, 23.49], piso: 'concreto' },
  ],
  muebles: [
    ...AYUDA,
    // Tienda
    { t: 'estante', r: [5.89, 3.96, 6.59, 7.85], cara: 'O', doble: true },
    { t: 'estante', r: [4.50, 3.60, 4.89, 6.90], cara: 'O' },
    { t: 'estante', r: [7.80, 3.70, 8.33, 8.75], cara: 'E' },
    { t: 'mostrador', r: [6.59, 1.30, 7.90, 2.00], cara: 'N' },
    { t: 'refri',   r: [0.67, 9.95, 1.90, 10.60], cara: 'O' },
    // Lobby
    { t: 'sofa',    r: [8.52, 2.05, 9.34, 4.47], cara: 'O' },
    { t: 'sofa',    r: [8.52, 6.10, 9.34, 8.72], cara: 'O' },
    { t: 'sillon',  c: [10.10, 4.85], tam: [0.80, 0.78], rot: 90 },
    { t: 'sillon',  c: [10.10, 5.95], tam: [0.80, 0.78], rot: 90 },
    { t: 'mesaCentro', r: [9.97, 2.61, 10.67, 3.59] },
    { t: 'mesaCentro', r: [9.97, 7.20, 10.67, 8.18] },
    { t: 'maceta',  c: [11.70, 1.70], tam: [0.6, 0.6] },
    { t: 'tapete',  r: [9.45, 2.00, 11.25, 4.20] },
    { t: 'tapete',  r: [9.45, 6.60, 11.25, 8.80] },
    { t: 'candil',  c: [10.40, 5.40], tam: [1.4, 1.4] },
    { t: 'planta',  c: [11.55, 10.20], tam: [0.55, 0.55], alto: 1.9 },
    // Enfermería y farmacia
    { t: 'estante',   r: [12.50, 7.85, 12.90, 10.80], cara: 'O' },
    { t: 'mostrador', r: [14.30, 8.40, 14.85, 10.30], cara: 'E' },
    // Recepción, administración, repartidores
    { t: 'mostrador', r: [13.90, 1.30, 14.40, 3.55], cara: 'E' },
    { t: 'escritorio', r: [13.60, 13.80, 16.00, 14.45], cara: 'N', monitores: true },
    { t: 'banca',   r: [0.70, 1.30, 3.20, 1.75], cara: 'N' },
    { t: 'mesaCafe', c: [2.55, 22.40], tam: [0.8, 0.8] },
    // Café (8 mesas, como en el plano)
    ...[[6.26, 17.95], [7.29, 19.85], [5.93, 21.27], [7.40, 22.58], [10.52, 17.95], [9.49, 19.85], [10.91, 21.27], [9.47, 22.58]]
      .map(c => ({ t: 'mesaCafe', c, tam: [0.8, 0.8] })),
    { t: 'barra', r: [5.60, 15.56, 7.56, 16.10], cara: 'N', cafe: true },                   // entre las dos barras bajan las columnas de las lavanderías
    { t: 'barra', r: [9.29, 15.56, 11.25, 16.10], cara: 'N' },
  ],
  // Banqueta: escalinata y jardineras al frente
  exterior: [
    { t: 'escalinata', r: [2.00, -1.30, 10.50, 0.09] },
    { t: 'rampa',      r: [10.60, -4.20, 13.30, 0.09] },
    { t: 'jardinera',  r: [13.46, -1.00, 16.35, 0.05], alto: 0.75 },
    { t: 'jardinera',  r: [2.60, 24.62, 6.60, 25.40], alto: 0.75 },
    { t: 'jardinera',  r: [10.25, 24.62, 14.25, 25.40], alto: 0.75 },
  ],
};

export const AMENIDADES = {
  muros: MUROS_AMENIDADES,
  pisoGeneral: 'madera',
  cuartos: [
    { id: 'cardio',  nombre: 'Gym · Cardio',    r: [0.65, 1.19, 4.45, 7.90], piso: 'caucho' },
    { id: 'gym',     nombre: 'Gym 24/7 · Fuerza', r: [4.45, 1.19, 8.42, 7.90], piso: 'caucho' },
    { id: 'piernas', nombre: 'Gym · Piernas y espalda', r: [8.42, 1.19, 12.30, 7.90], piso: 'caucho' },
    { id: 'yoga1',   nombre: 'Yoga y movilidad',    r: [12.45, 1.19, 16.20, 3.60] },
    { id: 'banos',   nombre: 'Baños y vestidores', r: [12.45, 3.70, 16.20, 7.80], piso: 'azulejo' },
    { id: 'yoga2',   nombre: 'Yoga y movilidad',    r: [0.65, 8.00, 4.39, 10.94] },
    { id: 'spin',    nombre: 'Bicicletas',      r: [10.60, 8.00, 16.20, 10.94], piso: 'caucho' },
    { id: 'vest',    nombre: 'Vestíbulo',       r: [4.20, 11.09, 11.05, 13.59], piso: 'porcelanato', cenefa: true },
    { id: 'esc',     nombre: 'Escalera',        r: [11.15, 11.09, 16.08, 13.59], piso: 'concreto' },
    { id: 'aseo',    nombre: 'Cuarto de aseo',  r: [0.80, 11.09, 3.75, 13.59], piso: 'concreto', nota: 'Al fondo, el ducto eléctrico' },
    { id: 'j1',      nombre: 'Sala de juntas 01', r: [0.65, 13.74, 4.39, 17.00], piso: 'duelaCeramica' },
    { id: 'j2',      nombre: 'Sala de juntas 02', r: [0.65, 20.34, 4.39, 23.49], piso: 'duelaCeramica' },
    { id: 'j3',      nombre: 'Sala de juntas 03', r: [12.45, 13.74, 16.20, 17.00], piso: 'duelaCeramica' },
    { id: 'cine',    nombre: 'Sala de cine',    r: [12.45, 20.34, 16.20, 23.49] },
    { id: 'cowork',  nombre: 'Work space',      r: [4.50, 15.54, 12.35, 23.49], piso: 'duelaCeramica' },
    { id: 'serv1',   nombre: 'Baños',           r: [0.65, 17.10, 4.39, 20.24], piso: 'azulejo' },
    { id: 'serv2',   nombre: 'Baños',           r: [12.45, 17.10, 16.20, 20.24], piso: 'azulejo' },
  ],
  muebles: [
    ...AYUDA,
    // ── La vuelta: 18 estaciones numeradas, en el orden del proyecto El gimnasio perfecto. Tres salas que se comunican
    // Fuerza (al centro): la pista de trineo lleva la vista al arco de la ventana. Todo aparato va con la espalda al muro
    { t: 'pistaTrineo', r: [6.16, 1.55, 7.26, 9.00] }, { t: 'plafonGuia', r: [6.11, 1.45, 7.31, 9.00] },
    { t: 'trineo', r: [6.34, 2.35, 7.08, 3.35], cara: 'N' }, { t: 'estacion', n: 1, r: [6.56, 9.128, 6.86, 9.14], cara: 'S' },
    { t: 'espejo', r: [4.50, 3.62, 4.53, 6.90], cara: 'O', z0: 0.10, z1: 2.40 }, { t: 'rackPesas', r: [4.57, 3.95, 5.09, 6.55], cara: 'O' },
    ...rep(2, i => ({ t: 'bancoPlano', r: [5.65, 3.90 + i * 1.50, 5.95, 5.08 + i * 1.50], cara: 'N' })),
    { t: 'muroDuela', r: [8.31, 1.25, 8.35, 7.62], cara: 'E' },
    { t: 'maquinaGym', r: [6.95, 1.55, 8.31, 2.55], cara: 'E', k: 5 },                                                  // poleas cruzadas: solas cubren seis ejercicios de la rutina
    ...rep(2, i => ({ t: 'espaldera', r: [8.20, 2.85 + i * 0.92, 8.31, 3.75 + i * 0.92], cara: 'E' })),
    { t: 'dominadas', r: [7.56, 4.86, 8.31, 6.10], cara: 'E' }, { t: 'cajonSalto', r: [7.66, 5.22, 8.16, 5.72], cara: 'E', h: 0.46 },
    { t: 'repisaPesas', r: [7.93, 6.36, 8.31, 7.56], cara: 'E' },
    ...[[2, 'O', 4.53, 3.78, 2.52], [3, 'O', 4.53, 6.72, 2.52]].map(([n, cara, x, y, z]) => ({ t: 'estacion', n, alt: z, r: [x, y - 0.15, x + 0.01, y + 0.15], cara })),
    ...[[4, 2.05, 2.52], [5, 3.77, 2.68], [6, 5.48, 2.62], [7, 6.96, 1.90]].map(([n, y, z]) => ({ t: 'estacion', n, alt: z, r: [8.30, y - 0.15, 8.31, y + 0.15], cara: 'E' })),
    // Piernas y espalda (a la derecha): tres aparatos de placas y seis estaciones sin corriente
    { t: 'muroDuela', r: [8.50, 1.25, 8.54, 7.62], cara: 'O' },
    ...[0, 1, 4].map((k, i) => ({ t: 'maquinaGym', r: [8.54, 1.45 + i * 1.12, 10.04, 2.35 + i * 1.12], cara: 'O', k })),    // polea alta, prensa y extensión de pierna
    { t: 'hiper', r: [8.60, 5.02, 9.95, 5.74], cara: 'O' }, { t: 'nordico', r: [8.60, 6.20, 10.30, 6.86], cara: 'O' },
    { t: 'pantorrilla', r: [11.02, 3.80, 12.27, 4.46], cara: 'E' }, { t: 'tibial', r: [11.30, 4.78, 12.33, 5.46], cara: 'E' },
    { t: 'cunaSentadilla', r: [11.62, 5.80, 12.33, 6.36], cara: 'E' }, { t: 'parDeMancuernas', r: [11.98, 6.44, 12.33, 6.84], cara: 'E' },
    ...[1.90, 3.02, 4.14, 5.38, 6.53].map((y, i) => ({ t: 'estacion', n: 8 + i, alt: 2.52, r: [8.54, y - 0.15, 8.55, y + 0.15], cara: 'O' })),
    ...[4.13, 5.12, 6.10].map((y, i) => ({ t: 'estacion', n: 13 + i, alt: 1.95, r: [12.35, y - 0.15, 12.36, y + 0.15], cara: 'E' })),
    // Cardio (a la izquierda), contra el ladrillo
    ...rep(3, i => ({ t: 'caminadora', r: [1.20, 1.75 + i * 1.10, 3.10, 2.60 + i * 1.10], cara: 'O' })),
    ...[5.08, 6.42].map(y => ({ t: 'biciAire', r: [1.10, y, 2.45, y + 0.62], cara: 'O' })),                              // entre las dos pasa la bajante de los baños
    ...[2.17, 5.39].map((y, i) => ({ t: 'estacion', n: 16 + i, alt: 2.40, r: [0.65, y - 0.15, 0.66, y + 0.15], cara: 'O' })),
    // Frente al elevador: el tablero con el orden de la vuelta
    { t: 'muroDuela', r: [4.50, 9.18, 4.54, 10.92], cara: 'O' }, { t: 'tableroVuelta', r: [4.54, 9.30, 4.60, 10.80], cara: 'O' },
    // Agua y toallas, de paso entre el gimnasio y el elevador
    { t: 'bebedero', r: [7.52, 8.78, 8.46, 9.14], cara: 'S' }, { t: 'planta', c: [8.98, 8.76], tam: [0.5, 0.5], alto: 1.6 }, { t: 'planta', c: [4.92, 1.62], tam: [0.5, 0.5], alto: 1.9 },
    ...rep(6, i => ({ t: i < 3 ? 'biciFija' : 'biciAire', c: [10.95 + i * 0.98, 9.85], tam: [i < 3 ? 0.55 : 0.62, i < 3 ? 1.10 : 1.35], rot: 0 })),
    // Movilidad: colchonetas, ligas a la mano y rodillos
    ...rep(4, i => ({ t: 'tapete', r: [12.80 + (i % 2) * 1.7, 1.50 + Math.floor(i / 2) * 1.0, 14.30 + (i % 2) * 1.7, 2.15 + Math.floor(i / 2) * 1.0], color: 'caucho2' })),
    { t: 'espejo', r: [12.47, 1.30, 12.52, 2.00], cara: 'O', z0: 0.15, z1: 2.25 }, { t: 'rielLigas', r: [16.10, 1.45, 16.20, 3.40], cara: 'E' },
    ...rep(3, i => ({ t: 'tapete', r: [1.00, 8.35 + i * 0.85, 2.70, 8.95 + i * 0.85], color: 'caucho2' })),
    { t: 'rielLigas', r: [2.50, 7.71, 4.25, 7.81], cara: 'N' }, { t: 'rodillos', r: [3.72, 10.32, 4.30, 10.90], cara: 'S' }, { t: 'estacion', n: 18, alt: 2.15, r: [3.22, 7.71, 3.52, 7.72], cara: 'N' },
    { t: 'mesaJuntas', r: [1.30, 14.80, 3.50, 15.90] },
    { t: 'mesaJuntas', r: [1.30, 21.40, 3.50, 22.50] },
    { t: 'mesaJuntas', r: [13.30, 14.80, 15.50, 15.90] },
    { t: 'pantallaCine', r: [12.70, 20.40, 15.95, 20.50], cara: 'N' },
    { t: 'butacas', r: [12.95, 21.45, 15.75, 23.25], cara: 'N', filas: 2 },
    { t: 'planta', c: [5.00, 16.10], tam: [0.5, 0.5], alto: 1.8 },
    { t: 'planta', c: [11.85, 22.95], tam: [0.5, 0.5], alto: 1.6 },
    // Work space: bancas de trabajo dobles
    ...rep(3, i => ({ t: 'bancaTrabajo', r: [6.75, 17.10 + i * 2.40, 10.10, 18.40 + i * 2.40] })),
    { t: 'estante', r: [6.55, 15.60, 7.75, 16.00], cara: 'N' },
  ],
};

// Parque elevado. Las caras cortas del edificio dan al amanecer y al atardecer, así que cada mitad del parque es un mirador:
// todo lo que tiene respaldo mira hacia afuera, y los árboles van atrás, donde enmarcan sin tapar.
// Los muros que salen de los planos cargan las albercas de arriba: se quedan, y el parque se acomoda a ellos.
export const PARQUE = {
  muros: MUROS_PARQUE,
  pisoGeneral: 'deck',
  cuartos: [
    { id: 'amanecer',  nombre: 'Mirador del amanecer',  r: [0.65, 0.19, 16.20, 7.02], nota: 'Bancas con respaldo, gradas y dos columpios para ver salir el sol' },
    { id: 'jardin',    nombre: 'Jardín',                r: [0.65, 7.02, 16.20, 10.94], nota: 'Sombra, mesas y bebederos para mascotas' },
    { id: 'jardin2',   nombre: 'Jardín',                r: [0.65, 13.74, 16.20, 17.67], nota: 'Sombra, mesas y bebederos para mascotas' },
    { id: 'atardecer', nombre: 'Mirador del atardecer', r: [0.65, 17.67, 16.20, 24.50], nota: 'Bancas con respaldo, gradas y dos columpios para ver caer el sol' },
    { id: 'vest',    nombre: 'Vestíbulo',      r: [4.20, 11.09, 11.05, 13.59], piso: 'porcelanato', cenefa: true },
    { id: 'aseo',    nombre: 'Cuarto de aseo', r: [0.80, 11.09, 3.75, 13.59], piso: 'concreto', nota: 'Al fondo, el ducto eléctrico' },
    { id: 'esc',     nombre: 'Escalera',       r: [11.15, 11.09, 16.08, 13.59], piso: 'concreto' },
  ],
  muebles: AYUDA,
  // Un cuadrante; se espeja a los otros tres (dos miran al amanecer y dos al atardecer)
  cuadrante: [
    // Primera fila, a un paso del barandal: un columpio en la esquina y tres bancas, cada una centrada en su arco
    { t: 'columpio',  r: [0.80, 0.98, 2.20, 1.70], cara: 'S' },
    { t: 'banca',     r: [2.62, 0.98, 3.84, 1.70], cara: 'S' },
    { t: 'banca',     r: [5.06, 0.98, 6.30, 1.70], cara: 'S' },
    { t: 'banca',     r: [6.62, 0.98, 8.10, 1.70], cara: 'S' },
    // Gradas: la segunda fila, 38 cm más arriba, ve por encima de la primera
    { t: 'tarima',    r: [5.10, 2.75, 8.425, 4.45], cara: 'S', alto: 0.38 },
    { t: 'banca',     r: [5.30, 3.20, 6.75, 3.92], cara: 'S', z: 0.38 },
    { t: 'banca',     r: [6.95, 3.20, 8.30, 3.92], cara: 'S', z: 0.38 },
    // Árboles atrás de las gradas y junto a los muros: fondo verde para las fotos, cielo libre al frente
    { t: 'jardinera', r: [5.00, 6.05, 6.60, 6.92], alto: 0.45, arbol: 0.86 },
    { t: 'jardinera', r: [6.75, 6.05, 8.35, 6.92], alto: 0.45, arbol: 0.86 },
    { t: 'jardinera', r: [3.55, 1.95, 4.38, 3.10], alto: 0.45, arbol: 0.86 },
    { t: 'jardinera', r: [3.40, 5.60, 4.38, 6.90], alto: 0.45, arbol: 0.86 },
    // Costado: cuatro bancas viendo la ciudad, una por arco. El paso entre el mirador y el jardín queda libre.
    { t: 'banca',     r: [1.08, 3.42, 1.80, 4.72], cara: 'E' },
    { t: 'banca',     r: [1.08, 5.47, 1.80, 6.77], cara: 'E' },
    { t: 'banca',     r: [1.08, 7.52, 1.80, 8.82], cara: 'E' },
    { t: 'banca',     r: [1.08, 9.57, 1.80, 10.87], cara: 'E' },
    // Jardín: sombra, una mesa y agua para las mascotas
    { t: 'jardinera', r: [5.05, 7.15, 7.30, 7.95], alto: 0.45, arbol: 0.86 },
    { t: 'jardinera', r: [3.20, 7.20, 4.36, 8.00], alto: 0.45, arbol: 0.86 },
    { t: 'mesaCafe',  c: [3.70, 9.95], tam: [0.8, 0.8] },
    { t: 'bebedero',  r: [5.00, 10.50, 5.40, 10.80], cara: 'N' },
    // Luz baja, que no encandila ni le compite al cielo
    { t: 'baliza',    c: [4.80, 2.20], tam: [0.2, 0.2] },
    { t: 'baliza',    c: [4.80, 5.20], tam: [0.2, 0.2] },
    { t: 'baliza',    c: [2.50, 8.60], tam: [0.2, 0.2] },
  ],
};

// Rooftop: cuatro espacios del mismo tamaño que rotan entre los 44 departamentos. Tres llevan alberca y uno es terraza.
export const ROOFTOP = {
  muros: MUROS_ROOFTOP,
  pisoGeneral: 'exterior',
  conAlberca: ['A', 'B', 'C'],            // D, del lado del atardecer, es la terraza
  cuartos: [
    { id: 'terraza', nombre: 'Terraza privada con alberca', r: [0.65, 0.19, 8.35, 10.94], piso: 'exterior', nota: '18 horas solo para ti. La orilla del agua es una barra: quien está dentro y quien está afuera se ven a los ojos. Cada alberca tiene su propia temperatura' },
    { id: 'corredor', nombre: 'Corredor y bodegas', r: [0.80, 11.09, 11.05, 13.59], piso: 'porcelanato' },
    { id: 'esc',     nombre: 'Escalera',       r: [11.15, 11.09, 16.08, 13.59], piso: 'concreto' },
  ],
  sinAlberca: { nombre: 'Terraza del atardecer', nota: 'La que no lleva alberca: mesa para diez, columpios y un árbol. También rota cada 11 días' },
  // La alberca (medidas, alturas y calor) vive en datos/alberca.js. Con su corona de 20 cm, el hueco del piso también cae en módulo.
  alberca: ALBERCA.vaso,
  corona: 0.20,
  registro: ALBERCA.registro,
  // Lo que llevan los cuatro espacios (un cuadrante; se espeja)
  cuadrante: [
    { t: 'jardinera', r: [0.67, 0.25, 4.14, 1.01], alto: 0.55 },
    { t: 'sofa',     r: [0.67, 4.50, 1.45, 6.90], cara: 'O' },
    { t: 'mesaCentro', r: [1.90, 5.20, 2.60, 6.20] },
    { t: 'sillon',   c: [3.20, 5.10], tam: [0.80, 0.78], rot: 110 },
    { t: 'sillon',   c: [3.20, 6.30], tam: [0.80, 0.78], rot: 70 },
    { t: 'asador',   r: [0.67, 7.69, 1.37, 8.39], cara: 'O' },
    { t: 'refri',    r: [0.67, 8.65, 1.25, 10.80], cara: 'O' },
    { t: 'barra',    r: [2.11, 8.60, 2.90, 10.85], cara: 'O', bancos: true },
    { t: 'planta',   c: [0.95, 7.28], tam: [0.42, 0.42], alto: 1.5 },
  ],
  // Los tres que llevan alberca
  alberquero: [
    { t: 'mesaComedor', r: [1.10, 1.69, 3.78, 2.56] },
    { t: 'maceta',   c: [4.85, 0.62], tam: [0.5, 0.5] },
  ],
  // El que es terraza: donde iría el agua hay una mesa larga y un árbol; bajo la pérgola, dos columpios de cara al sol
  terraza: [
    { t: 'barra',     r: [5.60, 0.28, 7.90, 0.83], cara: 'N' },
    { t: 'columpio',  r: [1.05, 1.55, 2.55, 2.27], cara: 'S' },
    { t: 'columpio',  r: [3.05, 1.55, 4.55, 2.27], cara: 'S' },
    { t: 'mesaComedor', r: [6.35, 1.75, 7.45, 5.15], cara: 'O' },
    { t: 'jardinera', r: [5.55, 6.05, 7.55, 6.90], alto: 0.45, arbol: 1 },
    { t: 'maceta',    c: [4.95, 6.60], tam: [0.5, 0.5] },
    { t: 'maceta',    c: [8.00, 6.45], tam: [0.5, 0.5] },
  ],
  bodegas: rep(4, i => [1.90 + i * 1.00, 12.30, 2.85 + i * 1.00, 13.55]),
};

// Estacionamiento: 8 cajones por nivel, de 2.50 × 5.00 m, con pasillo central de 5.50 m.
// Los autos bajan por dos montacoches; cada cajón tiene cargador y tope, y cada depto su bodega.
const CAJ_PONIENTE = [0.45, 2.95, 5.45, 16.65, 19.15, 21.65].map(y => [0.70, y, 5.70, y + 2.50]);
const CAJ_ORIENTE = [[11.20, 6.10, 16.15, 8.60], [11.20, 15.75, 16.15, 18.25]];
const COLOR_AUTO = ['autoA', 'autoB', 'autoC', 'autoD', 'autoB', 'autoA'];

export const ESTACIONAMIENTO = {
  muros: [...MUROS_ESTACIONAMIENTO, [10.75, 5.85, 16.15, 6.00], [11.00, 3.05, 16.15, 3.25]],   // + el cubo de los montacoches
  pisoGeneral: 'asfalto',
  cuartos: [
    { id: 'autos',   nombre: 'Estacionamiento',  r: [0.65, 0.35, 16.20, 24.50], nota: '8 cajones de 2.50 × 5.00 m · pasillo de 5.50 m' },
    { id: 'tanque',  nombre: 'Cuarto técnico',   r: [12.57, 18.57, 16.20, 24.50], piso: false, nota: 'Tableros y mantenimiento. La cisterna bajó al nivel C, mucho más grande' },
    { id: 'monta',   nombre: 'Montacoches',      r: [10.75, 0.35, 16.20, 5.85], piso: false, nota: 'Dos plataformas: una sube mientras la otra baja' },
    { id: 'basura',  nombre: 'Cuarto de basuras', r: [13.00, 9.30, 16.20, 10.94], piso: false },
    { id: 'esc',     nombre: 'Escalera',          r: [11.15, 11.09, 16.08, 13.59], piso: false },
  ],
  muebles: [
    ...AYUDA,
    // Autos: seis de ocho cajones ocupados, para que se vean las rayas
    ...[0, 1, 3, 4, 5].map((i, k) => ({ t: 'auto', c: [3.15, CAJ_PONIENTE[i][1] + 1.25], tam: [1.86, 4.50], rot: k % 2 ? 90 : -90, color: COLOR_AUTO[k] })),
    { t: 'auto', c: [13.70, 17.00], tam: [1.86, 4.50], rot: 90, color: 'autoC' },
    { t: 'auto', c: [13.45, 4.55], tam: [1.86, 4.50], rot: -90, color: 'autoA', faros: true },              // uno llegando en el montacoches
    // Cargador y tope en cada cajón
    ...CAJ_PONIENTE.flatMap(([x1, y1]) => [{ t: 'cargador', r: [0.70, y1 + 1.10, 0.82, y1 + 1.40], cara: 'O' }, { t: 'tope', r: [1.50, y1 + 0.35, 1.65, y1 + 2.15] }]),
    ...CAJ_ORIENTE.flatMap(([, y1, x2]) => [{ t: 'cargador', r: [x2 - 0.12, y1 + 1.10, x2, y1 + 1.40], cara: 'E' }, { t: 'tope', r: [x2 - 0.90, y1 + 0.35, x2 - 0.75, y1 + 2.15] }]),
    // Bodegas: una por departamento (8 por nivel)
    ...rep(4, i => ({ t: 'bodega', r: [5.90 + i * 1.27, 23.75, 7.13 + i * 1.27, 24.40], cara: 'S' })),
    ...[18.55, 19.53, 22.40, 23.38].map(y => ({ t: 'bodega', r: [11.90, y, 12.55, y + 0.96], cara: 'E' })),
    // Bicis y motos junto al paso peatonal
    { t: 'bicis', r: [0.70, 8.25, 1.55, 10.90], cara: 'O' }, { t: 'bicis', r: [0.70, 13.75, 1.55, 16.40], cara: 'O' },
    { t: 'montacoches', r: [10.75, 0.45, 16.15, 3.05] },
    { t: 'montacoches', r: [10.75, 3.25, 16.15, 5.85] },
    { t: 'columna', r: [4.40, 2.75, 5.00, 3.15] }, { t: 'columna', r: [4.40, 5.25, 5.00, 5.65] },
    { t: 'columna', r: [4.40, 18.95, 5.00, 19.35] }, { t: 'columna', r: [4.40, 21.45, 5.00, 21.85] },
    { t: 'extintor', r: [5.02, 5.30, 5.40, 5.45], cara: 'O' }, { t: 'extintor', r: [5.02, 19.00, 5.40, 19.15], cara: 'O' },
  ],
  // Cajones y andador peatonal pintados en el piso
  cajones: [...CAJ_PONIENTE, ...CAJ_ORIENTE],
  andador: [[5.72, 0.45, 6.62, 9.20], [1.90, 11.50, 6.62, 12.80], [5.72, 9.20, 6.62, 11.50], [5.72, 12.80, 6.62, 24.10]],
};
