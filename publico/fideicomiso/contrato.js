// ─────────────────────────────────────────────────────────────────────────────
//  CONTRATO · el proyecto de fideicomiso, armado con los datos del tablero
//  Aquí está el texto. Los montos salen de la corrida (KV) y los nombres de la base: el repo es público y no trae ninguno.
//  Devuelve bloques: { t: 'titulo' | 'aviso' | 'parte' | 'h' | 'p' | 'inciso' | 'notorio' | 'tabla' | 'firmas' | 'salto' }.
//  Lo que va entre [[ ]] es un dato que falta: se pinta y se lista.
//  Leyes leídas en diputados.gob.mx: LGTOC (381 a 394), LIC (80, 103, 106 XIX), LMV (8), LFPIORPI (17, 32), CFF (14, 32-B Ter), LISR (13), LIVA (20).
// ─────────────────────────────────────────────────────────────────────────────
import { corrida, inversion, presupuesto, valorEdificio, conEdificio, venta, MESES } from '/inversion/corrida.js';
import { esMoral } from '/constancia/leer.js';

// ── Números con letra ───────────────────────────────────────────────────────
const U = ['', 'un', 'dos', 'tres', 'cuatro', 'cinco', 'seis', 'siete', 'ocho', 'nueve', 'diez', 'once', 'doce', 'trece', 'catorce', 'quince', 'dieciséis', 'diecisiete', 'dieciocho', 'diecinueve', 'veinte', 'veintiún', 'veintidós', 'veintitrés', 'veinticuatro', 'veinticinco', 'veintiséis', 'veintisiete', 'veintiocho', 'veintinueve'];
const D = ['', '', '', 'treinta', 'cuarenta', 'cincuenta', 'sesenta', 'setenta', 'ochenta', 'noventa'], CI = ['', 'ciento', 'doscientos', 'trescientos', 'cuatrocientos', 'quinientos', 'seiscientos', 'setecientos', 'ochocientos', 'novecientos'];
const cien = (n) => (n === 100 ? 'cien' : [CI[Math.floor(n / 100)], n % 100 < 30 ? U[n % 100] : D[Math.floor(n % 100 / 10)] + (n % 10 ? ' y ' + U[n % 10] : '')].filter(Boolean).join(' '));
export const letra = (n) => {
  if (n === 0) return 'cero'; const mm = Math.floor(n / 1e6), k = Math.floor(n % 1e6 / 1000), r = n % 1000;
  return [mm && (mm === 1 ? 'un millón' : letra(mm) + ' millones'), k && (k === 1 ? 'mil' : cien(k) + ' mil'), r && cien(r)].filter(Boolean).join(' ');
};
export const pesos = (x) => '$' + Math.round(x).toLocaleString('en-US');
export const monto = (x) => { const n = Math.round(x), l = letra(n); return `$${n.toLocaleString('en-US')}.00 (${l}${n >= 1e6 && n % 1e6 === 0 ? ' de' : ''} ${n === 1 ? 'peso' : 'pesos'} 00/100 M.N.)`; };
const pct = (x, d = 4) => +(x * 100).toFixed(d) + ' %', veces = (n) => `${n} (${letra(n)})`;
const fecha = (d) => new Date(d + 'T12:00:00').toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });

// ── Quién pone cuánto ───────────────────────────────────────────────────────
// Un solo tipo de accionista: a cada quien le toca lo que puso entre lo que pusieron todos. De uno a cuatro ponen el dinero
export const SOCIOS = 4;
export function reparto({ cfg, partes, corrida: p }) {
  const compra = cfg.modo === 'comprar', inv = partes.filter((x) => x.lado === 'inversion'), ter = partes.filter((x) => x.lado === 'terreno'), op = partes.filter((x) => x.lado === 'operador');
  const socios = compra ? inv : [...inv, ...ter], suma = (l) => l.reduce((s, x) => s + x.aporta, 0), total = suma(socios), base = Math.round(presupuesto(p)), extra = Math.round(inversion(p)) - base, dinero = suma(inv), tierra = suma(ter);
  const meta = compra ? base : base - (cfg.valorTerreno || 0);
  return { compra, inv, ter, op, socios, total, base, extra, dinero, tierra, meta, parte: (x) => (total && socios.includes(x) ? x.aporta / total : 0), falta: base - total };
}

// Qué falta para poder mandarlo a la notaría
export function pendientes(d) {
  const { cfg } = d, r = reparto(d), l = [], quien = (x) => x.nombre || x.alias;
  if (!r.inv.length) l.push('Agregar a los inversionistas'); if (!r.ter.length) l.push('Agregar a los dueños del terreno'); if (!r.op.length) l.push('Agregar al operador');
  for (const x of [...r.inv, ...r.ter, ...r.op]) if (!x.recibida) l.push(`Constancia de ${x.alias}`);
  for (const x of [...r.inv, ...r.ter]) if (!x.aporta) l.push(`Cuánto aporta ${quien(x)}`);
  if (r.total && Math.abs(r.falta) > Math.max(100, r.socios.length)) l.push(r.falta > 0 ? `Faltan ${pesos(r.falta)} para completar el presupuesto` : `Las aportaciones pasan del presupuesto por ${pesos(-r.falta)}`);
  if (r.inv.length > SOCIOS) l.push(`Son ${r.inv.length} inversionistas y caben ${SOCIOS}`);
  if (!cfg.valorTerreno) l.push('Valor del terreno'); else if (r.ter.length && Math.abs(r.tierra - cfg.valorTerreno) > Math.max(100, r.ter.length)) l.push(`Las partes del terreno suman ${pesos(r.tierra)} y el terreno vale ${pesos(cfg.valorTerreno)}`);
  for (const [k, n] of [['terreno', 'Ubicación y medidas del terreno'], ['superficie', 'Superficie del terreno'], ['folio', 'Folio real del terreno'], ['banco', 'Banco fiduciario'], ['delegado', 'Delegado fiduciario'], ['cuota', 'Honorarios del banco'], ['notario', 'Notario'], ['notaria', 'Número de notaría']]) if (!cfg[k]) l.push(n);
  return l;
}

// ── El texto ────────────────────────────────────────────────────────────────
export function contrato(d, hoy) {
  const { cfg, corrida: p } = d, r = reparto(d), c = corrida(p), V = p.salida?.veces ?? 6, despues = p.despues ?? p.parte, B = [];
  const X = (v, n) => v || `[[${n}]]`, titulo = (t) => B.push({ t: 'titulo', x: t }), P = (...l) => l.forEach((x) => B.push({ t: 'p', x })), I = (...l) => l.forEach((x, i) => B.push({ t: 'inciso', n: 'abcdefghijklmnñopqrstuvwxyz'[i] + ')', x })), parte = (t) => B.push({ t: 'parte', x: t }), tabla = (cab, filas, pie) => B.push({ t: 'tabla', cab, filas, pie });
  const ORD = ['PRIMERA', 'SEGUNDA', 'TERCERA', 'CUARTA', 'QUINTA', 'SEXTA', 'SÉPTIMA', 'OCTAVA', 'NOVENA', 'DÉCIMA'], DEC = ['', 'DÉCIMA', 'VIGÉSIMA', 'TRIGÉSIMA', 'CUADRAGÉSIMA'], num = (n) => (n <= 10 ? ORD[n - 1] : DEC[Math.floor(n / 10)] + (n % 10 ? ' ' + ORD[n % 10 - 1] : ''));
  // Las cláusulas se citan por nombre: si se agrega una, los números se acomodan solos
  const LISTA = ['Definiciones', 'Constitución', 'Patrimonio', 'Partes', 'Fines', 'Terreno', 'Aportaciones en dinero', 'Variación del presupuesto', 'Participaciones', 'Falta de aportación', 'Condición para arrancar', 'Pagos de la obra', 'Comité Técnico', 'Operador y tecnología', 'Suscripciones', 'Orden de los pagos', 'Fondo de reposición', 'Reparto', 'Deuda y venta del Edificio', 'Cuentas y auditoría', 'Estimaciones y buena fe', 'Venta de derechos', 'Precio de salida', 'Salida del Operador', 'Sustitución del Operador', 'Fallecimiento y sucesión', 'Responsabilidad del Fiduciario', 'Prohibiciones de ley', 'Honorarios del Fiduciario', 'Sustitución del Fiduciario', 'Impuestos', 'Identificación y prevención de lavado de dinero', 'Duración y extinción', 'Escritura, registro y gastos', 'Datos personales', 'Modificaciones', 'Avisos', 'Controversias'];
  const vaya = (t) => { const n = LISTA.indexOf(t); if (n < 0) throw new Error('cláusula ' + t); return 'cláusula ' + num(n + 1).toLowerCase(); }; let iC = 0;
  const C = (t) => { if (LISTA[iC] !== t) throw new Error(`orden: ${t}`); iC++; B.push({ t: 'h', x: `${num(iC)}. ${t}.` }); };
  const quien = (x) => X(x.nombre, `Nombre de ${x.alias}`), junta = (l) => (l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l.at(-1) : l[0] || '');
  const inversionistas = r.inv.length ? junta(r.inv.map(quien)) : '[[Inversionistas]]', duenos = r.ter.length ? junta(r.ter.map(quien)) : '[[Dueños del terreno]]', operador = r.op.length ? junta(r.op.map(quien)) : '[[Operador]]';
  const banco = X(cfg.banco, 'Banco fiduciario'), plataforma = cfg.plataforma || 'capitaltorreon.com', plaza = cfg.plaza || 'Torreón, Coahuila de Zaragoza', terreno = X(cfg.terreno, 'Ubicación, medidas y colindancias del terreno'), notario = `${X(cfg.notario, 'Notario')}, titular de la ${X(cfg.notaria, 'Notaría')}`;
  const util = c.filas.slice(12, 24), anual = (k) => util.reduce((s, f) => s + f[k], 0);

  titulo('Contrato de fideicomiso irrevocable traslativo de dominio, de administración y de pago');
  B.push({ t: 'sub', x: `Edificio Departamento Ideal SL01, ${p.deptos} departamentos amueblados en renta` });
  B.push({ t: 'aviso', x: `PROYECTO DE CONTRATO, ${fecha(hoy)}. Es el texto que se entrega a la notaría y al banco para su revisión. No está firmado ni obliga a nadie. El banco agrega sus propias cláusulas y la notaría lo eleva a escritura pública.` });
  P(`En ${plaza}, ante ${notario}, comparecen:`);
  P(`**Primero.** ${inversionistas}, como fideicomitentes y fideicomisarios en primer lugar, a quienes se llama los **«Inversionistas»**.`);
  P(r.compra ? `**Segundo.** ${duenos}, como vendedores del terreno, a quienes se llama los **«Dueños del Terreno»**. Reciben el precio y no participan en el fideicomiso.` : `**Segundo.** ${duenos}, como fideicomitentes y fideicomisarios en segundo lugar, a quienes se llama los **«Dueños del Terreno»**.`);
  P(`**Tercero.** ${banco}, como institución fiduciaria, representada por su delegado fiduciario ${X(cfg.delegado, 'Delegado fiduciario')}, a quien se llama el **«Fiduciario»**.`);
  P(`**Cuarto.** ${operador}, como fideicomisario en tercer lugar, solo por la parte del reparto que le toca, y como operador del edificio con la tecnología de ${plataforma}, a quien se llama el **«Operador»**.`);
  P(`Los Inversionistas${r.compra ? '' : ' y los Dueños del Terreno'} se llaman, juntos, los **«Aportantes»**. Sus datos fiscales y sus aportaciones están en el Anexo A.`);

  parte('Declaraciones');
  P('**I. Cada Inversionista declara** que tiene capacidad para contratar, que su dinero es suyo y viene de actividades lícitas, que los datos de su constancia de situación fiscal son correctos y que recibió, leyó y entendió el presupuesto y la proyección de los Anexos B y C.');
  P(`**II. Los Dueños del Terreno declaran** que son propietarios del inmueble ubicado en ${terreno}, con superficie de ${cfg.superficie ? cfg.superficie.toLocaleString('en-US') + ' m²' : '[[Superficie del terreno]]'}, inscrito en el Registro Público con el folio ${X(cfg.folio, 'Folio real del terreno')} (el **«Terreno»**); que está libre de gravámenes, adeudos, juicios y ocupantes; que su uso de suelo permite el proyecto o que cooperarán para obtenerlo; y que acuerdan para él un valor de ${cfg.valorTerreno ? monto(cfg.valorTerreno) : '[[Valor del terreno]]'}, respaldado con avalúo.`);
  P(`**III. El Operador declara** que es el autor de la idea, que desarrolló el proyecto del edificio y la tecnología que lo opera, disponible en ${plataforma}: la suscripción de los residentes, los accesos, el elevador, las reservaciones, la cobranza y los reportes; que tiene derecho de usarla y licenciarla; y que cuenta con la capacidad para operarlo.`);
  P('**IV. El Fiduciario declara** que es una institución autorizada para actuar como fiduciaria, conforme al artículo 385 de la Ley General de Títulos y Operaciones de Crédito y a la Ley de Instituciones de Crédito, y que acepta el encargo.');
  P('**V. Todas las partes declaran** que celebran este contrato de buena fe, que buscan ganar dinero a corto, mediano y largo plazo, que quieren que el negocio dure y sea rentable para todos, que todos los Aportantes entran con las mismas reglas, y que nadie les prometió un rendimiento.');
  P('De acuerdo con lo anterior, las partes otorgan las siguientes:');

  parte('Cláusulas');
  C('Definiciones');
  I(`**Edificio:** el inmueble de ${p.deptos} departamentos amueblados en renta, con sus áreas comunes, que se construye en el Terreno.`, `**Presupuesto:** ${monto(r.base)}, desglosado en el Anexo B. Incluye el valor del Terreno.`, `**Aportación Extraordinaria:** hasta ${pct(p.colchon, 2)} adicional al Presupuesto, es decir, hasta ${monto(r.extra)}.`, '**Rentas:** todo lo que se cobra por el uso de los departamentos y de los espacios del Edificio, sin IVA ni depósitos en garantía.', '**Gastos de Operación:** sueldos y prestaciones, luz, agua, internet, elevadores, mantenimiento, insumos, seguros, predial, honorarios del Fiduciario, contabilidad, auditoría, promoción y los demás necesarios para operar.',
    '**EBITDA:** las Rentas efectivamente cobradas, menos los Gastos de Operación y menos la aportación al Fondo de Reposición, antes de impuestos sobre la renta, intereses, depreciaciones y amortizaciones.', '**Valor del Edificio:** lo que vale el Edificio con su Terreno, según el avalúo de un perito valuador autorizado e independiente. Se hace al abrir y después cada tres años. Entre uno y otro se actualiza con el Índice SHF de Precios de la Vivienda. Quien vende puede pedir uno nuevo y pagarlo.', '**Participación:** el porcentaje de cada Aportante, calculado conforme a la ' + vaya('Participaciones') + '.', '**Recuperación:** el momento en que los Aportantes recibieron, en repartos y en IVA devuelto o acreditado, una cantidad igual al total aportado. El dinero de una deuda no cuenta.', '**Apertura:** el primer día en que un departamento se ocupa con una suscripción pagada.');
  C('Constitución');
  P('Los Aportantes constituyen un fideicomiso irrevocable traslativo de dominio, de administración y de pago, y transmiten al Fiduciario los bienes que se indican en este contrato para cumplir sus fines. El Fiduciario acepta el cargo y se obliga a desempeñarlo como buen padre de familia, conforme al artículo 391 de la Ley General de Títulos y Operaciones de Crédito.');
  C('Patrimonio');
  P('El patrimonio del fideicomiso se forma con:'); I('El Terreno.', 'El dinero que aporten los Inversionistas.', 'El Edificio, sus muebles, equipos, licencias, permisos y seguros.', 'Las Rentas, los depósitos en garantía y los rendimientos de las cuentas.', 'Los demás bienes y derechos que reciba para cumplir sus fines.');
  P('Este patrimonio es distinto del propio del Fiduciario y del de cada parte. El Fiduciario lo registra y lo mantiene separado de sus activos, conforme al artículo 386 de la misma ley.');
  C('Partes');
  tabla(['Papel', 'Quién'], [['Fideicomitentes y fideicomisarios en primer lugar', inversionistas], r.compra ? ['Vendedores del Terreno', duenos] : ['Fideicomitentes y fideicomisarios en segundo lugar', duenos], ['Fideicomisario en tercer lugar y Operador', operador], ['Fiduciario', banco]]);
  C('Fines');
  P('El Fiduciario, por instrucción del Comité Técnico y con cargo al patrimonio, hará lo siguiente:');
  I(r.compra ? 'Comprar el Terreno a los Dueños del Terreno y conservar su propiedad.' : 'Recibir y conservar la propiedad del Terreno.', 'Recibir el dinero de los Inversionistas y pagar con él, solo, los conceptos del Presupuesto.', 'Permitir que el Edificio se proyecte, se autorice, se construya, se amueble y se ponga en marcha.', 'Rentar los departamentos por mes, por conducto del Operador, y recibir las Rentas en las cuentas del fideicomiso.', 'Pagar los Gastos de Operación, formar el Fondo de Reposición y repartir la utilidad en el orden pactado.', 'Permitir la salida de cualquiera de los Aportantes y del Operador conforme a este contrato.', 'Al terminar, transmitir el patrimonio a quien corresponda.');
  C('Terreno');
  if (r.compra) P(`El Fiduciario compra el Terreno a los Dueños del Terreno en ${cfg.valorTerreno ? monto(cfg.valorTerreno) : '[[Valor del terreno]]'}, con dinero de los Inversionistas. El precio se paga por transferencia al firmar la escritura y se reparte entre ellos como indica el Anexo A. Con el pago, los Dueños del Terreno no conservan derecho alguno sobre el Terreno ni sobre el Edificio.`);
  else P(`Los Dueños del Terreno transmiten su propiedad al Fiduciario, libre de gravámenes, y a cambio reciben la Participación que resulta de su valor. No reciben dinero por él ni quedan obligados a aportarlo.`, 'Los Dueños del Terreno se reservan el derecho de readquirirlo si no se cumple la ' + vaya('Condición para arrancar') + '. Ese derecho termina cuando la condición se cumple.');
  P('Los Dueños del Terreno responden por el saneamiento para el caso de evicción y pagan los adeudos anteriores a la firma.');
  C('Aportaciones en dinero');
  P(`El dinero lo ponen los Inversionistas, que son como máximo ${veces(SOCIOS)}.`);
  P(`Los Inversionistas aportan en total ${r.dinero ? monto(r.dinero) : '[[Aportaciones en dinero]]'}, cada uno la cantidad del Anexo A. ${p.obra ? `La entregan en parcialidades mensuales durante los ${veces(p.obra)} meses que dura la obra, conforme al calendario que apruebe el Comité Técnico.` : ''} El Operador avisa cada parcialidad con 20 días naturales de anticipación, con el destino que tendrá.`, 'Toda aportación se hace por transferencia desde una cuenta a nombre del Inversionista a la cuenta del fideicomiso. No se recibe efectivo, y ni el Operador ni otra persona pueden recibir dinero en su nombre.');
  C('Variación del presupuesto');
  P(`El Presupuesto es una estimación hecha de buena fe, con precios investigados y sin proyecto ejecutivo. Puede variar. Por eso los Inversionistas se obligan, desde ahora, a cubrir una Aportación Extraordinaria de hasta ${monto(r.extra)}, equivalente a ${pct(p.colchon, 2)} del Presupuesto, en proporción a su aportación en dinero.`, 'Solo se pide si hace falta, con el informe de costos del Operador y el visto bueno del supervisor independiente. Se paga dentro de los 30 días naturales siguientes al aviso. Lo que no se use no se pide.', 'Una variación mayor necesita el voto de Aportantes que sumen 75 % de las Participaciones. Quien no esté de acuerdo no queda obligado a ponerla.');
  C('Participaciones');
  P('La Participación de cada Aportante es lo que aportó, en dinero o en terreno, dividido entre el total aportado por todos. Con las aportaciones previstas, las Participaciones iniciales son las del Anexo A.', 'El Comité Técnico las vuelve a calcular con lo realmente aportado cuando se entrega una Aportación Extraordinaria y al terminar la obra. Esa última cuenta es la definitiva.', '**Todos los Aportantes son iguales.** No hay series, preferencias ni convenios aparte: quien pone dinero y quien pone el Terreno reciben lo mismo por cada peso aportado, al mismo tiempo y en el mismo orden.', 'Los Aportantes entienden que el Edificio no paga nada mientras se construye y que su primer reparto llega cuando, ya abierto, las Rentas alcanzan para pagar los gastos.');
  C('Falta de aportación');
  P('Si un Inversionista no entrega una parcialidad en su fecha, tiene 15 días hábiles para ponerse al corriente, con intereses a la tasa TIIE de fondeo más cuatro puntos. Si no lo hace, los demás pueden cubrir su parte, en proporción, y las Participaciones se recalculan con lo que cada quien haya aportado. Lo que ya aportó no se pierde.');
  C('Condición para arrancar');
  P(`La obra no empieza, y el dinero no se usa salvo para estudios, permisos y proyecto aprobados por el Comité Técnico, hasta que: (i) el Terreno esté a nombre del Fiduciario; (ii) los compromisos firmados cubran el 100 % del Presupuesto; y (iii) existan la licencia de construcción y el contrato de obra a precio máximo.`, `Si esto no se logra en 12 meses contados desde la firma, prorrogables por seis con el voto de 75 % de las Participaciones, el Fiduciario devuelve a cada Inversionista su dinero no gastado con los intereses que haya ganado${r.compra ? ', vende el Terreno y reparte el producto,' : ', regresa el Terreno a sus dueños'} y el fideicomiso termina.`);
  C('Pagos de la obra');
  P('El Fiduciario paga directamente a contratistas y proveedores, contra factura y contra la estimación firmada por el Operador y por un supervisor de obra independiente, que elige el Comité Técnico y que no puede tener relación con el Operador ni con los contratistas. Cada mes el Operador entrega el avance físico, lo gastado contra lo presupuestado y lo que falta.');
  C('Comité Técnico');
  P('Conforme al artículo 80 de la Ley de Instituciones de Crédito, se forma un Comité Técnico con cinco miembros y sus suplentes: tres nombrados por los Inversionistas, uno ' + (r.compra ? 'independiente, elegido por ellos' : 'por los Dueños del Terreno') + ', y uno por el Operador. Se reúne cada mes durante la obra y cada tres meses después, en persona o por videollamada. Decide por mayoría, con al menos cuatro presentes.');
  P('Necesitan el voto de Aportantes que sumen 75 % de las Participaciones:'); I('Vender el Edificio o darlo en garantía.', 'Contratar deuda.', 'Aumentar el Presupuesto más allá de la Aportación Extraordinaria.', 'Cambiar al Operador o al Fiduciario.', 'Cambiar el uso del Edificio, someterlo a régimen de condominio o terminar el fideicomiso.', 'Modificar este contrato, con los límites de la ' + vaya('Modificaciones') + '.');
  P('El miembro nombrado por el Operador no vota en asuntos sobre su remuneración, su desempeño o su sustitución.');
  C('Operador y tecnología');
  P(`El Fiduciario encarga al Operador la dirección del proyecto y, desde la Apertura, la operación del Edificio. El Operador aporta la tecnología de ${plataforma} y otorga al fideicomiso una licencia de uso sin costo adicional mientras sea operador. Los sueldos del personal del Edificio son Gastos de Operación.`);
  P('El Operador se obliga a:'); I('Mantener el Edificio ocupado, limpio, seguro y en buen estado.', 'Seleccionar residentes, administrar sus suscripciones y facturar.', 'Llevar en la plataforma, a la vista de los Aportantes, cada ingreso, cada gasto y el saldo de las cuentas.', 'Presentar cada noviembre el presupuesto del año siguiente para su aprobación.', 'No contratar con empresas suyas o de sus familiares sin avisarlo y sin aprobación del Comité Técnico.', 'Permitir que los datos del Edificio se descarguen completos en cualquier momento.');
  P(`Los datos del Edificio son del fideicomiso. El código, las marcas y los diseños de la plataforma son del Operador.`);
  C('Suscripciones');
  P(`Los departamentos se rentan amueblados y con servicios, por suscripción mensual. La renta inicial es de ${monto(p.renta)} más IVA al mes y se revisa cada año. Cada residente elige en la aplicación hasta qué mes se queda; desde esa fecha se le deja de cobrar. Las Rentas se cobran por medios electrónicos y llegan directamente a las cuentas del fideicomiso.`);
  C('Orden de los pagos');
  P('Con las Rentas de cada mes, el Fiduciario paga en este orden:'); I('Impuestos y derechos.', 'Honorarios del Fiduciario.', 'Gastos de Operación.', 'Deuda, si se aprobó.', 'Fondo de Reposición.', 'Reparto a los Aportantes y al Operador.');
  P('Un mes con faltante se cubre primero con utilidades retenidas y luego con lo que apruebe el Comité Técnico. En ese mes el Operador no cobra.');
  C('Fondo de reposición');
  const fondo = p.gastos.find((g) => g.pct); P(`Cada mes se aparta ${fondo ? pct(fondo.pct, 2) : 'el porcentaje que apruebe el Comité Técnico'} de las Rentas para renovar muebles, aparatos, elevadores, bombas, azoteas y fachada. El dinero queda en una cuenta aparte, invertido en valores gubernamentales, y no se reparte.`);
  C('Reparto');
  P('El EBITDA que queda después de impuestos se reparte cada mes, dentro de los primeros 15 días del mes siguiente:');
  I(`**Hasta la Recuperación:** ${pct(p.parte, 2)} para los Aportantes, según su Participación, y ${pct(1 - p.parte, 2)} para el Operador.`, `**Después de la Recuperación:** ${pct(despues, 2)} para los Aportantes, según su Participación, y ${pct(1 - despues, 2)} para el Operador.`);
  P('El reparto cambia una sola vez, desde el mes siguiente a la Recuperación, y para todos al mismo tiempo. Depende solo de que la Recuperación se cumpla, no de una fecha: ocurre en el mes en que se cumpla, antes o después de lo proyectado. La parte del Operador después de la Recuperación paga la idea, el proyecto, la tecnología, la promoción y el trabajo de juntar todas las piezas, que no cobra antes.', 'La remuneración del Operador sale solo de la utilidad: si no hay utilidad, no cobra. El IVA de la obra que se devuelva mientras se construye se usa en la obra y reduce lo que falta por aportar, en proporción. El que se devuelva después se suma a lo que toca a los Aportantes.');
  C('Deuda y venta del Edificio');
  P('El fideicomiso nace sin deuda. Contratarla necesita el voto de 75 % de las Participaciones. Antes de votar, el Operador informa por escrito cuánto baja o sube el rendimiento de los Aportantes. Ningún Aportante firma como aval.');
  P('Con el mismo voto, el Edificio se puede vender completo. En el año diez desde la Apertura, y después cada cinco años, el Comité Técnico pide un avalúo y los Aportantes votan si lo venden.', 'Lo que se reciba se aplica en este orden: impuestos y gastos de la venta, deuda, y lo demás conforme a la ' + vaya('Duración y extinción') + '.');

  C('Cuentas y auditoría');
  P('El Fiduciario entrega un estado de cuenta mensual. Los Aportantes tienen acceso permanente de consulta a las cuentas y a la plataforma.', `${plataforma} concilia cada día lo que cobra el Edificio con lo que recibe el banco, y publica las diferencias. Es un control de operación y no sustituye la auditoría: cada año, un contador público independiente, elegido por los Aportantes y sin relación con el Operador ni con el Fiduciario, audita el fideicomiso y la remuneración del Operador. Si encuentra una diferencia a favor del Operador mayor a 1 %, este la devuelve con intereses y paga la auditoría.`);
  C('Estimaciones y buena fe');
  P(`Las cifras de costo, renta, ocupación, plazo y utilidad de este contrato y de sus anexos son estimaciones hechas de buena fe con la información disponible el ${fecha(hoy)}. No son garantía de rendimiento ni obligan al Operador, a los Dueños del Terreno o al Fiduciario a alcanzarlas. Los Aportantes reconocen que pueden ganar menos de lo proyectado, tardar más en recuperar su aportación o perder parte de ella.`, 'Nadie responde por una variación que ocurrió de buena fe. Sí se responde por dolo, mala fe, negligencia inexcusable, ocultar información o usar el dinero para algo distinto.', 'Ante un cambio importante de costos, leyes o mercado, las partes se reúnen dentro de 30 días para resolverlo juntas. Las Participaciones, el reparto y la forma de salir no cambian, salvo que todas lo firmen.');
  C('Venta de derechos');
  P(`Cualquier Aportante puede vender sus derechos en cualquier momento, incluso durante la obra, al precio que acuerde con el comprador. **Los vende completos: su renta y su parte del Edificio van juntas, en un solo pago al firmar.** Su precio de partida es el de la ${vaya('Precio de salida')}.`, 'Antes lo avisa por escrito a los demás Aportantes y al Operador, que tienen 15 días naturales para comprar en las mismas condiciones. Los Aportantes van primero, en proporción a su Participación. Si nadie de adentro compra, puede vender a una sola persona de fuera durante los seis meses siguientes, a ese precio o a uno mayor.', 'Quien compra acepta este contrato, asume las aportaciones pendientes y pasa la identificación que pida el Fiduciario. La cesión se firma en el formato que publica la plataforma, y ante la notaría cuando la ley lo pida. Se notifica al Fiduciario, que la registra en 10 días hábiles si la identificación está completa. Cada quien paga los impuestos que le correspondan.', 'Las Participaciones no se ofrecen al público ni por medios masivos, y el fideicomiso no tendrá en ningún momento 100 o más Aportantes.');
  C('Precio de salida');
  P('Desde la Apertura, cualquier Aportante puede pedir su Precio de Salida:');
  B.push({ t: 'formula', x: `Precio de Salida = (${V} × lo que se repartió a los Aportantes en los últimos 12 meses + Valor del Edificio) × Participación de quien sale` });
  P('El Operador entrega el cálculo en 15 días hábiles y el auditor externo lo confirma. Quien lo pide puede desistir cuando lo conozca.');
  P('**El Precio de Salida es lo que se pide, no lo que alguien está obligado a pagar.** La renta y el Edificio son el mismo negocio visto de dos formas, y un comprador puede ofrecer menos. En los primeros años puede ser menos que lo aportado. El Anexo D muestra cuánto sería en distintos años.');
  P('**La salida la paga quien compra.** El fideicomiso no compra Participaciones ni usa la renta de los demás para pagar una salida. Mientras no haya comprador, quien quiere salir sigue cobrando igual que todos.');
  C('Salida del Operador');
  P(`El Operador puede retirarse. Vende solo su derecho al reparto, porque el Edificio no es suyo, a quien lo sustituya o a los Aportantes. Su precio de partida es ${V} veces lo que recibió por reparto en los últimos 12 meses. Avisa con seis meses de anticipación, entrega la operación completa y mantiene la plataforma funcionando 12 meses más, con el costo que apruebe el Comité Técnico. El nuevo operador lo aprueban Aportantes que sumen 75 % de las Participaciones.`);
  C('Sustitución del Operador');
  P('Los Aportantes que sumen 75 % de las Participaciones pueden sustituir al Operador, sin pago por salida, si incurre en fraude, si usa dinero para fines distintos, si no entrega cuentas durante dos meses seguidos, o si la ocupación queda debajo de 70 % durante 12 meses por causas que le sean imputables y no la corrige en 90 días. Sin una causa de estas, los Aportantes le pagan antes su precio de la ' + vaya('Salida del Operador') + '.');
  C('Fallecimiento y sucesión');
  P('Cada Aportante persona física designa beneficiarios en el Anexo A, que ocupan su lugar con sus mismos derechos y obligaciones. A falta de designación, pasan a su sucesión. El fallecimiento, la incapacidad, el divorcio o el concurso de una parte no termina el fideicomiso ni permite dividir el Edificio.');
  C('Responsabilidad del Fiduciario');
  P('El Fiduciario responde con el patrimonio del fideicomiso y hasta donde alcance, salvo por su dolo, culpa o negligencia. Queda libre de responsabilidad cuando actúa conforme a los acuerdos del Comité Técnico, siempre que cumplan los fines del contrato y la ley. No tiene que supervisar la obra. Si recibe una demanda o hay una urgencia, avisa a las partes en un día hábil y toma las medidas indispensables para conservar el patrimonio.');
  C('Prohibiciones de ley');
  P('Conforme al artículo 106, fracción XIX, inciso b), de la Ley de Instituciones de Crédito, se inserta de manera notoria su contenido. A las instituciones de crédito les está prohibido:');
  B.push({ t: 'notorio', x: '«b) Responder a los fideicomitentes, mandantes o comitentes, del incumplimiento de los deudores, por los créditos que se otorguen, o de los emisores, por los valores que se adquieran, salvo que sea por su culpa, según lo dispuesto en la parte final del artículo 391 de la Ley General de Títulos y Operaciones de Crédito, o garantizar la percepción de rendimientos por los fondos cuya inversión se les encomiende. Si al término del fideicomiso, mandato o comisión constituidos para el otorgamiento de créditos, éstos no hubieren sido liquidados por los deudores, la institución deberá transferirlos al fideicomitente o fideicomisario, según sea el caso, o al mandante o comitente, absteniéndose de cubrir su importe. En los contratos de fideicomiso, mandato o comisión se insertará en forma notoria lo dispuesto en este inciso y una declaración de la fiduciaria en el sentido de que hizo saber inequívocamente su contenido a las personas de quienes haya recibido bienes o derechos para su afectación fiduciaria».' });
  P('El Fiduciario declara que explicó de manera inequívoca a las partes el contenido de este inciso y de las demás prohibiciones de esa fracción, y las partes lo reconocen. Este fideicomiso no capta recursos del público ni promete un rendimiento.');
  C('Honorarios del Fiduciario');
  P(`Los honorarios son: ${X(cfg.cuota, 'Honorarios del banco: aceptación, administración anual y por operación')}, más IVA, con cargo al patrimonio.`);
  C('Sustitución del Fiduciario');
  P('El Fiduciario puede ser removido con 60 días de aviso, o renunciar por causa grave conforme a la ley. El cargo termina cuando el nuevo fiduciario toma posesión del patrimonio y recibe las cuentas finales.');
  C('Impuestos');
  P('Cada parte paga los impuestos que le tocan. Si la operación se considera actividad empresarial, el Fiduciario determina el resultado fiscal, hace los pagos provisionales por cuenta de todos y entrega a cada uno su comprobante, conforme al artículo 13 de la Ley del Impuesto sobre la Renta. La renta de departamentos amueblados causa IVA, conforme al artículo 20, fracción II, de la ley de ese impuesto, por lo que el IVA de la construcción se solicita en devolución cada mes durante la obra, conforme al artículo 5, fracción VI, inciso b), de la misma ley, y lo que no se devuelva se acredita. Si los departamentos no llegan a rentarse amueblados, ese IVA se regresa con actualización y recargos.', 'Las entregas a los Aportantes se tratan primero como reembolso del capital que aportaron, hasta agotar su cuenta de capital de aportación, conforme al artículo 13 de la Ley del Impuesto sobre la Renta. Las pérdidas fiscales del fideicomiso solo se aplican contra sus propias utilidades.', r.compra ? 'Los impuestos por la compra del Terreno los paga cada parte según la ley.' : 'La aportación del Terreno, y la pérdida del derecho a readquirirlo, se tratan conforme al artículo 14, fracción V, del Código Fiscal de la Federación. El impuesto que resulte a cargo de los Dueños del Terreno lo pagan ellos; el de adquisición de inmuebles es parte del Presupuesto.');
  C('Identificación y prevención de lavado de dinero');
  P('Las partes entregan al Fiduciario y a la notaría los documentos de identificación, de origen de los recursos y de beneficiario controlador que pidan las leyes, y los actualizan dentro de los 15 días naturales siguientes a cualquier cambio. El Operador presenta los avisos por recibir recursos para un desarrollo inmobiliario que ordena el artículo 17 de la Ley Federal para la Prevención e Identificación de Operaciones con Recursos de Procedencia Ilícita. Está prohibido pagar en efectivo los actos que señala su artículo 32.', 'Los Aportantes extranjeros convienen ante la Secretaría de Relaciones Exteriores en considerarse mexicanos respecto de los derechos que adquieren y en no invocar la protección de su gobierno, bajo la pena de perderlos en beneficio de la Nación.');
  C('Duración y extinción');
  P(`El fideicomiso dura el tiempo necesario para cumplir sus fines, sin pasar de 50 años, que es el máximo del artículo 394 de la Ley General de Títulos y Operaciones de Crédito para las personas morales. En el año ${veces(MESES / 12)} desde la Apertura, los Aportantes se reúnen para decidir si continúan, renuevan el Edificio, lo venden o lo dividen en condominio.`, 'Termina por las causas del artículo 392 de esa ley, excepto la revocación, porque es irrevocable. Al terminar, el Fiduciario vende o transmite el patrimonio, paga las deudas' + ' y entrega a los Aportantes, según su Participación, lo que les falte para la Recuperación. Con lo que quede paga al Operador su precio de salida, y todo lo demás es de los Aportantes. El Edificio y el Terreno son suyos; el Operador solo participa de la utilidad.');
  C('Escritura, registro y gastos');
  P(`Este contrato se otorga en escritura pública ante ${notario}, y se inscribe en el Registro Público de la Propiedad, conforme al artículo 388 de la Ley General de Títulos y Operaciones de Crédito. Los gastos, derechos y honorarios de su constitución forman parte del Presupuesto.`);
  C('Datos personales');
  P('Los datos de las partes se usan solo para celebrar y cumplir este contrato y para las obligaciones de ley. Cada quien puede pedir ver, corregir o cancelar los suyos.');
  C('Modificaciones');
  P('Se modifica por escrito, con el voto que pide la ' + vaya('Comité Técnico') + ' y la firma del Fiduciario. Las reglas de Participaciones, reparto y salida son las mismas para todos y solo cambian si todos firman. No valen los convenios aparte con un solo Aportante.');
  C('Avisos');
  P('Los avisos se hacen por escrito al domicilio y al correo del Anexo A. Las decisiones del Comité Técnico, las instrucciones al Fiduciario y los reportes pueden firmarse y enviarse por medios electrónicos, en la forma que acepte el Fiduciario.');
  C('Controversias');
  P(`Las partes intentan resolver cualquier diferencia hablando, y después con un mediador, durante 45 días. Si no lo logran, se someten a las leyes mexicanas y a los tribunales de ${plaza}, y renuncian a cualquier otro fuero.`);
  if (iC !== LISTA.length) throw new Error('faltan cláusulas');

  // ── Firmas ──
  const firma = (x, papel) => ({ n: quien(x), papel: x.rfc && esMoral(x.rfc) ? `${papel}, por conducto de ${X(x.representante, `Representante de ${x.alias}`)}` : papel });
  B.push({ t: 'parte', x: 'Firmas' }, { t: 'firmas', l: [...r.inv.map((x) => firma(x, 'Inversionista')), ...r.ter.map((x) => firma(x, r.compra ? 'Vendedor del Terreno' : 'Dueño del Terreno')), ...r.op.map((x) => firma(x, 'Operador')), { n: banco, papel: `Fiduciario, por conducto de ${X(cfg.delegado, 'Delegado fiduciario')}` }] });

  // ── Anexos ──
  B.push({ t: 'salto' }); parte('Anexo A. Partes, aportaciones y participaciones');
  tabla(['Parte', 'Aporta', 'En', 'Participación'], [...r.inv, ...r.ter].map((x) => [quien(x), x.aporta ? pesos(x.aporta) : '[[Monto]]', x.lado === 'inversion' ? 'Dinero' : r.compra ? 'Vende terreno' : 'Terreno', r.socios.includes(x) && r.total ? pct(r.parte(x)) : 'No participa']), ['Total aportado', pesos(r.total), '', r.total ? '100 %' : '']);
  for (const [l, papel] of [[r.inv, 'Inversionista'], [r.ter, 'Dueño del Terreno'], [r.op, 'Operador']]) for (const x of l) {
    const m = x.rfc ? esMoral(x.rfc) : false; tabla([`${papel}: ${quien(x)}`, ''], [['RFC', X(x.rfc, `RFC de ${x.alias}`)], ...(m ? [['Representante legal', X(x.representante, `Representante de ${x.alias}`)], ['Escritura constitutiva y poderes', 'Los integra la notaría']] : [['CURP', X(x.curp, `CURP de ${x.alias}`)], ['Estado civil, nacionalidad e identificación', 'Los integra la notaría'], ['Beneficiarios en caso de fallecimiento', 'Los designa al firmar']]), ['Régimen fiscal', X(x.regimen, `Régimen de ${x.alias}`)], ['Domicilio fiscal', X(x.domicilio, `Domicilio de ${x.alias}`)], ['Correo para avisos', x.correo || 'Lo indica al firmar'], ['Constancia emitida', x.emitida ? fecha(x.emitida) : 'La presenta al firmar']]);
  }
  parte('Anexo B. Presupuesto');
  tabla(['Concepto', 'Importe con IVA e imprevistos'], p.partidas.map(([n, v]) => [n, pesos(v)]), ['Presupuesto', pesos(r.base)]);
  P(`Aportación Extraordinaria, solo si se necesita: hasta ${pesos(r.extra)}. Presupuesto máximo: ${pesos(r.base + r.extra)}.`);
  parte('Anexo C. Proyección estimada, no garantizada');
  P(`Supuestos: renta de ${pesos(p.renta)} más IVA, ocupación de ${pct(p.ocupacion, 1)}, la renta sube ${pct(p.alzas.renta, 1)} al año, los gastos ${pct(p.alzas.gastos, 1)} y los sueldos ${pct(p.alzas.sueldos, 1)}. ${(p.usa ?? p.colchon) < p.colchon ? 'No se usa la Aportación Extraordinaria' : 'Se usa toda la Aportación Extraordinaria'}${p.iva.regresa ? `, y el IVA de la obra se devuelve a los ${veces(p.iva.regresa)} meses de pagarlo` : ''}. Montos antes de impuesto sobre la renta.`);
  const an = (a) => { const f = c.filas.slice(a * 12 - 12, a * 12), s = (k) => f.reduce((x, y) => x + y[k], 0); return [`Año ${a}`, pesos(s('cobrado')), pesos(s('utilidad')), pesos(s('recibe')), pesos(s('operador')), pct(f.at(-1).acumulado / c.pone, 1)]; }, A = [1, 2, 3, 5, 10, 15, 20];
  tabla(['', 'Rentas cobradas', 'EBITDA', 'Aportantes, con IVA de la obra', 'Operador', 'Recuperado'], A.map(an));
  P(c.pago ? `Con estos supuestos, la Recuperación llega en el mes ${c.pago} desde la Apertura, en el año ${Math.ceil(c.pago / 12)}.` : 'Con estos supuestos no se alcanza la Recuperación.');
  if (p.valor?.m2) {
    const k = conEdificio(p, c);
    P(`El Edificio es de los Aportantes. Se estima que vale ${pesos(valorEdificio(p, 0))} en la Apertura y ${pesos(valorEdificio(p, MESES))} en el año 20, con ${pesos(p.valor.precio)} por m² de hoy y un aumento de ${pct(p.valor.sube, 1)} al año. No es un avalúo. Ese dinero solo se cobra al vender.${k ? ` Lo repartido más el Valor del Edificio supera lo aportado desde el mes ${k}, en el año ${Math.ceil(k / 12)}.` : ''}`);
  }
  parte('Anexo D. Ejemplo de salida');
  const ej = (a) => venta(p, c, a * 12), diez = (x) => pesos(x / 10);
  P(`Precio de Salida de un Aportante con ${pct(0.1, 0)} de Participación que aportó ${diez(ej(1).puso)}. Las últimas dos columnas suman los repartos que ya recibió y lo comparan con lo aportado: primero si le pagan su Precio de Salida, y después si solo le pagan su parte del Edificio.`);
  tabla(['Vende al terminar', 'Repartos que ya recibió', 'Precio de Salida', 'Con ese precio', 'Solo con el Edificio'], [3, 5, 10, 15, 20].map((a) => { const v = ej(a); return [`Año ${a}`, diez(v.recibio), diez(v.precio), pct(v.total / v.puso, 0), pct((v.recibio + v.edificio) / v.puso, 0)]; }));
  parte('Anexo E. Terreno'); P(`${terreno}. Superficie: ${cfg.superficie ? cfg.superficie.toLocaleString('en-US') + ' m²' : '[[Superficie del terreno]]'}. Folio real: ${X(cfg.folio, 'Folio real del terreno')}. Se agregan el avalúo, el plano, el certificado de libertad de gravamen y la constancia de uso de suelo.`);
  return { bloques: B, utilidad: anual('utilidad'), inversionistas: anual('tuyo'), operador: anual('operador') };
}

// ── Lo que tienen que confirmar los que firman. Va aparte: no es parte del contrato ─
export const REVISAR = [
  ['Notaría', 'Estado civil, poderes y titularidad del terreno. El terreno está en Nuevo León: confirmar que la notaría escogida puede escriturarlo e inscribirlo allá, la tasa vigente del impuesto de adquisición y desde cuándo se causa en un fideicomiso.'],
  ['Abogado de Nuevo León', 'Que el contrato mes a mes conviva con la reforma del 26 de septiembre de 2025 al Código Civil del estado: para vivienda marca seis meses, prorrogables, un mes de depósito como máximo y un tope al aumento anual. Hay otra reforma aprobada en febrero de 2026: confirmar cuál texto está vigente, si la renta con muebles y servicios cae ahí y si quien vive puede irse antes.'],
  ['Banco fiduciario', 'Sus honorarios, sus cláusulas obligatorias, si acepta la firma electrónica de instrucciones, y si puede registrar una cesión en 10 días hábiles.'],
  ['Fiscalista', 'Si la renta con servicios se trata como actividad empresarial, cuándo se considera vendido el terreno al aportarlo, cómo se pide la devolución del IVA de la obra y cuánto tarda. También si conviene la deducción inmediata del Plan México para construcciones: con nuestras cuentas, no. Y cómo paga impuestos quien vende su parte en un solo pago.'],
  ['Abogado financiero', 'Que la invitación a inversionistas siga siendo privada: menos de 100 personas, sin publicidad del rendimiento. Que el cambio de reparto después de la Recuperación quede firme. Y si esa parte debe quedar a nombre de quien creó el proyecto, aunque algún día opere otra empresa.'],
  ['Perito valuador', 'El valor del Edificio terminado. La proyección usa el precio de venta de la zona por m², no un avalúo.'],
];
