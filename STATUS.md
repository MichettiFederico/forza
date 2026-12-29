# Sur 40 · Cristales y ópticas de la Amarok · 28 de diciembre de 2026

Base e2d5efc de main. Web y portátil de Windows x64.

- Se modelaron caras curvas de los faros y pilotos que envuelven las esquinas. Usan el atlas local optics.webp con un material de respaldo durante la carga. Las bandas LED conservan el control de frenado. Las formas y los reflectores son una aproximación artística.
- Se curvaron los vidrios con el perímetro fijo y se diferenciaron los tintes delantero y trasero. Los cromados reflejan el entorno con otro acabado. En inspección Ultra la captura del entorno subió de 192 a 384 píxeles por cara. En marcha se conserva el panorama aproximado.
- Se ajustaron guardabarros, parrilla, espejos, manijas y molduras. Se añadieron discos de freno texturados, válvulas, bulones y una lona de caja con tensión y costuras.
- Pruebas con node repo.mjs check, Chromium y SwiftShader en Linux. Comparación de frente, perfil, trasera y tránsito con tests/run.py exterior. Prueba del contenido del portátil con tests/portable.py. Compilación Go 1.24.1 y DEFLATE adicional con Zopfli.
- Pendientes de validación en Windows nativo y GPU física. Revisar en futuras pasadas el espesor de los pilares y la correspondencia de las ópticas con el modelo de serie.
