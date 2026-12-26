# Sur 40 · Amarok V6

[Jugar en el navegador](https://michettifederico.github.io/forza/)

## Un solo lugar: Dique del Fuerte, Tandil

El juego abre directamente en el Dique del Fuerte. Ya no hay que elegir un mapa ni una ubicación: el escenario es fijo y se puede entrar directamente a **Modo libre** o **Carrera**.

En **Modo libre** recorré la costa del dique sin reloj ni meta. En **Carrera** cruzá los seis controles y competí contra la otra Amarok. El recorrido tiene aproximadamente 2,4 km, con sierras, lago, muelles y un tramo sobre el murallón.

En **Modo libre** podés seguir manejando más allá de los 2,4 km y salir del asfalto; el terreno y la vegetación se generan a medida que avanzás, también al retroceder. No hay un borde invisible del mapa. El guardarraíl junto al lago y el talud rocoso del lado opuesto funcionan como obstáculos físicos y provocan choques. En **Carrera**, en cambio, se mantiene el recorrido y la meta de la etapa.

## Cabina y caja manual

La sesión siempre comienza con la caja manual de seis marchas y la vista de cabina activada, tanto en Modo libre como en Carrera. Podés alternar entre cabina y cámara exterior durante la partida.

Acelerá con W, subí con E y bajá con Q. Las reducciones que exceden el régimen permitido se bloquean. El embrague es asistido. En Esc podés cambiar temporalmente a la caja automática de ocho marchas; al volver a abrir el juego, el modo manual vuelve a ser el predeterminado.

La vista panorámica manual combina una imagen de alta resolución con instrumentos, volante y palanca animados sobre el recorrido 3D. Arrastrá para mirar alrededor. En Esc podés desactivar la panorámica y usar la cámara 3D de la cabina.

## Controles

| Tecla | Acción |
|---|---|
| WASD o flechas | Manejar, frenar y mantener S para retroceder |
| Espacio | Freno de mano |
| Shift | Impulso. Soltá para recargar |
| Esc | Pausa y ajustes |
| Q / E | Bajar o subir marcha en manual |
| R / T | Volver a ruta o reiniciar |
| I | Vista exterior de cerca. Arrastrá para girar y usá la rueda para el zoom |
| C / V | Cambiar de vista o alternar cabina y seguimiento |
| Arrastrar | Cámara orbital en exterior y mirada lateral en cabina |
| H / L | Telemetría o línea de frenada en carrera |
| G / M / F | Calidad, sonido y pantalla completa |

## Volante y pedales

1. Conectá el volante, abrí el juego y pulsá un botón del volante. En la partida, abrí Esc y expandí **Volante y pedales**.
2. Elegí tu dispositivo. Centrá el volante y soltá los pedales antes de asignar cada control. Elegí Dirección, girá completamente a la derecha y volvé al centro. Elegí cada pedal, pisalo a fondo y soltalo.
3. La caja manual está activada al iniciar. Asigná la leva derecha a Subir marcha y la izquierda a Bajar marcha. Si usás palanca en H, asigná las posiciones que se registren como botones.
4. Las asignaciones se guardan en este navegador por dispositivo. El teclado sigue disponible. El embrague es asistido y no admite pedal independiente, punto muerto ni retorno de fuerza.

Hace falta que el navegador exponga el dispositivo y sus ejes o botones mediante Gamepad API.

## Desarrollo

Serví la raíz con `python -m http.server 8000` y abrí http://localhost:8000. El sitio usa módulos ES y la copia local de Three.js.

- `src/core` contiene estado, entrada, cámara, audio y bucle principal.
- `src/vehicle` integra el modelo de dos ejes, la suspensión visual y la IA.
- `src/render` construye el terreno, la Amarok, los efectos y la cabina.
- `src/ui` contiene el menú y el tablero.
- `src/maps/dique.js` define el único escenario activo.

Con Node 24 ejecutá `node repo.mjs check`. Para pruebas visuales y de volante consultá [tests](tests/README.md).

La Amarok y su comportamiento son aproximaciones independientes.
