// ─────────────────────────────────────────────────────────────────────────────
//  ESTUDIO · renders de calidad con el mismo molde
//  En vez de una sola foto, suma muchas: en cada pasada el sol se mueve un pelo
//  (sombras suaves), una segunda luz viene de otro punto del cielo (sombra de
//  contacto bajo muebles, cornisas y árboles) y la cámara se corre una fracción de
//  pixel (bordes limpios). El promedio se hace en luz lineal y al final se revela.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { TOMAS, VERTICALES } from './tomas.js';

const S = window.SL01, { escena, camara, control, renderer } = S;
const VERT = 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const lente = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), hoja = new THREE.PlaneGeometry(2, 2);
const cuadro = (m) => { const e = new THREE.Scene(), q = new THREE.Mesh(hoja, m); q.frustumCulled = false; e.add(q); return e; };
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };

let techo = null;
function luzDeCielo() {
  if (techo) return techo;
  techo = new THREE.DirectionalLight('#FFFFFF', 0); techo.castShadow = true;
  techo.shadow.mapSize.setScalar(4096); techo.shadow.bias = -0.0006; techo.shadow.normalBias = 0.05;
  escena.add(techo, techo.target); return techo;
}

// de, a: posición y objetivo opcionales en el marco de miradas.js ([nivel, x, y, altura])
export async function retratar(mirada, ancho, alto, o = {}) {
  const { nombre = mirada, pasadas = 72, contacto = 0.6, exposicion = 1.05, blando = 0.014, calidad = 0.94, ajuste } = o;
  const base = S.MIRADAS[mirada] || {};
  S.MIRADAS._estudio = { ...base, ...ajuste }; S.verMirada('_estudio');
  document.querySelector('#etiquetas').style.display = 'none';
  await new Promise((r) => setTimeout(r, 120));

  const fov = (ajuste && ajuste.fov) || base.fov, antes = { asp: camara.aspect, fov: camara.fov };
  camara.aspect = ancho / alto; camara.fov = fov; camara.updateProjectionMatrix();
  S.reflejar();                                           // los espejos, con el encuadre de la foto
  const sol = escena.children.find((l) => l.isDirectionalLight && l !== techo), cielo = escena.children.find((l) => l.isHemisphereLight);
  const cl = luzDeCielo(), I = { cielo: cielo.intensity, amb: escena.environmentIntensity, sol: sol.position.clone(), mapa: sol.shadow.mapSize.x };
  cielo.intensity = I.cielo * (1 - contacto); escena.environmentIntensity = I.amb * (1 - contacto * 0.45);
  cl.intensity = I.cielo * contacto * 2.4 + I.amb * contacto * 0.9; cl.color.copy(cielo.color);
  // La luz del cielo solo cubre lo que se ve: la sombra de contacto necesita detalle
  const centro = control.target.clone(), radio = o.radio || Math.min(70, Math.max(9, camara.position.distanceTo(centro) * 1.15));
  Object.assign(cl.shadow.camera, { left: -radio, right: radio, top: radio, bottom: -radio, near: 1, far: 260 }); cl.shadow.camera.updateProjectionMatrix();
  cl.target.position.copy(centro); cl.target.updateMatrixWorld();

  const op = { type: THREE.HalfFloatType, samples: 4 };
  const toma = new THREE.WebGLRenderTarget(ancho, alto, op), suma = new THREE.WebGLRenderTarget(ancho, alto, { type: THREE.FloatType, depthBuffer: false });
  const sumar = cuadro(new THREE.ShaderMaterial({ uniforms: { t: { value: toma.texture }, k: { value: 1 / pasadas } }, vertexShader: VERT, depthTest: false, transparent: true,
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor,
    fragmentShader: 'uniform sampler2D t; uniform float k; varying vec2 vUv; void main(){ gl_FragColor = vec4(min(texture2D(t, vUv).rgb, vec3(12.0)) * k, k); }' }));
  const revelar = cuadro(new THREE.ShaderMaterial({ uniforms: { t: { value: suma.texture } }, vertexShader: VERT, depthTest: false,
    fragmentShader: 'uniform sampler2D t; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb, 1.0);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' }));

  const autoClear = renderer.autoClear; S.boveda.malla.position.copy(camara.position);
  renderer.setRenderTarget(suma); renderer.setClearColor(0, 0); renderer.clear();
  const eje = I.sol.clone().sub(sol.target.position), largo = eje.length(), u = eje.clone().normalize();
  const l1 = new THREE.Vector3(0, 1, 0).cross(u).normalize(), l2 = u.clone().cross(l1);
  for (let i = 0; i < pasadas; i++) {
    const a = halton(i + 1, 2), b = halton(i + 1, 3), c = halton(i + 1, 5), d = halton(i + 1, 7);
    const r = Math.sqrt(a) * blando, t = b * 6.2832;
    sol.position.copy(u).addScaledVector(l1, r * Math.cos(t)).addScaledVector(l2, r * Math.sin(t)).multiplyScalar(largo).add(sol.target.position);
    const y = 0.10 + 0.90 * Math.sqrt(c), h = Math.sqrt(1 - y * y), z = d * 6.2832;
    cl.position.set(h * Math.cos(z), y, h * Math.sin(z)).multiplyScalar(120).add(centro);
    camara.setViewOffset(ancho, alto, halton(i + 1, 11) - 0.5, halton(i + 1, 13) - 0.5, ancho, alto);
    renderer.shadowMap.needsUpdate = true;
    renderer.setRenderTarget(toma); renderer.clear(); renderer.render(escena, camara);
    renderer.setRenderTarget(suma); renderer.autoClear = false; renderer.render(sumar, lente); renderer.autoClear = autoClear;
    if (i % 6 === 5) { renderer.getContext().finish(); renderer.setRenderTarget(null); await new Promise((q) => setTimeout(q)); }
  }

  // Revelado, en un lienzo del tamaño exacto
  const pr = renderer.getPixelRatio(), tam = renderer.getSize(new THREE.Vector2()), exp = renderer.toneMappingExposure;
  renderer.setRenderTarget(null); renderer.setPixelRatio(1); renderer.setSize(ancho, alto, false); renderer.toneMappingExposure = exposicion;
  renderer.render(revelar, lente);
  const foto = await new Promise((q) => renderer.domElement.toBlob(q, 'image/jpeg', calidad));

  // Todo como estaba
  toma.dispose(); suma.dispose(); camara.clearViewOffset(); sol.position.copy(I.sol); cielo.intensity = I.cielo; escena.environmentIntensity = I.amb; cl.intensity = 0;
  renderer.toneMappingExposure = exp; renderer.setPixelRatio(pr); renderer.setSize(tam.x, tam.y, false);
  camara.aspect = antes.asp; camara.fov = antes.fov; camara.updateProjectionMatrix(); S.pedir(true);
  await fetch(`/${nombre}.jpg`, { method: 'POST', body: foto });
  return `${nombre} ${ancho}×${alto} ${(foto.size / 1024 | 0)} KB`;
}

// Una toma de la lista, por su nombre
export const tomar = (k, ancho, alto, o = {}) => retratar(k, ancho, alto, { nombre: k, ...o, ajuste: { ...TOMAS[k], ...o.ajuste } });
export { TOMAS, VERTICALES };
