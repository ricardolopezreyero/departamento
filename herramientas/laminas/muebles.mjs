// ─────────────────────────────────────────────────────────────────────────────
//  MUEBLES · qué se manda hacer y cómo se arma cada uno
//  Las medidas salen de datos/departamento.js. Los que el molde dibuja como un
//  bloque (cocina, isla, burós…) aquí se abren en sus tableros, para el taller.
// ─────────────────────────────────────────────────────────────────────────────
import { DEPARTAMENTO } from '../../publico/src/datos/departamento.js';
import { LOBBY, AMENIDADES, PARQUE } from '../../publico/src/datos/niveles.js';
import { MUEBLE, HERRAJE } from '../../publico/src/datos/guardado.js';
import { pieza } from './grabar.mjs';
import { medidas } from './dibujo.mjs';

const G = MUEBLE.tablero, D0 = DEPARTAMENTO.muebles, VA = DEPARTAMENTO.variantes;
const busca = (t, i = 0) => D0.filter(m => m.t === t)[i];

// Tablero suelto con nombre. (u, v, z) en metros, igual que en el molde
const T = (n, mat, u1, v1, u2, v2, z0, z1, capa = 'muebles') => ({ k: 'caja', n, mat, capa, p: [[u1, v1], [u2, v1], [u2, v2], [u1, v2]], z0, z1 });
const cajon = (u1, u2, v0, D, z0, z1, mat, abre = 0.30) => [
  T('Frente de cajón', mat, u1 + 0.002, D - 0.02, u2 - 0.002, D, z0 + 0.002, z1 - 0.002, 'puertas'), T('Jaladera', 'marco', (u1 + u2) / 2 - 0.08, D, (u1 + u2) / 2 + 0.08, D + 0.016, z1 - 0.05, z1 - 0.035, 'puertas'),
  T('', mat, u1 + 0.002, D - 0.02 + abre, u2 - 0.002, D + abre, z0 + 0.002, z1 - 0.002, 'abierto'), T('', 'blanco', u1 + 0.035, v0 + 0.03 + abre, u2 - 0.035, D - 0.02 + abre, z0 + 0.02, z1 - 0.04, 'abierto'), T('', 'marco', (u1 + u2) / 2 - 0.08, D + abre, (u1 + u2) / 2 + 0.08, D + abre + 0.016, z1 - 0.05, z1 - 0.035, 'abierto')];
const puerta = (u1, u2, D, z0, z1, mat, izq) => [
  T('Puerta', mat, u1 + 0.002, D - 0.02, u2 - 0.002, D, z0 + 0.002, z1 - 0.002, 'puertas'), T('Jaladera', 'marco', izq ? u2 - 0.035 : u1 + 0.02, D, izq ? u2 - 0.02 : u1 + 0.035, D + 0.022, z1 - 0.19, z1 - 0.03, 'puertas'),
  T('', mat, izq ? u1 : u2 - 0.02, D, izq ? u1 + 0.02 : u2, D + (u2 - u1) - 0.004, z0 + 0.002, z1 - 0.002, 'abierto')];
const cuerpo = (u1, u2, v1, D, z0, z1, mat, tapa = true) => [
  T('Respaldo', 'blanco', u1 + G, v1, u2 - G, v1 + G, z0, z1), T('Costado', mat, u1, v1, u1 + G, D - 0.02, z0, z1), T('Costado', mat, u2 - G, v1, u2, D - 0.02, z0, z1),
  T('Piso', 'blanco', u1 + G, v1 + G, u2 - G, D - 0.02, z0, z0 + G), ...(tapa ? [T('Tapa', mat, u1 + G, v1 + G, u2 - G, D - 0.02, z1 - G, z1)] : [])];
const voltea = (l, W) => l.map(r => ({ ...r, p: r.p.map(([u, v]) => [u, W - v]) }));
const quita = (rec, f) => rec.filter(r => !f(r, medidas(r)));

// Cómo se arman por dentro los que el molde trae cerrados
const ARMA = {
  cocina(rec, L, D) {
    const b = L - 0.62, lv = b - 0.62, F = D - 0.012, na = Math.max(2, Math.round(b / 0.5)), wa = b / na, no = (r, q) => r.mat === 'nogal' && q.x1 < b - 0.1 || (r.mat === 'negro' && q.z1 < 0.87 && q.x1 < b) || (r.mat === 'negro' && q.z0 > 1.4 && q.x1 < b) || (r.mat === 'marco' && q.z0 > 0.7 && q.z1 < 0.8);
    return [...quita(rec, no), T('Zoclo', 'negro', 0, 0.06, b, D - 0.07, 0, 0.10), ...cuerpo(0, lv, 0.02, F, 0.10, 0.86, 'nogal', false), T('Refuerzo de tarja', 'blanco', G, 0.02 + G, lv - G, 0.12, 0.842, 0.86), T('Refuerzo de tarja', 'blanco', G, F - 0.10, lv - G, F - 0.02, 0.842, 0.86),
      ...puerta(0, lv / 2, F, 0.103, 0.856, 'nogal', true), ...puerta(lv / 2, lv, F, 0.103, 0.856, 'nogal', false),
      T('Costado', 'nogal', b - G, 0.02, b, F - 0.02, 0.10, 0.86),
      ...Array.from({ length: na }, (_, i) => [...cuerpo(i * wa, (i + 1) * wa, 0, 0.34, 1.505, 2.30, 'nogal'), T('Entrepaño', 'blanco', i * wa + G, G, (i + 1) * wa - G, 0.30, 1.89, 1.89 + G, 'abierto'), ...puerta(i * wa, i * wa + wa / 2, 0.34, 1.505, 2.30, 'nogal', true), ...puerta(i * wa + wa / 2, (i + 1) * wa, 0.34, 1.505, 2.30, 'nogal', false)]).flat()];
  },
  isla(rec, L, D) {
    const F = D - 0.14, v0 = 0.14, m = [0, 0.97, 1.78, L];
    return [...quita(rec, (r, q) => r.mat === 'nogal' && q.z1 < 0.9 || (r.mat === 'negro' && q.z1 < 0.1)), T('Zoclo', 'negro', 0.02, 0.19, L - 0.02, D - 0.19, 0, 0.07), T('Panel visto', 'nogal', 0, v0, L, v0 + 0.018, 0.07, 0.88),
      ...m.slice(1).flatMap((u, i) => cuerpo(m[i], u, v0 + 0.018, F, 0.07, 0.88, 'nogal', false)), ...puerta(m[0], m[1] / 2, F, 0.07, 0.86, 'nogal', true), ...puerta(m[1] / 2, m[1], F, 0.07, 0.86, 'nogal', false), T('Entrepaño', 'blanco', G, v0 + 0.04, m[1] - G, F - 0.03, 0.46, 0.478, 'abierto'),
      ...cajon(m[1], m[2], v0, F, 0.07, 0.42, 'nogal'), ...cajon(m[1], m[2], v0, F, 0.42, 0.74, 'nogal', 0), T('Frente fijo', 'nogal', m[1] + 0.002, F - 0.02, m[2] - 0.002, F, 0.742, 0.858, 'puertas'),
      ...puerta(m[2], L, F, 0.07, 0.86, 'nogal', false), T('Entrepaño', 'blanco', m[2] + G, v0 + 0.04, L - G, F - 0.03, 0.46, 0.478, 'abierto')];
  },
  lavabo(rec, L, D) {
    const F = D - 0.028;
    return [...quita(rec, (r, q) => (r.mat === 'nogal' && q.z0 < 0.4) || (r.mat === 'negro' && q.z0 > 0.5 && q.z1 < 0.6)), ...cuerpo(0.02, L - 0.02, 0.02, F, 0.30, 0.80, 'nogal', false), ...cajon(0.02, L - 0.02, 0.02, F, 0.30, 0.55, 'nogal', 0.24), ...cajon(0.02, L - 0.02, 0.02, F, 0.55, 0.80, 'nogal', 0)];
  },
  buro(rec, L, D) { return [...quita(rec, (r, q) => (r.mat === 'nogal' && q.z0 > 0.1) || (r.mat === 'marco' && q.z0 < 0.4)), ...cuerpo(0, L, 0, D, 0.12, 0.50, 'nogal', false), ...cajon(0, L, 0, D, 0.30, 0.50, 'nogal', 0.28)]; },
  escritorio(rec, L, D) {
    const F = D - 0.04; return [...quita(rec, (r, q) => (r.mat === 'roble' && q.z1 < 0.73) || (r.mat === 'marco' && q.z0 < 0.65) || /^tela|^nogal/.test(r.mat) && q.y1 > D * 0.6), ...cuerpo(0.02, 0.46, 0.02, F, 0.42, 0.72, 'roble', false), ...cajon(0.02, 0.46, 0.02, F, 0.42, 0.57, 'roble', 0.28), ...cajon(0.02, 0.46, 0.02, F, 0.57, 0.72, 'roble', 0)];
  },
  repisa(rec, L, D) { return [...quita(rec, (r, q) => r.mat === 'nogal' || r.mat === 'negro' || r.mat === 'marco'), ...cuerpo(0, L, 0, D, 0.88, 1.00, 'nogal'), ...cajon(0.018, L - 0.018, 0, D, 0.898, 0.982, 'nogal', 0.10)]; },
  comoda(rec, L, D) { return [...quita(rec, (r, q) => (r.mat === 'nogal') || (r.mat === 'marco' && q.y1 >= D - 1e-3) || (r.mat === 'negro' && q.y1 >= D - 1e-3)), ...cuerpo(0, L, 0, D, 0.08, 0.86, 'nogal', false), ...[0, 1, 2].flatMap(i => cajon(0, L, 0, D, 0.08 + i * 0.26, 0.08 + (i + 1) * 0.26, 'nogal', i === 1 ? 0.28 : 0))]; },
  cama(rec, L, D) {
    const u0 = 0.02, u1 = L - 0.02, z1 = 0.28, a = 0.10;
    return [...quita(rec, (r, q) => (r.mat === 'nogal' && q.z1 < 0.3) || (r.mat === 'negro' && q.z0 > 0.05) || (r.mat === 'marco' && q.z1 < 0.25)),
      T('Costado', 'nogal', u0, a, u0 + G, 0.45, 0.05, z1), T('Costado', 'nogal', u1 - G, a, u1, 0.45, 0.05, z1), T('Cabezal', 'nogal', u0 + G, a, u1 - G, a + G, 0.05, z1), T('Larguero central', 'blanco', L / 2 - G / 2, a + G, L / 2 + G / 2, D - 0.40, 0.05, z1 - G), T('Base del colchón', 'blanco', u0 + G, a + G, u1 - G, D - G, z1 - G, z1),
      ...[0, 1].flatMap(i => { const v = 0.45 + i * (D - 0.50) / 2, w = v + (D - 0.50) / 2 - 0.02; return [u0, u1 - G].map(u => T('Frente de cajón', 'nogal', u, v, u + G, w, 0.055, z1 - 0.005, 'puertas')); }), T('Frente de cajón', 'nogal', u0 + 0.12, D - G, u1 - 0.12, D, 0.055, z1 - 0.005, 'puertas')];
  },
};

// ── Lista de lo que se manda hacer ───────────────────────────────────────────
// [clave, nombre, renglón de datos, piezas por departamento, dónde va, notas del taller]
const W = 'Frentes de chapa natural con barniz mate de poliuretano; cuerpo de contrachapado de 18 mm con melamina clara hidrófuga.';
const TOTAL = {'M-09': 77, 'M-13': 66, 'M-14': 22, 'M-15': 132, 'M-16': 55, 'M-17': 88, 'M-19': 88, 'M-25': 11, 'M-26': 33, 'M-28': 110, 'M-30': 132};   // los que cambian según el departamento
export const MUEBLES = [
  ['M-01', 'Clóset principal, muro largo', busca('closet', 0), 1, 'Vestidor de la habitación principal', ['El tramo de la derecha no lleva puerta: es el rincón de la L y se alcanza desde el módulo de junto.']],
  ['M-02', 'Clóset principal, muro corto', busca('closet', 1), 1, 'Vestidor de la habitación principal', ['Cierra la L con el M-01. Se arma primero el M-01.']],
  ['M-03', 'Clóset de la multiusos', busca('closet', 2), 1, 'Vestidor de la habitación multiusos', []],
  ['M-04', 'Zapatera', busca('closet', 3), 1, 'Vestidor de la habitación multiusos, enfrente del clóset', ['Mide 33 cm de fondo: no es para colgar ropa.']],
  ['M-05', 'Clóset de entrada', busca('closet', 4), 1, 'Lobby privado, junto al elevador', ['El riel de abrigos sale de frente, porque el fondo es de 45 cm. Espejo de cuerpo entero en la puerta.']],
  ['M-06', 'Muro de tele de la sala', busca('muebleTele', 1), 1, 'Sala', ['El nicho recibe una tele de 55 pulgadas (123 cm). Una de 65 mide 145 cm y no cabe.', 'La torre de la izquierda va abierta: libros y recuerdos.']],
  ['M-07', 'Muro de tele de la habitación principal', busca('muebleTele', 0), 1, 'Habitación principal', ['El nicho recibe una tele de 43 pulgadas (96 cm). Una de 50 mide 112 cm y no cabe.']],
  ['M-08', 'Muro de tele de la multiusos', VA.A.muebles.find(m => m.t === 'muebleTele'), 1, 'Habitación multiusos', ['El nicho recibe una tele de 43 pulgadas (96 cm).']],
  ['M-09', 'Puente sobre la cama', busca('puente'), 2, 'Sobre la cabecera, en las dos habitaciones (el D no lleva en la multiusos)', ['Cuelga de un riel continuo de acero, atornillado cada 30 cm. Nunca de dos ménsulas.']],
  ['M-10', 'Despensa con columna de hornos', busca('alacena'), 1, 'Cocina', ['Hueco del horno: 56 × 59 × 55 cm libres. Se corta con la ficha del horno en la mano.', 'Ventilación de 5 cm atrás de la columna, abierta hacia arriba.']],
  ['M-11', 'Cocina', busca('cocina'), 1, 'Cocina', ['La tarja queda toda dentro de su mueble y no invade el lavavajillas.', 'Sobre el refrigerador se deja aire de 3 cm a cada lado de la rejilla.']],
  ['M-12', 'Isla con parrilla', busca('isla'), 1, 'Cocina y comedor', ['Una punta va contra el muro: por ahí llega la luz de la parrilla.', 'Aire libre bajo la parrilla: el primer frente del centro es fijo.']],
  ['M-13', 'Cama matrimonial con cajones', busca('cama'), 1, 'Las dos habitaciones (la multiusos, en A y C)', ['Colchón de 150 × 190 cm.', 'Cinco cajones: dos por lado y uno a los pies.']],
  ['M-14', 'Cama individual con cajones', VA.B.muebles.find(m => m.t === 'cama'), 0, 'Multiusos del departamento B: dos por departamento', ['Colchón de 100 × 190 cm.']],
  ['M-15', 'Buró', busca('buro'), 2, 'A los lados de cada cama', ['El contacto queda atrás, a 40 cm de alto. Deja paso de 6 cm para el cable.']],
  ['M-16', 'Escritorio', busca('escritorio'), 1, 'Habitación principal; también en la multiusos del A', ['Paso de cables de 6 cm en la cubierta, atrás del monitor.']],
  ['M-17', 'Lavabo de baño con botiquín', busca('lavabo', 0), 2, 'Los dos baños completos', ['El cajón de arriba lleva un recorte para el céspol.', 'El espejo es la puerta del botiquín, de 13 cm de fondo.']],
  ['M-18', 'Lavabo del medio baño', busca('lavabo', 2), 1, 'Medio baño', ['Igual al M-17, más angosto: una sola puerta de espejo.']],
  ['M-19', 'Gabinete sobre el WC, baños', busca('gabinete', 0), 2, 'Los dos baños completos', ['Nunca tapa la placa de descarga: el gabinete empieza a 1.40 m.']],
  ['M-20', 'Gabinete sobre el WC, medio baño', busca('gabinete', 3), 1, 'Medio baño', []],
  ['M-21', 'Gabinete de lavandería con tubo', busca('gabinete', 2), 1, 'Lavandería', ['Abajo lleva un tubo de acero para tender camisas.']],
  ['M-22', 'Gabinete sobre la torre de lavado', busca('lavadoras'), 1, 'Lavandería', ['El gabinete se cuelga; no se recarga en la secadora.', 'La torre se saca de frente sin desmontar el mueble.']],
  ['M-23', 'Mueble de limpieza', busca('torre'), 1, 'Lavandería, delante del ducto', ['El respaldo es desmontable: atrás está el ducto de la bajante.']],
  ['M-24', 'Repisa de llegada', busca('repisa'), 1, 'Lobby privado', ['Un cajón para llaves y correo.']],
  ['M-25', 'Cómoda', VA.D.muebles.find(m => m.t === 'comoda'), 0, 'Multiusos del departamento D', ['Se fija al muro para que no se voltee.']],
  ['M-26', 'Cuna', VA.C.muebles.find(m => m.t === 'cuna'), 0, 'Multiusos de C (una) y D (dos)', ['Separación entre barrotes: menos de 6.5 cm. Pintura sin plomo.', 'Conviene comprarla certificada; esta medida es la que cabe.']],
  ['M-27', 'Sofá de la sala', busca('sofa'), 1, 'Sala', ['No hay uno de catálogo de esta medida con funda desmontable: se manda hacer.', 'Cada pieza entra por el elevador: respaldo desmontable.'], 'tapicería'],
  ['M-28', 'Sillón', busca('sillon'), 2, 'Sala', [], 'tapicería'],
  ['M-29', 'Mesa de centro', busca('mesaCentro'), 1, 'Sala', ['Orillas redondeadas, radio de 5 mm.'], 'carpintería'],
  ['M-30', 'Sillón de terraza', busca('camastro'), 3, 'Terraza', ['Todo resiste la intemperie: madera termotratada o aluminio.'], 'exterior'],
].map(([clave, nombre, m, porDepto, donde, notas, tipo]) => ({ clave, nombre, m, total: TOTAL[clave] || 44 * porDepto, donde, notas, tipo: tipo || 'guardar', material: W }));

const b = (l, t, f = () => true) => l.find(m => m.t === t && f(m));
export const COMUNES = [
  ['C-01', 'Mostrador de recepción', b(LOBBY.muebles, 'mostrador', m => m.r[0] > 13 && m.r[1] < 2), 1, 'Recepción del lobby'], ['C-02', 'Mostrador de la tienda', b(LOBBY.muebles, 'mostrador'), 1, 'Tienda del lobby'],
  ['C-03', 'Estante doble de la tienda', b(LOBBY.muebles, 'estante', m => m.doble), 1, 'Tienda del lobby'], ['C-04', 'Estante de pared', b(LOBBY.muebles, 'estante', m => !m.doble), 3, 'Tienda y farmacia; cambia el largo'],
  ['C-05', 'Barra del café', b(LOBBY.muebles, 'barra', m => m.cafe), 1, 'Café del lobby'], ['C-06', 'Mesa de café', b(LOBBY.muebles, 'mesaCafe'), 9, 'Café y zona de personal'],
  ['C-07', 'Mesa de juntas', b(AMENIDADES.muebles, 'mesaJuntas'), 3, 'Salas de juntas'], ['C-08', 'Mesa de trabajo doble', b(AMENIDADES.muebles, 'bancaTrabajo'), 3, 'Work space'],
  ['C-09', 'Butacas del cine', b(AMENIDADES.muebles, 'butacas'), 1, 'Sala de cine'], ['C-10', 'Repisa de pesas del gimnasio', b(AMENIDADES.muebles, 'repisaPesas'), 1, 'Gimnasio'],
  ['C-11', 'Banca del parque', b(PARQUE.cuadrante, 'banca'), 36, 'Parque elevado; cambia el largo'], ['C-12', 'Columpio del parque', b(PARQUE.cuadrante, 'columpio'), 4, 'Parque elevado'], ['C-13', 'Jardinera con árbol', b(PARQUE.cuadrante, 'jardinera'), 24, 'Parque elevado; cambia la medida'],
].map(([clave, nombre, m, cuantos, donde]) => ({ clave, nombre, m, cuantos, donde }));

export function arma(m, limpio = false) {
  const q = pieza(m), rec = ARMA[m.t] ? ARMA[m.t](q.rec, q.L, q.D) : q.rec;
  return { ...q, rec: limpio ? rec.filter(r => ['muebles', 'puertas', 'abierto', 'equipos', 'vegetacion'].includes(r.capa)) : rec };
}

// ── Lista de corte: se lee de los tableros del propio mueble ─────────────────
const MADERA = { blanco: 'Contrachapado 18 mm, melamina clara', roble: 'Chapa de roble, barniz mate', nogal: 'Chapa de nogal, barniz mate', negro: 'Aluminio negro mate', cuarzo: 'Cuarzo de 2 cm' };
const CAJON = 'Contrachapado 15 mm, melamina clara';
export function despiece({ rec, D }) {
  const filas = new Map(), pon = (n, mat, dims, grueso, c = 1) => { const [l, a] = dims.map(x => Math.round(x * 1000) / 10).sort((i, j) => j - i), k = [n, mat, l, a, grueso].join('|'); const f = filas.get(k) || { n, mat, l, a, grueso, c: 0 }; f.c += c; filas.set(k, f); };
  let bisagras = 0, correderas = 0, jaladeras = 0, tubo = 0, led = 0;
  const jala = rec.filter(r => r.capa === 'puertas' && r.mat === 'marco').map(medidas);
  for (const r of rec) {
    if (r.k !== 'caja') continue;
    const q = medidas(r), dx = q.x2 - q.x1, dy = q.y2 - q.y1, dz = q.z1 - q.z0, fino = Math.min(dx, dy, dz);
    if (r.capa === 'abierto' && r.mat === 'inox' && Math.abs(dz - 0.028) < 1e-3) tubo += Math.max(dx, dy);
    if (r.capa === 'luzMueble' && dx > dz) led += dx; if (r.capa === 'luzMueble' && dz >= dx) led += dz;
    if (r.capa === 'puertas' && r.mat === 'marco' && [dx, dy, dz].filter(x => x < 0.03).length === 2) jaladeras++;
    if (r.n === '' || !MADERA[r.mat] || fino < 0.0115 || fino > (dz === fino && /roble|nogal/.test(r.mat) && r.capa === 'muebles' ? 0.046 : 0.0205) || !['muebles', 'puertas', 'abierto'].includes(r.capa)) { if (r.n === 'Zoclo' || (r.mat === 'negro' && r.capa === 'muebles' && q.z0 === 0 && Math.abs(dz - MUEBLE.zoclo) < 1e-3)) pon('Zoclo', MADERA.negro, [dx, dz], 15); continue; }
    if (r.mat === 'negro') continue;
    if (r.capa === 'puertas') {
      const esCajon = r.n ? r.n === 'Frente de cajón' : dz < 0.45 && jala.some(j => j.x2 - j.x1 > j.z1 - j.z0 && j.x1 >= q.x1 - 1e-3 && j.x2 <= q.x2 + 1e-3 && j.z0 >= q.z0 && j.z1 <= q.z1);
      const w = dx > dy ? dx : dy;
      if (esCajon) { correderas++; const f = D >= 0.55 ? 0.50 : D >= 0.44 ? 0.35 : 0.25, h = Math.max(0.09, dz - 0.05); pon('Frente de cajón', MADERA[r.mat], [w, dz], 20); pon('Costado de cajón', CAJON, [f, h], 15, 2); pon('Trasera y contrafrente', CAJON, [w - 0.10, h], 15, 2); pon('Fondo de cajón', 'Contrachapado 6 mm, melamina clara', [w - 0.08, f], 6); }
      else { pon(r.n || 'Puerta', MADERA[r.mat], [w, dz], 20); if ((r.n || 'Puerta') === 'Puerta') bisagras += HERRAJE.bisagras(dz); }
      continue;
    }
    if (r.capa === 'abierto' && (r.mat !== 'blanco' || !(Math.abs(dz - G) < 1e-3))) continue;
    if (dz === fino && fino > 0.0205) { pon(r.n || 'Cubierta', `${MADERA[r.mat].split(',')[0]}, ${Math.round(fino * 1000)} mm`, [dx, dy], 25); continue; }
    if (dz === fino || Math.abs(dz - fino) < 1e-6) pon(r.n || (r.capa === 'abierto' ? 'Entrepaño movible' : r.mat === 'blanco' ? 'Piso o entrepaño fijo' : 'Tapa o repisa vista'), MADERA[r.mat], [dx, dy], 18);
    else if (Math.abs(dx - fino) < 1e-6) pon(r.n || (r.mat === 'blanco' ? 'División' : 'Costado'), MADERA[r.mat], [dy, dz], 18);
    else pon(r.n || (r.mat === 'blanco' ? 'Respaldo' : 'Panel de fondo'), MADERA[r.mat], [dx, dz], 18);
  }
  const junta = []; for (const f of [...filas.values()].filter(x => x.a > 2.5)) { const g = junta.find(x => x.n === f.n && x.mat === f.mat && x.grueso === f.grueso && Math.abs(x.l - f.l) < 0.25 && Math.abs(x.a - f.a) < 0.25); if (g) g.c += f.c; else junta.push({ ...f }); }   // lo que difiere en 2 mm o menos es la misma pieza
  const L = junta, orden = ['Cubierta', 'Costado', 'División', 'Respaldo', 'Panel', 'Piso', 'Tapa', 'Entrepaño', 'Puerta', 'Frente', 'Costado de cajón', 'Trasera', 'Fondo', 'Zoclo'];
  const pos = n => { let k = -1, m = -1; orden.forEach((o, i) => { if (n.startsWith(o) && o.length > m) { k = i; m = o.length; } }); return k < 0 ? 99 : k; };
  return { filas: L.sort((a, b2) => pos(a.n) - pos(b2.n) || b2.l - a.l), herrajes: { bisagras, correderas, jaladeras, tubo, led } };
}
