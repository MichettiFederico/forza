# Sur 40 · Tandil · 26 de diciembre de 2026

Base 4ea28095. Calles y rutas en c7284887. Cabina automática y joystick en c643931f.

## Decisiones vigentes

- La portada debe ofrecer Jugar con clic o toque además de Enter y joystick. Si todavía se descargan módulos, guardar el primer intento. En e25ee82 se reprodujo en GitHub Pages que tocar el texto no iniciaba la partida. Se compararon las portadas a 840 × 472 y se revisó la nueva a 390 × 844. Pasaron start y keyboard en Chromium local, incluido el toque con el módulo principal retenido.

- Se inicia en General Pinto con caja automática de ocho marchas y vista panorámica. Las preferencias de caja y cámara de versiones anteriores se ignoran. La caja manual queda solo en el modelo y las pruebas internas.
- Se puede conducir con teclado o joystick estándar. A / ✕ inicia, RT / R2 acelera, LT / L2 frena y al mantenerlo en reposo entra la reversa. Start abre el mapa. La cruceta elige un destino, el stick mueve el cursor y A activa el GPS. Enter inicia con teclado. WASD o flechas conducen, Espacio aplica el freno de mano, V cambia la cámara, R recupera el vehículo y Esc abre o cierra el mapa. Ver JUGAR.md.
- La pausa solo muestra navegación. Se retiraron las asignaciones de volante y pedalera. La desconexión pausa una vez y permite seguir con teclado. La panorámica conserva la imagen base con dos pedales, selectora automática e indicador D/R. La vista 3D sigue disponible al mirar alrededor.

## Calles y rutas

- Se usaron los ejes existentes de OpenStreetMap, sin sumar recursos externos. Los cruces cuentan vías entrantes de mano única. Los cordones siguen la pendiente y comparten el lote de objetos. Se agregaron juntas, cunetas, reparaciones, desgaste, tapas y rejillas. Las sendas y líneas de detención dependen del espacio libre.
- RN 226 y rutas provinciales reciben tratamiento de banquina, postes y vegetación. El agarre disminuye al pasar la línea blanca. Los detalles de demarcación son ilustrativos. No se relevó cada esquina ni se modificó el trazado.

## Verificación

- Sobre 7f8c1b65 se recuperó el teclado y se corrigió la pausa continua al faltar el mando. Pasaron node repo.mjs check, keyboard sin Gamepad API y smoke con desconexión simulada en Chromium. Sigue pendiente verificar el mando físico del jugador.

- Node 24, node repo.mjs check y git diff --check. Se cubrieron los 17 destinos, el margen de la RN 226, las marcas de los cruces y el ascenso de marcha, frenado y reversa automáticos.
- Chromium con SwiftShader y Playwright. Pasaron smoke, wheel, screens, cabin y waypoint. El mando y el volante rechazado fueron simulados. Se comprobó también Viajar sobre el cursor libre. La primera prueba de waypoint esperaba el rótulo anterior de pausa. Se actualizó a MAPA y pasó al repetirla.
- Se compararon tomas fijas antes y después en General Pinto, la costa del Dique y RN 226. En la revisión se corrigió el pedal de freno invisible en reposo. Se verificaron las marcas del GPS cerca y lejos.

## Pendientes

Probar un joystick físico y medir rendimiento en GPU integrada. La panorámica se usa con relaciones de aspecto de 1,29 a 2,35. La cabina 3D cambia el encuadre. No hay una comparación fotográfica calibrada. La vegetación y los edificios de los alrededores siguen siendo aproximaciones.
