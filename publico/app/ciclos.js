// ─────────────────────────────────────────────────────────────────────────────
//  CICLOS · los meses de la suscripción. Los usan la app y el servidor: la cuenta es la misma en los dos.
//  Quien entró el 31 cobra el último día en los meses cortos, y vuelve al 31 cuando lo hay.
// ─────────────────────────────────────────────────────────────────────────────
export const IVA = 0.16;
export const ciclo = (inicio, n) => {
  const [a, m, d] = inicio.split('-').map(Number), t = m - 1 + n, y = a + Math.floor(t / 12), mm = ((t % 12) + 12) % 12, tope = new Date(Date.UTC(y, mm + 1, 0)).getUTCDate();
  return `${y}-${String(mm + 1).padStart(2, '0')}-${String(Math.min(d, tope)).padStart(2, '0')}`;
};
export const antes = (dia) => new Date(Date.parse(dia + 'T12:00:00Z') - 864e5).toISOString().slice(0, 10);
// En qué mes va: 0 es el primero. Negativo si todavía no entra
export const enCual = (inicio, hoy) => { let n = (Number(hoy.slice(0, 4)) - Number(inicio.slice(0, 4))) * 12 + Number(hoy.slice(5, 7)) - Number(inicio.slice(5, 7)); while (ciclo(inicio, n) > hoy) n--; while (ciclo(inicio, n + 1) <= hoy) n++; return n; };
export const esInicio = (inicio, dia) => ciclo(inicio, enCual(inicio, dia)) === dia;
// El siguiente cobro, o null si ya no hay
export const siguiente = (c, hoy) => { const n = enCual(c.inicio, hoy), d = n < 0 ? c.inicio : ciclo(c.inicio, n + 1); return c.hasta && d >= c.hasta ? null : d; };
export const conIva = (renta) => Math.round(renta * (1 + IVA));
// El primer mes que ya no se cobra, si se muda ese día
export const cierra = (inicio, dia) => ciclo(inicio, Math.max(0, enCual(inicio, dia)) + 1);
