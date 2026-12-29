# Sur 40 · Frente de la Amarok · 29 de diciembre de 2026

Base 55e164d de main. Web y portátil de Windows x64.

- El capó y los guardabarros comparten perfiles transversales, rebordes y juntas. Se retiraron las piezas que atravesaban el frente. Los faros y la barra central tienen guías de luz separadas.
- Se ajustaron los brazos y escobillas al parabrisas y se modelaron emblemas en relieve, tapas y sensores del paragolpes. La imagen usada para los reflejos en marcha tiene una transición entre extremos para evitar la línea vertical sobre el capó.
- Chromium 133 con SwiftShader en Linux. Se compararon cuatro primeros planos con la nueva prueba bodywork y cuatro ángulos en General Pinto con exterior. El intento inicial de referencia superó los 300 segundos. La prueba ahora evita repetir el mismo render cuando el reloj y la vista quedan fijos.
- node repo.mjs check verificó 89 rutas. Se recompiló Sur40.exe con Go 1.24.1 y DEFLATE adicional con Zopfli. Se comprobó el ZIP incrustado y el servidor de prueba entregó los 83 archivos sin diferencias de contenido.
- Falta comprobar la apertura nativa en Windows y el rendimiento con GPU física. Todavía se percibe una transición abrupta en la base del pilar delantero y el borde inferior de los faros requiere ajuste.
