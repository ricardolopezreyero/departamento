# Departamento Ideal · SL01 — el molde en 3D

El edificio completo, en puro código. Sin archivos de modelado, sin imágenes, sin paso de compilación:
todo lo que se ve sale de unas cuantas tablas de medidas.

**En vivo:** https://departamento.capitaltorreon.com

## Qué se puede hacer en la página

- Girar, acercar y mover el edificio.
- Entrar a cualquier nivel (se quitan los de arriba) o verlo solo.
- Cortarlo en horizontal, a lo largo o a lo ancho, con regla en metros.
- Separar los pisos como maqueta desarmable.
- Prender y apagar vidrio, muebles, vegetación, etiquetas y cotas.
- Mover el sol del amanecer al atardecer.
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
| La forma de un mueble (cama, sofá, cocina, auto, árbol…) | `publico/src/motor/piezas.js` |
| Fachada, losas, barandales, escaleras, cubos de elevador | `publico/src/motor/construir.js` |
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
| −1, −2, −3 | −3.53, −7.06, −10.59 | Estacionamiento |

## Dónde el molde se aparta de los planos (V1.1)

- **44 departamentos, no 40.** Los planos marcan amenidades a +7.10 y diez pisos de departamentos.
  La página del proyecto, que es posterior, habla de 44 departamentos en 11 pisos. Caben en la misma
  altura total: lobby y amenidades de 3.55 m cada uno y el primer piso de departamentos en +7.10.
- **Tres sótanos.** Los planos dibujan uno; la página pide tres (A, B y C). Los tres son iguales.
- **Elevadores de autos.** Las dos bahías rayadas del plano de estacionamiento se modelaron como montacoches.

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
- `herramientas/humo.mjs`: arma el edificio sin navegador y cuenta mallas y triángulos. `node herramientas/humo.mjs "$PWD"`.
