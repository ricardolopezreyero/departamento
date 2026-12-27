// ─────────────────────────────────────────────────────────────────────────────
//  CIELO · una bóveda pintada con código: degradado, sol, nubes, sierra al fondo,
//  y de noche luna y estrellas. No usa ninguna imagen.
//  Sigue a la cámara, así que siempre queda "infinitamente lejos".
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';

// Colores del cielo a lo largo del día: [cenit, horizonte] en día, atardecer y noche
export const TONOS = {
  dia:   [new THREE.Color(0.10, 0.30, 0.80), new THREE.Color(0.62, 0.80, 1.00)],
  tarde: [new THREE.Color(0.15, 0.20, 0.46), new THREE.Color(1.00, 0.52, 0.26)],
  noche: [new THREE.Color(0.006, 0.010, 0.030), new THREE.Color(0.035, 0.050, 0.105)],
};

const VERT = /* glsl */`
varying vec3 vDir;
void main() {
  vDir = position;
  vec4 p = modelViewMatrix * vec4(position, 1.0);
  gl_Position = projectionMatrix * p;
  gl_Position.z = gl_Position.w;            // siempre al fondo
}`;

const FRAG = /* glsl */`
precision highp float;
varying vec3 vDir;
uniform vec3 uSol, uLuna, uCenit, uHorizonte, uSuelo, uColorSol;
uniform float uDia, uTarde, uNoche, uDeriva;

float hash(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float ruido(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++) { s += a * ruido(p); p = p * 2.03 + 7.1; a *= 0.5; } return s; }

void main() {
  vec3 d = normalize(vDir);
  float h = d.y;
  vec3 col = mix(uHorizonte, uCenit, pow(clamp(h, 0.0, 1.0), 0.50));

  // Sol: disco, corona y el resplandor que tiñe el horizonte al caer
  float s = max(dot(d, uSol), 0.0);
  float visible = smoothstep(-0.08, 0.02, uSol.y);
  col += uColorSol * (smoothstep(0.99955, 0.99985, s) * 14.0 + pow(s, 180.0) * 1.1 + pow(s, 12.0) * 0.30) * visible;
  col += uColorSol * pow(s, 3.0) * 0.55 * uTarde * (1.0 - uNoche) * (1.0 - smoothstep(0.0, 0.5, h));

  // Estrellas y luna
  if (uNoche > 0.01 && h > 0.0) {
    vec2 q = d.xz / (h + 0.35) * 210.0;
    float e = hash(floor(q)), punto = smoothstep(0.30, 0.0, length(fract(q) - 0.5 - 0.3 * (vec2(fract(e * 37.1), fract(e * 73.3)) - 0.5)));
    col += vec3(0.85, 0.90, 1.0) * step(0.9935, e) * punto * (0.25 + 1.9 * pow(fract(e * 91.7), 3.0)) * uNoche * smoothstep(0.03, 0.35, h);
    float l = max(dot(d, uLuna), 0.0);
    col += vec3(0.95, 0.96, 1.0) * (smoothstep(0.99975, 0.99990, l) * 4.5 + pow(l, 900.0) * 0.5 + pow(l, 40.0) * 0.06) * uNoche;
  }

  // Nubes: una capa plana muy arriba, vista en perspectiva
  if (h > 0.015) {
    vec2 uv = d.xz / (h + 0.10) * 0.55 + vec2(uDeriva, uDeriva * 0.35);
    float n = fbm(uv * 1.6) * 0.75 + fbm(uv * 4.3 + 3.0) * 0.25;
    float c = smoothstep(0.52, 0.66, n) * smoothstep(0.012, 0.09, h);
    float luz = smoothstep(0.54, 0.82, n);
    vec3 clara = mix(vec3(1.0), vec3(1.0, 0.70, 0.52), uTarde) , sombra = mix(vec3(0.74, 0.79, 0.88), vec3(0.42, 0.34, 0.46), uTarde);
    vec3 nube = mix(clara, sombra, luz) * (1.0 - 0.94 * uNoche) + uColorSol * pow(s, 6.0) * 0.35 * (1.0 - uNoche);
    col = mix(col, nube, c * 0.92);
  }

  // Sierra al fondo, desdibujada por la distancia
  float az = atan(d.z, d.x);
  float lejos = 0.020 + 0.050 * fbm(vec2(az * 2.2, 1.7)) + 0.010 * fbm(vec2(az * 9.0, 5.2));
  float cerca = 0.006 + 0.034 * fbm(vec2(az * 3.4 + 11.0, 8.3)) + 0.008 * fbm(vec2(az * 14.0, 2.9));
  vec3 roca = uHorizonte * vec3(0.60, 0.66, 0.80);
  col = mix(col, mix(uHorizonte, roca, 0.55), (1.0 - smoothstep(lejos - 0.002, lejos + 0.002, h)) * 0.85);
  col = mix(col, mix(uHorizonte, roca, 0.95), (1.0 - smoothstep(cerca - 0.002, cerca + 0.002, h)) * 0.90);

  // Bajo el horizonte: el color de la bruma, para que el suelo se funda con el cielo
  col = mix(uSuelo, col, smoothstep(-0.012, 0.004, h));

  gl_FragColor = vec4(col, 1.0);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
}`;

export function crearCielo() {
  const u = {
    uSol: { value: new THREE.Vector3(0, 1, 0) }, uLuna: { value: new THREE.Vector3(-0.42, 0.62, 0.66).normalize() },
    uCenit: { value: new THREE.Color() }, uHorizonte: { value: new THREE.Color() }, uSuelo: { value: new THREE.Color() }, uColorSol: { value: new THREE.Color() },
    uDia: { value: 1 }, uTarde: { value: 0 }, uNoche: { value: 0 }, uDeriva: { value: 0 },
  };
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 48, 24),
    new THREE.ShaderMaterial({ uniforms: u, vertexShader: VERT, fragmentShader: FRAG, side: THREE.BackSide, depthWrite: false, depthTest: true, fog: false }));
  m.scale.setScalar(900); m.frustumCulled = false; m.renderOrder = -10; m.matrixAutoUpdate = true;
  return { malla: m, u };
}
