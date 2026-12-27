# Sur 40 · 26 de diciembre de 2026

Base bbdf88c. Cambios de juego y pruebas en 1cd1d8bc. El mapa activo es ciudad, con salida en General Pinto, 17 destinos y modo libre. El módulo dique se conserva para pruebas de ruta.

## Cambios

- Se reprodujo el fallo de inicio `t.drawMap is not a function` y se restauró la conexión de ambos mapas. El GPS comparte polígonos y calles cercanas, omite el mapa oculto en cabina y actualiza posición y orientación también al sur del origen.
- Freno motor según régimen, acelerador y marcha. El embrague asistido recupera el par durante los últimos 80 ms del cambio. Indicadores de marcha y carga en cabina. Son ajustes simulados sin calibración de banco.
- Murallón orientado por la ribera norte del polígono OSM, reflejos según ángulo de vista, detalles del Castillo Morisco y señal ilustrativa en el acceso serrano. Se retiró la cruz que invadía el camino. Sin incorporar recursos externos. Fuentes en JUGAR.md.

## Comprobaciones locales

- Node 24, `node repo.mjs check` aprobado. Incluye 64 rutas de archivos, navegación a 17 destinos y pruebas de retención, acople y viaje a Zarini.
- Chromium 133 con Playwright y SwiftShader. Pasaron smoke (GPS, conducción, M2, viaje), wheel (dispositivos simulados) y screens (seis vistas). Tras ajustar el horizonte y girar la señal se repitió screens. Comparación visual contra el arranque reparado, ya que el original fallaba. Se actualizaron pruebas que buscaban carreras y mapas retirados.
- El ejecutable del sistema estaba incompleto. Se usó CHROMIUM=/tmp/browser40/chromium. No se midieron FPS en GPU física ni se probó volante real.

## Pendientes

El horizonte panorámico conserva una transición de bruma uniforme desde el parque. Sustituirla por relieve lejano con nivel de detalle reducido. Revisar huellas y alturas de edificios, modelar la cima del Cristo con coordenadas verificadas y validar el perfil de la costa. No se ha certificado precisión topográfica ni equivalencia visual.
