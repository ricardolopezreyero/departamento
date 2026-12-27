// ─────────────────────────────────────────────────────────────────────────────
//  FORMA DE LA CONSTANCIA · subes el PDF, se llena sola, la revisas y la confirmas. La usan la liga y el tablero.
// ─────────────────────────────────────────────────────────────────────────────
import { esc } from '/forma.js';
import { abre, esMoral } from '/constancia/leer.js';
const VIEJA = 92 * 864e5;
export function formaConstancia(el, { boton, aviso = true, previo = null, guarda }) {
  el.innerHTML = `<label class="suelta"><input type="file" accept="application/pdf,.pdf"><b>Subir constancia en PDF</b><span>Se lee aquí mismo. El archivo no se envía ni se guarda.</span></label><p class="falla" role="alert" hidden></p><p class="nota-c" role="status" hidden></p><button class="liga escribe" type="button">No la tengo a la mano: escribir los datos</button>
    <form class="forma datos-c" hidden novalidate></form>`;
  const $ = (s) => el.querySelector(s), falla = $('.falla'), nota = $('.nota-c'), f = $('form'), suelta = $('.suelta'), archivo = $('input[type=file]');
  const di = (p, t) => { p.textContent = t || ''; p.hidden = !t; };
  const muestra = (d = {}) => {
    const campo = (n, t, v, o = '', c = '') => `<label class="${c}"><span>${t}</span><input name="${n}" value="${esc(v)}" ${o}></label>`;
    f.innerHTML = campo('nombre', 'Nombre o razón social', d.nombre, 'maxlength="160" required', 'todo') + campo('rfc', 'RFC', d.rfc, 'maxlength="13" required autocapitalize="characters" spellcheck="false"') + campo('curp', 'CURP, si eres persona física', d.curp, 'maxlength="18" autocapitalize="characters" spellcheck="false"')
      + campo('representante', 'Quién firma por la empresa', d.representante, 'maxlength="120"', 'todo solo-moral') + campo('regimen', 'Régimen fiscal', d.regimen, 'maxlength="300"', 'todo') + campo('domicilio', 'Domicilio fiscal', d.domicilio, 'maxlength="300" required', 'todo') + campo('cp', 'Código postal', d.cp, 'maxlength="5" inputmode="numeric" required') + campo('correo', 'Correo para avisos', d.correo, 'type="email" maxlength="120"')
      + `<input type="hidden" name="emitida" value="${esc(d.emitida)}">${aviso ? '<label class="acepto todo"><input type="checkbox" name="acepto"><span>Los datos son correctos y acepto que se usen para preparar el fideicomiso. Leí el <a href="/privacidad#fideicomiso" target="_blank">aviso de privacidad</a>.</span></label>' : ''}<p class="falla todo" role="alert" hidden></p><button class="boton todo">${boton}</button>`;
    f.hidden = false; $('.escribe').hidden = true; const moral = () => { f.querySelector('.solo-moral').hidden = !esMoral(f.rfc.value.trim()); f.curp.parentElement.hidden = esMoral(f.rfc.value.trim()); }; f.rfc.oninput = moral; moral();
  };
  const recibe = async (a) => {
    if (!a) return; di(falla); di(nota, 'Leyendo tu constancia…'); suelta.classList.add('ocupada');
    const r = await abre(a); suelta.classList.remove('ocupada'); archivo.value = '';
    if (r.mal) { di(nota); di(falla, r.mal); return; }
    const vieja = r.datos.emitida && Date.now() - Date.parse(r.datos.emitida) > VIEJA, mala = r.estatus && !r.estatus.startsWith('ACTIVO');
    suelta.querySelector('b').textContent = 'Cambiar constancia'; muestra(r.datos); di(nota, mala ? `El SAT la marca como «${r.estatus.toLowerCase()}». La notaría va a pedir que esté activa.` : vieja ? 'Leída. Tiene más de tres meses: la notaría va a pedir una reciente.' : 'Leída. Revisa que todo esté bien.'); f.scrollIntoView({ block: 'nearest' });
  };
  archivo.onchange = () => recibe(archivo.files[0]); $('.escribe').onclick = () => { muestra(); f.nombre.focus(); };
  for (const [q, s] of [['dragover', true], ['dragleave', false], ['drop', false]]) suelta.addEventListener(q, (e) => { e.preventDefault(); suelta.classList.toggle('encima', s); if (q === 'drop') recibe(e.dataTransfer.files[0]); });
  f.onsubmit = async (e) => { e.preventDefault(); const p = f.querySelector('.falla'), b = f.querySelector('button'); di(p); b.disabled = true; try { await guarda({ ...Object.fromEntries(new FormData(f)), acepto: undefined }, !!f.acepto?.checked); } catch (x) { di(p, x.message); } b.disabled = false; };
  if (previo) muestra(previo);
}
