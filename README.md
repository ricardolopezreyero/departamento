# Departamento Ideal · SL01 — el molde en 3D

El edificio completo, en puro código. Sin archivos de modelado, sin imágenes, sin paso de compilación:
todo lo que se ve sale de unas cuantas tablas de medidas.

**En vivo:** https://departamento.capitaltorreon.com

## Qué se puede hacer en la página

- Girar, acercar y mover el edificio.
- Entrar a cualquier nivel (se quitan los de arriba) o verlo solo.
- Cortarlo en horizontal, a lo largo o a lo ancho, con regla en metros.
- Separar los pisos como maqueta desarmable.
- Prender y apagar vidrio y celosías, muebles, vegetación, entorno y barrio, etiquetas y cotas.
- Mover la hora de las 5:30 a la medianoche, o saltar a **Día**, **Atardecer** o **Noche**: el cielo cambia,
  salen las estrellas y el edificio se enciende lámpara por lámpara.
- Ver el entrepiso acústico cortado, capa por capa (vista **Acústica**).
- Tocar un cuarto para ver su nombre, medidas y metros cuadrados.

## Cómo está armado el molde

Un solo departamento está definido **una vez** y el código lo refleja para formar los cuatro (A, B, C, D)
y lo repite en los 11 pisos. Cambiar una medida ahí cambia los 44 departamentos.

| Para cambiar… | Se edita | 
|---|---|
| Alturas, número de pisos, sótanos, ancho y largo de la planta, ventanas, elevadores, escalera | `publico/src/datos/edificio.js` |
| El departamento: cuartos, muros, puertas, muebles y las variantes de la habitación multiusos | `publico/src/datos/departamento.js` |
| Lobby, amenidades, parque elevado, rooftop y estacionamiento | `publico/src/datos/niveles.js` |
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
- **Fachada y entrepiso.** Son propuesta de esta versión (ver arriba). La planta de los departamentos no se tocó.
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
