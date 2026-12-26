# Sur 40 · 0.8

[Jugar en el navegador](https://michettifederico.github.io/forza/)

## Valle Abierto

Seleccioná el mapa con ← → y el modo con ↑ ↓. Enter inicia. En Modo libre podés explorar la franja del valle sin reloj ni meta obligatoria. En Carrera cruzá los seis controles sobre el asfalto antes que la otra Amarok. La etapa es de punto a punto. Si omitís un control, volvés unos metros antes con dos segundos de penalización.

| Tecla | Acción |
|---|---|
| WASD o flechas | Manejar, frenar y mantener S para retroceder |
| Espacio | Freno de mano |
| Shift | Impulso. Soltá para recargar |
| Esc | Pausa y ajustes de tracción, caja, calidad, ABS, TCS, estabilidad y línea |
| Q / E | Bajar o subir marcha en manual |
| R / T | Volver a ruta (+2 s en carrera) o reiniciar |
| I | Vista exterior de cerca. Arrastrá para girar, usá la rueda para el zoom y volvé con I. La partida sigue en marcha. |
| C / V | Cambiar de vista o alternar cabina y seguimiento |
| Arrastrar | Cámara orbital en exterior y mirada lateral en cabina |
| H / L | Telemetría o línea de frenada en carrera |
| G / M / F | Calidad, sonido y pantalla completa |

En equipos integrados empezá con resolución dinámica. El perfil bajo limita el ancho a 854 píxeles y desactiva el espejo. La escala dinámica usa el tiempo entre cuadros. Los 60 FPS son un objetivo que depende del equipo. La física se integra a 120 Hz con un máximo de 150 ms por cuadro.

## Desarrollo

Serví la raíz con `python -m http.server 8000` y abrí http://localhost:8000. El sitio usa módulos ES y la copia local de Three.js. La página publicada no necesita instalar nada.

- src/core contiene estado, entrada, cámara, audio y bucle principal.
- src/vehicle integra un modelo simplificado de dos ejes con suspensión visual por rueda, y la IA.
- src/render construye terreno, vehículo, efectos y cabina. Consultá src/render/cabin para localizar cada pieza.
- src/ui contiene menú y tablero.
- src/maps define etapas. Copiá valle.js, cambiá el id y los datos, importá el archivo y sumalo a maps en registry.js. La ruta devuelve x en metros y el terreno la altura para cada estación longitudinal s. Las funciones deben aceptar muestras fuera de los extremos para los márgenes visuales. Las tres superficies definen distancias laterales crecientes, agarre, resistencia y ángulo pico en radianes. El último control determina el final. Los spawns indican s y desplazamiento lateral. El motor admite valles abiertos con una ruta por estación, sin cruces ni circuitos cerrados.
- `node test.mjs` con Node 24 ejecuta la simulación de controles y una carrera sin gráficos. Para comprobar la interfaz usá `python smoke_test.py` con Playwright, Chromium y el servidor local en puerto 8000. Se puede pasar la URL como argumento.

Los archivos game.js, interior.js y cabina.js de 0.6 quedan como referencia histórica, fuera del arranque. La portada es ilustrada. La Amarok y su comportamiento son aproximaciones independientes.
