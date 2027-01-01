# Departamento Ideal · SL01 — el molde en 3D

El edificio completo, en puro código. Sin archivos de modelado, sin imágenes, sin paso de compilación:
todo lo que se ve sale de unas cuantas tablas de medidas.

**En vivo:** https://departamento.capitaltorreon.com

| Página | Quién entra | Qué hay |
|---|---|---|
| `/` | Todos | La página de venta y el pre registro |
| `/3d` | Todos | El edificio en 3D: se arma, se gira, se separan sus pisos y se entra a los lugares que se le enseñan a quien quiere vivir aquí |
| `/invitacion` | Quien recibe la liga de un brochure | Los números que le tocan, y contesta si le interesa |
| `/ingreso` | Quien entra con Google | Su solicitud, el pago de su cuota de ingreso, la elección de su departamento, brochure, fotos y amenidades. Lo demás se ve cerrado |
| `/inversionista` | Inversionista invitado y administrador | La propuesta, los 240 meses y las cuentas. El administrador también mueve los números y da acceso |
| `/fideicomiso` | Administrador | Quién participa, banco y notaría, y los dos contratos (fideicomiso y renta) listos para Word o PDF |
| `/constancia#…` | Quien recibe su liga | Sube su constancia de situación fiscal. La liga sirve una vez y vence en 30 días |
| `/firma#…` | Quien recibe su liga | Lee su contrato de renta y lo firma con el dedo, sin entrar con su cuenta |
| `/app` | Residente y administrador | Elevador, códigos y visitas, ayuda, rooftop, gimnasio, oficina, cine, consumos, contrato y mudanza de su departamento. El administrador ve uno de muestra |
| `/ayuda` | Residente | La liga del código QR. Abre su app en «Ayuda». También sirve en mayúsculas, como va en el código |
| `/equipo` | Personal y administrador | Tickets en cuadros, mudanzas y uniformes. Solo el administrador ve «Quién entra» |
| `/monitores` | Gerente, administrador y cada pantalla con su liga | Tres tableros de pared: Tickets, Edificio y Negocio |
| `/galeria` | Cualquiera (publicada el 1-ene-2027) | 60 fotos en grande, con filtros |
| `/cabina` | Administrador | El teclado de adentro del elevador, para probarlo |
| `/admin` | Administrador | Solicitudes, residentes, elevadores, planos, productos, ubicación, constructores, brochures, los 24 anuncios y 6 clips, con texto, liga y descarga, y la maqueta de Instagram con sus 27 clips |
| `/molde` | Administrador | El modelo 3D con planos, rayos X, cortes, capas y cuartos de máquinas |

- El candado está en el servidor (`servidor/index.js`), no en la página: sin permiso, el archivo no se entrega.
- Quién es administrador se guarda en KV (`rol:<correo>` = `dueno`), nunca en este repositorio.
- El personal se guarda igual (`rol:<correo>` = `personal`) y se da de alta en `/equipo#accesos`. No ve solicitudes, contratos, visitas ni números.
- El gerente (`rol:<correo>` = `gerente`) ve lo del personal y además `/monitores`. Se da de alta en el mismo lugar. No captura resultados ni metas: con esos números se le mide.
- Las solicitudes viven en D1 (`migraciones/`) y se borran solas a los 24 meses.
- La primera ubicación es Valle Oriente, San Pedro Garza García. En lo público se dice solo la zona: el lote, sus fotos aéreas y los constructores están en KV
  (`proyecto`, `imagen:<nombre>`) y se ven en `/admin#ubicacion` y `/admin#constructores`. La corrida y el contrato de la ubicación anterior quedaron en `inversion-torreon` y `fideicomiso-torreon`.
- Las fotos `real-…` se hicieron en Blender con la misma geometría del molde (luz física y materiales); las demás salen de `herramientas/estudio.mjs`.
- Los textos de venta están en `publico/contenido.js`; los de los anuncios, en `publico/anuncios/textos.js`.
- Rehacer renders: `node herramientas/estudio.mjs`. Rehacer el video del inicio: `node herramientas/giro.mjs`. Rehacer anuncios y brochure: `npm run anuncios`.

## Qué se puede hacer en la página

- Girar, acercar y mover el edificio.
- Entrar a cualquier nivel (se quitan los de arriba) o verlo solo.
- Cortarlo en horizontal, a lo largo o a lo ancho, con regla en metros.
- Separar los pisos como maqueta desarmable.
- Prender y apagar vidrio y celosías, muebles, tuberías ocultas, cableado oculto, vegetación, entorno y barrio, etiquetas y cotas.
- Mover la hora de las 5:30 a la medianoche, o saltar a **Día**, **Atardecer** o **Noche**: el cielo cambia,
  salen las estrellas y el edificio se enciende lámpara por lámpara.
- Ver el entrepiso acústico cortado, capa por capa (vista **Acústica**).
- Ver el **guardado** (botón **Muebles de piso a techo**): cada mueble de frente y abierto, con sus bisagras, cajones y
  lo que cabe adentro. **Abrir muebles** los abre o los cierra; **Luz interior al abrir** deja apagada la tira de LED.
- Ver el edificio en **rayos X**: todo se desvanece y quedan solo las tuberías (**Agua**) o solo los cables (**Electricidad**).
  Cada sistema se apaga o se enciende tocando su nombre.
- Elegir un nivel en rayos X para verlo en planta y **descargar su plano** (del piso completo o de un departamento), en PNG.
  En el celular se abre la hoja de compartir.
- Saltar a cada **cuarto de máquinas**: eléctrico y baterías, bombas y cisterna, azotea técnica, site de red y el ducto de cada piso.
- Abrir **Tableros, pastillas y calibres** (`cuadros.html`): cada tablero con su pastilla, cable y tubo, listo para imprimir.
- Tocar un cuarto para ver su nombre, medidas y metros cuadrados.

## Cómo está armado el molde

Un solo departamento está definido **una vez** y el código lo refleja para formar los cuatro (A, B, C, D)
y lo repite en los 11 pisos. Cambiar una medida ahí cambia los 44 departamentos.

| Para cambiar… | Se edita | 
|---|---|
| Alturas, número de pisos, sótanos, ancho y largo de la planta, ventanas, elevadores, escalera | `publico/src/datos/edificio.js` |
| El departamento: cuartos, muros, puertas, muebles y las variantes de la habitación multiusos | `publico/src/datos/departamento.js` |
| Lobby, amenidades, parque elevado, rooftop y estacionamiento | `publico/src/datos/niveles.js` |
| Cisterna, dotación de agua, bajantes, ducto del núcleo, cuarto de bombas y planta de agua caliente | `publico/src/datos/instalaciones.js` |
| El recorrido de cada tubo | `publico/src/motor/tuberias.js` |
| Cargas, circuitos, pastillas, calibres, tableros, baterías, antenas y red | `publico/src/datos/electricidad.js` |
| Reglas del guardado, herraje, acabados y la cuenta de metros cúbicos | `publico/src/datos/guardado.js` |
| Alturas y temperatura de la alberca, y su cálculo | `publico/src/datos/alberca.js` |
| Los 23 mejores ángulos, cada uno con su link: `/molde#sala`, `/molde#alberca`, `/molde#corona`… | `publico/src/datos/miradas.js` |
| El recorrido de cada cable | `publico/src/motor/cables.js` |
| La página de tableros (se genera sola desde los datos) | `publico/cuadros.html` |
| Pisos: de qué es cada uno, tamaño de la pieza y la cuenta de piezas enteras y cortadas | `publico/src/datos/acabados.js` |
| Colores y acabados | `publico/src/motor/materiales.js` |
| La veta de cada madera, el acomodo de las duelas y el aparejo del ladrillo | `publico/src/motor/materia.js` |
| El dibujo de los demás acabados (cantera, terrazo, telas…) | `publico/src/motor/texturas.js` |
| La versión fina de cada mueble, planta y aparato: la que se ve de cerca | `publico/src/motor/finas.js` y `fino.js` |
| El agua: olas, reflejo, rayos de sol y la red de luz en el fondo | `publico/src/motor/agua.js` |
| Los espejos | `publico/src/visor/espejos.js` |
| El recorrido con gafas | `publico/src/visor/gafas.js` |
| El predio y el barrio: plaza, espejos de agua, barda, calles, parque de enfrente, casas, farolas | `publico/src/datos/entorno.js` |
| Qué lámpara va en cada cuarto (focos, tiras de LED, bañadores, luz de cortesía) | `publico/src/datos/iluminacion.js` |
| El cielo: colores del día, nubes, sol, luna, estrellas y sierra | `publico/src/motor/cielo.js` |
| Las tres escenas de las teles (tigre, elefante, oso polar), dibujadas con código | `publico/src/motor/texturas.js` |
| La galería de cuadros (las portadas de los escritos) | `publico/arte/portadas.jpg`, con `herramientas/arte.py` |
| La forma de un mueble (cama, sofá, cocina, auto, árbol…) | `publico/src/motor/piezas.js` |
| Fachada, entrepisos, barandales, celosías, escaleras, cubos de elevador | `publico/src/motor/construir.js` |
| Cámara, cortes, panel y etiquetas | `publico/src/visor/app.js` |

Las medidas van en metros, en el mismo marco de la lámina A103 (planta tipo):
`x` de 0 a 16.85 (ancho) y `y` de 0 a 24.60, con `y = 0` en la cara del **amanecer**
y `y = 24.60` en la del **atardecer**. Un rectángulo siempre es `[x1, y1, x2, y2]`.

`publico/src/datos/muros-planos.js` no se escribe a mano: son los muros interiores de lobby, amenidades,
parque, rooftop y estacionamiento sacados directamente de las líneas de los planos.

## Niveles

| Nivel | Cota | Qué es |
|---|---|---|
| Cubierta | +52.96 | Techumbre del rooftop |
| RT | +50.46 | Rooftop: 3 terrazas con alberca templada y 1 terraza para el atardecer |
| P | +45.93 | Parque elevado, doble altura |
| 1 – 11 | +7.10 a +42.40 | 4 departamentos por piso, 3.53 m de piso a piso |
| A | +3.55 | Amenidades: gym, work space, salas de juntas, cine |
| L | 0.00 | Lobby: recepción, tienda, café, repartidores |
| −1 a −6 | −3.53 a −19.53 | Estacionamiento: 8 cajones por nivel, 48 en total |
| C | −23.23 | Cisterna y cuarto de bombas (media planta, al fondo) |

### El gimnasio: la vuelta de 18 estaciones

Combina lo mejor del proyecto «El gimnasio perfecto» con lo que cabe en el nivel de amenidades. Cubre 29 de los 30
ejercicios de esa rutina; falta sólo el que se hace afuera. Se dibuja en `motor/gimnasio.js` y se acomoda en `datos/niveles.js`.

| Sala | Estaciones, en orden |
|---|---|
| Fuerza, al centro | 1 pista de trineo · 2 mancuernas · 3 bancos · 4 poleas cruzadas · 5 espalderas · 6 dominadas, aros y cajón · 7 pesas rusas y balones |
| Piernas y espalda | 8 polea alta · 9 prensa · 10 extensión de pierna · 11 banca a 45° · 12 curl nórdico · 13 pantorrilla · 14 tibial · 15 cuña de sentadilla |
| Cardio | 16 tres caminadoras · 17 bicis de aire, que no gastan luz |
| Movilidad | 18 ligas, rodillos y colchonetas, en las dos zonas de yoga |

- Todo aparato va con la espalda al muro y deja libre el paso. La pista de trineo lleva la vista al arco de la ventana.
- Al salir del elevador, un tablero enseña el orden de la vuelta. Cada estación lleva su número en el muro.
- Quedaron tres caminadoras en vez de cinco: menos motores que mantener y menos contactos.

## Inversionista

`/inversionista` hace la cuenta mes por mes desde que abre el edificio: renta cobrada menos gastos es la utilidad, y se reparte
entre inversionista y operador. Sigue calculando hasta encontrar el mes en que se paga la inversión, aunque pase de 240.

- **Aquí solo están las fórmulas** (`publico/inversion/corrida.js`). Los montos viven en KV (`ACCESO`, llave `inversion`), porque el repo es público.
- **Ajustar números** (solo administrador): cambia renta, inversión, reparto, sueldos y gastos con el resultado a la vista, y dice qué renta o qué inversión haría falta para pagarse en 10, 15 y 20 años. Nada se publica hasta guardar.
- **IVA de la obra:** con `iva.regresa` se pide en devolución durante la obra y baja lo que hay que juntar; en 0 se acredita contra la renta.
- **Un solo tipo de accionista, una sola regla.** Cada quien tiene lo que puso entre lo que pusieron todos. `parte` de la utilidad es de los accionistas hasta que recuperan; después, `despues` (hoy 90 % y luego 70 %, decidido por Ricardo). El cambio llega con la recuperación, no en una fecha. El edificio siempre es suyo. El dinero lo ponen de uno a cuatro socios (`SOCIOS`); el terreno se aporta o se vende.
- **El texto de la propuesta** está en `publico/propuesta.js` y sus cuentas en `publico/inversion/accionista.js`. Los usan `/inversionista` y el brochure: siempre dicen lo mismo.
- **El rendimiento** (`tasa`) cuenta la renta de 20 años y el edificio vendido al final (`valorEdificio`: m² × precio de la zona × lo que sube al año), ya pagada la salida del operador.
- **Vender una parte** (`venta`): un solo precio, `salida.veces` lo repartido en 12 meses más el edificio a su valor de ese día, por el porcentaje. Es lo que se pide, no lo que alguien está obligado a pagar. La página siempre enseña al lado qué pasa si solo pagan el edificio.
- **Otras formas de repartir** se comparan en «Ajustar números».
- **Accesos** (solo administrador): agrega o quita correos. Se guardan en KV como `rol:<correo>` = `inversionista`; un cambio puede tardar un minuto.
- El mes de garantía no es ingreso: se devuelve. El operador solo cobra si hay utilidad. La recuperación del IVA de la obra supone que la renta amueblada causa IVA; lo confirma un fiscalista.

- **Accionistas:** así les decimos a quienes ponen el dinero o el terreno; en el contrato son los Aportantes. `porPeso` da lo que recibe cada quien por cada peso que pone, y con eso se calcula cualquier monto.
- **Estado de resultados y flujo de efectivo proyectados** (`publico/inversion/estados.js`): salen de la misma corrida y cuadran mes por mes. La vida contable, el ISR y la renovación de muebles se cambian en «Ajustar números», y las fija el contador. `herramientas/estados.py` arma el mismo libro en Excel con fórmulas vivas; se guarda en `out/`, fuera del repo.
- **Gráficas y tablas compartidas** con los brochures: `publico/graficas.js` y `publico/graficas.css`.

## Brochures

Hay dos, uno por cada persona que decide: **accionista** y **dueño del terreno**. No hay comercializador: la selección es interna.
El brochure para quien quiere vivir ahí es otro y está en `publico/brochure/`. El **comercial**, para quien enseña el proyecto, se arma en `publico/admin-brochure/` (no va en el repositorio) con `node herramientas/anuncios.mjs comercial`. Los dos salen de `herramientas/anuncios.mjs`.

- **Mandar uno:** `/admin#brochures`. Cada persona recibe su propia liga (`/invitacion#…`), que sirve 90 días. La clave va después del `#` y en la base solo queda su huella.
- **Los números** se calculan en `servidor/invitaciones.js` con la corrida guardada en KV y solo se manda lo que esa persona debe ver. Nadie recibe sueldos ni partidas.
- **Los textos** del accionista están en `publico/propuesta.js` y los del terreno en `publico/invitacion/pagina.js`. Lo que dicen del fideicomiso sale del contrato: si cambia una cláusula, se revisan.
- **El terreno** lleva su propio valor y cuántos dueños son. Si vale distinto del que está en el presupuesto, cambia lo que hay que juntar.
- **Contestar:** le interesa, tiene una pregunta o no es la persona correcta. También puede pedir que lo inviten a la inauguración. La respuesta llega al tablero.
- **Papel:** «Guardar en PDF» lo imprime en carta, con fondo blanco.
- **Caben 60 invitados** entre accionistas y dueños de terreno: es una oferta privada, no al público.

## Varios edificios

El sistema maneja los edificios que haga falta. Todos son el mismo molde: 11 pisos, cuatro departamentos por piso y dos elevadores. Agregar uno no pide programar.

- **Se agregan y se editan en `/admin#edificios`** (`servidor/edificios.js`, `publico/admin-edificios.js`). Al agregarlo se crean sus 44 departamentos y sus dos elevadores, y nace cerrado: nadie lo ve hasta marcar «Se ofrece a quien solicita».
- **La clave de un departamento es `<edificio>-<departamento>`**, por ejemplo `SL01-6A`. El número es el piso y la letra es su lugar: A y B ven al amanecer, C y D al atardecer. Esa clave se guarda en residentes, contratos, códigos, visitas, apartados, rooftop y viajes. `DEMO` es el departamento de muestra.
- **Nada se cruza entre edificios**: códigos, elevadores, apartados y rooftop son de cada uno. El teclado de la cabina dice de cuál es: `/cabina?edificio=SL01&carro=1`.
- **La fila es por zona.** Quien paga escoge entre los departamentos libres de todos los edificios de su zona.
- **La renta** sale de la corrida, o de la que se escriba en el edificio. La cuota de ingreso sale del contrato publicado, que es uno para todos.
- **El nombre y la dirección de cada edificio viven en D1**, no en este repositorio. La dirección solo la ve el administrador y quien ya escogió departamento.
- **La corrida del inversionista y el fideicomiso son de un solo edificio.** Un segundo edificio necesita los suyos.
- **La lista de salida** (`/admin#salida`, `servidor/salida.js`) dice qué falta para recibir solicitudes, para firmar y cobrar, y para entregar llaves. Lo que la app puede comprobar lo comprueba en el momento; lo demás se marca a mano y queda quién lo marcó.

## Selección y lista de espera

Todo pasa en la aplicación: pre registro, precalificación, preaprobación, expediente (fotos, currículum y redes de cada adulto), autorización, firma del contrato de renta en su liga personal, pago de la cuota de ingreso, elección de departamento y entrega.

- **Los pasos** están en `publico/etapas.js` y los cambios de estado en `servidor/seleccion.js`. Solo `pasa()` cambia un estado, y solo si nadie lo cambió antes; todo queda en `historial`.
- **La cuota de ingreso** son los meses de renta que dice el contrato (`CUOTA` en `publico/fideicomiso/renta.js`) más IVA. El monto lo calcula el servidor con la renta de la versión publicada (`cuota()` en `servidor/firma.js`). Solo se cobra con el contrato firmado y si hay un departamento libre en su zona: quien paga siempre escoge.
- **Los departamentos** se abren en `/admin#lista`: se elige el edificio y se escribe uno, varios separados con comas, o «todos». Al pagar, la app aparta uno para esa persona, en el orden en que pagaron, y le deja escoger ese o cualquier otro que esté libre. Un departamento nunca queda con dos personas (índice `ofertas_viva`). Tiene 72 horas desde que se marca «Ya le avisé»; si no escoge, conserva su lugar.
- **Cada departamento se ve como es** (`publico/ingreso-deptos/`): su plano amueblado, su altura, hacia dónde ve y su segunda recámara. Los cuatro planos salen del modelo con `npm run deptos`. En 3D cada uno tiene su liga: `/3d#6A` lo señala en la torre, y `/3d#6A-sala` (o `plano`, `cocina`, `recamara`, `noche`) entra a ese piso y de ese lado.
- **Cerrar una solicitud** pide un motivo de una lista cerrada (`MOTIVOS`): solo razones que se pueden comprobar.
- **Los archivos** van a R2 (`EXPEDIENTES`), solo los ven su dueño y el administrador, y a las fotos se les quita la ubicación. Se borran 30 días después de cerrar o 12 meses después de autorizar.
- **El pago es una demostración** (`servidor/pago.js`, `PROVEEDOR = 'demo'`). Para cobrar de verdad se escribe el adaptador del proveedor con `abre` y `lee` y se cambia `PROVEEDOR`. Quien pagó en demostración conserva su lugar, pero se le pide el pago real antes de dejarle escoger.
- **Los avisos** son mensajes de WhatsApp ya escritos: el administrador los manda con un toque.
- **El documento interno** está en `/admin#comercial` y se guarda en PDF.

## Suscripción por mes

Cada departamento tiene un contrato en D1 (`contratos`): desde qué día, cuánto y, si lo eligió, hasta cuándo. En «Mi contrato» el residente toca el primer
mes que ya no quiere; desde ahí queda en rojo y no hay siguiente cobro. La cuenta de los meses es la misma en la app y en el servidor (`publico/app/ciclos.js`):
quien entró el 31 cobra el último día en los meses cortos. **Todavía no se cobra desde aquí**: falta conectar el cobro.

## Fideicomiso

- **El texto** está en `publico/fideicomiso/contrato.js`. Es un proyecto de contrato: lo revisan la notaría, el banco y un fiscalista antes de firmar.
- **Abre con las reglas principales**, en palabras de todos los días y con lo más importante en negritas, y con dos diagramas del dinero. Después van las cláusulas, que las desarrollan. Cada banco trae su formato: lo suyo se agrega alrededor, pero si algo se contradice valen las reglas principales (cláusula «Cómo se lee este contrato»).
- **Los dos diagramas** se dibujan en `publico/fideicomiso/diagramas.js`: el camino de la renta (residente, cuenta del fideicomiso, pagos en su orden, Utilidad Repartible y reparto) y el reparto antes y después de la Recuperación. Los porcentajes y el ejemplo «de cada $100» salen de la corrida.
- **A quienes ponen dinero o terreno se les llama Accionistas**, igual que en los folletos. El contrato aclara que, para la ley, son fideicomitentes y fideicomisarios.
- **Los datos no están en este repositorio.** Los montos salen de KV (`inversion`), el banco y la notaría de KV (`fideicomiso`) y las personas de D1 (`partes`).
- **La constancia** se lee en el navegador de quien la sube (`publico/constancia/leer.js`, con pdf.js). El PDF nunca llega al servidor; solo los datos que van en el contrato.
- **La liga** lleva su clave después del `#`, que el navegador no manda al servidor. En la base solo se guarda su huella.
- **Las reglas son iguales para todos:** sin series ni convenios aparte. Participaciones, reparto y salida solo cambian si todos firman.
- **Precio de salida:** lo paga quien compra. El fideicomiso no usa la renta de los demás para pagar una salida.
- `partes.serie` es una columna vieja que ya no se usa.
- **Los números de cláusula** se acomodan solos: se agregan en `LISTA` y se citan por nombre con `vaya()`.
- **El Word** se arma sin librerías en `publico/fideicomiso/word.js`. Los diagramas entran como imagen: el navegador los convierte al descargar.
- **El contrato se itera en el tablero** (`publico/fideicomiso/revision.js`): se edita párrafo por párrafo, se le hacen observaciones y cada cambio queda en el historial con quién y cuándo. Nada se borra.
- **Lo corregido a mano va encima del texto que sale de los datos** (`publico/fideicomiso/iteracion.js`). Cada cambio guarda el texto de origen que corrigió: si ese texto cambia, el cambio no se aplica solo y se manda a revisar.
- **Observaciones, cambios y versiones** viven en D1 (`fid_observaciones`, `fid_cambios`, `fid_versiones`), no en este repositorio. Una versión guarda el contrato completo en texto. La columna `doc` dice de qué documento es cada renglón: `fideicomiso` o `renta`.
- **Capital Torreón** es la empresa que creó el modelo y lo opera (antes el contrato decía «Operador»). El modelo, los planos, la marca y la aplicación son suyos y no entran al fideicomiso: está en la cláusula «Propiedad del modelo, los planos y la tecnología». Su nombre legal propuesto es la constante `EMPRESA` de `contrato.js`; el definitivo se escribe en «Banco y notaría».

## Contrato de renta

- **El texto** está en `publico/fideicomiso/renta.js`, con el mismo formato que el fideicomiso: la idea, las reglas principales, dos diagramas y las cláusulas. Está escrito de «tú» y de «nosotros». Es un proyecto: lo revisa un abogado de Nuevo León antes de publicarlo en la aplicación.
- **Las reglas del dinero** son constantes al inicio del archivo: cuota de ingreso de dos meses, pago del día 1 al 5, recargo por día en tres tramos de diez días, y un mes de regalo por cada veinte pagados por adelantado. De ahí salen el texto y los diagramas.
- **Los dos diagramas** (cómo entras y el calendario del pago) están en `publico/fideicomiso/diagramas.js`, junto a los del fideicomiso.
- **Se itera en el mismo tablero**, en «Contrato de renta». Observaciones e Historial muestran un documento a la vez y recuerdan cuál.
- **Los topes de luz y agua y las personas por departamento** se escriben en «Banco y notaría» y viven en KV (`fideicomiso`).
- **Se publica a mano** en `/fideicomiso#firmas`. Publicar guarda el texto exacto y su huella (SHA-256) en D1 (`renta_publicadas`). Una versión publicada no se edita: si el texto cambia, se publica otra. No se puede publicar mientras falten datos o haya cambios por revisar. Mientras no haya nada publicado, nadie firma ni paga.
- **Se firma una sola vez, en una liga personal** (`/firma#<solicitud>.<sello>`) que el administrador manda por WhatsApp cuando autoriza. No pide entrar con cuenta: se lee, se dibuja la firma con el dedo o se escribe el nombre, se marca una casilla y listo. La página está en `publico/firma/`, el servidor en `servidor/firma.js` y las firmas en D1 (`firmas`, migraciones `0010` y `0011`), con el trazo como imagen.
- **El sello de la liga** es un HMAC con el secreto `firma:llave` de KV, que se crea solo. Cambiarlo cancela todas las ligas entregadas. La liga deja de servir si la solicitud se cierra o se borra. `/firma#muestra` enseña la página al administrador, sin poder firmar.
- **La firma es de la cuenta, no de la solicitud:** sirve para todas las estancias y se queda aunque la persona borre su solicitud. Si se publica una versión nueva, ve qué cambió y la acepta antes de seguir.
- **Sin firma en la versión de hoy** no se puede pagar, escoger un departamento ni recibirlo. Las tres trancas están en `servidor/seleccion.js`.
- **Es una firma electrónica simple:** trazo, nombre, liga personal, fecha, hora, dirección de internet, navegador y huella del texto. No lleva sello de tiempo de un tercero. Si el abogado lo pide, el proveedor se conecta en `porLiga()`.
- **La hoja del contrato** se dibuja igual en el tablero y en la aplicación: `publico/hoja.js` y `publico/hoja.css`. La Carátula la llena el servidor al firmar; el orden de sus renglones está atado a `CARATULA` en `servidor/firma.js`.

## Elevadores y app del residente

**Hoy no hay elevador conectado.** Los tiempos salen de su velocidad real y la app lo dice en pantalla. Cuando haya uno, solo cambia `pedir()` en
`servidor/elevador.js` (y `REAL`), que mandará la llamada a la interfaz del fabricante.

| | |
|---|---|
| Equipo propuesto | 2 elevadores sin cuarto de máquinas, 630 kg / 8 personas, 1.75 m/s, freno regenerativo, dos puertas opuestas de 0.90 m |
| Cabina | 1.10 × 1.40 × 2.40 m: banca plegable, espejo con luz, pasamanos, repisa, 3 ganchos para bolsas, uno para la correa y uno a 2 m para vestidos |
| Requisito de compra | Interfaz oficial para pedir viajes desde la app, lector de celular dentro de la cabina, y pantalla del teclado con cámara al frente |
| Espera en la mañana | 43 s en promedio; 9 de cada 10 en 101 s. Con uno en mantenimiento, 70 s y 141 s (`node herramientas/elevadores.mjs`) |

- **El 1 abre en los lobbies privados A y B; el 2, en los C y D.** Si uno está en mantenimiento, la app manda el otro y se entra por el lobby de enfrente y el pasillo. Falta la chapa eléctrica en esas puertas.
- **Códigos de 4 dígitos, para quien vive ahí**: `casa` (el de siempre, uno) y `persona` (hasta tres más, con nombre). La persona los escoge o los deja vacíos y se le da uno. No cambian hasta que ella quiera.
- **Códigos de 6 dígitos, para visitas**: `visita` (un día), `familiar` (hasta que se quite; también se puede escoger), `entrega` (una vez, una hora; la puerta espera 45 s y el elevador regresa solo) y `rooftop` (invitados, durante el turno). Hasta 12 a la vez.
- **Ninguno se repite ni empieza igual que otro**: el teclado prueba en cuanto hay 4 dígitos, y si ninguno de casa coincide espera los otros dos. La base no deja que uno de 6 empiece como uno de 4. Cuando un código no se puede usar, la app no dice si es de alguien o si es fácil, y solo deja proponer 10 al día: así nadie averigua el de un vecino.
- **El teclado nunca dice el piso ni el departamento.** Lleva a la persona y, al llegar, le dice «Ya llegaste. Es aquí», en pantalla y en voz alta. Tres intentos malos lo cierran 1 minuto, luego 5 y luego 30. Salir nunca pide código.
- **Bitácora con foto**: cuando un código abre, la cámara de la cabina toma una foto y la manda a `POST /api/cabina/foto?uso=<id>`. De un código que no abre no se toma nada. Las fotos viven en el almacén privado (`visitas/<depto>/<id>`), las ven solo los de ese departamento y se borran a los 90 días o cuando ellos borran la bitácora. Todo está en `servidor/codigos.js`.
- **Celular**: la placa del teclado es una etiqueta NFC con la liga `/app?elevador=1` (o `2`); la app ofrece el viaje a casa con un toque.
- **Rooftop**: es matemático. Cada departamento va cada 11 días, viva la gente que viva y caiga en el día que caiga (`leToca` y `turnoDe` en `servidor/turnos.js`; no hay tabla que mantener). Cada día le toca a un piso completo, una terraza por departamento, y en cada vuelta cambian de terraza: 3 de cada 4 con alberca. De 10:00 a 4:00. Quien no va lo suelta y otro lo toma; su siguiente turno no se mueve.
- **Que avise**: a las 18:00 del día anterior y a las 9:00 del día, al celular (Web Push cifrado, sin proveedor). La llave la crea el servidor y vive en D1. En iPhone la app tiene que estar en la pantalla de inicio. Además, una liga personal de calendario (`/calendario/<clave>.ics`) con un año de turnos y lo apartado.
- **Lo que se aparta**: gimnasio (12), work space (18), tres salas de juntas (6) y cine (8). Se escoge la hora una vez y se tocan los días: un toque aparta y otro quita, con atajos para todos los días y de lunes a viernes. Los toques se pintan al momento y se mandan juntos a `POST /api/app/apartar` (`pon` y `quita`). Hasta 15 días contando hoy, 3 horas al día. Las salas y el cine se apartan de 1 a 3 horas seguidas. Gimnasio y work space se comparten; las salas y el cine son de un solo departamento a la vez. Los lugares y los límites están en `publico/app/lugares.js`.
- **El tablero** (`/admin#amenidades`): quién tiene cada terraza hoy, la vuelta completa de 11 días, los turnos de cualquier departamento, lo apartado de los 15 días y el registro de quién apartó y quién quitó.
- **Consumos**: luz (kWh), agua (m³) e internet (GB bajados y subidos), por mes, contra el mes pasado, el mismo mes del año pasado y el promedio del edificio (solo con 5 departamentos o más). Lo que pasa de lo incluido va en rojo con su precio, al costo y con IVA. El internet no se cobra: el contrato lo incluye. La cuenta está en `publico/app/gasto.js` y la usan la app, el tablero y el servidor.
- **De dónde salen las lecturas**: el equipo del edificio manda a `POST /api/lecturas` lo que marca cada medidor, con `Authorization: Bearer <llave>`. La llave se crea en `/admin#consumos`, es una por edificio y solo se guarda su huella.
  ```json
  { "lecturas": [{ "depto": "6A", "cual": "luz", "valor": 10432.7, "cuando": "2027-09-14T12:00:00Z" }] }
  ```
  `cual` es `luz` (kWh), `agua` (m³), `baja` o `sube` (GB). `valor` es lo acumulado del medidor, no lo del día: el servidor resta. Hasta 500 por envío; una vez por hora alcanza. Se puede reenviar sin miedo: lo repetido no suma. Si un medidor de luz o agua baja (lo cambiaron), se empieza de nuevo sin cobrar nada; si hubo días sin lectura, lo gastado se reparte entre ellos. Mientras no haya equipo, el administrador pega las lecturas del mes en el tablero.
- **Privacidad**: el administrador da de alta residentes, pero no ve sus visitas, sus fotos ni sus códigos. De lo apartado ve el departamento, no la persona; los vecinos solo ven cuántos van. El registro se borra a los 90 días.
- **Lista de espera**: ve las cuatro partes con candado y una captura con datos de ejemplo (`node herramientas/capturas.mjs`; con `revisa`, toma todas las pantallas en `out/app/`).

| Qué | Dónde |
|---|---|
| Medidas, velocidad y paradas | `publico/src/datos/elevador.js` |
| Cabina y botón en 3D | `cabina` y `botonElevador` en `publico/src/motor/piezas.js` |
| App · teclado | `publico/app/` · `publico/cabina/` |
| Servidor | `servidor/residente.js`, `servidor/codigos.js`, `servidor/elevador.js`, `servidor/turnos.js`, `servidor/amenidades.js`, `servidor/avisos.js`, `servidor/consumos.js` |
| Base de datos | `migraciones/0002_residentes.sql`, `migraciones/0013_amenidades.sql`, `migraciones/0014_consumos.sql`, `migraciones/0015_codigos_y_fotos.sql` |

## Ayuda, mudanzas y uniformes

El pedido completo, ya ordenado, está en `pedidos/47-ayuda-mudanzas-uniformes.md`.

- **Pedir ayuda son dos toques**: qué pasa y mandar. El nivel empieza en normal; los otros son medio, alto y urgente. Hasta 10 abiertos por departamento.
- **Seis estados, en cuadros**: nuevo, en fila, este día, haciéndolo, terminado y listo. El personal arrastra o toca. Lo urgente va arriba.
- **Terminado** es que el personal acabó, y ahí se le avisa a la persona. **Listo** es que ella dijo que quedó bien, o que pasaron 3 días sin que dijera nada.
- **No quedó bien** cierra el ticket y abre otro, ligado al anterior y un nivel más arriba.
- **Mudanza**: un aviso con día y hora, para llegar o para irse. Una a la vez por edificio: de 10 a 1, de 1 a 4 o de 4 a 7. El de salida también cierra la renta en el corte que sigue.
- **El elevador se aparta cuando el personal toca «Empezar»**, no por reloj, y se suelta con «Terminar». Si se les olvida, se suelta solo. Los vecinos ven cuál usar, nunca quién se muda.
- **Un solo código QR** para uniformes y cuadros: `https://departamento.capitaltorreon.com/ayuda`. Lo hace `publico/src/motor/qr.js`, sin librerías; si cambia la liga, hay que volver a imprimir todo.
- **Uniformes** (`/equipo#uniformes`): recepción, mantenimiento y limpieza, con la espalda (24 × 32 cm) y el cuadro (50 × 70 cm) listos para imprenta.
- **En el molde**: 20 cuadros en los pasillos de servicio (`cuadroAyuda`; se ve en `/molde#ayuda`).

| Qué | Dónde |
|---|---|
| Niveles, estados, tramos y pendientes | `publico/ayuda-datos.js` |
| App | `publico/app/ayuda.js`, `publico/app/mudanza.js` |
| Tablero del personal | `publico/equipo.html`, `publico/equipo/` |
| Servidor | `servidor/ayuda.js`, `servidor/mudanzas.js`, `servidor/equipo.js` |
| Base de datos | `migraciones/0016_ayuda_y_mudanzas.sql` |

## Monitores del administrador

Tres pantallas en su oficina, siempre encendidas. Cada una abre con una sola frase, en verde, ámbar o rojo, y con palabra: nunca solo color.

- **Tickets**: lo que falta, de lo más urgente a lo menos, y las mudanzas de hoy y mañana.
- **Edificio**: agua de la cisterna y para cuántos días, luz de las últimas 24 horas, baterías y cuánto duran, y ocho cosas más.
- **Negocio**: rentabilidad contra su meta, ocupación con los 44 departamentos, y lista de espera. La rentabilidad es lo que queda de cada $100 de renta. Nunca salen pesos, nombres ni correos.
- **Cada pantalla entra con su liga** (`/monitores#k=<clave>`), creada en `/admin#monitores`. La clave se cambia por una galleta que no se puede leer desde la página, y en D1 solo queda su huella. Solo ve su tablero.
- **Un dato viejo nunca se queda en la pared**: si un sensor pasa 15 minutos callado, su número se quita y dice «Sin señal». Si se cae el internet, la pantalla lo dice.
- **Sin sensores, o sin contratos, salen números de ejemplo** y el tablero lo dice. `?muestra` los enseña siempre.
- **Sensores**: `POST /api/sensores` con `Authorization: Bearer <llave>` (la misma de los medidores) y `{"sensores":[{"id":"agua1","valor":86}]}`. La lista de los doce, con su unidad, está en `/admin#monitores`.

| Qué | Dónde |
|---|---|
| Tableros | `publico/monitores.html`, `publico/monitores/` |
| Lo que calcula cada uno, y sus límites | `servidor/monitores.js` |
| Metas, resultados, pantallas y sensores | `publico/admin-monitores.js` |
| Tablas | `migraciones/0017_monitores.sql` |
| La imagen de los monitores del 3D | `herramientas/monitores.mjs` → `publico/arte/monitores.webp` |

En el 3D: `/molde#monitores`.

## Galería

La portada lleva a `/galeria` con un botón, que el servidor quita si la galería está cerrada. `/galeria` tiene 60 fotos y cinco filtros: todas, por afuera, por adentro, departamento y amenidades. Cada filtro tiene su liga (`/galeria#amenidades`). Una foto puede salir en dos; `"fuera": true` en la lista marca una terraza vista desde la calle. Está publicada desde el 1-ene-2027; «Quitar de la vista», que solo ve el administrador, la cierra. La lista está en `publico/galeria/fotos.json` y las imágenes las hace `herramientas/galeria.py`. Usa la toma hecha para la galería (`out/renders/g-<id>.jpg`) y, si no hay, la original. Nunca agranda una foto.

## Iteraciones

Cada iteración dice qué tocó: 3D, página de diseño, página externa o página interna. Se anota en `publico/admin-iteraciones.js`, se ve en `/admin#iteraciones` y su número va en `iteracion` (`publico/src/datos/edificio.js`), que el molde enseña arriba.

**Un cambio en el molde no rehace fotos, video, anuncios, brochure ni Instagram.** Eso espera a que se diga «volvemos a hacer todo basado en el modelo 3D». El tablero lleva la cuenta de lo que falta por reflejar.

## La fachada: «Portales»

El edificio es de marca, pero tiene que parecer de su calle. Por eso la **forma** es la firma y la **piel** es del lugar:

- **Base:** un portal de doble altura con arcos de ladrillo, como los portales de cualquier centro. Recibe a la gente a su escala.
- **Cuerpo:** un marco de ladrillo color arena con una cornisa de cantera en cada piso. Entre pilastras, cada departamento
  tiene su logia: barandal de barrotes de bronce, plafón de madera y celosías corredizas que cada quien deja donde quiere.
  Las caras largas dan al amanecer y al atardecer; la logia y las celosías son la sombra.
- **Remate:** la arquería del parque elevado, el pretil de cantera y un pequeño sol dorado en cada cara. Es lo que se reconoce de lejos.
- **Costados:** ladrillo con ventanas enmarcadas en cantera y una celosía de ladrillo de piso a techo frente al núcleo.

Los números están en `fachada` dentro de `edificio.js`; los materiales, en `materiales.js`.

## El entrepiso acústico

Piso a piso sigue siendo 3.53 m. Lo que cambió es lo que hay entre un vecino y otro (53 cm, de arriba hacia abajo):

| Capa | Espesor | Para qué |
|---|---|---|
| Firme flotante | 8 cm | No toca los muros: corta el ruido de impacto (tacones, muebles que se arrastran) |
| Manta acústica | 2 cm | Separa el firme de la losa |
| Losa maciza | 25 cm | Masa contra voces y música |
| Cámara con lana mineral | 15 cm | Amortigua lo que alcance a pasar |
| Plafón colgado | 3 cm | Con soportes elásticos, separado de los muros |

Quedan **3.00 m** libres de piso a plafón (antes 3.33 m). Los espesores están en `piso` dentro de `edificio.js`.
Es un criterio de diseño: los valores finales los fija el ingeniero acústico y el estructural.

## Instalaciones: agua, drenaje y agua caliente

Una sola idea manda: **que casi nunca haya que arreglar nada, y que cuando haya, se arregle desde afuera del departamento.**

**Reglas**

1. Toda bajante es vertical de la azotea al sótano, sin quiebres.
2. Ningún tubo va ahogado en la losa ni colgado en el plafón del vecino: lo de cada departamento se registra desde el propio departamento.
3. Del mueble a la bajante hay menos de 2 m, con 2 % de pendiente.
4. La cocina tiene su propia bajante: la grasa no se junta con los baños.
5. Cada bajante lleva ventilación y un registro por piso.
6. Todo lo que está arriba de la calle sale por gravedad; solo los sótanos se bombean.
7. Cada departamento se cierra y se mide desde el pasillo.
8. El agua se filtra y se suaviza antes de guardarse, para que el sarro no llegue a ningún tubo.

**Lo que cambió en el departamento.** Los dos baños ahora están espalda con espalda contra un **muro técnico de 30 cm**:
ahí viven la bajante, la ventilación y los tanques de los WC, que van colgados (se trapea por debajo). Las regaderas
desaguan por un canal pegado a ese mismo muro. El medio baño, la lavandería y la cocina tienen cada uno su ducto registrable.
Son 4 bajantes por departamento, 16 en el edificio, y ninguna cruza el muro entre vecinos. En la lavandería está el
**colector**: de ahí sale un tubo entero, sin uniones escondidas, a cada mueble. La lluvia baja aparte, dentro de las
pilastras de la fachada.

**Cisterna.** Un nivel nuevo debajo del último sótano, en la mitad del fondo (la otra mitad queda en tierra firme):

| | |
|---|---|
| Consumo | 44 deptos × 5 personas × 150 L + 7,000 L de servicios = **40 m³ al día** |
| Dos celdas de agua | 101.8 m³ cada una: se lava una mientras la otra trabaja |
| Reserva contra incendio | 50 m³, separada, con su propia bomba |
| Total | **254 m³** · 5 días de consumo sin que llegue agua |
| Cuarto de bombas | Filtro, suavizador doble, equipo de presión con tres bombas (una de respaldo) y cárcamo |

Las celdas se abren por un lado, arriba del nivel del agua, no por el techo: nadie se sube a una losa para limpiarlas.

**Agua caliente caliente.** No hay boiler ni gas en ningún departamento. En la azotea, detrás de una mampara, hay 4 bombas de
calor (trabajan 3, una descansa) y 3 tanques de 2,500 L. El agua se guarda a **60 °C** (ahí no vive ninguna bacteria) y una
válvula mezcladora la manda a **50 °C**: caliente, sin quemar. Baja por el núcleo y **regresa** por un tubo de retorno, con
dos bombas de recirculación (una de respaldo). El retorno ya no se queda en el pasillo: **entra a cada departamento hasta
su colector**, así que el agua caliente da vueltas hasta la puerta de la lavandería y sale en unos 9 segundos en la regadera
más lejana. Las bombas de calor trabajan unas 7 horas al día y rehacen los tanques en 6.

**Agua fría fría.** El agua fría sube directo de la cisterna, que está enterrada: nunca pasa por la azotea ni por un tinaco
al sol. En el ducto del núcleo va separada de la caliente por una placa aislante, y en el plafón corre 4 cm abajo de ella,
las dos forradas.

**Presión.** Dos bombas de 15 HP dan los 13 litros por segundo del momento de más consumo a 10.9 kg/cm²; la tercera descansa
y se turnan. En cada piso una válvula baja la presión a la de uso.

**En cada piso.** El cuarto «Medidores y aseo» del pasillo tiene la válvula que baja la presión y los medidores
de agua fría y caliente de los cuatro departamentos. Una fuga se cierra desde el pasillo, sin entrar a casa de nadie.

**Bajo el lobby.** Las 16 bajantes se juntan en dos troncales rectas colgadas del techo del primer sótano, con 1.5 %
de pendiente, y salen a dos registros en la banqueta. Los sótanos escurren a un cárcamo y eso es lo único que se bombea.

**Los costados: climas y Julietas.** Entre las dos ventanas de cada departamento hay una repisa de 80 cm.
Al centro va el clima, detrás de una celosía, con una puerta de registro desde el vestidor: el técnico sale por ahí,
sin andamio. A cada lado hay una jardinera, y de ella cuelgan Julietas (teléfono) hasta rozar la jardinera del piso
de abajo; ahí se podan, desde la misma repisa. Son 8 cortinas verdes de 12 pisos, guiadas por cables de acero
inoxidable para que el viento no las azote. La planta queda a un lado del clima, nunca frente a su aire caliente.

Se riegan solas, con tres fuentes:

1. **El goteo de los climas** de cada departamento cae directo en la reserva de sus dos jardineras. Es agua sin sales, y hay más justo cuando hace calor.
2. **El agua de las albercas** (la que se tira al lavar sus filtros) sube a un tanque de 1,000 L en la azotea, pasando por carbón activado, que le quita el cloro.
3. **Respaldo:** si faltara, el tanque se rellena solo con agua de la red.

Del tanque baja por gravedad, detrás de la celosía de ladrillo, a la jardinera más alta de cada cortina. Lo que sobra
escurre a la de abajo por un tubito amarrado a un cable, y al final riega el jardín. Las 96 jardineras piden unos
185 L al día en verano (estimado). Todo está en `costado` (`edificio.js`) y `RIEGO` (`instalaciones.js`).

**Qué falta confirmar.** Esto es un prediseño de ingeniería, no un proyecto ejecutivo:

- Análisis del agua de la red (dureza) para dimensionar el suavizador.
- Profundidad del drenaje municipal frente al predio, para confirmar la salida por gravedad.
- Revisión estructural de la cisterna, de su excavación y de la losa de la azotea que carga los tanques (unas 9 t).
- Criterio de la reserva contra incendio con Protección Civil (se usó 5 L por m² construido como referencia).
- Selección de las bombas de calor para dar 60 °C en invierno.
- La Julieta es de sombra y no aguanta heladas: conviene probarla un año en un piso de cada costado antes de plantar todo.
  Si el costado del sol la quema, la especie se cambia en una línea (hiedra o romero colgante dan la misma cortina).
- Las albercas tienen que ser de cloro normal, no de sal, para poder regar con su agua.
- El clima dibujado (una unidad exterior por departamento) es un supuesto; el número lo fija el proyecto de aire acondicionado.
- La cámara seca bajo el rooftop: impermeabilización de los tres vasos, ventilación y salida de agua de la propia cámara.
- No está modelado el riego de los jardines.

## Electricidad e internet

La misma idea: **que dure, y que lo que falle se cambie sin romper nada.** Todo es un prediseño; antes de construir
lo firman un ingeniero electricista y una unidad de verificación (NOM-001-SEDE), y la acometida se acuerda con CFE.

**Reglas**

1. La luz llega en media tensión y se baja afuera, en el patio del costado: el cable grueso recorre menos de 8 m hasta el tablero.
2. Dos transformadores: uno para los departamentos y otro para lo común. Si uno falla, el enlace deja al otro con lo indispensable.
3. A los pisos sube un electroducto de cobre, no un mazo de cables. Cada piso se enchufa: nada que jalar ni que empalmar.
4. Luz y agua nunca comparten ducto. En el plafón, los tubos eléctricos van pegados a la losa, arriba del agua.
5. En los departamentos ningún tubo va ahogado en el piso ni ranura el muro del vecino: sobre ese muro los contactos van en un zoclo técnico adosado.
6. Cada aparato grande tiene su propio circuito, y cada circuito su pastilla. Quedan 13 espacios libres por departamento.
7. Todo se corta, se mide y se repara desde el ducto del pasillo, sin entrar al departamento.
8. El edificio funciona sin baterías. Con ellas aguanta los picos y los apagones: su lugar ya está, junto a los transformadores.

**Dónde está cada cuarto de máquinas**

| Cuarto | Dónde | Qué tiene |
|---|---|---|
| Patio eléctrico | Afuera, costado poniente, a nivel de calle | Dos transformadores de 500 kVA, baterías (2 gabinetes puestos y 2 lugares más) y el lugar de una planta de emergencia |
| Medición | Nicho en la barda del frente | La única acometida, en 13.2 kV |
| Cuarto eléctrico general | Lobby, junto al núcleo (antes «Cuarto de aseo») | Tablero general de departamentos, tablero general de servicios y barra de tierras |
| Ducto eléctrico de piso | Cada nivel, al fondo del cuarto de bicis | Electroducto, tablero de piso, cuatro medidores, charola de servicios, tierra y fibra |
| Cuarto de bombas y cisterna | Nivel C, bajo el último sótano | Equipo de presión, bomba contra incendio, filtros, cárcamo y su tablero en cuarto seco |
| Azotea técnica | Cubierta, +52.96 m | Bombas de calor, tanques, mezcladora, 12 antenas y pararrayos |
| Site de red | Rooftop, primera bodega | Rack, balanceador y la fibra de los 44 departamentos |

**Los números**

| | |
|---|---|
| Departamento | 31.0 kVA conectados · **23.5 kVA de demanda (62 A)** · tres fases equilibradas a 10 kVA |
| Centro de carga | 3 fases, 30 espacios, interruptor principal de 3 × 70 A, **17 circuitos** |
| Pastillas | Alumbrado 1 × 10 A (cable 14) · contactos 1 × 20 A (cable 12, con falla a tierra en baños, cocina y terraza) · horno, secadora y clima 2 × 30 A (cable 10) · parrilla de inducción 2 × 50 A (cable 8) |
| Piso | Tablero de 225 A con cuatro pastillas de 3 × 70 A · 54.8 kVA |
| Departamentos (T1) | 369 kVA de demanda · 74 % del transformador |
| Servicios (T2) | 383 kVA: elevadores, montacoches, bombas, agua caliente, 48 cargadores de auto, albercas y su calefacción, y luz común · 77 % |
| Edificio | **752 kVA de 1,000** |
| Baterías | 2 gabinetes de 125 kW / 261 kWh: 4 horas de elevador, agua, luz común e internet |

**Por dónde va el cable en el departamento.** Del tablero del piso llega un alimentador por el plafón del pasillo al
centro de carga, que está en el lobby privado, a un lado de la puerta y nunca debajo de un tubo de agua. De ahí salen
tres carriles rectos por el plafón (uno al frente, uno a las recámaras, uno al fondo) y cada salida baja en vertical
por su muro. Los apagadores están del lado de la manija de cada puerta. Las medidas de cada punto están en `CIRCUITOS`.

**Internet.** 12 antenas satelitales en la azotea, sobre bases lastradas (la losa no se perfora), llegan al site de red.
Un balanceador reparte la carga: si una antena falla, nadie lo nota. De ahí baja **fibra directa a cada departamento**
(2 hilos, sin equipos encendidos en el camino) hasta su gabinete de red, y de ese gabinete salen por cable cinco tomas
y **dos repetidores en el techo**. Son 88 repetidores en departamentos, más los de las áreas comunes. Con 150 Mb por antena
dan 1,800 Mb: unos 41 Mb por departamento con todos conectados a la vez.

**Qué falta confirmar**

- **Un solo contrato con CFE.** El diseño mide todo el edificio en media tensión y reparte adentro con un medidor por
  departamento. Es más barato y más limpio, pero el condominio se vuelve quien le cobra la luz a cada vecino. Si se prefiere
  un recibo de CFE por departamento, cambia la acometida (transformadores y medidores de CFE), no el cableado interior.
- Factores de demanda, corto circuito, caída de tensión y coordinación de protecciones: los calcula el ingeniero electricista.
- Las baterías de litio y la planta de emergencia piden distancias y permisos de Protección Civil.
- **Las antenas.** Los planes residenciales no permiten repartir el servicio a un edificio: se necesitan planes de negocio.
  Conviene además una fibra terrestre como segundo enlace; el site ya tiene lugar para ella.
- El zoclo técnico del muro entre vecinos (regla 5) es una pieza a diseñar con el carpintero o el proveedor.
- Los cargadores de auto están calculados con administración de carga (no cargan los 48 al mismo tiempo).

## Confort y economía: lo que se afinó de arriba abajo

La regla: **quitar material donde nadie lo nota y ponerlo donde sí se siente.**

**Todo en múltiplos de 40.** El piso, el lambrín, la alberca y el salpicadero usan piezas de 40 × 40 (o sus parientes: 40 × 80 y
20 × 120). La primera pieza va entera en la esquina que se ve y el corte se esconde bajo un mueble. Al tocar un cuarto, su
ficha dice cuántas piezas van enteras y cuántas con corte.

| Dónde | Antes | Ahora |
|---|---|---|
| Baño | Pieza de 60: 6 enteras, 6 con corte | Pieza de 40: 15 enteras, 5 con corte |
| Medio baño | 4 enteras, 2 con corte | 12 enteras, ninguna con corte |
| Corredor de cada piso | 32 enteras, 13 con corte | 78 enteras y una cenefa oscura que absorbe lo que sobra |
| Alberca | 2.90 × 5.65: 22 piezas cortadas | 2.80 × 5.60: 98 piezas en el fondo y 3 hiladas enteras en los muros |
| Regadera | Un muro con lambrín | Los tres muros, seis hiladas enteras, y el muro completo hasta 2.43 m |

**Más delgado, porque ahí sobraba**

- **Sótanos 2 a 6:** 3.20 m de piso a piso en vez de 3.53, con 2.95 m libres. Son 1.65 m menos de excavación.
- **Losa de estacionamiento:** 25 cm sola. El firme y la manta contra ruido se quedan donde vive gente.
- **Bajo el rooftop:** dos losas delgadas y una cámara de 85 cm en vez de un macizo de un metro. Se recorre a gatas, y ahí
  están el filtro y la bomba de cada alberca, bajo su registro.
- **Ventanales:** tres hojas en vez de cuatro. Un montante menos y más vista.
- **Madera:** no se pone bajo clósets, cocina ni isla: esos muebles no se mueven.

**Más grueso, porque ahí hacía falta**

- **Muro entre vecinos:** 20 cm macizos en vez de 15. Es lo que calla la voz y la tele de al lado.
- **Muros de contención:** 60 cm en vez de 20. Con seis sótanos y la tierra empujando, 20 no era realista.

**Mismo gusto, menos costo y menos cuidado**

- Pasillos y lobby: porcelanato con dibujo de terrazo, en lugar de piedra. No se sella ni se pule.
- Café, juntas y work space: porcelanato con dibujo de duela. Aguanta sillas con ruedas y café.
- Rooftop: porcelanato de exterior sobre pedestales, en lugar de madera. El agua se va por abajo y no se barniza.
- Pérgolas: aluminio con acabado de nogal.

**Contactos y luces que faltaban**

- Departamento: un foco sobre cada regadera, apagador de escalera en los dos lados de la cama, un contacto en cada vestidor
  y uno más en la cabecera de la segunda recámara, para que sirva con una cama, con dos o como cuarto de bebé.
- Cuarto de bicis de cada piso: dos contactos para bicis eléctricas.
- Gimnasio, uno por caminadora. Work space, caja de piso bajo cada mesa. Lobby, dos junto a los sofás.
- Parque: ocho contactos de intemperie y luz en el vestíbulo y la escalera. Rooftop: luz en corredor, bodegas y escalera.
- Sótanos: cuatro contactos de servicio por nivel.

**Qué falta confirmar.** El ingeniero estructural tiene la última palabra en la losa de 25 cm del estacionamiento, los muros de
60 cm, el muro entre vecinos y las dos losas del rooftop con las tres albercas llenas (ver «La alberca»: cada una pesa unas 23 t más que antes). El sistema del muro de contención sale del
estudio de suelo.

## La alberca: dentro y fuera, a la altura de los ojos

Antes el agua quedaba al ras del piso: quien estaba dentro tenía los ojos a 62 cm y quien caminaba junto, a 1.59 m. Hacerla más
honda lo empeoraba. Por eso **la profundidad se ganó hacia arriba**: el piso de la terraza no se mueve y la orilla sube a 1.09 m,
la misma altura que las barras de la terraza.

| Medida | Antes | Ahora |
|---|---|---|
| Fondo, bajo el piso de la terraza | 0.97 m | **0.23 m** |
| Agua | 0.88 m | **1.20 m** |
| Orilla sobre el piso | 0.03 m | **1.09 m** |
| Capacidad | 12.9 m³ | 15.8 m³ |

| Altura de los ojos, persona de 1.70 m | Sobre el piso | Contra la alberca |
|---|---|---|
| Sentada en la sala | 1.21 m | −15 cm |
| Sentada en la banca, bajo el agua | 1.28 m | −8 cm |
| **De pie en la alberca** | **1.36 m** | |
| Sentada en un banco de la barra | 1.46 m | +10 cm |
| De pie o caminando | 1.59 m | +23 cm |

El agua llega al pecho: cabeza y hombros quedan fuera. A quien mide 1.80 le pasa lo mismo, porque la diferencia entre dentro y
fuera siempre son los 23 cm del fondo. `node herramientas/corte-alberca.mjs` dibuja el corte a escala, y en `/molde` la casilla
«Gente de 1.70 m» pone a las personas en su lugar (`/molde#alberca-alturas`).

- **Por fuera** la orilla es una barra con cuatro bancos y descansapiés. Hacia la ciudad es una repisa de 80 cm.
- **Por dentro** hay una banca a todo lo largo del muro, de frente a la terraza, y escalones con pasamanos.
- **Se entra solo por la escalera**, de seis peraltes de 18 cm y con puerta: la orilla alta es la reja de la alberca.
- **Vidrio de 2.20 m hacia la ciudad.** Donde alguien se puede parar en la orilla, el barandal se mide desde la orilla. También corta el viento, que es lo que más enfría el agua.
- **La pérgola se recorta** sobre la escalera: arriba de la orilla no cabía una persona de pie. La guirnalda subió de 1.70 a 2.07 m.
- Los dos camastros de cada terraza dejaron su lugar a la barra.
- **Debajo del vaso** se puede entrar a revisar: ya no descansa sobre la losa de abajo.

**Caldera.** Cada alberca tiene la suya, con su termostato: de 26 a 32 °C, y descansa a 29. El edificio no tiene gas, así que es
una bomba de calor eléctrica de 34 kW que también enfría en verano. Las tres van en la azotea técnica, detrás de la mampara. Con
clima templado y sin cubierta suben 1.5 °C por hora; en una madrugada de 10 °C, tapadas, 1 °C por hora. Con el aire a 10 °C y la
alberca destapada todavía sobra calor para sostener los 29 °C. La cubierta térmica, en su rodillo, baja la pérdida a la cuarta parte.

**Falta confirmar:** la estructura con el peso nuevo (unas 23 t más por alberca, entre muros, vaso, banca y agua), el vidrio contra viento a 50 m de altura,
la selección del calentador con aire a 0 °C, y con Protección Civil el barandal y la puerta. Con la orilla alta, quien use silla de ruedas necesita una grúa de alberca: hay que elegirla y prever su base.

## Guardado: todo mueble de piso a techo

El techo del departamento está a 3.00 m y los muebles se quedaban en 2.00 o 2.40 m. Ese aire de arriba era espacio
pagado y sin usar. En 88 m² no se puede regalar.

**Reglas** (`publico/src/datos/guardado.js`)

1. **De piso a techo.** Arriba de 2.25 m va el maletero: lo que se usa una vez al año.
2. **Lo de diario, entre 0.40 y 1.90 m:** a la mano, sin agacharse ni subirse.
3. **Para colgar, 60 cm de fondo:** el gancho entra derecho y la puerta cierra.
4. **Ningún mueble estorba** una puerta, un apagador, un contacto ni un registro.
5. **Herraje triple:** lo que carga, carga con tres apoyos o más. Si fallan dos, el mueble sigue trabajando mientras llega quien lo arregla.
6. **Luz adentro:** prende sola al abrir (sensor de puerta) y tiene un botón para dejarla apagada.

**Qué cambió**

| Mueble | Antes | Ahora |
|---|---|---|
| Clósets de los vestidores | 4 de 40 cm de fondo y 2.40 m, abiertos; dos tapaban la puerta del vestidor | 60 cm de fondo, 3.00 m, con puertas. El principal en L, con rincón para lo largo; el de la multiusos corrido, con zapatera de 33 cm enfrente |
| Tubo para colgar | 6.2 m, de los que 1.5 m quedaban atravesados en las puertas | 6.7 m útiles, casi todo en doble altura |
| Tele de la sala | Credenza flotada de 1.40 m | Muro de tele de 2.52 m, del marco de la puerta al ducto: cajones abajo, gabinetes arriba, torre y columna abierta |
| Tele de las recámaras | Librero de 22 cm de fondo y 2.00 m | Mueble de 45 cm de fondo y 3.00 m: cómoda abajo, gabinetes arriba y torre junto al escritorio |
| Despensa | 32 cm de fondo y 2.40 m (el horno dibujado no cabía) | 60 cm de fondo y 3.00 m: columna de hornos, entrepaños y cajones hondos |
| Camas | Base con patas | Base con cinco cajones, y un puente de gabinetes sobre la cabecera (de 2.25 m al techo) |
| Lavandería | Repisa con canastos | Gabinete sobre la torre hasta el techo, columna de limpieza en el hueco de al lado y gabinete alto con tubo para tender |
| Baños | Espejo | El espejo es un botiquín de 13 cm; sobre cada WC, un gabinete |
| Cocina | — | Gabinete sobre el refrigerador. Los gabinetes altos **no** crecieron: están contra el ventanal y taparían la luz que le llega a la sala |
| Entrada | Consola con espejo, a 24 cm de la puerta | Clóset de entrada en la esquina libre (abrigos, zapatos, maletas, espejo en la puerta) y una repisa de 16 cm bajo el cuadro |

En total, de **11.4 m³ a 23.5 m³** de mueble para guardar (2.1 veces), sin quitarle un metro al departamento.
La cuenta es volumen bruto de mueble, sin el nicho de la pantalla ni la columna de hornos; la hace `guardado()` con las
medidas reales, así que cambia sola si cambia un mueble.

**Herraje** (el mínimo es tres; crece con el tamaño)

- Bisagras de cierre suave: 3 por puerta hasta 1.00 m de alto, 4 hasta 1.70 m y 5 en las de piso a 2.25 m.
- Correderas de extensión total, de tres tramos, para 45 kg.
- Tubos ovalados de acero con un soporte cada 45 cm o menos, nunca menos de tres.
- Entrepaños sobre seis pernos metálicos, tres de cada lado.
- Muebles colgados (puentes y gabinetes): de un riel continuo de acero atornillado a cada 30 cm, no de dos ménsulas.

**Acabados:** cuerpo de contrachapado de 18 mm con cara de melamina clara; frentes de chapa natural con barniz mate
(roble en vestidores, despensa y lavandería; nogal en los muros de tele y la entrada); jaladeras de barra de bronce
atornilladas por dentro; zoclo de aluminio remetido, con tira de luz de noche.

**Lo que se movió para que cupiera:** la hoja corrediza de cada vestidor ahora corre por el lado de la recámara; la puerta
de registro del clima se recorrió 20 cm para quedar en el pasillo libre; dos apagadores, la luz de cortesía de la recámara,
los contactos del horno y del microondas, uno de la sala, uno de la multiusos y el repetidor de wifi cambiaron de lugar
para no quedar tapados (los cables se vuelven a trazar solos).

**Por confirmar con un carpintero y un especialista:** el anclaje de los puentes y gabinetes colgados al muro de fachada
y al muro técnico de los baños; la ventilación de la columna de hornos (el fabricante pide su hueco); y la marca del
herraje, que debe certificar la carga y los ciclos.

## El parque elevado: dos miradores

Las caras cortas del edificio dan al amanecer y al atardecer, así que cada mitad del parque es un mirador.
Todo lo que tiene respaldo mira hacia afuera:

- **Primera fila**, a un paso del barandal: bancas con respaldo recostado y descansabrazos, cada una centrada en su arco,
  y un **columpio para dos** en cada esquina. El barandal lleva una barra de madera para el café o el teléfono.
- **Gradas:** la segunda fila va 38 cm más arriba y ve por encima de la primera; el escalón le sirve de descansapiés.
- **Árboles atrás**, contra los muros: dan fondo verde a las fotos y dejan el cielo libre al frente.
- **Costados:** una banca por arco, viendo la ciudad.
- **Jardín** (entre el mirador y los elevadores): sombra, mesas y bebederos para mascotas.
- **Luz baja:** balizas y tiras bajo los asientos, nada que encandile o le compita al cielo.

Son 36 bancas y 4 columpios (antes 16 bancas). Los muros que traen los planos en ese nivel cargan las albercas
de arriba: se quedaron, y el parque se acomodó a ellos. Todo está en `PARQUE` (`niveles.js`).

## Luz, arte y barrio

- **Iluminación.** Cada lámpara está puesta a mano en `iluminacion.js` o va pegada a su mueble en `piezas.js`:
  cálida (2700 K) donde se descansa, neutra (4000 K) en gimnasio, work space y estacionamiento.
  Empotrados en plafón, cortineros que bañan muros, tiras de LED bajo cabeceras, alacenas, clósets,
  pasamanos y bancas, espejos retroiluminados, luz de cortesía a 30 cm del piso, colgantes sobre islas y
  mesas, albercas iluminadas, guirnalda en la pérgola y proyectores al pie de los árboles.
  Por fuera, cada cornisa esconde una línea que sube rasante por el ladrillo de los torreones,
  y la celosía del núcleo se enciende como linterna.
- **Cómo se dibuja sin costar nada.** No hay miles de lámparas calculándose: los aparatos brillan con luz
  propia y lo que cada uno alumbra es un «halo» pintado sobre el piso o el muro. Solo el piso que abres
  de noche recibe nueve lámparas de verdad, para que sus muebles se vean.
- **Cuadros digitales.** Cada departamento tiene cinco cuadros, los cinco con obra distinta, y el mismo
  muro nunca repite obra entre los 44 departamentos. Las obras son las portadas de los escritos de
  Ricardo, juntas en una sola imagen. La idea: al mudarte, tus cuadros se mudan contigo.
- **Teles encendidas.** Sala: un tigre. Recámara principal: un elefante. Habitación multiusos: un oso polar.
- **Barrio.** Calle al frente con cruce peatonal al parque de enfrente (fuente, andadores, bancas, juegos),
  casas bajas alrededor, un lote vacío al poniente, farolas, autos y sierra al fondo.

## Dónde el molde se aparta de los planos (V1.2)

- **Se queda en 44 departamentos** (decidido en diciembre de 2026). Con 88 rinde más, pero sería otro concepto: aquí los vecinos se conocen y alcanza la economía de escala sin ser multitud.
- **44 departamentos, no 40.** Los planos marcan amenidades a +7.10 y diez pisos de departamentos.
  La página del proyecto, que es posterior, habla de 44 departamentos en 11 pisos. Caben en la misma
  altura total: lobby y amenidades de 3.55 m cada uno y el primer piso de departamentos en +7.10.
- **Seis sótanos, 48 cajones.** Los planos dibujan uno. Aquí son seis iguales (A a F): uno por departamento y cuatro de visitas.
- **Estacionamiento redibujado.** Mismo contorno y mismo núcleo, otro acomodo: cajones de 2.50 × 5.00 m
  (seis al poniente, dos al oriente), pasillo central de 5.50 m, cargador y tope en cada cajón, andador
  peatonal pintado hasta los elevadores, una bodega por departamento y bicis junto al paso.
- **Elevadores de autos.** Dos montacoches de 2.60 × 5.40 m en la esquina nororiente: uno sube mientras el otro baja.
  **Pendiente:** en planta baja esa esquina es hoy la Recepción; falta decidir por dónde entra el auto desde la calle.
- **Fachada y entrepiso.** Son propuesta de esta versión (ver arriba).
- **Baños e instalaciones.** Los baños se reacomodaron contra un muro técnico, se agregaron ductos en medio baño,
  lavandería y cocina, un nivel de cisterna y la planta de agua caliente en la azotea (ver «Instalaciones»).
  Los planos no traen instalaciones; todo esto es propuesta.
- **Muebles de guardar.** Los planos traen clósets y libreros de media altura. Aquí todos van de piso a techo y cambiaron
  de lugar los que estorbaban una puerta (ver «Guardado»). Es propuesta.
- **Electricidad.** Los planos no la traen. El «Cuarto de aseo» del lobby pasó a ser el cuarto eléctrico general; en
  cada piso el cuarto de bicis cede 80 cm de fondo al ducto eléctrico; el patio de transformadores ocupa el jardín del
  costado poniente (se quitaron dos árboles y una banca); un cuadro del lobby privado cambió de muro para dejar libre
  el centro de carga. Todo es propuesta (ver «Electricidad e internet»).
- **Parque elevado.** Mismo contorno y mismos muros; el acomodo de bancas, gradas, columpios y jardineras es propuesta.
- **Costados.** Repisa de climas con celosía, puerta de registro en el vestidor y cortinas de Julietas: propuesta.
- **Entorno.** Plaza, espejos de agua, barda, jardines y todo el barrio (calles, parque, casas) son propuesta; el terreno real mandará.

Todo esto es una línea en `edificio.js`.

## Centro de planos

`/admin#planos` reúne 111 planos en 11 grupos. Cada uno se ve, se baja en PDF y tiene su liga para compartir.

- **De dónde salen:** del mismo modelo 3D. `npm run planos` los dibuja en `publico/planos/` (SVG, PDF y miniatura). No van en el repositorio: **se corre antes de publicar**, porque si el modelo cambia, los planos cambian.
- **La liga** (`/plano#…`) abre un solo plano sin cuenta. El servidor la firma y se puede cancelar.
- **Cámaras (K-01 a K-06):** 38, solo alrededor del edificio y en lo común; ninguna dentro de un departamento ni en sus pisos. Se mueven en `herramientas/laminas/camaras-datos.mjs` (fuera del sitio, para no publicar dónde están) y el plano vuelve a calcular lo que ven.
- **Los que faltan** (estructura, mecánica de suelos y demás) los tiene que firmar un especialista. La lista está al final de la página.
- Código: `herramientas/laminas/` (dibujo), `herramientas/planos.mjs` (archivo), `servidor/planos.js` (ligas), `publico/admin-planos.js` y `publico/plano.html`.

## Catálogo de productos

`/admin#productos` tiene 211 productos y materiales: qué es, de qué está hecho, medidas, cuántos van, cuidado, referencia y qué falta decidir. Sin precios.

- **Los textos** están en `publico/admin-productos-datos.js`. Cada producto dice su estado: medidas revisadas, por confirmar, se manda hacer o falta escoger.
- **La pieza 3D** sale del molde (`publico/src/motor/suelto.js`) y las muestras de material de `muestras.js`. Se gira en la ficha con `publico/src/visor/suelta.js`.
- **La foto** es nuestra, hecha con Blender: no es del fabricante. Para rehacerla: `node herramientas/productos/saca.mjs <carpeta> [claves]` y luego `Blender -b -P herramientas/productos/foto.py -- <carpeta> <salida> 80 [claves]`. Las de la página van en `publico/admin-productos/<clave>.webp`, de 900 × 675.

## El recorrido en video

La portada lleva el recorrido de dos minutos (`#recorrido`). No baja nada hasta que la persona lo pide.

- **Tres tamaños** en R2 (`departamento-videos`): `celular.mp4` (720p), `hd.mp4` (1080p) y `4k.mp4`. El servidor los entrega por partes en `/recorrido/<tamaño>.mp4`, para que arranquen rápido y se puedan adelantar.
- **Para cambiarlo:** `herramientas/recorrido.sh <maestro 4K> <entrega en Full HD> <salida>` saca los tres tamaños, la portada y los seis momentos. Luego se sube cada uno con `wrangler r2 object put departamento-videos/<tamaño>.mp4 --file <archivo> --remote`.
- **Los créditos de los mapas** van debajo del video y no se quitan: los piden sus licencias.

## Instagram

`/admin#instagram` es la maqueta de la cuenta: perfil, siete destacadas, la línea de imagen, 120 imágenes y 27 clips, cada pieza con su texto, cinco hashtags y texto alternativo. No está conectada con Instagram y la cuenta todavía no existe; el nombre de usuario es una propuesta.

- **Lo que dice** está en `publico/anuncios/instagram/textos.js`, en el orden en que se publica. Van de tres en tres para que cuadren los renglones y en siete capítulos (`CAPITULOS`). Las 13 a 15 y las 61 a 63 forman dos panorámicas. Desde la 31, cada cuarta publicación es un diseño: en la cuadrícula hacen una diagonal, así que no se inserta una sola; los clips entran por renglones completos de tres y no la mueven.
- **La línea de imagen** (`LINEA`: idea, colores, reglas de foto, diseño, voz y datos) es lo que hay que seguir para hacer las próximas.
- **Las imágenes** miden 1080 × 1440 (3:4), la proporción de la cuadrícula. Se arman con `npm run instagram -- <maestro 4K> [01 02 … perfil destacadas]` (`herramientas/instagram.mjs`): 88 fotos sin texto y 32 diseños. Las medidas de los diseños 92 a 116 (contactos, cajones, alturas de la alberca y grados) salen de los datos del modelo. Las fotos `ig-…` salen del modelo del edificio en Blender, que vive fuera del repositorio.
- **Los 27 clips** (`CLIPS` en `textos.js`; la edición, en `herramientas/clips-ig.mjs`) duran de 3 a 5 segundos y salen del maestro con `npm run clips-ig -- <maestro 4K> <carpeta de sonidos> <camara.json> [v01 …]`. Con `PRUEBA=1` salen a la mitad de tamaño, para revisar rápido. Cada uno viene en publicación (3:4, sin letras) y en historia (9:16, con una frase), con música y solo ambiente.
- **La edición va a compás:** cada toma dura un número entero de pulsos (.795 s), así los cortes caen en la música. `clips-ig.py` hace los cortes, las reversas, las idas y vueltas, el trío y los arcos; el ambiente sigue las reglas de `clips-sonido.py`: solo suena lo que se ve.
- **Los mp4 van a R2**, no al repositorio: `wrangler r2 object put departamento-videos/clips/ig/<archivo> --file out/clips-ig/<archivo> --remote`. Se entregan en `/anuncios/clips/ig/<archivo>`, solo a administradores. Las portadas sí están en `publico/anuncios/instagram/`.
- **«Descargar imágenes»** arma en el navegador un ZIP con las imágenes numeradas en el orden en que se suben, el perfil, las portadas y los textos. Los clips se bajan aparte, por medida y por sonido. «Ya está publicada» se recuerda en ese navegador.
- Donde se ve la ciudad, el texto lleva los créditos de los mapas. Al cambiar el orden, cambiar también los números de `DESTACADAS`.

## Anuncios y clips

`/admin#anuncios` tiene 24 anuncios de imagen y 6 clips de video. Todo lo que dicen está en `publico/anuncios/textos.js`.

- **Cada imagen sale en cuatro medidas**: vertical (4:5), cuadrada (1:1), horizontal (1.91:1) e historia (9:16), a 1,440 px de ancho (1,800 la horizontal). La cuadrada y la horizontal no son un recorte: `herramientas/anuncios.mjs` acomoda de nuevo el texto y la foto. Con `SOLO=1x1` delante se rehace una sola medida.
- **En el tablero son una fichita** (`publico/admin-anuncios.js`): la vertical al frente y las otras detrás. «Descargar» arma en el navegador un ZIP con las cuatro y sus textos; arriba hay otro botón que baja todo el grupo. Las copias ligeras del tablero están en `publico/anuncios/mini/`.
- **Los clips** vienen en historia (9:16) y publicación (4:5).

- **Los 12 con fotos del video** (`v1` a `v12`) usan un cuadro del maestro en 4K: `node herramientas/anuncios.mjs cuadros <maestro 4K>` saca los cuadros y `npm run anuncios` los dibuja. Hay tres estilos: foto, bloque de color y número grande.
- **Los 6 clips** salen con `npm run clips -- <maestro 4K> <carpeta de sonidos> <camara.json>`. El encuadre vertical sigue los puntos `x` de cada clip. Quedan en `out/clips/`, con música y sin ella. Con `SONIDO=1` delante sólo se rehace el sonido, sin volver a codificar la imagen.
- **El sonido se diseña por clip** en `herramientas/clips-sonido.py`: el viento sigue la velocidad de la cámara, la ciudad crece al bajar y se apaga al cruzar la ventana, el agua suena cuando la cámara está sobre la alberca, y la campana y las puertas del elevador van con las de la imagen. No se oye nada que no esté ahí: ni voces ni pesas en un gimnasio vacío.
- **La música va a compás.** `cambio` (segunda frase) y `cierra` (tarjeta final) caen en un compás de la pieza, y el cierre lleva su último acorde. Si se mueven, hay que moverlos por compases: 0.795 s por pulso.
- **Los sonidos sueltos no van aquí**: su licencia sólo permite usarlos ya mezclados. Viven en la carpeta privada del video.
- **Se suben a R2**, no al repositorio: `wrangler r2 object put departamento-videos/clips/<archivo> --file out/clips/<archivo> --remote`. El servidor los entrega por partes en `/anuncios/clips/<archivo>`, solo a administradores.
- **La música** tiene licencia aparte. Antes de usarla en un anuncio pagado se revisa que el plan cubra empresas; mientras tanto se usa la versión sin música.
- **Los créditos de los mapas** van en cada imagen y clip donde se ve la ciudad.

## Correrlo y publicarlo

```bash
npm install
npm run dev        # http://localhost:8788
npm run publicar   # sube a departamento.capitaltorreon.com
```

`npm run publicar` lee la cuenta de Cloudflare de un archivo `.env` (no se sube al repositorio):

```
CLOUDFLARE_ACCOUNT_ID=…
```

three.js va copiado en `publico/vendor` para que la página no dependa de nadie; `npm run vendor` lo actualiza.

## Herramientas

- `herramientas/1-segmentos.mjs` y `herramientas/2-muros.mjs`: leen un plano en PDF convertido a SVG
  (`pdftocairo -svg`) y devuelven los muros como rectángulos en metros. Con eso se generó `muros-planos.js`.
- `herramientas/arte.py`: junta las portadas de los escritos en `publico/arte/portadas.jpg` (8 × 6 casillas).
- `herramientas/humo.mjs`: arma el edificio sin navegador y cuenta mallas y triángulos. `node herramientas/humo.mjs "$PWD"`.
