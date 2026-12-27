// ─────────────────────────────────────────────────────────────────────────────
//  ACABADOS DE PISO · todo en módulo de 40 cm
//
//  Reglas del despiece
//   1. Una sola medida base: 40 × 40. La otra pieza es su múltiplo (40 × 80) y la
//      duela cerámica mide 20 × 120: media pieza por tres.
//   2. La primera pieza va entera en la esquina que se ve; el corte queda en la que
//      no se ve: bajo el lavabo, detrás de la lavadora o contra el muro técnico.
//   3. En los pasillos el campo es de piezas enteras y lo que sobra se resuelve con
//      una cenefa oscura al perímetro: se ve a propósito y tapa lo chueco del muro.
//   4. El sobrante de una pieza cortada se usa en la siguiente fila si alcanza.
//   5. No se pone madera debajo de un mueble fijo: solo entra 10 cm bajo su zoclo.
// ─────────────────────────────────────────────────────────────────────────────

export const MODULO = 0.40;
const TOLERANCIA = 0.012;                       // hasta 12 mm los absorben las juntas y el zoclo

export const PISO = {
  madera:      { nombre: 'Madera de ingeniería' },
  azulejo:     { nombre: 'Porcelanato 40 × 40', pieza: [0.40, 0.40] },
  porcelanato: { nombre: 'Porcelanato tipo terrazo 40 × 40', pieza: [0.40, 0.40] },
  duelaCeramica: { nombre: 'Porcelanato tipo madera 20 × 120', pieza: [1.20, 0.20] },
  exterior:    { nombre: 'Porcelanato exterior de 2 cm, 40 × 80, sobre soportes', pieza: [0.80, 0.40] },
  mosaico:     { nombre: 'Porcelanato de alberca 40 × 40', pieza: [0.40, 0.40] },
  deck:        { nombre: 'Deck técnico, tablas de 14 cm' },
  concreto:    { nombre: 'Concreto pulido' },
  caucho:      { nombre: 'Caucho' },
};

const eje = (largo, p) => { const n = Math.floor((largo + TOLERANCIA) / p), r = largo - n * p; return { n, resto: r > TOLERANCIA ? r : 0 }; };

// Desde qué esquina arranca la primera pieza entera. desde: ['ini' | 'fin' | 'centro', lo mismo en y]
export function arranque([x1, y1, x2, y2], pieza, desde = ['ini', 'ini']) {
  const punto = (a, b, p, modo) => (modo === 'fin' ? b : modo === 'centro' ? (a + b - eje(b - a, p).n * p) / 2 : a);
  return [punto(x1, x2, pieza[0], desde[0]), punto(y1, y2, pieza[1], desde[1])];
}
// El campo de piezas enteras, centrado (lo que queda fuera es la cenefa)
export function campo([x1, y1, x2, y2], pieza) {
  const a = eje(x2 - x1, pieza[0]), b = eje(y2 - y1, pieza[1]), mx = (x2 - x1 - a.n * pieza[0]) / 2, my = (y2 - y1 - b.n * pieza[1]) / 2;
  return [x1 + mx, y1 + my, x2 - mx, y2 - my];
}
// Cuántas piezas lleva un cuarto: enteras, cortadas, las que se compran y cuánto se desperdicia
export function despiece(r, pieza) {
  const w = r[2] - r[0], h = r[3] - r[1], a = eje(w, pieza[0]), b = eje(h, pieza[1]);
  const tira = (resto, p, n) => (resto ? { cortes: n, compra: Math.ceil(n / Math.max(1, Math.floor((p + 1e-6) / resto))) } : { cortes: 0, compra: 0 });
  const t1 = tira(a.resto, pieza[0], b.n), t2 = tira(b.resto, pieza[1], a.n), e = a.resto && b.resto ? 1 : 0;
  const enteras = a.n * b.n, compra = enteras + t1.compra + t2.compra + e;
  return { enteras, cortadas: t1.cortes + t2.cortes + e, compra, merma: Math.max(0, compra * pieza[0] * pieza[1] / (w * h) - 1) };
}
