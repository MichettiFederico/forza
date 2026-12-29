# Pruebas

Con Node 24 ejecutá `node repo.mjs check`. GitHub Actions ejecuta esta verificación en los cambios de main. Incluye la transición de agarre al cruzar la línea de banquina en la RN 226, los cruces y la lógica interna de ambas transmisiones.

Para Chromium instalá Playwright con `python -m pip install playwright` y `python -m playwright install chromium`. La variable CHROMIUM permite elegir un ejecutable. Ejecutá `python tests/run.py` para transmission, start, keyboard, smoke, wheel y screens, o agregá el nombre de una prueba individual. Salvo start, exterior y keyboard, usan la API de joystick simulada en tests/pad.py y arrancan con preferencias antiguas para verificar la nueva configuración.

- transmission comprueba la ausencia del selector, la secuencia M1 → N → M2 en la cabina, Q/E y LB/RB con joystick simulado.
- start comprueba el clic en Jugar y un toque antes de completar la descarga de los módulos. Verifica que se llegue a General Pinto en M1.
- keyboard comprueba inicio, aceleración, mapa, reversa y cámara sin Gamepad API.
- roads guarda solo ciudad.png desde la cabina y rn226.png desde atrás. Para comparar el pavimento, ejecutá `python tests/run.py roads` antes y después de cada cambio y conservá las capturas anteriores fuera de artifacts.
- exterior abre la inspección con I, prueba el arrastre y captura frente, perfil, parte trasera y una unidad de tránsito en General Pinto con reloj y semilla fijos.
- smoke comprueba arranque, caja manual, mapa, viaje, aceleración y recuperación con teclado al desconectar el joystick.
- wheel conserva el nombre histórico. Verifica que el juego ignore un volante, acepta un joystick, marca y borra un destino y entra en reversa.
- screens genera siete capturas con reloj fijo, incluida la RN 226. Compará artifacts/ con la misma GPU y navegador.
- cabin verifica la manual panorámica, la pendiente, el giro y la vista lateral 3D.
- waypoint comprueba dos marcas del GPS en la panorámica y su eliminación desde el mapa.

Las capturas y los controles simulados no miden FPS ni sustituyen una prueba con un joystick físico.

- `python tests/road_surface.py` comprueba dos cruces de la cuadrícula de detalle del pavimento en Chromium. Verifica que no se regenera el mapa dentro de una misma celda, compara la opacidad del área en común y exige el mismo dibujo al volver al punto inicial. Fuerza lectura frecuente para que Chromium no cambie de rasterizador en mitad de la comparación de píxeles.

Con `python tests/run.py bodywork` se comprueban índices, atributos finitos y errores de WebGL del modelo real en un estudio aislado. Compará las siete vistas del exterior con la misma versión de Chromium. Para verificar los reflejos de la calle y el tránsito usá también `exterior`.

La prueba `bodywork` coloca un panel fuera del campo de visión y verifica que cambiarlo de rojo a azul altere los píxeles reflejados en la camioneta. El recuento mide la respuesta de los materiales en una escena controlada. No es una medida de realismo ni de FPS.

La prueba `node tests/reflections.mjs`, incluida en `node repo.mjs check`, comprueba las direcciones y la cantidad de capturas, el cambio de calidad, los saltos de posición y la restauración del renderizador tras un error.
