# Sur 40 · Amarok y GPS · 26 de diciembre de 2026

Base 9a6f13cb. Cabina y navegación en a8183465. Se mantiene el inicio en General Pinto con la caja manual asistida de seis marchas. La intervención geográfica anterior está en 28d4df04.

## Cambios

- Se tomó la Highline argentina MY25 como referencia visual. Se ajustaron volante, consola, pantalla y botonera. La automática usa la cabina 3D con selectora propia. El indicador superior estima segundos de separación en el tránsito simulado. Las fuentes y diferencias están en [cabina](src/render/cabin/README.md). No se incorporaron imágenes externas.
- Esc abre el plano con los créditos que antes aparecían al conducir. Un clic activa la calle más cercana. Esc vuelve al vehículo con la marca activa. El GPS indica la distancia directa y muestra una flecha al salir del encuadre. La línea de recorrido depende de la conectividad de las calles. Se puede quitar la marca desde el plano.

## Verificación

- node repo.mjs check y git diff --check. Cobertura de transmisión, física, tráfico, separación, navegación y orientación de las marcas.
- Playwright con Chromium y SwiftShader. Smoke verificó conducción, segunda y viaje al Dique. Cabin permitió comparar capturas antes y después en manual, 3D, automática, pendiente y giro. Se corrigió la visibilidad del indicador superior.
- Waypoint comprobó la pantalla panorámica a 1180 × 680, la visibilidad del enlace solo en el plano, el regreso con Esc y la eliminación de la marca. Inspección de capturas en Yrigoyen a 97 m y avenida Zarini a 2 km.

## Límites

Falta medir contra fotos calibradas de una unidad concreta y probar en hardware físico. La panorámica con capas móviles y la geometría 3D al girar la vista aún difieren. Los espejos comparten cámara. La manual se conserva por pedido del proyecto y el indicador superior representa una sola función aproximada.
