# Sur 40 | Paso del Lago

Contrarreloj ficticia de 5 km en la Patagonia. Prototipo de conducción arcade para PC. La pickup es una interpretación geométrica propia de la Amarok V6. Las prestaciones y el sonido sintetizado son aproximados. Sin afiliación con Volkswagen ni con la franquicia Forza.

Extraé la carpeta completa y abrí index.html con Chrome o Edge con WebGL habilitado. No necesita conexión ni servidor. Si baja el rendimiento, presioná G una vez para limitar el ancho de renderizado a 854 píxeles. La interfaz conserva la resolución de la pantalla.

- W o ↑ acelera. S o ↓ frena y luego retrocede.
- A/D o ←/→ giran con asistencia. Espacio acciona el freno de mano.
- C cambia entre seguimiento cercano, alto y cámara delantera.
- R recupera la posición sobre la ruta y suma 2 segundos durante la carrera. T empieza de cero.
- Esc pausa. F alterna pantalla completa. M silencia el motor.
- G alterna entre calidad automática, liviana y alta.

Tu mejor tiempo se guarda localmente si el navegador lo permite. Los bordes de la ruta limitan la conducción. El escenario combina geometría 3D, pinos planos y un fondo panorámico generado para el proyecto. Sin tránsito ni mundo abierto.

## Desarrollo

index.html contiene la interfaz. game.js genera el entorno, el vehículo, el audio y la simulación con pasos de hasta 1/120 s. three.min.js se distribuye bajo la licencia MIT incluida en THREE-LICENSE.

## Versión 0.2

La cámara sigue el giro con retardo. La carrocería se inclina al frenar y doblar. El freno de mano aumenta el deslizamiento lateral. Los parciales de cada kilómetro se comparan con los de la mejor carrera completa. El menú de llegada muestra los contactos con los límites.

Para ejecutar la prueba opcional desde la carpeta del juego, instalá Playwright para Python y su navegador Chromium. Ejecutá `python smoke_test.py`. Si ya tenés Chromium podés indicar la ruta al ejecutable en la variable de entorno CHROMIUM. La prueba genera una captura local y usa una sesión de navegador aislada.
