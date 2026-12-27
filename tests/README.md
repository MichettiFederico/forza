Con Node 24 ejecutá `node repo.mjs check`. Para las pruebas visuales instalá `python -m pip install playwright` y `python -m playwright install chromium`. Ejecutá `python tests/run.py` o elegí una sola prueba con `smoke`, `wheel` o `screens` como argumento. CHROMIUM permite elegir el ejecutable. Compará las seis capturas de artifacts/ con la misma versión de navegador y GPU. El volante es simulado.

## Integración continua

GitHub Actions ejecuta automáticamente `node repo.mjs check` con Node.js 24 al abrir o actualizar un pull request hacia `main`, y en cada push a `main`. Las pruebas visuales de Chromium siguen siendo locales/manuales y se documentan por separado porque dependen de navegador, GPU y entorno gráfico.

## Interior

Ejecutá `python tests/run.py cabin` para la revisión específica a 1366 × 768. Compara las vistas manual e interior3d en General Pinto, pendiente en Zarini y giro durante el cambio de primera a segunda. Comprueba que la cabina no haya vuelto a la cámara exterior por un error. La secuencia usa reloj controlado y no mide FPS. La prueba se ejecuta por separado para no alargar la suite habitual.

La prueba `cabin` incluye también la selectora automática. Ejecutá `python tests/run.py waypoint` para marcar dos puntos con el mouse, comprobar el color del destino sobre la pantalla de la cabina panorámica, reabrir el plano y cancelar. Las pruebas de Node verifican el cálculo de los marcadores y de la separación con el tráfico.
