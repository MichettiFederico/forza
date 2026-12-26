# Estado del proyecto

La versión publicada en `main` incluye el interior OEM de la Amarok V6, pedales articulados, vibración de cabina vinculada al motor, instrumental con carga del motor, curva de par turbodiésel, RPM relacionadas con la marcha, agarre sensible a la carga y respuesta amortiguada de la carrocería.

Se conservan las decisiones de producto:
- Una sola ubicación jugable: Dique del Fuerte, Tandil.
- Caja manual de seis marchas y cámara interior como valores predeterminados.
- Modo libre sin límites invisibles; los obstáculos físicos y las colisiones del entorno sí detienen el vehículo.
- Las reglas de carrera permanecen separadas del modo libre.

## Validación

- `node repo.mjs check`: verificación local de dependencias y pruebas deterministas de física.
- `python tests/run.py`: pruebas visuales en Chromium; requieren Playwright y un navegador instalado.
- La automatización de GitHub Actions ejecuta la verificación determinista en cada push a `main` y en cada pull request.
- La prueba visual con Chromium sigue siendo una comprobación separada; no se considera aprobada hasta ejecutarla y revisar sus capturas.

## Pendientes técnicos

1. Validar el comportamiento visual y la estabilidad de FPS en equipos modestos.
2. Mejorar la suspensión con movimiento independiente por rueda y comprobarla en terreno irregular.
3. Seguir ajustando la respuesta de motor, embrague y transmisión con pruebas de conducción.
4. Mejorar el ambiente del Dique (vegetación, costa, edificios, agua y reflejos) sin agregar ubicaciones seleccionables.
5. Sustituir gradualmente el audio procedural por muestras apropiadas, manteniendo una alternativa liviana.

Última actualización: incorporación de verificación continua y documentación alineada con el código publicado.
