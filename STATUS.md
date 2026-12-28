# Sur 40 · Fachadas y vegetación · 28 de diciembre de 2026

Base eff9ecb en main. Se conserva Three.js para PC y la rama Unreal separada.

- Nuevas medianeras de ladrillo y revoque, huecos en puertas y ventanas residenciales, marcos, desagües, sombras bajo balcones y proyección de la máscara solar sobre los muros. El arbolado urbano usa texturas propias, ramas secundarias y copas en capas. El pasto y los arbustos tienen celdas separadas. Se añadieron canteros de plaza y vegetación en laterales libres. Los edificios y árboles individuales son ilustrativos.
- Pruebas locales con Node y Chromium sobre SwiftShader. Se compararon las tomas de General Pinto y RN 226. Pasaron 512 casos de fachadas, comprobación de los sectores de la textura vegetal, sombras y 87 rutas de recursos. Se convirtió andes.png a WebP sin pérdida y se verificó la igualdad de los píxeles. Se recompiló el ejecutable con Go 1.24.1 y se comprobó el contenido del ZIP integrado.
- Aún se repiten algunas medianeras y las copas combinan geometría con planos texturados. Pendientes medir el rendimiento en GPU física y probar el ejecutable sin firma en Windows nativo.
