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
  // Calles: asfalto, raya central discontinua (se interrumpe en los cruces) y banquetas alrededor de cada manzana
  const dentro = (x, y, r, m = 0) => x > r[0] - m && x < r[2] + m && y > r[1] - m && y < r[3] + m;
  for (const c of D.calles) {
    l.caja('asfalto', ...c.r, 0, 0.02, capa);
    const [x1, y1, x2, y2] = c.r, enX = c.eje === 'x', m = enX ? (y1 + y2) / 2 : (x1 + x2) / 2;
    for (let t = -170; t < 170; t += 5) {
      const px = enX ? t + 1.2 : m, py = enX ? m : t + 1.2;
      if (D.calles.some(o => o !== c && dentro(px, py, o.r, 2.5))) continue;
      if (enX) l.caja('pintura', t, m - 0.06, t + 2.4, m + 0.06, 0.02, 0.028, capa); else l.caja('pintura', m - 0.06, t, m + 0.06, t + 2.4, 0.02, 0.028, capa);
    }
  }
  for (const [x1, y1, x2, y2] of D.manzanas) {
    const b = 2;
    for (const r of [[x1 - b, y1 - b, x2 + b, y1], [x1 - b, y2, x2 + b, y2 + b], [x1 - b, y1, x1, y2], [x2, y1, x2 + b, y2]]) l.caja('adoquin', ...r, 0, 0.15, capa);
  }
  for (const s of D.superficies) l.caja(s.mat, ...s.r, 0, s.h, capa);
  { const [x, y] = D.parque.centro; l.cilindro('adoquin', x, y, D.parque.plaza, 0, 0.14, capa, null, 36); }

  // Barda de ladrillo con remate de cantera
  for (const [x1, y1, x2, y2] of D.barda.tramos) {
    l.caja('ladrillo', x1, y1, x2, y2, 0, D.barda.alto, capa);
    l.caja('cantera', x1 - 0.04, y1 - 0.04, x2 + 0.04, y2 + 0.04, D.barda.alto, D.barda.alto + 0.08, capa);
    l.caja('basalto', x1 - 0.02, y1 - 0.02, x2 + 0.02, y2 + 0.02, 0, 0.30, capa);
    if (y1 < 1 && y2 < 1) l.banio('haloFachada', [x1, y1 - 0.03], [x2, y1 - 0.03], 0.30, D.barda.alto + 0.6);                       // el frente de la barda, bañado desde el piso
  }
  for (const s of D.setos) PIEZAS.seto(l.pluma(colocar({ r: s.r }).M, capa), s.r[2] - s.r[0], s.r[3] - s.r[1], s);

  // Espejos de agua: brocal para sentarse, fondo oscuro y borbollones
  for (const [x1, y1, x2, y2] of D.espejos) {
    const b = 0.32, h = 0.46;
    for (const r of [[x1, y1, x2, y1 + b], [x1, y2 - b, x2, y2], [x1, y1 + b, x1 + b, y2 - b], [x2 - b, y1 + b, x2, y2 - b]]) l.caja('cantera', ...r, 0, h, capa);
    l.caja('basalto', x1 + b, y1 + b, x2 - b, y2 - b, 0.15, 0.20, capa);
    l.caja('espejoAgua', x1 + b, y1 + b, x2 - b, y2 - b, 0.20, 0.38, 'agua');
    l.caja('luz', x1 + b, y1 + b, x2 - b, y1 + b + 0.02, 0.24, 0.30, 'luces'); l.caja('luz', x1 + b, y2 - b - 0.02, x2 - b, y2 - b, 0.24, 0.30, 'luces');   // líneas sumergidas
    l.charco('haloAgua', (x1 + x2) / 2, (y1 + y2) / 2, 0.39, (x2 - x1) / 2 + 0.8, (y2 - y1) / 2 + 0.8);
    l.charco('haloCalle', (x1 + x2) / 2, (y1 + y2) / 2, 0.17, (x2 - x1) / 2 + 1.6, (y2 - y1) / 2 + 1.6);                                                  // tira bajo el brocal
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
