# Sur 40 · Exterior de la Amarok · 28 de diciembre de 2026

Base 712f3dd de main. Web y portátil de Windows x64.

- Se suavizaron los cuatro guardabarros y el capó, se estampó el portón y se modelaron revestimientos interiores de rueda. Los neumáticos llevan inscripción 255/60 R18. Se revisaron los reflectores, antinieblas, protector inferior y sombras de contacto.
- En inspección con calidad 2 o 3 se captura el entorno desde la camioneta sin incluir su propia carrocería. Se reutiliza al girar la cámara. En marcha se conserva el panorama aproximado. Las dos camionetas más próximas comparten geometría con el jugador hasta 26 m en Ultra. En calidad baja se mantiene la versión simplificada.
- node repo.mjs check incluye tests/convoy.mjs. Comprobación visual en Chromium con las cuatro cámaras de exterior y arranque sin red con tests/portable.py en Linux y SwiftShader. Compilación Go 1.24.1 con compresión DEFLATE adicional mediante Zopfli y verificación de los 83 archivos descomprimidos.
- Pendientes de medición en Windows nativo y GPU física. El modelo sigue siendo una aproximación. Revisar la transición entre ópticas y guardabarros, las juntas de puertas y la precisión de los reflejos fuera del modo inspección.
