# Sur 40 · Versión 0.6

Descargá el ZIP del repositorio, extraelo completo y abrí **index.html** en Chrome o Edge con WebGL habilitado. No requiere internet. La portada es una ilustración. La pista y las camionetas se dibujan en tiempo real con Three.js.

## Dos rutas de 5 km

Elegí la ruta con ← y → o con los botones del menú. **Paso del Lago** tiene asfalto seco al atardecer. En **Bosque de Niebla** hay curvas diferentes, desniveles y lluvia. Frená antes de doblar porque el agarre disminuye. Cada ruta guarda su propio récord.

## Elegí cómo correr

- **Duelo en ruta** — Ganale a la pickup naranja en una carrera de 5 km. El rival sigue su carril y regula la velocidad según las curvas. El minimapa lo señala en naranja.
- **Contrarreloj** — Cruzá los cinco controles para registrar tu mejor marca local. Cada parcial se compara con la mejor carrera completa. La diferencia negativa indica que vas más rápido.
- **Paseo** — Llegá al mirador sin rival, cronómetro visible ni cambios en el récord.

Usá las flechas arriba y abajo para elegir y Enter para entrar. También podés hacer clic. Acelerá para empezar.

| Control | Acción |
| --- | --- |
| W / S o ↑ / ↓ | Acelerar / frenar y retroceder |
| A / D o ← / → | Doblar con asistencia |
| Espacio | Freno de mano |
| H | Mostrar u ocultar la referencia de tu mejor contrarreloj |
| L | Mostrar u ocultar la guía de curvas |
| C | Alternar entre seguimiento, panorámica, capó y cabina |
| V | Entrar a la cabina o volver a la cámara de seguimiento |
| Arrastrar con el mouse | Mirar a los costados en cabina. Soltá para volver al centro |
| R | Reubicar la pickup con dos segundos de recargo |
| T | Reiniciar el tramo |
| Esc | Pausar, continuar o volver al inicio desde el menú |
| G | Calidad automática, liviana o alta |
| M / F | Silenciar / pantalla completa |

Las flechas turquesa señalan el trazado sugerido. Las naranjas recomiendan frenar. En equipos con gráficos integrados, usá **G** hasta ver **LIVIANO**. El juego intenta guardar la calidad y los tiempos en el navegador.

## Cómo interpretar la contrarreloj

Al mejorar tu marca se guarda una muestra de posición cada 5 metros. En el próximo intento el indicador de tiempo compara tu avance con la mejor pasada a la misma distancia. La camioneta celeste se ve cuando está adelante y cerca. No tiene colisiones. En calidad liviana se conservan el indicador y el punto del minimapa. Si tenés un récord de una versión anterior, su trayectoria estará disponible al superarlo.

Al llegar, la tabla muestra el tiempo de cada tramo y la diferencia respecto del mismo tramo de tu anterior récord. En duelo se indica el acumulado. Los tiempos de paseo y duelo no reemplazan los de contrarreloj.

## Conducción y cabina

La dirección responde a la velocidad, al frenado y a la superficie. En el bosque, frená antes de girar y acelerá al salir de la curva. Para dar marcha atrás mantené S o ↓ durante un instante después de detenerte.

La primera partida arranca en cabina y el juego recuerda la cámara elegida. El volante, los instrumentos y el navegador están integrados en el tablero 3D. Los limpiaparabrisas se activan con la lluvia. El retrovisor actualiza la vista trasera unas diez veces por segundo. Para reducir el consumo, deja de dibujar la vista en calidad liviana y cuando la resolución automática baja a 800 píxeles de ancho.

## Desarrollo

cabina.js modela el interior y los instrumentos. interior.js gestiona efectos de lluvia. superficies.js contiene las texturas de pasto y asfalto. El archivo game.js contiene la física arcade, el rival, la pista y el sonido sintetizado. paisaje.js incluye las texturas de vegetación y rocas. El terreno tiene desniveles y límites laterales. Es un recorrido cerrado de punto a punto. La representación de la Amarok y las prestaciones son aproximadas. Proyecto independiente sin afiliación con Volkswagen ni Forza.

Para crear un HTML autónomo ejecutá `python build.py`. Para las pruebas opcionales instalá Playwright para Python y su Chromium y ejecutá `python smoke_test.py`. Podés definir CHROMIUM con la ruta de un navegador ya instalado. La prueba usa una sesión aislada. Comprueba ambos recorridos y los tres modos, la referencia y la recuperación. Guarda capturas locales con los prefijos sur40-test y forest-.

Three.js se distribuye bajo la licencia MIT de THREE-LICENSE.
