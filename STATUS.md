# Sur 40 · 26 de diciembre de 2026

Base 6dea90e. Implementación 28d4df04. El modo libre sale de General Pinto y permite viajar a 17 destinos desde Esc. El escenario activo es ciudad.

## Relieve y conducción

- La foto de fondo aporta el cielo. El horizonte toma las alturas de la misma grilla de 50 m que las calles. La malla de 8 × 8 km se recentra en múltiplos de 50 m. El terreno cercano conserva su geometría de detalle.
- Las fachadas y el arbolado lejanos siguen los ejes viales y reutilizan las texturas existentes en una pasada adicional. La distribución y las alturas de cada edificio son ilustrativas. Datos de OpenStreetMap y relieve Mapzen / NASA SRTM según assets/streets.js y JUGAR.md. No se incorporaron imágenes externas.
- Juntas de vereda, bordes y sombras de cuneta en la textura de piso. Se evita pintar sendas en simples subdivisiones de una calle.
- La Amarok mide irregularidades respecto del plano de apoyo en las posiciones de sus cuatro ruedas. La curvatura se evalúa en el rumbo de marcha. Se eliminó la segunda integración de cabeceo y balanceo y se limpian los resortes al viajar.

## Pruebas locales

- Node 24, node repo.mjs check y git diff --check aprobados. Incluye rampas en cuatro orientaciones, cambio de pendiente transversal y longitudinal, transmisión y rutas a los 17 destinos.
- Chromium 133, Playwright y SwiftShader. Pasaron smoke, wheel con dispositivos simulados y screens. Se compararon seis vistas a 960 × 540 con la base. La prueba intermedia detectó una referencia a la textura antes de inicializarla. Se corrigió el orden y la prueba de capturas ahora informa fallos de arranque sin esperar al timeout.
- No se midió el rendimiento en GPU física. El modelo de suspensión no tiene calibración experimental de Volkswagen.

## Pendientes

Validar la línea del horizonte con fotografías orientadas y puntos de control. El muestreo suaviza afloramientos y la transición entre sectores y fachadas lejanas todavía puede distinguirse. Faltan huellas y alturas individuales verificadas, la cima del Cristo y un relevamiento más preciso de la costa. No se ha comprobado equivalencia fotográfica.
