El interior usa módulos separados para carcasa, asientos, tablero, volante, consola, materiales e instrumental. La cabina mantiene la escala local de 0,0015 m por unidad.

El puesto de conducción incorpora pedales articulados de freno y acelerador, animados con las entradas del conductor. El volante, el asiento y la cámara reciben una vibración sutil ligada a las RPM y a la carga. La pantalla del cuadro muestra carga del motor y distintivos V6 TDI/4MOTION; no inventa valores de combustible ni temperatura. La palanca manual conserva su animación durante el cambio. El parabrisas y los espejos mantienen sus pases de lluvia y renderizado propios.

Amarok interior documentation

## Sincronización dinámica del interior

El habitáculo conserva la geometría, los materiales y la silueta OEM de fábrica. La animación actúa sobre soportes y controles, no sobre el diseño de las piezas.

- Las agujas del tacómetro y velocímetro usan una respuesta amortiguada; la pantalla LCD conserva lecturas digitales precisas.
- El espejo retrovisor acompaña sutilmente el cabeceo, balanceo y movimiento vertical del chasis.
- Acelerador y freno siguen las entradas de los gatillos del joystick con una transición suave.
- El volante suma vibración de motor y pequeñas perturbaciones de rodadura sin alterar el ángulo principal de dirección.
- La butaca original acompaña heave, cabeceo, balanceo y aceleraciones con desplazamientos contenidos.

La intensidad está limitada para evitar movimientos exagerados y preservar la lectura del instrumental y la comodidad visual.

## Panorámica y cabina 3D

La panorámica reutiliza manual.webp como base y compone el volante, los pedales y la palanca de la caja elegida. Las escalas se dibujan una vez en dos lienzos auxiliares. El reflejo del tablero se prepara una vez y el brillo del vidrio cambia con la orientación. La lectura de velocidad, el mapa y la posición de los controles se actualizan durante la conducción.

Los tres espejos panorámicos comparten una cámara trasera para limitar el coste. Cada uno muestra un recorte distinto de la misma toma. No hay tres puntos de vista independientes. La cámara toma la altura y pendiente detrás del vehículo y se actualiza tras un viaje rápido.

En la vista 3D se usan materiales con microtextura, una cubierta de volante biselada y una lente sobre el navegador. El embrague y las levas se alternan según la caja. La manual usa seis marchas y embrague asistido. La automática tiene ocho relaciones. Las dos vistas comparten el estado de transmisión.

## Referencia Highline MY25

La [ficha técnica argentina de Volkswagen](https://www.volkswagen.com.ar/idhub/content/dam/onehub_pkw/importers/ar/modelos/amarok/2024/Flyer-NuevaAmarokV6_MY25.pdf) y las [referencias del lanzamiento](https://noticias.autocosmos.com.ar/2024/08/06/vw-amarok-2025-lanzamiento-y-precios-de-la-pickup-hecha-en-argentina) orientan la posición del indicador superior y la pantalla Composition Touch. Las texturas del indicador y el navegador se dibujan localmente.

El indicador calcula una separación temporal aproximada en segundos a partir del tráfico del juego. Descarta vehículos en dirección opuesta y fuera del corredor frontal. Muestra guiones cuando falta una medición. No reproduce los algoritmos de fábrica ni implementa todas las funciones del Safer Tag.

En automática se usa una selectora 3D con inserto metálico y levas. En manual se mantienen la palanca en H y el pedal de embrague asistido. El navegador y el indicador usan el mismo estado en las dos vistas.
