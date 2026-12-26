# Sur 40 · 0.12

[Jugar en el navegador](https://michettifederico.github.io/forza/)

## Tandil · Ciudad

Elegí **Tandil · Ciudad → Modo libre**. Salís en General Pinto junto a Plaza Independencia. Podés doblar en las esquinas y recorrer la red sin controles de carrera. Las carreras siguen disponibles en los otros tres mapas.

En **Esc** abrís el plano orientado al norte. Elegí uno de los 17 destinos o hacé clic en el plano para seleccionar una vía cercana. **GPS** traza el recorrido y **Viajar** te lleva al punto. Con **±** alternás entre el centro y la zona ampliada. **R** te reubica sobre la calle y **T** vuelve al punto de partida. Las vías de sentido único se consideran en el GPS y el tránsito.

El mapa abarca aproximadamente 15,6 × 16,4 km de Tandil y alrededores. Incluye unos 1.047 km de ejes viales, con calzadas separadas, calles de servicio y caminos rurales. Los nombres y el trazado provienen de cartografía abierta y pueden tener omisiones. Las fachadas, veredas, anchos, arbolado y monumentos son recreaciones. No se reproducen todas las propiedades, cruces a distinto nivel ni restricciones de giro. El juego mantiene la camioneta cerca de la red vial. No uses el GPS simulado para navegación real.

### Datos y licencias

- Geometría de vías, nombres y polígonos © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright). La base derivada [streets.js](src/maps/streets.js) se ofrece bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Se combinaron 30 extractos de la API de OSM. Se filtraron vías, se redondearon coordenadas a metros y se proyectaron alrededor de latitud −37,328 y longitud −59,137.
- Altimetría aproximada de [Mapzen Terrain Tiles](https://registry.opendata.aws/terrain-tiles/) en formato Terrarium, nivel 12, suavizada y remuestreada cada 50 m. SRTM data courtesy of the U.S. Geological Survey. [Fuentes y atribución](https://github.com/tilezen/joerd/blob/master/docs/attribution.md).
- Las imágenes de la galería de Tandil se usaron como referencia visual. El juego no distribuye fotografías de Adobe Stock ni mosaicos de Google Maps.

## Cabina manual

La caja manual de seis marchas usa embrague asistido. Acelerá con W, subí con E y bajá con Q. Las reducciones que exceden el régimen permitido se bloquean. Mantené S al detenerte para retroceder. En Esc podés volver a la automática de ocho marchas.

Con V entrás a la cabina. La vista panorámica manual combina una imagen de alta resolución con instrumentos, volante y palanca animados sobre el recorrido 3D. Arrastrá para mirar alrededor con la cámara 3D. Para mantener esa cámara desmarcá la vista panorámica en Esc.

## Recorridos

**Dique del Fuerte** es una interpretación libre de la costa de Tandil. Son 2,4 km entre sierras, con el lago a la derecha, el surtidor, muelles y un tramo sobre el murallón. En modo libre hay tránsito en ambos sentidos. En carrera competís mano a mano.

**Tandil · Sierras** es un recorrido ficticio de 3,6 km inspirado en la ciudad. Se maneja por una avenida con comercios, una plaza y una torre con reloj. Las calles laterales son escenografía. Hay tránsito de Amarok en ambos sentidos, también durante la carrera. En **Valle Abierto** son 5 km y el tránsito se activa en modo libre. La carrera del valle mantiene el duelo sin tránsito.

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

## Imagen y volante

Ultra reemplaza al perfil Alta. En una partida sin ajustes previos se inicia en Ultra. Con G cambiás el perfil y la selección se guarda. Ultra intenta renderizar al doble del ancho y alto de la ventana o a la escala de pantalla si es mayor. Respeta el límite de WebGL y un máximo de 16,78 millones de píxeles. El retrovisor pasa a 1056 × 300 con hasta 30 actualizaciones por segundo y el terreno usa el filtrado anisotrópico máximo disponible. Puede bajar el rendimiento en gráficas integradas.

1. Conectá el volante, abrí el juego y pulsá un botón del volante. En la partida, abrí Esc y expandí **Volante y pedales**.
2. Elegí tu dispositivo. Si figura como estándar, probá el giro y los pedales en los indicadores. Para equipos sin asignación o con otro orden, centrá el volante y soltá los pedales. Elegí Dirección, girá completamente a la derecha y volvé al centro. Elegí cada pedal, pisalo a fondo y soltalo.
3. Activá **Caja manual**. Elegí Subir marcha y pulsá la leva derecha. Hacé lo mismo con Bajar marcha y la izquierda. Si usás una palanca en H, asigná las posiciones que se registren como botones, con la palanca en el centro antes de cada asignación. Admite seis marchas hacia adelante. Al mover la palanca al centro se conserva la última marcha. El embrague es asistido y no admite pedal independiente, punto muerto ni retorno de fuerza.
4. Las asignaciones se guardan en este navegador por dispositivo. El teclado sigue disponible. El pedal de freno detiene la camioneta. Mantené S para retroceder.

Hace falta que el navegador exponga el dispositivo y sus ejes o botones mediante Gamepad API. Para probar los controles simulados, ejecutá `python wheel_test.py` con el mismo servidor que para la prueba de interfaz.
