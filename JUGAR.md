# Sur 40 · Amarok V6

[Jugar en el navegador](https://michettifederico.github.io/forza/)

## Modo libre en Tandil

Para ver la camioneta completa, pulsá **I** o **L3**. Arrastrá el mouse o mové el stick derecho para girar la cámara. Usá la rueda del mouse para acercarte. Volvé con **I** o **L3**.

Pulsá Enter con teclado o A / ✕ con joystick para salir desde General Pinto. Pulsá **Esc o Start**, elegí uno de los 17 destinos y usá **GPS** para llegar manejando o **Viajar** para aparecer en la calle más cercana. El Dique del Fuerte aparece junto a la avenida Doctor Osvaldo Zarini. El acceso al Cristo de las Sierras termina en el camino vehicular.

Para marcar tu propio destino, abrí el plano con **Esc o Start**, hacé clic y volvé con **Esc o Start** o **GPS**. La marca se ajusta a la calle más cercana. El navegador muestra un punto rojo si está a la vista o una flecha roja hacia el destino si está fuera. La distancia se mide en línea recta. La línea celeste sigue el recorrido vial cuando hay una ruta disponible. Para cancelar, abrí el plano y elegí **Quitar marca**.

## Datos y alcance

La red de calles y los polígonos de `assets/streets.js` proceden de © [colaboradores de OpenStreetMap](https://www.openstreetmap.org/copyright), bajo [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). El relieve existente está atribuido a Mapzen y NASA SRTM. La grilla de 50 m suaviza pendientes locales. Las fachadas, la altura del agua y el mobiliario son aproximaciones.

Referencias para el [Castillo Morisco del Parque Independencia](https://www.sitiosnaturales.com/tema/183/parque-independencia) y el [Cristo de las Sierras](https://www.tandil.tur.ar/atractivo-cristo-de-las-sierras-26). La señal de acceso es ilustrativa. La escultura en la cima todavía no está modelada.

Las calles, los cruces y las rutas usan la misma red. Los cordones, las demarcaciones, los parches, los postes reflectantes y las banquinas son aproximaciones generadas en el juego. Al pasar la línea blanca de una ruta disminuye el agarre y aumenta la resistencia de forma gradual.

## Amarok manual, teclado y joystick

La partida empieza en primera con caja manual de seis marchas, embrague asistido y cabina panorámica. Cuando pasás un cambio se mueve la palanca en H y se acciona el pedal de embrague. El tablero muestra N durante el paso por punto muerto y resalta la marcha nueva. El indicador superior muestra la transición, por ejemplo M1 → M2. La caja bloquea los rebajes que excederían el régimen permitido.

Podés jugar sin conectar ningún mando. Si se desconecta un joystick, se abre el mapa una vez y podés seguir con Esc y el teclado.

| Teclado | Acción |
| --- | --- |
| Enter | Iniciar |
| W / ↑ | Acelerar |
| E / Q | Subir / bajar marcha |
| S / ↓ | Frenar y mantener para retroceder |
| A y D / ← y → | Doblar |
| Espacio | Freno de mano |
| R | Reubicar la Amarok |
| V | Alternar cabina y exterior |
| Esc | Abrir o cerrar el mapa |

El joystick requiere que el navegador lo reconozca con el mapeo estándar de Gamepad API.

| Control Xbox / PlayStation | Acción |
| --- | --- |
| Stick izquierdo | Dirección |
| RT / R2 | Acelerar |
| RB / R1 | Subir marcha |
| LB / L1 | Bajar marcha |
| LT / L2 | Frenar y mantener después de detenerse para retroceder |
| A / ✕ | Freno de mano durante la conducción |
| B / ○ | Reubicar la camioneta |
| Y / △ | Alternar entre cabina y exterior |
| Stick derecho | Mirar alrededor |
| L3 | Entrar o salir de la inspección |
| Start / Options | Abrir o cerrar el mapa |

En el mapa, mové el cursor con el stick izquierdo o elegí un destino con la cruceta. A / ✕ activa el GPS, X / □ viaja al destino seleccionado, Y / △ cambia la escala y LB / L1 quita la marca. También podés usar Esc y el mouse para el mapa.

La vista panorámica usa una imagen con capas móviles y la palanca manual animada. Al mirar hacia los costados se usa la cabina 3D. La panorámica requiere una relación de pantalla entre 1,29 y 2,35.

## Desarrollo

Serví la raíz con `python -m http.server 8000` y abrí http://localhost:8000. El sitio usa módulos ES y la copia local de Three.js.

- `src/core` contiene estado, entrada, cámara, audio y bucle principal.
- `src/vehicle` integra el modelo de dos ejes, la suspensión visual y la IA.
- `src/render` construye el terreno, la Amarok, los efectos y la cabina.
- `src/ui` contiene el menú y el tablero.
- `src/maps/urban.js` define el único escenario activo.

Con Node 24 ejecutá `node repo.mjs check`. Para pruebas visuales y de joystick consultá [tests](tests/README.md).

La Amarok y su comportamiento son aproximaciones independientes.
