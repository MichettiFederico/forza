# Sur 40 · Amarok V6

[Jugar en el navegador](https://michettifederico.github.io/forza/)

## Modo libre en Tandil

Entrá al modo libre para salir desde General Pinto. Pulsá **Esc**, elegí uno de los 17 destinos y usá **GPS** para llegar manejando o **Viajar** para aparecer en la calle más cercana. El Dique del Fuerte aparece junto a la avenida Doctor Osvaldo Zarini. El acceso al Cristo de las Sierras termina en el camino vehicular.

Para marcar tu propio destino, abrí el plano con **Esc**, hacé clic y volvé con **Esc** o **GPS**. La marca se ajusta a la calle más cercana. El navegador muestra un punto rojo si está a la vista o una flecha roja hacia el destino si está fuera. La distancia se mide en línea recta. La línea celeste sigue el recorrido vial cuando hay una ruta disponible. Para cancelar, abrí el plano y elegí **Quitar marca**.

## Datos y alcance

La red de calles y los polígonos de `assets/streets.js` proceden de © [colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright), bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). El relieve existente está atribuido a Mapzen y NASA SRTM. La grilla de 50 m suaviza pendientes locales. Las fachadas, la altura del agua y el mobiliario son aproximaciones.

Referencias para el [Castillo Morisco del Parque Independencia](https://www.sitiosnaturales.com/tema/183/parque-independencia) y el [Cristo de las Sierras](https://www.tandil.tur.ar/atractivo-cristo-de-las-sierras-26). La señal de acceso es ilustrativa. La escultura en la cima todavía no está modelada.

## Cabina y caja manual

La sesión siempre comienza con la caja manual de seis marchas y la vista de cabina activada. Podés alternar entre cabina y cámara exterior durante la partida.

Acelerá con W, subí con E y bajá con Q. Las reducciones que exceden el régimen permitido se bloquean. Al soltar el acelerador, el motor retiene más en marchas cortas. Durante el cambio aparece N mientras el embrague asistido está abierto. En Esc podés cambiar temporalmente a la caja automática de ocho marchas; al volver a abrir el juego, el modo manual vuelve a ser el predeterminado.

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
| H | Telemetría |
| G / M / F | Calidad, sonido y pantalla completa |

## Volante y pedales

1. Conectá el volante, abrí el juego y pulsá un botón del volante. En la partida, abrí Esc y expandí **Volante y pedales**.
2. Elegí tu dispositivo. Centrá el volante y soltá los pedales antes de asignar cada control. Elegí Dirección, girá completamente a la derecha y volvé al centro. Elegí cada pedal, pisalo a fondo y soltalo.
3. La caja manual está activada al iniciar. Asigná la leva derecha a Subir marcha y la izquierda a Bajar marcha. Si usás palanca en H, asigná las posiciones que se registren como botones.
4. Las asignaciones se guardan en este navegador por dispositivo. El teclado sigue disponible. El embrague es asistido y no admite pedal independiente, punto muerto seleccionable ni retorno de fuerza.

Hace falta que el navegador exponga el dispositivo y sus ejes o botones mediante Gamepad API.

## Desarrollo

Serví la raíz con `python -m http.server 8000` y abrí http://localhost:8000. El sitio usa módulos ES y la copia local de Three.js.

- `src/core` contiene estado, entrada, cámara, audio y bucle principal.
- `src/vehicle` integra el modelo de dos ejes, la suspensión visual y la IA.
- `src/render` construye el terreno, la Amarok, los efectos y la cabina.
- `src/ui` contiene el menú y el tablero.
- `src/maps/urban.js` define el único escenario activo.

Con Node 24 ejecutá `node repo.mjs check`. Para pruebas visuales y de volante consultá [tests](tests/README.md).

La Amarok y su comportamiento son aproximaciones independientes.
