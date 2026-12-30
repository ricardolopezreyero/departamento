// ─────────────────────────────────────────────────────────────────────────────
//  /3d · el edificio en 3D para todos
//  Usa el mismo visor que /molde (src/visor/app.js), pero solo con los lugares que se le enseñan a quien quiere vivir aquí.
//  Los planos, los rayos X, los cortes y los cuartos de máquinas se quedan en /molde, con candado.
// ─────────────────────────────────────────────────────────────────────────────
const $ = (s) => document.querySelector(s);
// clave, nombre, foto. Las que no son «edificio» ni «plano» son miradas de src/datos/miradas.js
const LUGARES = [
  ['edificio', 'El edificio', 'edificio'], ['plano', 'Departamento', 'departamento-noche'], ['sala', 'La sala', 'sala'], ['cocina', 'La cocina', 'cocina'], ['recamara', 'La recámara', 'recamara'],
  ['alberca', 'La alberca', 'alberca'], ['rooftop-aereo', 'El rooftop', 'rooftop-aereo'], ['atardecer', 'El mirador', 'atardecer'], ['cafe', 'El café', 'cafe'], ['corte', 'Por dentro', 'corte'],
];
$('.torre').innerHTML = Array.from({ length: 13 }, (_, i) => `<i style="--i:${i}"><s></s><s></s><s></s><s></s></i>`).join('');
const tira = (l) => { $('#escenas').innerHTML = l.map(([k, n, f]) => `<button type="button" data-lugar="${k}"><img src="/fotos/${f}-800.webp" alt="" width="160" height="100">${n}</button>`).join(''); }; tira(LUGARES);

// Un departamento con su nombre (/3d#6A): dónde queda en la torre y cómo se ve por dentro, en su piso y de su lado. Los cuatro son espejo del A (src/motor/construir.js)
const DE_UNO = [['', 'En el edificio', 'edificio'], ['plano', 'Desde arriba', 'departamento-noche'], ['sala', 'La sala', 'sala'], ['cocina', 'La cocina', 'cocina'], ['recamara', 'La recámara', 'recamara'], ['noche', 'De noche', 'sala-noche']];
const uno = (k) => { const m = /^(\d{1,2})([A-D])(?:-(plano|sala|cocina|recamara|noche))?$/.exec(k); return m && +m[1] >= 1 && +m[1] <= 11 ? { piso: +m[1], letra: m[2], d: m[1] + m[2], ve: m[3] || '' } : null; };

const espera = (ms) => new Promise((r) => setTimeout(r, ms)), cuadro = () => new Promise((r) => requestAnimationFrame(() => setTimeout(r)));
try {
  if (!document.createElement('canvas').getContext('webgl2')) throw new Error('sin webgl');
  const llega = decodeURIComponent(location.hash.slice(1)); if (llega) history.replaceState(null, '', location.pathname);      // el visor no debe saltar solo a la mirada: aquí se decide
  await cuadro(); await cuadro();                             // que se pinte la espera antes de ocupar el navegador
  await import('/src/visor/app.js');
  const THREE = await import('three'), S = window.SL01, { estado, control } = S, quieto = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let en = null, turno = 0;
  // Lo que tapan los botones de arriba y los de abajo, para centrar el modelo en lo que queda libre
  const mide = () => S.libre(Math.round($('.arriba .boton').getBoundingClientRect().bottom), Math.round(innerHeight - $('.mandos').getBoundingClientRect().top)); await document.fonts.ready; mide(); addEventListener('resize', mide);

  const marca = (k, titulo) => { en = k; $('#titulo').textContent = titulo; document.querySelectorAll('[data-lugar]').forEach((b) => { const si = b.dataset.lugar === k; b.setAttribute('aria-current', si); if (si) b.scrollIntoView({ inline: 'center', block: 'nearest', behavior: quieto ? 'auto' : 'smooth' }); }); };
  const separado = (si) => { $('#separa').setAttribute('aria-pressed', si); $('#separa').textContent = si ? 'Juntar pisos' : 'Separar pisos'; };
  function limpia() { control.autoRotate = false; S.salirMirada(); S.ficha(null); Object.assign(estado, { nivel: null, solo: false, separar: 0 }); separado(false); }
  function edificio(hora = 18.6) { limpia(); estado.hora = hora; S.ponerSol(); S.aplicar(); S.VISTAS.edificio(); marca('edificio', 'El edificio'); }

  // ── Un departamento ──
  const { cx, cy } = S.E.planta, naranja = 0xf7931a; let caja3 = null, deQuien = null;
  const sinCaja = () => { if (caja3) { S.escena.remove(caja3); caja3.traverse((x) => { x.geometry?.dispose(); x.material?.dispose(); }); caja3 = null; S.pedir(true); } };
  const lado = (l) => ({ x: 'BD'.includes(l), y: 'CD'.includes(l) }), espejo = (l, [n, x, y, z], piso) => { const e = lado(l); return ['P' + piso, e.x ? 2 * cx - x : x, e.y ? 2 * cy - y : y, z]; };
  function verUno({ piso, letra, d, ve }) {
    const n = S.porId['P' + piso], e = lado(letra), r = [e.x ? cx : 0, e.y ? cy : 0, e.x ? 2 * cx : cx, e.y ? 2 * cy : cy];
    if (deQuien !== d) { deQuien = d; tira(DE_UNO.map(([k, t, f]) => [d + (k ? '-' + k : ''), t, f])); const b = $('.arriba .boton'); b.textContent = 'Escoger departamento'; b.href = '/ingreso'; }
    limpia();
    estado.unidad = letra;
    if (ve === 'plano') { estado.hora = 10.5; S.ponerSol(); estado.nivel = n.id; S.aplicar(); S.encuadrar([e.x ? 0.10 : -0.10, 1, e.y ? 0.62 : -0.62], S.cajaNivel(n, r), 1.12); }
    else if (ve) { const k = ve === 'noche' ? 'sala-noche' : ve, m = S.MIRADAS[k], q = `${d}-${ve}`; S.MIRADAS[q] = { ...m, adentro: n.id, de: espejo(letra, m.de, piso), a: espejo(letra, m.a, piso) }; S.verMirada(q); }
    else {
      estado.hora = 18.2; S.ponerSol(); S.aplicar(); const c = S.cajaNivel(n, r), t = c.getSize(new THREE.Vector3()).addScalar(0.5), g = new THREE.BoxGeometry(t.x, t.y, t.z);
      caja3 = new THREE.Group(); caja3.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: naranja, transparent: true, opacity: 0.34, depthWrite: false })), new THREE.LineSegments(new THREE.EdgesGeometry(g), new THREE.LineBasicMaterial({ color: naranja, depthTest: false, transparent: true })));
      c.getCenter(caja3.position); caja3.renderOrder = 9; S.escena.add(caja3); S.encuadrar([e.x ? 0.72 : -0.72, 0.16, e.y ? 0.72 : -0.72], S.cajaEdificio(), 1.12);
    }
    marca(d + (ve ? '-' + ve : ''), `Departamento ${d}`);
  }

  // Ir de un lugar a otro: un parpadeo cubre el momento en que se arman los muebles de cerca
  async function ir(k) {
    const l = LUGARES.find((x) => x[0] === k), u = uno(k), m = ++turno; if (!l && !u && !S.MIRADAS[k]) return false;
    if (l) marca(k, l[1]); $('#corte').classList.add('on'); await espera(quieto ? 0 : 210); await cuadro(); if (m !== turno) return true;
    sinCaja(); estado.unidad = 'A'; if (!u && deQuien) { deQuien = null; tira(LUGARES); if (l) marca(k, l[1]); }
    if (u) { verUno(u); await espera(u.ve === 'plano' ? 500 : 0); }
    else if (k === 'edificio') edificio();
    else if (k === 'plano') { limpia(); estado.hora = 10.5; S.ponerSol(); S.VISTAS.depto(); marca(k, l[1]); await espera(500); }
    else { limpia(); S.verMirada(k); marca(k, l ? l[1] : S.MIRADAS[k].titulo); }
    history.replaceState(null, '', k === 'edificio' ? location.pathname : '#' + k);
    await cuadro(); if (m === turno) $('#corte').classList.remove('on'); return true;
  }
  $('#escenas').onclick = (e) => { const b = e.target.closest('[data-lugar]'); if (b) ir(b.dataset.lugar); };
  addEventListener('hashchange', () => ir(decodeURIComponent(location.hash.slice(1)) || 'edificio'));
  $('#separa').onclick = async () => {
    const si = !estado.separar; if (en !== 'edificio' || estado.nivel) { await ir('edificio'); await espera(300); }
    separado(si); S.separarPisos(si ? 2.4 : 0); control.autoRotate = false;
    if (si) { estado.separar = 2.4; const caja = S.cajaEdificio(); estado.separar = 0; S.encuadrar([0.62, 0.3, -0.76], caja, 1.1, 1100); } else S.VISTAS.edificio();
  };
  // Tocar «Ver este nivel» en la ficha abre ese piso: ya no es ninguno de los lugares de abajo
  $('#ficha').addEventListener('click', (e) => { if (e.target.dataset?.ver) marca(null, S.porId[estado.nivel]?.nombre || ''); });
  // Gira solo hasta que alguien lo toca
  control.autoRotateSpeed = 0.55; control.addEventListener('start', () => { control.autoRotate = false; }); const gira = () => { if (!quieto && en === 'edificio') { control.autoRotate = true; setTimeout(() => { control.autoRotate = false; }, 60000); } };

  if (llega && llega !== 'edificio' && await ir(llega)) { document.body.classList.add('listo'); document.body.classList.add('vivo'); }
  else {
    edificio(); await cuadro(); await espera(900);            // el edificio completo se dibuja una vez, detrás de la espera, para que la caída salga fluida
    const cae = S.armar(); document.body.classList.add('listo'); await cae; document.body.classList.add('vivo'); marca('edificio', 'El edificio'); gira();
  }
} catch (e) {
  console.error(e);
  document.body.classList.remove('listo'); $('#cargando').innerHTML = '<div class="falla3d"><b>Aquí no se pudo abrir el 3D</b><span>Tu navegador no alcanza a dibujarlo. Prueba en otro equipo o mira las fotos.</span><a class="boton" href="/#departamento">Ver las fotos</a></div>';
}
