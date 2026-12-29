# Sur 40 · Exterior de la Amarok · 29 de diciembre de 2026

Base f39cc7d en main. El modelo del jugador y el de tránsito comparten las modificaciones.

- Se separaron los cristales laterales y los marcos de las puertas. El tinte cambia detrás del pilar central. Los bordes y las resistencias de la luneta siguen la curvatura de cada vidrio. Se conservan 1280 triángulos de vidrio antes de deformar la carrocería.
- Se modelaron la barra curvada de la caja, los rieles del techo con sus apoyos y el enganche con bocha y argollas. Se ajustaron los emblemas.
- Pruebas en Linux con Chromium 133 y SwiftShader. node repo.mjs check, control de simetría y normales de las ventanillas y comparación con tests/exterior.py en General Pinto de frente, atrás, perfil y tránsito.
- Portátil Windows x64 con Go 1.24.1. tests/portable.py verificó teclado, funcionamiento local y cierre. Se cotejaron los 83 archivos con el paquete final recomprimido con Zopfli y se comprobó su inclusión en el ejecutable.
- Pendientes de validación en Windows nativo y GPU física. Revisar la continuidad entre el capó, los guardabarros y la parte superior de los faros.
