# Sur 40 · Cabina de la Amarok · 26 de diciembre de 2026

Base 44001661. Cambios de cabina en 9baa66b3. Continúa el modo libre desde General Pinto, con caja manual asistida y panorámica predeterminada en pantallas compatibles.

## Interior

- El retrovisor central y los dos laterales de la panorámica usan la misma toma trasera con recortes diferentes. Se corrigieron el encuadre lateral y la pendiente de la cámara trasera. Las escalas y la reflexión del tablero se preparan una vez. Los pedales y el selector acompañan las entradas.
- En 3D se ajustaron el volante, la tapa del airbag, el cosido, la textura de las superficies, el brillo del metal, la lectura de los relojes y la lente del GPS. Las levas aparecen en automática y el pedal de embrague en manual.
- Se reutilizaron los recursos del repositorio. La [ficha argentina de Volkswagen](https://www.volkswagen.com.ar/es/modelos/nueva-amarok.html) presenta la V6 con ocho velocidades. Se conserva la variante manual de seis del juego por decisión del proyecto.

## Verificación

- Node 24 y git diff --check. Pruebas deterministas de física, caja, suspensión y navegación.
- Chromium 133 con SwiftShader y Playwright. Smoke y wheel con controles simulados. La nueva prueba cabin compara panorámica y 3D en General Pinto, la pendiente de Zarini y un giro durante el cambio de primera a segunda a 1366 × 768. Se repitió tras ajustar el recorte de los rayos y la posición de la ayuda.
- La comparación usa capturas del juego. No se midió la fidelidad frente a fotos calibradas ni el rendimiento en una GPU física.

## Pendientes

La panorámica compone una imagen con piezas móviles. Al mirar alrededor cambia a la geometría 3D, con diferencias de encuadre. Los espejos comparten un punto de vista y los reflejos del vidrio son aproximados. Quedan pendientes la calibración fotográfica desde el asiento y las pruebas de rendimiento en equipos modestos. El trabajo geográfico previo está en 28d4df04.
