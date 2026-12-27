# Sur 40 · Pavimento y contacto de las ruedas · 26 de diciembre de 2026

Base 8c4729c. Se conservan la Amarok manual de seis marchas, el joystick, el teclado, la inspección, el mapa y la red vial.

## Cambios

- Una textura local de 1024 × 1024 cubre 64 m de lado a 16 píxeles por metro. Se reutiliza en los nueve sectores y se redibuja al cambiar de celda de 16 m. El detalle se desvanece entre 11 y 22 m de la camioneta. Se genera el grano una sola vez.
- Juntas, sellado, grietas, rejillas y pintura de ruta. Las tapas y reparaciones comparten posición con la suspensión. Cada rueda recibe su propio desnivel de hasta 25 mm. Hay ondulaciones específicas en tierra. Se conserva la pendiente global.
- Son detalles sintéticos anclados a tramos de la red, sin relevamiento de desperfectos ni fotos externas. No se midieron FPS en hardware físico.

## Continuidad

- Para ahorrar contexto, ejecutar `node repo.mjs calzada` y `python tests/run.py roads`. Comparar las mismas dos tomas de General Pinto y RN 226. Para rutas nuevas, registrar esquinas, sentido y referencias de ancho, vereda, estacionamiento y demarcaciones.
- Verificado con Node y git diff --check. Se probó la coincidencia espacial de los parches de General Pinto con la rueda delantera derecha y la independencia de la rueda izquierda y la curvatura.
- Chromium local con Playwright y SwiftShader. Pasaron roads y keyboard. Se compararon las dos vistas antes y después. En la versión intermedia se ejecutó también screens con dique, parque y sierras.
