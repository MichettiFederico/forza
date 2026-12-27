# Sur 40 · Caja de cambios · 26 de diciembre de 2026

Base c70792db. Conservar el botón Jugar, la entrada con teclado y joystick, la cabina panorámica en ambas cajas, el mapa de pausa y las marcas de GPS.

## Transmisiones

- La portada permite elegir automática de ocho marchas o manual de seis. La automática queda marcada por defecto. M o X / □ alternan antes y durante la conducción. Dentro del mapa X / □ sigue siendo Viajar.
- La manual recupera palanca en H, pedal de embrague asistido y cambios E / Q o RB / LB. La automática deja la selectora en D y muestra cada relación en el tablero. Se destaca brevemente la transición en el indicador superior.
- El cambio de caja en movimiento selecciona una marcha según la velocidad sin reiniciar la partida ni el GPS.

## Verificación

- Node 24 y git diff --check. Se comprobaron la transición de octava a sexta, el regreso a octava, la conservación del GPS y el resaltado temporal D1 a D2.
- Chromium 133, Playwright y SwiftShader. Pasaron start y transmission. Se verificaron el clic y el toque anticipado, M1, M2, rebaje a M1, cambio con joystick simulado y avance automático D1 a D2. Se compararon las tomas de cabina en General Pinto.
- Falta probar un joystick físico. La panorámica usa capas móviles en pantallas compatibles. La vista lateral usa geometría 3D. La manual es una variante del simulador.

Trabajo previo de calles en c7284887, joystick en c643931f, teclado en e25ee82 y portada en c70792db.
