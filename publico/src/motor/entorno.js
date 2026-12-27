// ─────────────────────────────────────────────────────────────────────────────
//  ENTORNO · plaza, espejos de agua, barda, jardines y calle
//  Se arma igual que el edificio: datos en datos/entorno.js, pocas mallas.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { Lote, colocar } from './lote.js';
import { PIEZAS } from './piezas.js';
import { instanciar } from './construir.js';
import { E } from '../datos/edificio.js';
import { ENTORNO } from '../datos/entorno.js';

export function construirEntorno(mats) {
  const l = new Lote(), D = ENTORNO, capa = 'entorno';
  for (const s of D.superficies) l.caja(s.mat, ...s.r, 0, s.h, capa);

  // Calle: guarnición y raya discontinua
  const calle = D.superficies[0].r, ym = (calle[1] + calle[3]) / 2;
  l.caja('cantera', calle[0], calle[3] - 0.18, calle[2], calle[3], 0, 0.16, capa);
  for (let x = calle[0] + 1; x < calle[2] - 2; x += 4.5) l.caja('linea', x, ym - 0.06, x + 2.2, ym + 0.06, 0.02, 0.028, capa);

  // Barda de ladrillo con remate de cantera
  for (const [x1, y1, x2, y2] of D.barda.tramos) {
    l.caja('ladrillo', x1, y1, x2, y2, 0, D.barda.alto, capa);
    l.caja('cantera', x1 - 0.04, y1 - 0.04, x2 + 0.04, y2 + 0.04, D.barda.alto, D.barda.alto + 0.08, capa);
    l.caja('basalto', x1 - 0.02, y1 - 0.02, x2 + 0.02, y2 + 0.02, 0, 0.30, capa);
  }
  for (const s of D.setos) PIEZAS.seto(l.pluma(colocar({ r: s.r }).M, capa), s.r[2] - s.r[0], s.r[3] - s.r[1], s);

  // Espejos de agua: brocal para sentarse, fondo oscuro y borbollones
  for (const [x1, y1, x2, y2] of D.espejos) {
    const b = 0.32, h = 0.46;
    for (const r of [[x1, y1, x2, y1 + b], [x1, y2 - b, x2, y2], [x1, y1 + b, x1 + b, y2 - b], [x2 - b, y1 + b, x2, y2 - b]]) l.caja('cantera', ...r, 0, h, capa);
    l.caja('basalto', x1 + b, y1 + b, x2 - b, y2 - b, 0.15, 0.20, capa);
    l.caja('espejoAgua', x1 + b, y1 + b, x2 - b, y2 - b, 0.20, 0.38, 'agua');
    const n = Math.max(2, Math.round((x2 - x1) / 2.6));
    for (let i = 0; i < n; i++) {
      const x = x1 + (i + 0.5) * (x2 - x1) / n, y = (y1 + y2) / 2;
      l.cilindro('basalto', x, y, 0.16, 0.20, 0.40, capa, null, 10);
      l.cilindro('agua', x, y, 0.10, 0.40, 0.62, 'agua', null, 8, 0.03);
    }
  }

  for (const m of D.piezas) {
    const { M, L, D: fondo } = colocar(m);
    if (m.elevar) M.premultiply(new THREE.Matrix4().makeTranslation(0, m.elevar, 0));
    PIEZAS[m.t](l.pluma(M, capa), L, fondo, m, { H: 3, techo: 3 });
  }

  const g = new THREE.Group();
  g.position.set(-E.planta.cx, E.terreno, -E.planta.cy);
  instanciar(g, l.mallas(), mats);
  return g;
}
