// ─────────────────────────────────────────────────────────────────────────────
//  ESPEJOS · reflejan de verdad
//  Se dibuja otra vez el cuarto desde el otro lado del espejo más cercano, y esa imagen se pega en él. Solo uno a la vez,
//  y solo cuando la cámara está enfrente y cerca: de lejos el espejo se queda con el reflejo general del cielo.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';

const U = { uFoto: { value: null }, uMat: { value: new THREE.Matrix4() }, uPlano: { value: new THREE.Vector4() }, uHay: { value: 0 } }, CERCA = 9;
export function hacerEspejo(m) {
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <project_vertex>', `#include <project_vertex>
      { vec4 w = vec4(transformed, 1.0);
      #ifdef USE_INSTANCING
        w = instanceMatrix * w;
      #endif
        vMundo = (modelMatrix * w).xyz; }`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo; uniform sampler2D uFoto; uniform mat4 uMat; uniform vec4 uPlano; uniform float uHay;')
      .replace('#include <opaque_fragment>', `if (uHay > 0.5 && abs(dot(uPlano.xyz, vMundo) + uPlano.w) < 0.004) { vec4 q = uMat * vec4(vMundo, 1.0); outgoingLight = texture2D(uFoto, q.xy / q.w).rgb * vec3(0.93, 0.95, 0.94); }\n#include <opaque_fragment>`);
  };
}

// Las lunas de una malla: sus caras planas de más de 15 dm², con normal y centro
const lunas = new WeakMap();
function caras(o) {
  if (lunas.has(o)) return lunas.get(o);
  const g = o.geometry, p = g.attributes.position, ix = g.index, n = ix ? ix.count : p.count, grupos = new Map(), v = [0, 1, 2].map(() => new THREE.Vector3()), M = new THREE.Matrix4(), out = [];
  o.updateWorldMatrix(true, false);
  for (let c = 0; c < (o.isInstancedMesh ? o.count : 1); c++) {
    if (o.isInstancedMesh) { o.getMatrixAt(c, M); M.premultiply(o.matrixWorld); } else M.copy(o.matrixWorld);
    const volteada = M.determinant() < 0;
    for (let i = 0; i < n; i += 3) {
      for (let k = 0; k < 3; k++) v[k].fromBufferAttribute(p, ix ? ix.getX(i + k) : i + k).applyMatrix4(M);
      const N = v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])), a = N.length() / 2; if (a < 0.01) continue; N.normalize(); if (volteada) N.negate();
      const centro = v[0].clone().add(v[1]).add(v[2]).divideScalar(3), k = [N.x, N.y, N.z, N.dot(v[0])].map((x) => Math.round(x * 200)).join() + '|' + Math.round(centro.x / 2) + Math.round(centro.y / 2) + Math.round(centro.z / 2);
      const e = grupos.get(k) || { N, area: 0, c: new THREE.Vector3() }; e.area += a; e.c.addScaledVector(centro, a); grupos.set(k, e);
    }
  }
  for (const e of grupos.values()) if (e.area > 0.15) { e.c.divideScalar(e.area); out.push(e); }
  lunas.set(o, out); return out;
}

export function crearEspejos(renderer, escena, mats, planos, ligero) {
  const foto = new THREE.WebGLRenderTarget(8, 8, { type: THREE.HalfFloatType, samples: ligero ? 0 : 4 }), otra = new THREE.PerspectiveCamera(), t = new THREE.Vector2(), d = new THREE.Vector3(), mira = new THREE.Vector3(), ojo = new THREE.Vector3(), pl = new THREE.Plane(), corte = new THREE.Vector4(), q = new THREE.Vector4();
  U.uFoto.value = foto.texture;
  const refleja = (p, N, c) => p.addScaledVector(N, -2 * d.copy(p).sub(c).dot(N));
  function elegir(camara, grupos) {
    let mejor = null; camara.getWorldPosition(ojo); camara.getWorldDirection(mira);
    for (const g of grupos) if (g.visible) g.traverseVisible((o) => {
      if (!o.isMesh || o.material !== mats.espejo) return;
      for (const e of caras(o)) { d.copy(ojo).sub(e.c); const frente = d.dot(e.N), l = d.length(); if (frente < 0.02 || l > CERCA || d.dot(mira) / l > 0.35) continue; const nota = l * (1.4 + d.dot(mira) / l); if (!mejor || nota < mejor.nota) mejor = { ...e, nota }; }
    });
    return mejor;
  }
  return function pintar(camara, grupos) {
    U.uHay.value = 0; const e = elegir(camara, grupos); if (!e) return;
    renderer.getDrawingBufferSize(t); const f = ligero ? 0.5 : 0.75; foto.setSize(Math.round(t.x * f), Math.round(t.y * f));
    otra.position.copy(refleja(ojo.clone(), e.N, e.c)); otra.up.set(0, 1, 0).applyQuaternion(camara.getWorldQuaternion(new THREE.Quaternion())).reflect(e.N); otra.lookAt(refleja(ojo.clone().add(mira), e.N, e.c)); otra.updateMatrixWorld();
    otra.projectionMatrix.copy(camara.projectionMatrix); otra.projectionMatrixInverse.copy(camara.projectionMatrixInverse);
    U.uMat.value.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(camara.projectionMatrix).multiply(otra.matrixWorldInverse);
    // lo que está detrás del espejo no se refleja: el plano cercano se inclina hasta quedar sobre la luna
    pl.setFromNormalAndCoplanarPoint(e.N, e.c); U.uPlano.value.set(e.N.x, e.N.y, e.N.z, pl.constant); pl.constant -= 0.002; pl.applyMatrix4(otra.matrixWorldInverse); corte.set(pl.normal.x, pl.normal.y, pl.normal.z, pl.constant); const P = otra.projectionMatrix.elements;
    q.set((Math.sign(corte.x) + P[8]) / P[0], (Math.sign(corte.y) + P[9]) / P[5], -1, (1 + P[10]) / P[14]); corte.multiplyScalar(2 / corte.dot(q)); P[2] = corte.x; P[6] = corte.y; P[10] = corte.z + 1; P[14] = corte.w;
    otra.projectionMatrixInverse.copy(otra.projectionMatrix).invert();
    const antes = renderer.getRenderTarget(), cortes = planos.map((x) => x.constant); for (const x of planos) x.constant = 1e5;      // aunque el edificio esté cortado, el espejo lo ve entero
     renderer.setRenderTarget(foto); renderer.clear(); renderer.render(escena, otra); renderer.setRenderTarget(antes); planos.forEach((x, i) => { x.constant = cortes[i]; }); U.uHay.value = 1;
  };
}
