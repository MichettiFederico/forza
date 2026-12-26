Con Node 24 ejecutá `node repo.mjs check`. Para las pruebas visuales instalá `python -m pip install playwright` y `python -m playwright install chromium`. Ejecutá `python tests/run.py` o elegí una sola prueba con `smoke`, `wheel` o `screens` como argumento. CHROMIUM permite elegir el ejecutable. Compará las seis capturas de artifacts/ con la misma versión de navegador y GPU. El volante es simulado.

## Integración continua

GitHub Actions ejecuta automáticamente `node repo.mjs check` con Node.js 24 al abrir o actualizar un pull request hacia `main`, y en cada push a `main`. Las pruebas visuales de Chromium siguen siendo locales/manuales y se documentan por separado porque dependen de navegador, GPU y entorno gráfico.
