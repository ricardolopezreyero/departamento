// ─────────────────────────────────────────────────────────────────────────────
//  GAFAS · recorrer el edificio a tamaño real (WebXR)
//  Entras parado donde estaba la cámara, con los pies en ese piso. Gatillo: apunta al piso y saltas. Palanca: camina y gira.
//  Solo se dibuja el nivel donde estás: así las gafas alcanzan a mover todo el detalle.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';

export async function hayGafas() { try { return !!(navigator.xr && await navigator.xr.isSessionSupported('immersive-vr')); } catch { return false; } }

export function crearGafas({ renderer, escena, camara, pisoDe, alEntrar, alSalir }) {
  const cuerpo = new THREE.Group(); escena.add(cuerpo); cuerpo.add(camara);              // el cuerpo se mueve; la cabeza la mueven las gafas
  const meta = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.22, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#F79C1D', transparent: true, opacity: 0.9, depthTest: false })); meta.visible = false; escena.add(meta);
  const manos = [0, 1].map((i) => { const m = renderer.xr.getController(i); m.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3(0, 0, -1)]), new THREE.LineBasicMaterial({ color: '#F79C1D', transparent: true, opacity: 0.6 }))); return m; });
  const v = new THREE.Vector3(), d = new THREE.Vector3(), q = new THREE.Quaternion(), EJE = new THREE.Vector3(0, 1, 0); let antes = null, giro = false, t0 = 0, apunta = null;
  // Gira alrededor de la cabeza, no del centro del cuarto: si no, uno se marea
  const girar = (a) => { camara.getWorldPosition(v); cuerpo.position.sub(v).applyAxisAngle(EJE, a).add(v); cuerpo.rotateY(a); };
  // Punto del piso al que apunta una mano, a no más de 7 metros
  function alPiso(mano, y) { mano.getWorldPosition(v); mano.getWorldQuaternion(q); d.set(0, 0, -1).applyQuaternion(q); if (d.y > -0.05) return null; const t = (y - v.y) / d.y; return t > 0 && t < 7 ? v.clone().addScaledVector(d, t) : null; }
  function saltar(p) { camara.getWorldPosition(v); cuerpo.position.x += p.x - v.x; cuerpo.position.z += p.z - v.z; }
  for (const m of manos) { m.addEventListener('selectstart', () => { apunta = m; }); m.addEventListener('selectend', () => { const p = apunta && alPiso(apunta, cuerpo.position.y); if (p) saltar(p); apunta = null; meta.visible = false; }); }
  renderer.xr.addEventListener('sessionend', () => { cuerpo.remove(...manos); cuerpo.position.set(0, 0, 0); cuerpo.rotation.set(0, 0, 0); camara.position.copy(antes.p); camara.quaternion.copy(antes.q); camara.fov = antes.fov; camara.near = antes.near; camara.updateProjectionMatrix(); meta.visible = false; alSalir(); });

  async function entrar() {
    const sesion = await navigator.xr.requestSession('immersive-vr', { requiredFeatures: ['local-floor'] });
    antes = { p: camara.position.clone(), q: camara.quaternion.clone(), fov: camara.fov, near: camara.near }; const mira = camara.getWorldDirection(new THREE.Vector3());
    cuerpo.position.set(antes.p.x, pisoDe(antes.p), antes.p.z); cuerpo.rotation.y = Math.atan2(-mira.x, -mira.z); cuerpo.add(...manos); camara.position.set(0, 1.6, 0); camara.near = 0.05;
    renderer.xr.enabled = true; renderer.xr.setReferenceSpaceType('local-floor'); renderer.xr.setFoveation(1); await renderer.xr.setSession(sesion); alEntrar();
  }
  // En cada cuadro: palancas y aro de destino
  function paso(t) {
    const dt = Math.min(0.05, (t - t0) / 1000); t0 = t;
    for (const f of renderer.xr.getSession()?.inputSources || []) {
      const e = f.gamepad?.axes; if (!e) continue; const x = e[2] ?? e[0] ?? 0, y = e[3] ?? e[1] ?? 0;
      if (f.handedness === 'right') { if (Math.abs(x) > 0.7 && !giro) { girar(-Math.sign(x) * Math.PI / 6); giro = true; } else if (Math.abs(x) < 0.3) giro = false; }
      else if (Math.hypot(x, y) > 0.15) { camara.getWorldDirection(d); d.y = 0; d.normalize(); cuerpo.position.addScaledVector(d, -y * 1.3 * dt).addScaledVector(v.set(-d.z, 0, d.x), x * 1.3 * dt); }
    }
    const p = apunta && alPiso(apunta, cuerpo.position.y); meta.visible = !!p; if (p) meta.position.copy(p).y += 0.02;
  }
  return { entrar, paso, saltar, girar, alPiso, cuerpo, manos };
}
