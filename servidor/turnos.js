// ─────────────────────────────────────────────────────────────────────────────
//  TURNOS · departamentos, horario del centro de México y a quién le toca el rooftop
//  44 departamentos entre 4 terrazas = un turno cada 11 días. Cada día le toca a un piso completo, y las terrazas
//  se recorren un lugar por vuelta: de cada cuatro turnos, tres son con alberca. Como 11 no es múltiplo de 7, el día de la semana también cambia.
// ─────────────────────────────────────────────────────────────────────────────
import { CALOR } from '../publico/src/datos/alberca.js';
export const HUSO = '-06:00', PISOS = 11, ABRE = 10, HORAS = 18;                  // el turno: de 10:00 a 4:00. Las otras 6 horas son para limpiar
export const GRADOS = { min: CALOR.min, max: CALOR.max, base: CALOR.base };
const DIA = 86400000, LETRAS = 'ABCD', INICIO = Date.parse('2026-01-01T00:00:00Z');
export const TERRAZAS = ['Terraza A, con alberca', 'Terraza B, con alberca', 'Terraza C, con alberca', 'Terraza del atardecer, sin alberca'];

export const partes = (d) => { const m = /^(\d{1,2})([A-D])$/.exec(d || ''); return m && +m[1] >= 1 && +m[1] <= PISOS ? { piso: +m[1], letra: m[2], i: LETRAS.indexOf(m[2]) } : null; };
export const local = (ms = Date.now()) => { const t = new Date(ms - 6 * 3600000).toISOString(); return { dia: t.slice(0, 10), hora: +t.slice(11, 13) }; };
export const masDias = (dia, n) => new Date(Date.parse(dia + 'T00:00:00Z') + n * DIA).toISOString().slice(0, 10);
export const instante = (dia, hora = 0) => Date.parse(`${dia}T00:00:00${HUSO}`) + hora * 3600000;
export const esDia = (d) => /^\d{4}-\d\d-\d\d$/.test(d || '') && !Number.isNaN(Date.parse(d + 'T00:00:00Z')) && new Date(d + 'T00:00:00Z').toISOString().slice(0, 10) === d;

const num = (dia) => Math.round((Date.parse(dia + 'T00:00:00Z') - INICIO) / DIA), mod = (a, b) => ((a % b) + b) % b;
export const leToca = (depto, dia) => mod(num(dia), PISOS) === partes(depto).piso - 1;
export const terraza = (depto, dia) => mod(partes(depto).i + Math.floor(num(dia) / PISOS), 4);
export function proximos(depto, desde, n) { let d = desde; while (!leToca(depto, d)) d = masDias(d, 1); return Array.from({ length: n }, (_, k) => masDias(d, k * PISOS)); }
export const ventana = (dia) => [instante(dia, ABRE), instante(dia, ABRE + HORAS)];
// Su cajón: 44 en seis niveles. En el primer sótano hay cuatro, porque los otros cuatro son de visitas
export const cajon = (depto) => { const p = partes(depto), i = (p.piso - 1) * 4 + p.i; return 'E' + (i < 4 ? 1 : 2 + Math.floor((i - 4) / 8)); };
