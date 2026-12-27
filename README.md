# Departamento Ideal · SL01 — el molde en 3D

El edificio completo, en puro código. Sin archivos de modelado, sin imágenes, sin paso de compilación:
todo lo que se ve sale de unas cuantas tablas de medidas.

**En vivo:** https://departamento.capitaltorreon.com

## Qué se puede hacer en la página

- Girar, acercar y mover el edificio.
- Entrar a cualquier nivel (se quitan los de arriba) o verlo solo.
- Cortarlo en horizontal, a lo largo o a lo ancho, con regla en metros.
- Separar los pisos como maqueta desarmable.
- Prender y apagar vidrio y celosías, muebles, tuberías ocultas, vegetación, entorno y barrio, etiquetas y cotas.
- Mover la hora de las 5:30 a la medianoche, o saltar a **Día**, **Atardecer** o **Noche**: el cielo cambia,
  salen las estrellas y el edificio se enciende lámpara por lámpara.
- Ver el entrepiso acústico cortado, capa por capa (vista **Acústica**).
- Ver el edificio en rayos X con todas sus tuberías (vista **Instalaciones**) y apagar o encender cada sistema.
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
| Colores y acabados | `publico/src/motor/materiales.js` |
| El dibujo de un acabado (ladrillo, duela, cantera, terrazo…) | `publico/src/motor/texturas.js` |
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
| RT | +50.46 | Rooftop: 4 terrazas con alberca |
| P | +45.93 | Parque elevado, doble altura |
| 1 – 11 | +7.10 a +42.40 | 4 departamentos por piso, 3.53 m de piso a piso |
| A | +3.55 | Amenidades: gym, work space, salas de juntas, cine |
| L | 0.00 | Lobby: recepción, tienda, café, repartidores |
| −1 a −6 | −3.53 a −21.18 | Estacionamiento: 8 cajones por nivel, 48 en total |
| C | −24.88 | Cisterna y cuarto de bombas (media planta, al fondo) |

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

**Agua caliente.** No hay boiler ni gas en ningún departamento. En la azotea, detrás de una mampara, hay 4 bombas de
calor (trabajan 3, una descansa) y 3 tanques de 2,500 L. El agua caliente baja por el núcleo y **regresa** por un tubo
de retorno: da vueltas todo el tiempo, así que sale caliente al abrir. El edificio queda todo eléctrico.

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
- No están modelados: el cuarto de filtros de las albercas, el riego de los jardines ni la instalación eléctrica.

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
- **Parque elevado.** Mismo contorno y mismos muros; el acomodo de bancas, gradas, columpios y jardineras es propuesta.
- **Costados.** Repisa de climas con celosía, puerta de registro en el vestidor y cortinas de Julietas: propuesta.
- **Entorno.** Plaza, espejos de agua, barda, jardines y todo el barrio (calles, parque, casas) son propuesta; el terreno real mandará.

Todo esto es una línea en `edificio.js`.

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
