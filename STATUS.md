# Sur 40 · Caja manual · 26 de diciembre de 2026

Base 7aefdc9b. La Amarok vuelve a tener una sola transmisión jugable, manual de seis marchas. Se quitaron el selector y los atajos de caja. Se conserva el modelo automático interno para pruebas. La partida arranca en M1 con cabina panorámica, teclado o joystick y pausa con mapa.

## Cambios visibles

- E o RB / R1 suben una marcha. Q o LB / L1 bajan una marcha. La palanca sigue el recorrido en H y el embrague asistido mueve el pedal. El cuadro muestra N al pasar por punto muerto.
- Se resalta la transición durante 1,15 segundos. M y X / □ ya no alternan la caja. En el mapa se conserva Viajar.
- Se actualizaron las referencias de arranque a los módulos de menú y controles para evitar reutilizar el selector anterior en caché.

## Verificación

- Node 24 y git diff --check. Se comprobó que acelerar no cambia de marcha, que se bloquean los rebajes excesivos y que se apaga el resaltado.
- Chromium 133 con SwiftShader y Playwright. Pasaron start, keyboard y transmission. Se probaron clic, toque anticipado, Enter, conducción sin Gamepad API, mapa, reversa, cambios manuales y los atajos retirados. Se compararon capturas de primera, punto muerto y segunda en General Pinto.
- El joystick fue simulado. Queda pendiente probar un mando físico. La panorámica se usa en relaciones de aspecto compatibles y la vista lateral sigue siendo 3D.
