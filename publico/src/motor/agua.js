// ─────────────────────────────────────────────────────────────────────────────
//  AGUA · la superficie se mueve, refleja el cielo y deja pasar el sol
//  Tres efectos con el mismo dibujo: las olas doblan la luz (superficie), la concentran en una red que baila en el fondo
//  (cáusticas, sobre el mosaico) y, entre las dos, los rayos se ven atravesando el agua.
// ─────────────────────────────────────────────────────────────────────────────
import * as THREE from 'three';
import { luzDeSol } from './materia.js';

const LIGERO = typeof matchMedia !== 'undefined' && matchMedia('(max-width: 800px)').matches;
export const AGUA_U = { uT: { value: 3.7 }, uAguaY: { value: 0 }, uSolI: { value: 1 }, uFoco: { value: 0 }, uDentro: { value: 0 }, uCieloA: { value: new THREE.Color('#5E93CF') }, uCieloB: { value: new THREE.Color('#DCE9F4') }, uSolD: luzDeSol };
const RED = /* glsl */`
uniform float uT, uAguaY, uSolI, uFoco, uDentro; uniform vec3 uCieloA, uCieloB;
float red(vec2 q){                                                           // red de luz: donde las olas juntan los rayos
  vec2 p = mod(q * 3.6, 6.28318) - 250.0, i = p; float c = 1.0; const float e = 0.0052;
  for (int n = 0; n < 4; n++) { float t = uT * 0.62 * (1.0 - 3.5 / float(n + 1)); i = p + vec2(cos(t - i.x) + sin(t + i.y), sin(t - i.y) + cos(t + i.x)); c += 1.0 / length(vec2(p.x / (sin(i.x + t) / e), p.y / (cos(i.y + t) / e))); }
  c = 1.17 - pow(c * 0.25, 1.4); return clamp((pow(abs(c), 8.0) - 0.10) * 1.25, 0.0, 1.7);
}`;
const RUIDO = `float hq(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }`;

export function hacerAgua(m, honda) {
  m.defines = { ...m.defines, PASOS: LIGERO ? 7 : 16, ...(honda ? { HONDA: '' } : {}) }; if (honda) m.side = THREE.DoubleSide;
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, AGUA_U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <project_vertex>', '#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo; uniform vec3 uSolD;\n' + RED + RUIDO + /* glsl */`
      vec2 ola(vec2 p){ vec2 g = vec2(0.0); float t = uT, a = 0.7, k = 5.0, h = 0.020;                    // pendiente de siete olitas cruzadas, cada una más chica
        for (int i = 0; i < 7; i++) { vec2 d = vec2(cos(a), sin(a)); g += d * cos(dot(p, d) * k + t * sqrt(k) * 0.85 + a * 3.0) * h; a += 2.17; k *= 1.55; h *= 0.86; } return g; }`)
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
      #ifdef HONDA
        if (!gl_FrontFacing && uDentro < 0.5) discard;
      #endif
      float arriba = step(0.9, abs(inverseTransformDirection(vNormal, viewMatrix).y)); vec3 nAgua = vec3(0.0, 1.0, 0.0);
      { float lejos = 1.0 / (1.0 + distance(cameraPosition, vMundo) * 0.035); vec2 g = ola(vMundo.xz) * lejos; nAgua = normalize(vec3(-g.x, 1.0, -g.y)); if (arriba > 0.5) normal = normalize((viewMatrix * vec4(nAgua, 0.0)).xyz) * (gl_FrontFacing ? 1.0 : -1.0); }`)
      .replace('#include <opaque_fragment>', /* glsl */`
      { vec3 V = normalize(cameraPosition - vMundo), D = -V; float bajo = gl_FrontFacing ? 0.0 : 1.0, c = clamp(abs(dot(nAgua, V)), 0.0, 1.0), F = arriba * (0.02 + 0.98 * pow(1.0 - c, 5.0)), a = diffuseColor.a;
        vec3 R = reflect(D, nAgua); vec3 cielo = mix(uCieloB, uCieloA, smoothstep(0.0, 0.65, abs(R.y))); float brillo = pow(max(dot(R, uSolD), 0.0), 900.0) * 14.0 * uSolI;
        float sombra = smoothstep(0.02, 0.22, reflectedLight.directDiffuse.g / max(diffuseColor.g, 0.05)); vec3 rayos = vec3(0.0);
        #ifdef HONDA
          if (bajo < 0.5) { D = refract(D, nAgua, 0.752); } float largo = bajo > 0.5 ? min(distance(cameraPosition, vMundo), 7.0) : min(1.20 / max(-D.y, 0.16), 4.5), az = hq(gl_FragCoord.xy); vec3 O = bajo > 0.5 ? cameraPosition : vMundo;
          vec3 L = uSolI > 0.02 ? normalize(vec3(uSolD.x * 0.75, max(uSolD.y, 0.12) , uSolD.z * 0.75)) : vec3(0.0, 1.0, 0.0); float ac = 0.0; float Y = bajo > 0.5 ? uAguaY : vMundo.y;
          for (int i = 0; i < PASOS; i++) { float d = (float(i) + az) / float(PASOS) * largo; vec3 q = O + D * d; float h = Y - q.y; if (h < 0.0 || h > 1.6) continue; ac += red(q.xz + L.xz / L.y * h) * exp(-d * 0.42) * exp(-h * 0.35); }
          ac = ac / float(PASOS) * min(largo, 2.5); float hacia = 0.55 + 0.85 * pow(max(dot(D, L), 0.0), 3.0);
          rayos = ac * hacia * (vec3(0.55, 0.95, 0.92) * uSolI * 0.70 * mix(1.0, sombra, 1.0 - bajo) + vec3(0.30, 0.85, 1.0) * uFoco * 0.30);
          a = mix(0.30, 0.96, F); outgoingLight *= 0.55;
          if (bajo > 0.5) { float espejo = 1.0 - smoothstep(0.60, 0.70, c); espejo *= arriba; a = mix(0.16, 0.90, espejo); outgoingLight = mix(outgoingLight * 0.6, vec3(0.055, 0.30, 0.36) * (0.25 + 1.1 * uSolI + 0.5 * uFoco) * (0.8 + 0.5 * red(vMundo.xz * 0.6)), espejo); F = 0.0; }
        #else
          a = mix(0.72, 0.97, F);
        #endif
        outgoingLight = mix(outgoingLight, cielo * (0.25 + 0.75 * max(uSolI, 0.08)), F) + (rayos + brillo * sombra * arriba * (1.0 - bajo)) / max(a, 0.2); diffuseColor.a = a; }
      #include <opaque_fragment>`);
  };
}
// Mosaico: debajo de la línea de agua, el sol llega hecho red
export function hacerFondo(m) {
  const antes = m.onBeforeCompile;
  m.onBeforeCompile = (s, r) => {
    antes(s, r); Object.assign(s.uniforms, AGUA_U);
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo;').replace('#include <project_vertex>', '#include <project_vertex>\nvMundo = (modelMatrix * vec4(transformed, 1.0)).xyz;');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vMundo; uniform vec3 uSolD;\n' + RED)
      .replace('#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
      { float h = uAguaY - vMundo.y; if (h > 0.0 && h < 1.8) { vec2 q = vMundo.xz + uSolD.xz * 0.75 / max(uSolD.y, 0.2) * h; float c = red(q), entra = smoothstep(0.0, 0.10, h);
        reflectedLight.directDiffuse *= mix(1.0, 0.44 + 1.9 * c, entra) * mix(vec3(1.0), vec3(0.72, 0.96, 1.0), clamp(h, 0.0, 1.0)); reflectedLight.directDiffuse += diffuseColor.rgb * c * uFoco * vec3(0.35, 0.80, 0.95) * 0.55; } }`);
  };
}
