// ─────────────────────────────────────────────────────────────────────────────
//  UNIFORMES · quién atiende y cómo se ve. En la espalda, «¿Necesitas ayuda?» y el mismo código QR de los cuadros.
//  Los archivos para mandar a hacer se dibujan aquí mismo, a la medida: no hay imágenes guardadas que se puedan quedar viejas.
// ─────────────────────────────────────────────────────────────────────────────
import { CUADRO, ESPALDA, LADO, cartel, espalda, qrSVG, trazo } from '/src/motor/qr.js';
// [nombre, qué hace, color de la prenda, sombra, letra del pecho, prendas]
const U = [
  ['Recepción', 'Recibe, entrega paquetes y contesta.', '#343a46', '#596172', '#ffffff', 'Polo gris carbón y pantalón negro'],
  ['Mantenimiento', 'Arregla lo que se descompone.', '#f7931a', '#d97b08', '#0b0c10', 'Polo naranja, pantalón de trabajo gris y bota con casquillo'],
  ['Limpieza', 'Áreas comunes y rooftop entre turno y turno.', '#d9dde4', '#b6bcc8', '#0b0c10', 'Polo gris claro, pantalón negro y zapato antiderrapante'],
];
const TELA = 'M72 26C60 30 42 36 32 44L8 96l30 16 12-22v140h140V90l12 22 30-16-24-52C198 36 180 30 168 26', CUELLO = { frente: 'M72 26C84 50 156 50 168 26L150 18c-10 14-50 14-60 0z', atras: 'M72 26C90 36 150 36 168 26L150 18c-12 8-48 8-60 0z' };
const prenda = ([n, , c, s, l], atras) => `<svg viewBox="0 0 240 244" role="img" aria-label="${n}, ${atras ? 'espalda con el código QR' : 'frente'}"><path d="${TELA}${atras ? 'C150 36 90 36 72 26z' : 'C156 50 84 50 72 26z'}" fill="${c}" stroke="${s}" stroke-width="2" stroke-linejoin="round"/><path d="M50 90l3-34M190 90l-3-34M8 96l30 16M232 96l-30 16" fill="none" stroke="${s}" stroke-width="2"/><path d="${CUELLO[atras ? 'atras' : 'frente']}" fill="${s}"/>${atras
  ? `<g transform="translate(81 56)"><rect width="78" height="104" rx="2" fill="#fff"/><g fill="#0b0c10" font-family="Space Grotesk, Inter, sans-serif" font-weight="700" font-size="11.700" text-anchor="middle"><text x="39" y="15">¿Necesitas</text><text x="39" y="27">ayuda?</text></g><path transform="translate(7.800 34) scale(${62.4 / LADO})" d="${trazo()}" fill="#000"/></g>`
  : `<path d="M120 44v34" stroke="${s}" stroke-width="2"/><g fill="${s}"><circle cx="120" cy="54" r="1.800"/><circle cx="120" cy="66" r="1.800"/></g><g fill="${l}" font-family="Space Grotesk, Inter, sans-serif" font-weight="700"><text x="133" y="86" font-size="8">Departamento</text><text x="133" y="95" font-size="8">Ideal</text></g>`}</svg>`;
const baja = (blob, nombre) => { const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); };
async function png(dibuja, W, H, nombre) {
  await document.fonts.load('700 40px "Space Grotesk"').catch(() => {}); const c = document.createElement('canvas'); c.width = W; c.height = H; dibuja(c.getContext('2d'), W);
  const b = await new Promise((si) => c.toBlob(si, 'image/png')); if (!b) throw new Error('No se pudo hacer el archivo. Inténtalo en una computadora.'); baja(b, nombre);
}
const ARCHIVOS = {
  espalda: () => png(espalda, 2835, 3780, 'uniforme-espalda-24x32cm.png'), cuadro: () => png(cartel, 2953, Math.round(2953 * CUADRO.alto / CUADRO.ancho), 'cuadro-ayuda-50x70cm.png'),
  codigo: () => baja(new Blob([qrSVG(24)], { type: 'image/svg+xml' }), 'codigo-ayuda.svg'),
};
export function pinta(V) {
  V.innerHTML = `<h1>Uniformes</h1><p class="bajo">El color dice quién es. La espalda dice cómo pedir ayuda: se escanea y se abre la app de quien vive aquí, lista para pedir.</p>
    <div class="unis">${U.map((u) => `<article><div class="uni">${prenda(u, false)}${prenda(u, true)}</div><h2>${u[0]}</h2><p>${u[1]}</p><p class="uni-p">${u[5]}</p></article>`).join('')}</div>
    <h2>Cómo se manda a hacer</h2><dl class="datos una"><div><dt>Espalda</dt><dd>Estampado de ${ESPALDA.ancho} × ${ESPALDA.alto} cm, centrado, a 10 cm del cuello</dd></div><div><dt>Tinta</dt><dd>Negro mate sobre blanco mate. Sin brillo, para que la cámara lo lea</dd></div><div><dt>Tela</dt><dd>Que no se estire en la espalda: si el código se deforma, no se lee</dd></div><div><dt>Se lee a</dt><dd>Unos dos metros. Prueba la primera prenda con un celular antes de mandar a hacer las demás</dd></div><div><dt>Se cambia</dt><dd>Cuando el negro se vea gris o tenga grietas</dd></div><div><dt>No se hace</dt><dd>Cambiarle el color, girarlo ni ponerle un logotipo encima</dd></div></dl>
    <div class="fila"><button class="boton" type="button" data-b="espalda">Descargar la espalda</button><button class="boton quieto" type="button" data-b="codigo">Descargar solo el código</button></div>
    <h2>El cuadro de los pasillos</h2><div class="cua"><canvas width="1000" height="1400" role="img" aria-label="Cuadro: ¿Necesitas ayuda? Escanea y pide"></canvas><div><dl class="datos una"><div><dt>Medida</dt><dd>50 × 70 cm, con el centro a 1.50 m del piso</dd></div><div><dt>Marco</dt><dd>Aluminio negro delgado, sin vidrio, para que no refleje</dd></div><div><dt>Cuántos</dt><dd>20: uno en cada piso de departamentos, en cada sótano, en el lobby, en amenidades y en el parque</dd></div><div><dt>Dónde</dt><dd>En el pasillo de servicio. En los departamentos, entre las dos puertas</dd></div></dl>
      <div class="fila"><button class="boton" type="button" data-b="cuadro">Descargar el cuadro</button></div><p class="falla" role="alert" hidden></p></div></div>`;
  const lienzo = V.querySelector('canvas').getContext('2d'); cartel(lienzo, 1000); document.fonts.load('700 40px "Space Grotesk"').then(() => cartel(lienzo, 1000)).catch(() => {});
  V.querySelectorAll('[data-b]').forEach((b) => { b.onclick = async () => { const f = V.querySelector('.falla'); f.hidden = true; b.disabled = true; try { await ARCHIVOS[b.dataset.b](); } catch (e) { f.textContent = e.message; f.hidden = false; } b.disabled = false; }; });
}
