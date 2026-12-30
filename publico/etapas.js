// ─────────────────────────────────────────────────────────────────────────────
//  ETAPAS · lo que comparten el servidor, el portal y el tablero sobre el proceso para vivir aquí
//  Aquí solo va lo que cualquiera puede ver. Los motivos para cerrar una solicitud están en el servidor.
// ─────────────────────────────────────────────────────────────────────────────
export const HORAS = 72, FOTOS = [2, 6], ADULTOS = 4;           // horas para escoger departamento desde que se le avisa · fotos, mínimo y máximo
export const INGRESOS = ['Menos de $130,000', 'De $130,000 a $165,000', 'De $165,000 a $220,000', 'Más de $220,000'];
export const PAGA = ['Yo', 'Entre los que vamos a vivir ahí', 'La empresa donde trabajo', 'Alguien más'];
// El camino que ve quien solicita, y en qué paso va según su estado
export const CAMINO = ['Pre registro', 'Precalificación', 'Fotos y currículum', 'Autorización', 'Contrato y cuota de ingreso', 'Escoge tu departamento', 'Tu departamento'];
export const PASO = { recibida: 1, revision: 1, preaprobada: 2, autorizar: 3, autorizada: 4, espera: 5, invitada: 5, acepta: 6, vive: 7 };
export const ESTADOS = [['recibida', 'Falta precalificar'], ['revision', 'Por revisar'], ['preaprobada', 'Preaprobada'], ['autorizar', 'Por autorizar'], ['autorizada', 'Autorizada, falta su firma o su pago'], ['espera', 'Pagó, espera departamento'], ['invitada', 'Puede escoger departamento'], ['acepta', 'Escogió, falta entregarle'], ['vive', 'Vive aquí'], ['cerrada', 'Cerrada']];
// Quien escribe «San Pedro», «Valle Oriente» o «San Pedro Garza García» se forma en la misma fila: la del primer edificio
export const claveZona = (t) => { const z = String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ]+/g, ' ').trim(); return /valle oriente|san pedro garza|garza garcia|^san pedro( (nl|n l|nuevo leon|monterrey))?$/.test(z) ? 'valle oriente' : z; };
