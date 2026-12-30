// ─────────────────────────────────────────────────────────────────────────────
//  CABINA · lo que corre en la pantalla de adentro del elevador.
//  Hoy lo abre el administrador, para probarlo. Con elevador real, cada cabina entra con su propia llave.
//  Bajar al lobby, abrir la puerta y pedir ayuda nunca piden código: salir siempre es libre.
// ─────────────────────────────────────────────────────────────────────────────
import { pide } from '/forma.js';
const P = document.querySelector('#panel'), BR = { 1: [1], 2: [1, 2], 3: [1, 4], 4: [1, 4, 5], 5: [1, 5], 6: [1, 2, 4], 7: [1, 2, 4, 5], 8: [1, 2, 5], 9: [2, 4], 0: [2, 4, 5] };
const edificio = new URLSearchParams(location.search).get('edificio') || '';
let carro = +(new URLSearchParams(location.search).get('carro') || 1), codigo = '', mensaje = null, hasta = 0, ocupado = false, viaje = null, desde = 0;
const br = (d) => `<span class="br" aria-hidden="true">${BR[d].map((p) => `<u style="left:${p > 3 ? 8 : 0}px;top:${((p - 1) % 3) * 5.5}px"></u>`).join('')}</span>`, tecla = (d) => `<button type="button" data-d="${d}">${d}${br(d)}</button>`;
P.innerHTML = `<div class="pantalla" role="status"></div><div class="teclas">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(tecla).join('')}<button type="button" class="chico" data-x="borra" aria-label="Borrar">Borrar</button>${tecla(0)}<button type="button" class="chico" data-x="lobby">Lobby</button><button type="button" class="chico" data-x="abre">Abrir</button><button type="button" class="chico" data-x="cierra">Cerrar</button><button type="button" class="chico ayuda" data-x="ayuda">Ayuda</button></div>
  <div class="cerca"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9.500a5 5 0 0 1 0 5M9 6.500a9.500 9.500 0 0 1 0 11M13 3.500a14 14 0 0 1 0 17"/></svg>Acerca tu celular</div><div id="carro"><button type="button" data-c="1">Elevador 1</button><button type="button" data-c="2">Elevador 2</button></div>`;
const S = P.querySelector('.pantalla'), dice = (t, s, seg = 6, clase = '') => { mensaje = [t, s, clase]; hasta = performance.now() + seg * 1000; pinta(); };
function pinta() {
  if (mensaje && performance.now() > hasta) mensaje = null;
  let h; const van = viaje ? Math.max(0, Math.ceil(viaje.destino - (performance.now() - desde) / 1000)) : 0;
  if (mensaje && !codigo) h = `<b>${mensaje[0]}</b><p>${mensaje[1]}</p>${mensaje[2] === 'no' ? '<div class="puntos"><i></i><i></i><i></i><i></i></div>' : ''}`;
  else if (viaje && van && !codigo) h = `<b>${viaje.dice}</b><p class="va">${van} s</p>`;
  else h = `<b>${codigo ? 'Tu código' : 'Marca tu código'}</b><div class="puntos" aria-label="${codigo.length} de 4 dígitos">${[0, 1, 2, 3].map((i) => `<i class="${i < codigo.length ? 'ya' : ''}"></i>`).join('')}</div>`;
  if (S.dataset.h !== h) { S.dataset.h = h; S.innerHTML = h; S.className = 'pantalla ' + (mensaje?.[2] || ''); }
  P.querySelectorAll('[data-c]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.c === carro));
}
async function pregunta() { if (ocupado) return; const c = carro; try { const r = await pide(`cabina/estado?carro=${c}&edificio=${encodeURIComponent(edificio)}`); if (c !== carro) return; viaje = r.viaje; desde = performance.now(); if (r.fuera) dice('En mantenimiento', 'Usa el otro elevador', 4); pinta(); } catch (e) { if (e.estado === 401 || e.estado === 403) location.reload(); } }
async function manda() {
  ocupado = true; const c = codigo;
  try { const r = await pide('cabina/codigo', { codigo: c, carro, edificio }); codigo = ''; dice(r.otro ? `Usa el elevador ${r.otro}` : r.tipo === 'casa' ? 'Ya estás en casa' : 'Adelante', r.otro ? 'Está junto a este. Tu código sigue sirviendo' : r.tipo === 'entrega' ? 'Deja el paquete junto a la puerta. Te esperamos' : 'Ya vas en camino', 7); } catch (e) { codigo = ''; dice(e.estado === 429 ? 'Un momento' : e.estado === 404 ? 'No abre' : 'No se pudo', e.estado === 404 ? 'Revísalo con quien te lo dio' : e.message, 5, 'no'); }
  ocupado = false; pregunta();
}
function toca(d) { if (ocupado) return; mensaje = null; if (codigo.length < 4) codigo += d; pinta(); if (codigo.length === 4) manda(); }
const HACE = { borra: () => { codigo = codigo.slice(0, -1); mensaje = null; pinta(); }, lobby: () => { codigo = ''; dice('Al lobby', 'Bajar nunca pide código'); }, abre: () => { codigo = ''; dice('Abriendo', 'La puerta queda abierta un momento', 3); }, cierra: () => { codigo = ''; dice('Cerrando', 'Cuidado con las manos', 3); }, ayuda: () => { codigo = ''; dice('Llamando a recepción', 'Te escuchamos. No tienes que tocar nada más', 6); } };
P.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.d) toca(b.dataset.d); else if (b.dataset.x) HACE[b.dataset.x](); else if (b.dataset.c) { carro = +b.dataset.c; viaje = mensaje = null; codigo = ''; S.dataset.h = ''; pinta(); pregunta(); } };
addEventListener('keydown', (e) => { if (/^\d$/.test(e.key)) toca(e.key); if (e.key === 'Backspace') HACE.borra(); });
setInterval(pinta, 500); setInterval(pregunta, 2500); pinta(); pregunta();
