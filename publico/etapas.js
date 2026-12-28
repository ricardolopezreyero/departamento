// ─────────────────────────────────────────────────────────────────────────────
//  ETAPAS · lo que comparten el servidor, el portal y el tablero sobre el proceso para vivir aquí
//  Aquí solo va lo que cualquiera puede ver. Los motivos para cerrar una solicitud están en el servidor.
// ─────────────────────────────────────────────────────────────────────────────
export const LUGAR = 3333, HORAS = 72, FOTOS = [2, 6], ADULTOS = 4;           // pesos del lugar en la lista · horas para contestar una oferta · fotos, mínimo y máximo
export const INGRESOS = ['Menos de $100,000', 'De $100,000 a $150,000', 'De $150,000 a $200,000', 'Más de $200,000'];
export const PAGA = ['Yo', 'Entre los que vamos a vivir ahí', 'La empresa donde trabajo', 'Alguien más'];
// El camino que ve quien solicita, y en qué paso va según su estado
export const CAMINO = ['Pre registro', 'Precalificación', 'Fotos y currículum', 'Autorización', `Tu lugar, $${LUGAR.toLocaleString('en-US')}`, 'Lista de espera', 'Tu departamento'];
export const PASO = { recibida: 1, revision: 1, preaprobada: 2, autorizar: 3, autorizada: 4, espera: 5, invitada: 6, acepta: 6, vive: 7 };
export const ESTADOS = [['recibida', 'Falta precalificar'], ['revision', 'Por revisar'], ['preaprobada', 'Preaprobada'], ['autorizar', 'Por autorizar'], ['autorizada', 'Preautorizada, falta su pago'], ['espera', 'Lista de espera'], ['invitada', 'Tiene una oferta'], ['acepta', 'Aceptó, falta el contrato'], ['vive', 'Vive aquí'], ['cerrada', 'Cerrada']];
export const claveZona = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9ñ]+/g, ' ').trim();
