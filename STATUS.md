# Sur 40 · General Pinto y plaza · 28 de diciembre de 2026

Base bb313b5. Versión jugable para PC con Three.js en main. La migración a Unreal sigue separada.

- Árboles de vereda con tronco ensanchado, corteza procedural, canteros y plantas. Bancos y canteros usan el lote de detalles cercanos. Ubicaciones ilustrativas, sin colisiones nuevas. El asfalto refleja luz según la pendiente, la vista, el grano y la sombra.
- Pasaron node repo.mjs check, node tests/scenery.mjs y las tomas de General Pinto y RN 226 en Chromium 137 con SwiftShader. Se compararon las mismas cámaras antes y después. Se recompiló download/Sur40.exe con Go 1.24.1. tests/portable.py verificó el ZIP integrado y el servidor en Linux sin solicitudes externas, teclado, mapa, reversa, cámara y cierre.
- Pendientes Windows nativo, joystick físico y rendimiento en GPU real. El ejecutable no está firmado. Próximo foco visual sugerido en la repetición de arbustos de la RN 226, fachadas, sombras y materiales de los vehículos. El aspecto sigue estilizado.
