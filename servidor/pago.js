// ─────────────────────────────────────────────────────────────────────────────
//  PAGO · la cuota de ingreso: los meses de renta que dice el contrato, más IVA (servidor/firma.js, `cuota`).
//  Hoy es una demostración: nadie paga y no se pide ninguna tarjeta.
//
//  Para cobrar de verdad se agrega aquí un proveedor con dos funciones y se cambia PROVEEDOR:
//    abre(env, pago, solicitud, origen) → { liga }        crea el cobro y regresa la página de pago del proveedor
//    lee(req, env)                      → { id, referencia, centavos } o null
//                                         revisa que el aviso de pago sea auténtico, no solo que haya llegado
//  El monto lo pone el servidor, nunca el navegador. Las llaves van con `wrangler secret`, nunca en el código.
//  Al cambiar, quien pagó en la demostración conserva su lugar y se le pide el pago real antes de poder escoger un departamento.
// ─────────────────────────────────────────────────────────────────────────────
export const PROVEEDOR = 'demo';
const PROVEEDORES = { demo: { abre: async (env, pago) => ({ demo: true, id: pago.id }), lee: async () => null } };
export const proveedor = PROVEEDORES[PROVEEDOR];
