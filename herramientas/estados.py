"""Excel con fórmulas del estado de resultados y el flujo de efectivo proyectados.
   python3 herramientas/estados.py <ajustes.json> <salida.xlsx>
   Los montos vienen del archivo de ajustes (el mismo de KV, llave «inversion»), que no se sube al repositorio.
   La cuenta es la de publico/inversion/{corrida,estados}.js escrita en fórmulas: si una cambia, cambia la otra."""
import json, sys
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment, Border, Side
from openpyxl.utils import get_column_letter as L

p = json.load(open(sys.argv[1])); c = p['contable']; s = p['series']; N = p['obra']; MESES = 240; F = 'Arial'
if not (p['iva']['usar'] and p['iva']['regresa'] and s and s['parte']): sys.exit('El Excel está hecho para IVA en devolución y dos series')
wb = Workbook(); S = wb.active; S.title = 'Supuestos'; M = wb.create_sheet('Meses'); R = wb.create_sheet('Estado de resultados'); E = wb.create_sheet('Flujo de efectivo'); I = wb.create_sheet('ISR estimado'); V = wb.create_sheet('Revisión')
azul, negro, verde, gris = (Font(name=F, size=10, color=x) for x in ('0000FF', '000000', '008000', '555555')); fuerte = Font(name=F, size=10, bold=True); titulo = Font(name=F, size=14, bold=True)
ENTRA = PatternFill('solid', fgColor='FFF9E5'); GRUPO = PatternFill('solid', fgColor='EEF0F4'); raya = Border(top=Side(style='thin')); PESOS = '#,##0;(#,##0);-'; PCT = '0.0%'

# ── Supuestos ──
A = {}; f = 1
def pon(ws, celda, v, font=negro, nf=None, fill=None, al=None):
    x = ws[celda]; x.value = v; x.font = font
    if nf: x.number_format = nf
    if fill: x.fill = fill
    if al: x.alignment = al
    return x
pon(S, 'A1', 'Departamento Ideal · SL01: supuestos', titulo); pon(S, 'A2', 'Cambia solo las celdas en azul. Todo lo demás se calcula. Es una proyección, no una garantía de rendimiento.', gris); f = 4
def grupo(t):
    global f
    f += 1; pon(S, f'A{f}', t, fuerte, fill=GRUPO); S[f'B{f}'].fill = GRUPO; S[f'C{f}'].fill = GRUPO; f += 1
def dato(k, n, v, nf=PESOS, nota='', formula=False):
    global f
    pon(S, f'A{f}', n); pon(S, f'B{f}', v, negro if formula else azul, nf, None if formula else ENTRA); pon(S, f'C{f}', nota, gris); A[k] = f'Supuestos!$B${f}'; f += 1
FUENTE = 'Propuesta vigente, ' + p.get('fecha', '')
grupo('Inversión')
ini = f
for k, (n, v) in enumerate(p['partidas']): dato(f'par{k}', n, v, nota=FUENTE)
par = [k for k, x in enumerate(p['partidas']) if 'mueble' in x[0].lower()][0]
dato('pres', 'Presupuesto', f'=SUM(B{ini}:B{f-1})', formula=True); dato('usa', 'Colchón que sí se gasta', p.get('usa', p['colchon']), PCT, 'Se ofrece un tope mayor; aquí se cuenta solo lo que se gasta'); dato('ivaobra', 'IVA de la obra que se recupera', p['iva']['obra'], nota='Por confirmar con un fiscalista'); dato('ivat', 'Tasa de IVA', p['iva']['tasa'], PCT)
dato('regresa', 'El IVA regresa a los, meses', p['iva']['regresa'], '0', 'Debe ser 1 o más'); dato('obra', 'Meses de obra', N, '0', 'No se cambia aquí: esta hoja está armada para estos meses'); S[f'B{f-1}'].font = negro; S[f'B{f-1}'].fill = PatternFill()
grupo('Renta')
dato('deptos', 'Departamentos', p['deptos'], '0'); dato('renta', 'Renta por departamento, sin IVA', p['renta']); dato('ocupa', 'Rentados', p['ocupacion'], PCT); dato('garantia', 'Garantía, en meses de renta', p['garantia'], '0.0')
for k, v in enumerate(p['arranque']): dato(f'arr{k+1}', f'Rentados en el mes {k+1}', v, PCT, 'Cómo se llena el edificio' if k == 0 else '')
grupo('Lo que sube cada año'); dato('arenta', 'Renta', p['alzas']['renta'], PCT); dato('agastos', 'Gastos', p['alzas']['gastos'], PCT); dato('asueldos', 'Sueldos', p['alzas']['sueldos'], PCT)
grupo('Sueldos al mes'); noms = []
for k, q in enumerate(p['sueldos']): dato(f'sn{k}', f"{q['puesto']}: personas", q['n'], '0'); dato(f'ss{k}', f"{q['puesto']}: sueldo", q['sueldo']); noms.append(f'B{f-2}*B{f-1}')
dato('carga', 'Costo por cada peso de sueldo', p['carga'], '0.00', 'IMSS, Infonavit, aguinaldo, vacaciones'); dato('nomina', 'Nómina del mes', f"=({'+'.join(noms)})*B{f-1}", formula=True)
grupo('Servicios y gastos al mes'); G = p['gastos']; fon = [k for k, g in enumerate(G) if g.get('pct')][0]
for k, g in enumerate(G): dato(f'g{k}', g['nombre'] + (', parte de la renta' if g.get('pct') else ''), g['pct'] if g.get('pct') else g['monto'], PCT if g.get('pct') else PESOS)
grupo('Reparto'); dato('parte', 'Accionistas, hasta recuperar lo que pusieron', p['parte'], PCT); dato('despues', 'Accionistas, después', p['despues'], PCT, 'El resto es del operador')
dato('sparte', 'Serie preferente: parte del dinero', s['parte'], PCT); dato('stasa', 'Serie preferente: rinde al año', s['tasa'], PCT); dato('stoma', 'Serie preferente: toma del reparto', s['toma'], PCT); dato('smes', 'Mes en que un crédito le paga lo que falte', s['mes'], '0')
dato('btasa', 'Crédito: tasa al año', s['banco']['tasa'], PCT, 'Por confirmar con el banco'); dato('bmeses', 'Crédito: meses', s['banco']['meses'], '0'); dato('bcubre', 'Crédito: la utilidad cubre la mensualidad, veces', s['banco']['cubre'], '0.0')
grupo('Valor del edificio'); dato('m2', 'Metros que se venden', p['valor']['m2'], '#,##0'); dato('precio', 'Precio por m² de hoy', p['valor']['precio']); dato('sube', 'Sube al año', p['valor']['sube'], PCT)
grupo('Contabilidad, por confirmar con el contador'); dato('terreno', 'Terreno, no se deprecia', c['terreno']); dato('ved', 'Vida del edificio, años', c['edificio'], '0'); dato('vmu', 'Vida de muebles y equipos, años', c['muebles'], '0'); dato('ren', 'Se renuevan muebles cada, años', c['renueva'], '0', 'Con lo que juntó el fondo; se cuenta una vez en 20 años')
dato('fed', 'Edificio: deducción al año', c['fiscalEdificio'], PCT, 'Ley del ISR, artículo 34'); dato('fmu', 'Muebles: deducción al año', c['fiscalMuebles'], PCT, 'Ley del ISR, artículo 34'); dato('isr', 'ISR', c['isr'], PCT, 'Cada accionista paga según su régimen'); dato('arr', 'Años para restar pérdidas', c['arrastra'], '0')
b = lambda k: A[k].replace('Supuestos!', '')
dato('gasta', 'Inversión total, con IVA', f"={b('pres')}*(1+{b('usa')})", formula=True); dato('cmu', 'Muebles y equipos, sin IVA', f"={b(f'par{par}')}/(1+{b('ivat')})", formula=True); dato('ced', 'Edificio, sin IVA ni terreno', f"={b('gasta')}-{b('ivaobra')}-{b('cmu')}-{b('terreno')}", formula=True)
S.column_dimensions['A'].width = 58; S.column_dimensions['B'].width = 18; S.column_dimensions['C'].width = 62; S.freeze_panes = 'A4'

# ── Meses ──
cols = ['mes', 'per', 'anio', 'obra', 'ivar', 'ppre', 'ppat', 'ocu', 'rdep', 'cob', 'sue'] + [f'x{k}' for k in range(len(G))] + ['uti', 'par', 'ope', 'rec', 'acu', 'sal', 'pag', 'inte', 'cre', 'deu', 'rpre', 'rpat', 'gar', 'garf', 'ahorra', 'renu', 'fonf', 'ded', 'dmu', 'fis', 'cam', 'caja', 'vale']
NOM = dict(mes='Mes', per='Periodo', anio='Año', obra='Terreno, obra y equipos', ivar='IVA que se devuelve', ppre='Ponen, preferente', ppat='Ponen, patrimonial', ocu='Rentados', rdep='Renta por departamento', cob='Renta cobrada', sue='Sueldos', uti='Utilidad para repartir', par='Parte de accionistas', ope='Operador', rec='Reciben', acu='Acumulado', sal='Se debe a la preferente', pag='Mensualidad del crédito', inte='Intereses', cre='Crédito recibido', deu='Se debe al banco', rpre='Reparto preferente', rpat='Reparto patrimonial', gar='Garantías, cambio', garf='Garantías por devolver', ahorra='Al fondo', renu='Renovación', fonf='Fondo', ded='Depreciación, edificio', dmu='Depreciación, muebles', fis='Deducción fiscal', cam='Cambio en efectivo', caja='Efectivo al cierre', vale='Valor del edificio')
for k, g in enumerate(G): NOM[f'x{k}'] = g['nombre']
K = {k: L(i + 1) for i, k in enumerate(cols)}; T0 = 4; fila = lambda m: T0 + N + m - 1        # mes 1 → T0+N
pon(M, 'A1', 'Mes por mes: la obra y 20 años', titulo); pon(M, 'A2', 'Los meses de obra van en negativo hasta 0; el mes 1 es el primero con el edificio abierto. Pesos.', gris)
for k in cols: pon(M, f'{K[k]}{T0-1}', NOM[k], fuerte, fill=GRUPO, al=Alignment(wrap_text=True, vertical='bottom', horizontal='right' if k != 'per' else 'left')); M.column_dimensions[K[k]].width = 14
OCT = {'ocu': PCT, 'par': PCT, 'mes': '0', 'anio': '0'}; u = lambda k: A[k]
for m in range(1 - N, MESES + 1):
    r = fila(m); a = r - 1; q = lambda k, x=r: f'{K[k]}{x}'; v = {'mes': m}
    v['per'] = f'Obra {(m+N-1)//12*12+1} a {min((m+N-1)//12*12+12, N)}' if m <= 0 else f'Año {(m-1)//12+1}'
    ant = lambda k: q(k, a) if m > 1 - N else '0'
    if m <= 0:
        v |= {'obra': f"={u('gasta')}/{u('obra')}", 'ivar': f"=IF({q('mes')}+{u('obra')}>{u('regresa')},{u('ivaobra')}/{u('obra')},0)", 'ppre': f"=({q('obra')}-{q('ivar')})*{u('sparte')}", 'ppat': f"=({q('obra')}-{q('ivar')})*(1-{u('sparte')})", 'sal': f"={ant('sal')}*(1+{u('stasa')})^(1/12)+{q('ppre')}"}
    else:
        aporte = f"SUM({K['ppre']}${T0}:{K['ppat']}${T0+N-1})"; an = f"({q('anio')}-1)"; hay = f"({q('rec')}-{q('pag')})"; prev = f"{q('sal', a)}*(1+{u('stasa')})^(1/12)"; toma = f"MIN(MAX(0,{hay})*{u('stoma')},{prev})"; i = f"({u('btasa')}/12)"; fac = f"((1-(1+{i})^-{u('bmeses')})/{i})"
        cab = f"SUMPRODUCT(({K['uti']}{max(r-11, fila(1))}:{K['uti']}{r}-{K['ope']}{max(r-11, fila(1))}:{K['ope']}{r}>0)*({K['uti']}{max(r-11, fila(1))}:{K['uti']}{r}-{K['ope']}{max(r-11, fila(1))}:{K['ope']}{r}))/12/{u('bcubre')}"
        v |= {'anio': f"=INT(({q('mes')}-1)/12)+1", 'ivar': f"=IF({q('mes')}<=MIN({u('regresa')},{u('obra')}),{u('ivaobra')}/{u('obra')},0)", 'ocu': f"=MIN({u(f'arr{m}')},{u('ocupa')})" if m <= len(p['arranque']) else f"={u('ocupa')}",
              'rdep': f"={u('renta')}*(1+{u('arenta')})^{an}", 'cob': f"={u('deptos')}*{q('rdep')}*{q('ocu')}", 'sue': f"={u('nomina')}*(1+{u('asueldos')})^{an}",
              **{f'x{k}': f"={q('cob')}*{u(f'g{k}')}" if g.get('pct') else f"={u(f'g{k}')}*(1+{u('agastos')})^{an}" for k, g in enumerate(G)},
              'uti': f"={q('cob')}-{q('sue')}-SUM({q('x0')}:{q(f'x{len(G)-1}')})", 'par': f"=IF({q('acu', a) if m > 1 else '0'}>={aporte},{u('despues')},{u('parte')})", 'ope': f"=MAX(0,{q('uti')})*(1-{q('par')})", 'rec': f"={q('uti')}-{q('ope')}+{q('ivar')}", 'acu': f"={(q('acu', a) + '+') if m > 1 else ''}{q('rec')}",
              'inte': f"={q('deu', a)}*{i}" if m > 1 else 0,
              'pag': f"=IF({q('deu', a)}>0,MIN(SUM({K['cre']}${fila(1)}:{q('cre', a)})/{fac},{q('deu', a)}+{q('inte')}),0)" if m > 1 else 0,
              'cre': f"=IF(AND({q('mes')}={u('smes')},{prev}-{toma}>1),MIN({prev}-{toma},MAX(0,{cab})*{fac}),0)", 'deu': f"={(q('deu', a) + '+') if m > 1 else ''}{q('inte')}-{q('pag')}+{q('cre')}",
              'rpre': f"={toma}+{q('cre')}", 'rpat': f"={hay}-({q('rpre')}-{q('cre')})", 'sal': f"={prev}-{q('rpre')}",
              'garf': f"={u('garantia')}*{u('renta')}*{u('deptos')}*{q('ocu')}", 'gar': f"={q('garf')}-{q('garf', a) if m > 1 else '0'}", 'ahorra': f"={q(f'x{fon}')}", 'renu': f"=IF({q('mes')}={u('ren')}*12,{q('fonf', a) if m > 1 else '0'}+{q('ahorra')},0)", 'fonf': f"={(q('fonf', a) + '+') if m > 1 else ''}{q('ahorra')}-{q('renu')}",
              'ded': f"=IF({q('mes')}<={u('ved')}*12,{u('ced')}/{u('ved')}/12,0)",
              'dmu': f"=IF({q('mes')}<={u('vmu')}*12,{u('cmu')}/{u('vmu')}/12,0)" + (f"+IF({q('mes')}-{u('ren')}*12<={u('vmu')}*12,SUM({K['renu']}${fila(1)}:{q('renu', a)})/{u('vmu')}/12,0)" if m > 1 else ''),
              'fis': f"=IF({q('mes')}<=ROUNDUP(12/{u('fed')}-0.000001,0),{u('ced')}*{u('fed')}/12,0)+IF({q('mes')}<=ROUNDUP(12/{u('fmu')}-0.000001,0),{u('cmu')}*{u('fmu')}/12,0)" + (f"+IF({q('mes')}-{u('ren')}*12<=ROUNDUP(12/{u('fmu')}-0.000001,0),SUM({K['renu']}${fila(1)}:{q('renu', a)})*{u('fmu')}/12,0)" if m > 1 else ''),
              'vale': f"={u('m2')}*{u('precio')}*(1+{u('sube')})^(({u('obra')}+{q('mes')})/12)"}
    gas = '-'.join(q(f'x{k}') for k in range(len(G)) if k != fon)
    v['cam'] = f"={q('ppre')}+{q('ppat')}+{q('ivar')}-{q('obra')}" if m <= 0 else f"={q('cob')}-{q('sue')}-{gas}-{q('ope')}+{q('gar')}+{q('ivar')}-{q('renu')}+{q('cre')}-{q('pag')}-{q('rpre')}-{q('rpat')}"
    v['caja'] = f"={q('cam')}" if m == 1 - N else f"={q('caja', a)}+{q('cam')}"
    for k, x in v.items(): pon(M, q(k), x, negro, OCT.get(k, PESOS) if k != 'per' else None)
M.freeze_panes = f'C{T0}'; Z = fila(MESES)

# ── Los dos estados: una columna por periodo ──
obras = list(dict.fromkeys(f'Obra {k//12*12+1} a {min(k//12*12+12, N)}' for k in range(N))); anios = [f'Año {k}' for k in range(1, 21)]
def suma(k, col, sg=''): return f"{sg}SUMIFS(Meses!${K[k]}${T0}:${K[k]}${Z},Meses!${K['per']}${T0}:${K['per']}${Z},{col}$4)"
def hoja(ws, t, nota, per, filas):
    pon(ws, 'A1', t, titulo); pon(ws, 'A2', nota, gris); pon(ws, 'A4', 'Pesos', fuerte, fill=GRUPO); n = len(per); Q = {}
    for i, x in enumerate(per): pon(ws, f'{L(i+2)}4', x, fuerte, fill=GRUPO, al=Alignment(horizontal='right')); ws.column_dimensions[L(i+2)].width = 14.5
    tot = L(n + 2); pon(ws, f'{tot}4', 'Total', fuerte, fill=GRUPO, al=Alignment(horizontal='right')); ws.column_dimensions[tot].width = 16; ws.column_dimensions['A'].width = 60
    for r, (k, nom, tipo, fn, sumable) in enumerate(filas, 5):
        Q[k] = r; g = tipo == 'grupo'; ft = fuerte if tipo in ('grupo', 'suma', 'total') else (gris if tipo == 'dato' else negro); pon(ws, f'A{r}', nom, ft)
        for i in range(n):
            if fn: x = pon(ws, f'{L(i+2)}{r}', '=' + fn(L(i+2), Q, i), Font(name=F, size=10, bold=True) if ft is fuerte else (verde if 'Meses!' in fn(L(i+2), Q, i) or 'ISR' in fn(L(i+2), Q, i) else negro), PESOS)
            if fn and tipo in ('suma', 'total'): x.border = raya
        if fn and sumable: x = pon(ws, f'{tot}{r}', f'=SUM(B{r}:{L(n+1)}{r})', fuerte if ft is fuerte else negro, PESOS)
        if tipo in ('suma', 'total'): ws[f'A{r}'].border = raya
    ws.freeze_panes = 'B5'; ws.page_setup.orientation = 'landscape'; ws.page_setup.paperSize = 1; ws.page_setup.fitToWidth = 2; ws.page_setup.fitToHeight = 1; ws.sheet_properties.pageSetUpPr.fitToPage = True; ws.print_title_cols = 'A:A'
    return Q
sin = [k for k in range(len(G)) if k != fon]; m_ = lambda k, sg='-': (lambda col, Q, i: suma(k, col, sg)); ref = lambda *ks: (lambda col, Q, i: '+'.join(f'{col}{Q[k]}' for k in ks))
from openpyxl.worksheet.properties import PageSetupProperties
for ws in (R, E): ws.sheet_properties.pageSetUpPr = PageSetupProperties(fitToPage=True)
VAL = lambda col, i, antes=False: f"{A['m2']}*{A['precio']}*(1+{A['sube']})^(({A['obra']}+{(i if antes else i+1)*12})/12)"
QR = hoja(R, 'Estado de resultados proyectado', 'Lo que gana el edificio cada año. La depreciación se resta, pero no es dinero que sale.', anios, [
    ('g1', 'Ingresos', 'grupo', None, 0), ('ren', 'Renta cobrada, sin IVA', 'suma', m_('cob', ''), 1), ('g2', 'Costos y gastos de operar', 'grupo', None, 0), ('sue', 'Sueldos y prestaciones', '', m_('sue'), 1), *[(f'x{k}', G[k]['nombre'], '', m_(f'x{k}'), 1) for k in sin],
    ('uop', 'Utilidad de la operación', 'suma', lambda col, Q, i: f"{col}{Q['ren']}+SUM({col}{Q['sue']}:{col}{Q[f'x{sin[-1]}']})", 1), ('ope', 'Operador', '', m_('ope'), 1), ('ebi', 'Utilidad antes de intereses, ISR y depreciación (UAFIDA)', 'suma', ref('uop', 'ope'), 1),
    ('ded', 'Depreciación del edificio', '', m_('ded'), 1), ('dmu', 'Depreciación de muebles y equipos', '', m_('dmu'), 1), ('int', 'Intereses del crédito', '', m_('inte'), 1), ('uai', 'Utilidad antes de ISR', 'total', ref('ebi', 'ded', 'dmu', 'int'), 1),
    ('isr', 'ISR estimado', '', lambda col, Q, i: f"-'ISR estimado'!{col}$9", 1), ('net', 'Utilidad neta estimada', 'total', ref('uai', 'isr'), 1), ('g3', 'El edificio: se gana al vender, no es utilidad del año', 'grupo', None, 0),
    ('sub', 'Lo que subió de valor', 'dato', lambda col, Q, i: VAL(col, i) + '-' + VAL(col, i, True), 1), ('val', 'Lo que vale al cierre', 'dato', lambda col, Q, i: VAL(col, i), 0)])
gt = lambda col, Q, i: ''.join(suma(f'x{k}', col, '-') for k in sin); per = obras + anios
final = lambda k: (lambda col, Q, i: f"SUMIFS(Meses!${K[k]}${T0}:${K[k]}${Z},Meses!$A${T0}:$A${Z},{(min((i+1)*12, N)-N) if i < len(obras) else (i-len(obras)+1)*12})")
QE = hoja(E, 'Flujo de efectivo proyectado', 'El dinero que entra y sale, desde el primer mes de obra. Lo que queda en caja son garantías por devolver y el fondo para renovar.', per, [
    ('g1', 'Operación', 'grupo', None, 0), ('ren', 'Renta cobrada', '', m_('cob', ''), 1), ('sue', 'Sueldos y prestaciones', '', m_('sue'), 1), ('gas', 'Servicios y gastos', '', gt, 1), ('ope', 'Operador', '', m_('ope'), 1), ('gar', 'Garantías de quien entra, menos las devueltas', '', m_('gar', ''), 1), ('fo', 'Flujo de la operación', 'suma', lambda col, Q, i: f"SUM({col}{Q['ren']}:{col}{Q['gar']})", 1),
    ('g2', 'Inversión', 'grupo', None, 0), ('obr', 'Terreno, obra, muebles y equipos, con IVA', '', m_('obra'), 1), ('iva', 'IVA de la obra que se devuelve', '', m_('ivar', ''), 1), ('rnv', 'Renovación de muebles y equipos', '', m_('renu'), 1), ('fi', 'Flujo de la inversión', 'suma', lambda col, Q, i: f"SUM({col}{Q['obr']}:{col}{Q['rnv']})", 1),
    ('g3', 'Financiamiento', 'grupo', None, 0), ('ppr', 'Ponen los accionistas, serie preferente', '', m_('ppre', ''), 1), ('ppa', 'Ponen los accionistas, serie patrimonial', '', m_('ppat', ''), 1), ('cre', 'Crédito del banco', '', m_('cre', ''), 1), ('cap', 'Pago del crédito', '', lambda col, Q, i: suma('pag', col, '-') + suma('inte', col, '+'), 1), ('int', 'Intereses del crédito', '', m_('inte'), 1), ('rpr', 'Se reparte a la serie preferente', '', m_('rpre'), 1), ('rpa', 'Se reparte a la serie patrimonial', '', m_('rpat'), 1), ('ff', 'Flujo del financiamiento', 'suma', lambda col, Q, i: f"SUM({col}{Q['ppr']}:{col}{Q['rpa']})", 1),
    ('g4', 'Efectivo', 'grupo', None, 0), ('cam', 'Cambio en el efectivo', 'suma', ref('fo', 'fi', 'ff'), 1), ('ini', 'Al inicio', '', lambda col, Q, i: '0' if i == 0 else f"{L(i+1)}{Q['ini']+1}", 0), ('fin', 'Al cierre', 'total', ref('ini', 'cam'), 0), ('tga', 'De eso, garantías por devolver', 'dato', final('garf'), 0), ('tfo', 'De eso, fondo para renovar', 'dato', final('fonf'), 0)])

# ── ISR: las pérdidas de un año se restan en los siguientes, de la más vieja a la más nueva ──
pon(I, 'A1', 'ISR estimado', titulo); pon(I, 'A2', 'Estimación para comparar. Cada accionista paga el suyo según su régimen; lo confirma un fiscalista.', gris); pon(I, 'A4', 'Pesos', fuerte, fill=GRUPO); I.column_dimensions['A'].width = 46
for i, x in enumerate(anios): pon(I, f'{L(i+2)}4', x, fuerte, fill=GRUPO, al=Alignment(horizontal='right')); I.column_dimensions[L(i+2)].width = 14
for r, t in [(5, 'Utilidad antes de intereses, ISR y depreciación, menos intereses'), (6, 'Deducción fiscal de edificio y muebles'), (7, 'Resultado fiscal del año'), (8, 'Pérdidas de años anteriores que se restan'), (9, 'ISR estimado'), (11, 'Cuánto se resta de cada pérdida')]: pon(I, f'A{r}', t, fuerte if r in (7, 9, 11) else negro)
for i in range(20):
    col = L(i + 2); hr = "'Estado de resultados'!"
    for r, x in [(5, f"={hr}{col}{QR['ebi']}+{hr}{col}{QR['int']}"), (6, '=' + suma('fis', col, '-')), (7, f'={col}5+{col}6'), (8, f'=-SUM({col}12:{col}31)'), (9, f"=MAX(0,{col}7+{col}8)*{A['isr']}")]: pon(I, f'{col}{r}', x, fuerte if r in (7, 9) else (verde if '!' in x and r < 7 else negro), PESOS)
    pon(I, f'A{12+i}', f'Pérdida del año {i+1}')
    for j in range(20): cj = L(j + 2); pon(I, f'{cj}{12+i}', 0 if j <= i else f"=IF({j-i}<={A['arr']},MAX(0,MIN(MAX(0,-${col}$7)-SUM($B{12+i}:{L(j+1)}{12+i}),MAX(0,{cj}$7)-" + (f'SUM({cj}$11:{cj}{11+i})' if i else '0') + ')),0)', negro, PESOS)
I.freeze_panes = 'B5'

# ── Revisión ──
pon(V, 'A1', 'Revisión: todo debe dar cero', titulo); V.column_dimensions['A'].width = 78; V.column_dimensions['B'].width = 18; ult = L(len(per) + 1); he = "'Flujo de efectivo'!"; hr = "'Estado de resultados'!"; tr, te = L(22), L(len(per) + 2)
for r, (t, x) in enumerate([('Efectivo al cierre menos garantías y fondo', f"={he}{ult}{QE['fin']}-{he}{ult}{QE['tga']}-{he}{ult}{QE['tfo']}"), ('Efectivo de los estados contra el de la hoja Meses', f"={he}{ult}{QE['fin']}-Meses!{K['caja']}{Z}"),
    ('Lo que ponen los accionistas menos lo que cuesta, ya con el IVA que regresa en la obra', f"=SUM(Meses!{K['ppre']}{T0}:{K['ppat']}{T0+N-1})-{A['gasta']}+SUM(Meses!{K['ivar']}{T0}:{K['ivar']}{T0+N-1})"),
    ('Balance al final: activos menos deudas, aportaciones y utilidades', f"={he}{ult}{QE['fin']}+{A['terreno']}+{A['ced']}+{A['cmu']}-{he}{te}{QE['rnv']}+{hr}{tr}{QR['ded']}+{hr}{tr}{QR['dmu']}-{he}{ult}{QE['tga']}-Meses!{K['deu']}{Z}-({he}{te}{QE['ppr']}+{he}{te}{QE['ppa']}+{he}{te}{QE['rpr']}+{he}{te}{QE['rpa']})-{hr}{tr}{QR['uai']}"),
    ('IVA por recuperar al final', f"={A['ivaobra']}-SUM(Meses!{K['ivar']}{T0}:{K['ivar']}{Z})")], 3): pon(V, f'A{r}', t); pon(V, f'B{r}', x, negro, '#,##0.00;(#,##0.00);0.00')
wb.save(sys.argv[2])
