// ─────────────────────────────────────────────────────────────────────────────
//  CABINA · lo que corre en la pantalla de adentro del elevador.
//  Hoy lo abre el administrador, para probarlo. Con elevador real, cada cabina entra con su propia llave.
//  Bajar al lobby, abrir la puerta y pedir ayuda nunca piden código: salir siempre es libre.
//  Con 4 dígitos prueba si es de alguien que vive aquí; si no, espera los otros dos. La foto se toma solo cuando el código abrió.
// ─────────────────────────────────────────────────────────────────────────────
import { pide } from '/forma.js';
const P = document.querySelector('#panel'), BR = { 1: [1], 2: [1, 2], 3: [1, 4], 4: [1, 4, 5], 5: [1, 5], 6: [1, 2, 4], 7: [1, 2, 4, 5], 8: [1, 2, 5], 9: [2, 4], 0: [2, 4, 5] };
const edificio = new URLSearchParams(location.search).get('edificio') || '', PAUSA = 12000;
let carro = +(new URLSearchParams(location.search).get('carro') || 1), codigo = '', mensaje = null, hasta = 0, ocupado = false, probando = false, corto = '', viaje = null, desde = 0, tocado = 0, tipo = '', avisado = '';
const br = (d) => `<span class="br" aria-hidden="true">${BR[d].map((p) => `<u style="left:${p > 3 ? 8 : 0}px;top:${((p - 1) % 3) * 5.5}px"></u>`).join('')}</span>`, tecla = (d) => `<button type="button" data-d="${d}">${d}${br(d)}</button>`;
P.innerHTML = `<div class="pantalla" role="status"></div><div class="teclas">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(tecla).join('')}<button type="button" class="chico" data-x="borra" aria-label="Borrar">Borrar</button>${tecla(0)}<button type="button" class="chico" data-x="lobby">Lobby</button><button type="button" class="chico" data-x="abre">Abrir</button><button type="button" class="chico" data-x="cierra">Cerrar</button><button type="button" class="chico ayuda" data-x="ayuda">Ayuda</button></div>
  <div class="cerca"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 9.500a5 5 0 0 1 0 5M9 6.500a9.500 9.500 0 0 1 0 11M13 3.500a14 14 0 0 1 0 17"/></svg>Acerca tu celular</div><div id="carro"><button type="button" data-c="1">Elevador 1</button><button type="button" data-c="2">Elevador 2</button></div><p id="sin-foto" hidden>La cámara no está disponible. El código abre igual, pero queda sin foto.</p>`;
const S = P.querySelector('.pantalla'), dice = (t, s, seg = 6, clase = '') => { mensaje = [t, s, clase]; hasta = performance.now() + seg * 1000; pinta(); };

// ── La cámara: se prende con el primer dígito y se apaga en cuanto termina ───
let camara = null;
function prende() {
  if (camara) return; const v = document.createElement('video'); v.muted = v.playsInline = true;
  const mia = { v, flujo: null, viva: true }; camara = mia;
  mia.lista = (async () => { const f = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 640 } } }); if (!mia.viva) return f.getTracks().forEach((t) => t.stop()); mia.flujo = f; v.srcObject = f; await v.play(); await new Promise((r) => setTimeout(r, 400)); })();       // un instante para que se acomode a la luz
  mia.lista.then(() => { P.querySelector('#sin-foto').hidden = true; }, () => { P.querySelector('#sin-foto').hidden = false; if (camara === mia) camara = null; });
}
function apaga(c = camara) { if (!c) return; c.viva = false; c.flujo?.getTracks().forEach((t) => t.stop()); if (camara === c) camara = null; }
async function toma(uso) {
  const c = camara; if (!c) return; camara = null;                                       // el que siga usa su propia toma
  try {
    await Promise.race([c.lista, new Promise((_, no) => setTimeout(() => no(new Error('tarde')), 20000))]);
    const { videoWidth: w, videoHeight: h } = c.v, l = Math.min(w, h), k = document.createElement('canvas'); if (!l) return; k.width = k.height = Math.min(480, l); k.getContext('2d').drawImage(c.v, (w - l) / 2, (h - l) / 2, l, l, 0, 0, k.width, k.height);
    const b = await new Promise((r) => k.toBlob(r, 'image/jpeg', 0.8)); apaga(c); if (b) await fetch('/api/cabina/foto?uso=' + encodeURIComponent(uso), { method: 'POST', headers: { 'content-type': 'image/jpeg' }, body: b });
  } catch {} finally { apaga(c); }
}

// ── Que avise al llegar ──────────────────────────────────────────────────────
let audio; const despierta = () => { try { audio ??= new AudioContext(); audio.resume(); } catch {} };
function suena(voz) {
  try { [660, 880].forEach((n, i) => { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + i * 0.24; o.frequency.value = n; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.5); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 0.55); }); } catch {}
  try { const u = new SpeechSynthesisUtterance(voz); u.lang = 'es-MX'; setTimeout(() => speechSynthesis.speak(u), 600); } catch {}
}

function pinta() {
  const ya = performance.now(); if (mensaje && ya > hasta) mensaje = null; if (codigo && !ocupado && !probando && ya - tocado > PAUSA) return abandona(true);
  let h, clase = mensaje?.[2] || ''; const van = viaje ? Math.max(0, Math.ceil(viaje.destino - (ya - desde) / 1000)) : 0, seis = codigo.length > 4 || !!corto;
  if (codigo) { clase = ''; h = `<b>${seis ? 'Sigue marcando' : 'Tu código'}</b><div class="puntos${seis ? ' seis' : ''}" aria-label="${codigo.length} de ${seis ? 6 : 4} dígitos">${Array.from({ length: seis ? 6 : 4 }, (_, i) => `<i class="${i < codigo.length ? 'ya' : ''}"></i>`).join('')}</div>`; }
  else if (viaje && !van && clase !== 'no') {
    const suyo = viaje.origen === 'codigo', s = suyo && tipo === 'entrega' ? 'Deja el paquete junto a la puerta. Te esperamos' : suyo ? 'Es aquí. Ya puedes salir' : 'Ya puedes salir'; clase = 'llego'; h = `<b>Ya llegaste</b><p>${s}</p>`;
    if (avisado !== viaje.id) { avisado = viaje.id; suena('Ya llegaste. ' + s + '.'); }
  } else if (mensaje) h = `<b>${mensaje[0]}</b><p>${mensaje[1]}</p>${clase === 'no' ? '<div class="puntos"><i></i><i></i><i></i><i></i></div>' : ''}`;
  else if (viaje) h = `<b>${viaje.dice}</b><p class="va">${van} s</p>`;
  else h = '<b>Marca tu código</b><div class="puntos"><i></i><i></i><i></i><i></i></div><p class="aviso-f">Al abrir se toma una foto para quien vive ahí</p>';
  if (S.dataset.h !== h) { S.dataset.h = h; S.innerHTML = h; } S.className = 'pantalla ' + clase;
  P.querySelectorAll('[data-c]').forEach((b) => b.setAttribute('aria-pressed', +b.dataset.c === carro));
}
async function pregunta() { if (ocupado) return; const c = carro; try { const r = await pide(`cabina/estado?carro=${c}&edificio=${encodeURIComponent(edificio)}`); if (c !== carro) return; viaje = r.viaje; desde = performance.now(); if (r.fuera) dice('En mantenimiento', 'Usa el otro elevador', 4); pinta(); } catch (e) { if (e.estado === 401 || e.estado === 403) location.reload(); } }

// ── El código ────────────────────────────────────────────────────────────────
const manda = (c, mas) => pide('cabina/codigo', { codigo: c, carro, edificio, ...mas });
function abrio(r) {
  codigo = corto = ''; tipo = r.tipo; if (r.uso) toma(r.uso); else apaga();
  r.otro ? dice(`Usa el elevador ${r.otro}`, 'Está junto a este. Tu código sigue sirviendo', 7) : dice(r.tipo === 'casa' || r.tipo === 'persona' ? 'Vas a tu casa' : 'Adelante', 'Te avisamos cuando llegues', 4); pregunta();
}
function no(e) { codigo = corto = ''; apaga(); dice(e.estado === 429 ? 'Un momento' : e.estado === 404 ? 'No abre' : 'No se pudo', e.estado === 404 ? 'Revísalo con quien te lo dio' : e.message, 5, 'no'); }
// Marcó cuatro que no son de nadie y ahí se quedó: cuenta como intento, igual que si hubiera seguido
function abandona(avisa) { const c = corto; codigo = corto = ''; apaga(); if (!c) return pinta(); const p = manda(c); if (avisa) { ocupado = true; p.then(abrio, no).finally(() => { ocupado = false; pinta(); }); } else p.catch(() => {}); }
async function prueba() {
  const c = codigo; probando = true;
  try { const r = await manda(c, { sigue: true }); probando = false; if (!r.falta) return abrio(r); corto = c; if (!codigo.startsWith(c)) { const queda = codigo; abandona(false); codigo = queda; } pinta(); if (codigo.length === 6) completo(); } catch (e) { probando = false; no(e); }
}
async function completo() { ocupado = true; try { abrio(await manda(codigo)); } catch (e) { no(e); } ocupado = false; pregunta(); }
function toca(d) { if (ocupado || codigo.length >= 6) return; if (!codigo) { prende(); despierta(); } mensaje = null; tocado = performance.now(); codigo += d; pinta(); if (probando) return; if (codigo.length === 4 && codigo !== corto) prueba(); else if (codigo.length === 6) completo(); }
const HACE = {
  borra: () => { if (ocupado || !codigo) return; tocado = performance.now(); const queda = codigo.slice(0, -1); if (corto && queda.length < 4) { abandona(false); if (queda) prende(); } codigo = queda; mensaje = null; if (!codigo) apaga(); pinta(); },
  lobby: () => { abandona(false); dice('Al lobby', 'Bajar nunca pide código'); }, abre: () => { abandona(false); dice('Abriendo', 'La puerta queda abierta un momento', 3); }, cierra: () => { abandona(false); dice('Cerrando', 'Cuidado con las manos', 3); }, ayuda: () => { abandona(false); dice('Llamando a recepción', 'Te escuchamos. No tienes que tocar nada más', 6); },
};
P.onclick = (e) => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.d) toca(b.dataset.d); else if (b.dataset.x) HACE[b.dataset.x](); else if (b.dataset.c) { abandona(false); carro = +b.dataset.c; viaje = mensaje = null; S.dataset.h = ''; pinta(); pregunta(); } };
addEventListener('keydown', (e) => { if (/^\d$/.test(e.key) && !e.repeat) toca(e.key); if (e.key === 'Backspace') HACE.borra(); }); addEventListener('pagehide', () => apaga());
setInterval(pinta, 500); setInterval(pregunta, 2500); pinta(); pregunta();
