# Sur 40 · Paso del Lago

Descargá el ZIP del repositorio, extraelo completo y abrí **index.html** en Chrome o Edge con WebGL habilitado. No requiere internet. La portada es una ilustración. La pista y las camionetas se dibujan en tiempo real con Three.js.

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
| L | Mostrar u ocultar la guía de curvas |
| C | Cambiar entre tres cámaras |
| R | Reubicar la pickup con dos segundos de recargo |
| T | Reiniciar el tramo |
| Esc | Pausar, continuar o volver al inicio desde el menú |
| G | Calidad automática, liviana o alta |
| M / F | Silenciar / pantalla completa |

Las flechas turquesa señalan el trazado sugerido. Las naranjas recomiendan frenar. En equipos con gráficos integrados, usá **G** hasta ver **LIVIANO**. El juego intenta guardar la calidad y los tiempos en el navegador.

## Desarrollo

El archivo game.js contiene la física arcade, el rival, la pista y el sonido sintetizado. paisaje.js incluye las texturas de vegetación y rocas. El terreno tiene desniveles y límites laterales. Es un recorrido cerrado de punto a punto. La representación de la Amarok y las prestaciones son aproximadas. Proyecto independiente sin afiliación con Volkswagen ni Forza.

Para crear un HTML autónomo ejecutá `python build.py`. Para las pruebas opcionales instalá Playwright para Python y su Chromium y ejecutá `python smoke_test.py`. Podés definir CHROMIUM con la ruta de un navegador ya instalado. La prueba usa una sesión aislada y guarda sur40-test.png.

Three.js se distribuye bajo la licencia MIT de THREE-LICENSE.
