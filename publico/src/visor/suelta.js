// El 3D de un solo producto: se gira con el dedo o el ratón. Usa las mismas piezas y materiales que el edificio.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { crearMateriales } from '../motor/materiales.js';
import { instanciar } from '../motor/construir.js';
import { PALETA_MUESTRA } from '../motor/muestras.js';
import { suelto } from '../motor/suelto.js';

export function abrir(caja, x) {
  const r = new THREE.WebGLRenderer({ antialias: true }), sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.01, 200); let pide = 0, vivo = true;
  r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.05; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap; r.setPixelRatio(Math.min(devicePixelRatio, 2)); caja.append(r.domElement); r.domElement.setAttribute('aria-label', `${x.n} en 3D. Arrastra para girarlo.`); r.domElement.setAttribute('role', 'img');
  const pm = new THREE.PMREMGenerator(r), ent = pm.fromScene(new RoomEnvironment(), 0.04); sc.environment = ent.texture; sc.environmentIntensity = 0.5; sc.background = new THREE.Color('#E9E5DE');
  const pinta = () => { if (!pide && vivo) pide = requestAnimationFrame(() => { pide = 0; if (!vivo) return; if (ctl.update()) pinta(); r.render(sc, cam); }); };
  const g = new THREE.Group(), mats = crearMateriales([], () => pinta(), PALETA_MUESTRA), partes = suelto(x.f, x.v); instanciar(g, partes, mats);
  for (const o of [...g.children]) { if (o.userData.tapa) g.remove(o); else { o.visible = true; o.castShadow = !o.material.transparent; o.receiveShadow = true; } }
  for (const k of ['led', 'ledMueble', 'luz', 'luzNeutra', 'lampara']) if (mats[k]) mats[k].emissiveIntensity = 1.4;
  sc.add(g); const b = new THREE.Box3().setFromObject(g), ce = b.getCenter(new THREE.Vector3()), t = b.getSize(new THREE.Vector3()), R = t.length() / 2, muro = x.muro ?? b.min.y > 0.22;
  const liso = new THREE.MeshStandardMaterial({ color: '#D9D4CB', roughness: 0.95 });
  if (muro) { const m = new THREE.Mesh(new THREE.PlaneGeometry(R * 60, R * 60), liso); m.position.set(ce.x, ce.y, b.min.z - 0.004); m.receiveShadow = true; sc.add(m); } else { const p = new THREE.Mesh(new THREE.CircleGeometry(R * 30, 64), liso); p.rotation.x = -Math.PI / 2; p.position.set(ce.x, b.min.y - 0.001, ce.z); p.receiveShadow = true; sc.add(p); sc.fog = new THREE.Fog('#E9E5DE', R * 9, R * 26); }
  sc.add(new THREE.HemisphereLight('#FFFFFF', '#CFC6B8', 0.55)); const sol = new THREE.DirectionalLight('#FFF1DE', 2.4); sol.position.copy(ce).add(new THREE.Vector3(-2.2, 2.9, 2.4).multiplyScalar(R)); sol.target.position.copy(ce); sol.castShadow = true; sol.shadow.mapSize.set(2048, 2048); sol.shadow.radius = 6; sol.shadow.normalBias = R * 0.004; Object.assign(sol.shadow.camera, { left: -R * 1.6, right: R * 1.6, top: R * 1.6, bottom: -R * 1.6, near: R * 0.5, far: R * 9 }); sc.add(sol, sol.target);
  const [az, el] = x.cam || [26, 16], a = az * Math.PI / 180, e = Math.max(el, muro ? el : 8) * Math.PI / 180, dir = new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e));
  const ctl = new OrbitControls(cam, r.domElement); ctl.target.copy(ce); ctl.enableDamping = true; ctl.minDistance = R * 0.6; ctl.maxDistance = R * 7; ctl.maxPolarAngle = muro ? Math.PI * 0.85 : Math.PI * 0.497; if (muro) { ctl.minAzimuthAngle = -1.35; ctl.maxAzimuthAngle = 1.35; } ctl.enablePan = false; ctl.addEventListener('change', pinta);
  const mide = () => { const w = caja.clientWidth, h = caja.clientHeight; if (!w || !h) return; r.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); pinta(); }, ojo = new ResizeObserver(mide);
  const v = 16 * Math.PI / 180, lado = caja.clientWidth / Math.max(caja.clientHeight, 1), dist = R / Math.sin(Math.min(v, Math.atan(Math.tan(v) * lado))) * 0.92; cam.position.copy(ce).addScaledVector(dir, dist); cam.near = R / 60; cam.far = R * 80; mide(); ctl.update(); ojo.observe(caja);
  return { triangulos: partes.reduce((s, p) => s + p.geometry.attributes.position.count / 3, 0), cierra() { vivo = false; cancelAnimationFrame(pide); ojo.disconnect(); ctl.dispose(); sc.traverse((o) => { o.geometry?.dispose(); }); for (const m of Object.values(mats)) { if (!m?.dispose) continue; for (const q of Object.values(m)) if (q?.isTexture) q.dispose(); m.dispose(); } ent.dispose(); pm.dispose(); r.dispose(); r.forceContextLoss(); r.domElement.remove(); } };
}
