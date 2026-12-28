// El edificio se arma, da una vuelta, separa sus pisos y se desarma. Cada cuadro sale del mismo modelo. Lo usa giro.mjs
const S = window.SL01, { escena, camara, control, renderer, niveles, estado } = S;
const suave = (k) => { k = Math.min(1, Math.max(0, k)); return k * k * (3 - 2 * k); };
export function preparar(ancho, alto, { corre = 0, sube = 0, hora = 19.95 } = {}) {
  renderer.setAnimationLoop(null); document.querySelector('#etiquetas').style.display = 'none';
  Object.assign(estado, { nivel: null, separar: 0, hora }); S.ponerSol(); S.aplicar(); S.VISTAS.edificio(); control.target.set(0, 25, 0);
  renderer.setPixelRatio(1); renderer.setSize(ancho, alto, false); camara.fov = 34; camara.aspect = ancho / alto; camara.near = 4; camara.far = Math.max(camara.far, 900);
  camara.setViewOffset(ancho, alto, -corre * ancho, sube * alto, ancho, alto); camara.updateProjectionMatrix();
  const iL = niveles.findIndex((n) => n.id === 'L'), base = niveles.map((n) => n.grupo.position.y), ve = niveles.map((n) => n.grupo.visible);
  // u va de 0 a 1 en toda la vuelta: el último cuadro empata con el primero
  return async (u, nombre, { radio = 150, alza = 0.2 } = {}) => {
    const arma = u * 12, abre = suave((arma - 6) / 1.3) - suave((arma - 9) / 1.1), a = -0.9 + u * Math.PI * 2;
    niveles.forEach((n, i) => {
      if (i < iL) return; const j = i - iL, m = niveles.length - iL;
      const cae = Math.min(1, Math.max(0, (arma - 0.25 - j * 0.17) / 0.7)), va = Math.max(0, Math.min(1, (arma - 10.6 - (m - 1 - j) * 0.055) / 0.55)), k = Math.min(cae, 1 - va);
      n.grupo.visible = ve[i] && k > 0; n.grupo.position.y = base[i] + (1 - cae) ** 3 * 18 + va ** 3 * 24 + abre * j * 1.3;
    });
    const r = radio * (1 + abre * 0.3), y = 26 + abre * 9; camara.position.set(Math.cos(a) * r * Math.cos(alza), y + r * Math.sin(alza), Math.sin(a) * r * Math.cos(alza)); camara.lookAt(0, y, 0); camara.updateMatrixWorld();
    S.boveda.malla.position.copy(camara.position); renderer.shadowMap.needsUpdate = true; renderer.render(escena, camara);
    const b = await new Promise((r) => renderer.domElement.toBlob(r, 'image/jpeg', 0.93)); await fetch('/' + nombre + '.jpg', { method: 'POST', body: b });
  };
}
