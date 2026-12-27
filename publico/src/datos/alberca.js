// ─────────────────────────────────────────────────────────────────────────────
//  ALBERCA · alturas y temperatura
//  La alberca se diseña desde los ojos: quien está dentro, quien camina y quien
//  está sentado platican sin agacharse ni voltear hacia arriba. Por eso el agua
//  no queda al ras del piso: la orilla sube a la altura de una barra.
//  Todas las alturas van sobre el piso terminado de la terraza, en metros.
// ─────────────────────────────────────────────────────────────────────────────
export const PERSONA = {
  talla: 1.70,          // estatura de diseño
  ojosPie: 0.935,       // altura de los ojos de pie ÷ estatura
  ojosSentado: 0.445,   // del asiento a los ojos ÷ estatura
};

export const ALBERCA = {
  // El vaso mide 2.80 × 5.60: 7 × 14 piezas de 40 cm. De alto lleva 3 hiladas enteras y una cinta de 8 cm al ras del agua
  vaso: [5.55, 1.10, 8.35, 6.70],
  fondo: -0.23, tirante: 1.20, libre: 0.08, corona: 0.04,
  muro: 0.20, losa: 0.20, mosaico: 0.03,
  // Orilla: por fuera es barra con bancos; hacia la ciudad, una repisa ancha
  barra: [5.10, 1.62, 5.35, 4.38], bancos: 4,
  repisa: [5.35, 0.28, 8.35, 1.10],
  // Banca bajo el agua, a todo lo largo del muro del vecino: de frente a la terraza
  banca: { ancho: 0.45, bajoAgua: 0.45, hasta: 5.80 },
  // Se sube por fuera y se baja por dentro. La escalera queda a cielo abierto: ahí la pérgola se recorta
  escalera: { r: [4.45, 4.60, 5.35, 6.96], peraltes: 6, huella: 0.28, dentro: 5, huellaDentro: 0.30 },
  pergola: { x: 4.36, y: 4.41 },            // hasta dónde llega la pérgola frente a la escalera
  // Junto a una orilla donde alguien se puede parar, el barandal se mide desde la orilla
  vidrio: { desde: 4.25, alto: 2.20 },
  registro: [7.10, 7.36, 7.90, 7.96],       // tapa para bajar a la cámara: filtro, bomba y válvulas, a la mano
  subida: [8.20, 8.28, 8.17],               // tubos al calentador: x de ida, x de vuelta, y
};

// Calor: un equipo por alberca, con su propio termostato. Toma el calor del aire; no lleva gas
export const CALOR = {
  equipos: 3, kW: 34, kWLuz: 6.5,           // calor que entrega con aire a 26 °C, y luz que pide a toda marcha
  frio: 0.65,                               // cuánto de eso queda con el aire a 10 °C
  min: 26, max: 32, base: 29,               // °C que se pueden elegir, y en la que descansa
  perdida: 60, tapada: 0.25,                // W por m² de agua y por grado, destapada; y qué parte se pierde con la cubierta
};

export const alturas = (() => {
  const a = ALBERCA, agua = a.fondo + a.tirante, orilla = agua + a.libre + a.corona;
  return { fondo: a.fondo, agua, bajoCorona: agua + a.libre, orilla, banca: agua - a.banca.bajoAgua, peralte: orilla / a.escalera.peraltes, peralteDentro: (orilla - a.fondo) / (a.escalera.dentro + 1) };
})();

// A qué altura quedan los ojos de cada quien
export function ojos(talla = PERSONA.talla) {
  const pie = talla * PERSONA.ojosPie, sentado = talla * PERSONA.ojosSentado;
  return { alberca: alturas.fondo + pie, banca: alturas.banca + sentado, sala: 0.45 + sentado, banco: 0.70 + sentado, pie };
}

export function agua() {
  const [x1, y1, x2, y2] = ALBERCA.vaso, m = ALBERCA.mosaico, e = ALBERCA.escalera, b = ALBERCA.banca, L = x2 - x1 - 2 * m, F = y2 - y1 - 2 * m;
  const banca = b.ancho * (b.hasta - y1 - m) * (alturas.banca - ALBERCA.fondo);
  const escalones = Array.from({ length: e.dentro }, (_, i) => (i + 1) * alturas.peralteDentro).reduce((s, h) => s + h * e.huellaDentro * (y2 - m - b.hasta), 0);
  const m3 = L * F * ALBERCA.tirante - banca - escalones, area = L * F, porGrado = m3 * 1.163;                       // kWh para subir un grado
  const pierde = (aire, tapada) => CALOR.perdida * area * (CALOR.base - aire) * (tapada ? CALOR.tapada : 1) / 1000;   // kW
  return { m3, area, porGrado, pierde, templado: (CALOR.kW - pierde(22, false)) / porGrado, invierno: (CALOR.kW * CALOR.frio - pierde(10, true)) / porGrado, sobraInvierno: CALOR.kW * CALOR.frio - pierde(10, false) };
}
