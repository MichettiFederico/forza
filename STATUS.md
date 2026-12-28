# Sur 40 · Asfalto de Tandil · 28 de diciembre de 2026

Base bc55974 en main. Se conserva la versión Three.js para PC y la rama de Unreal separada.

- Asfalto en dos escalas con textura generada, reflejos de cielo y sol, grietas, sellado, desgaste de pintura, polvo y hojas. Los parches siguen los datos de contacto de los neumáticos. El detalle se repinta al cambiar de celda de 16 m. Cordones de hormigón con tonos distintos, arbolado alrededor de la plaza y vegetación agrupada en las banquinas. Marcas, árboles y reparaciones son ilustrativos. Sin cambios de física ni trazado.
- En Linux con Chromium y SwiftShader se compararon las mismas tomas de General Pinto y RN 226. Node verificó 84 rutas. tests/road_surface.py comprobó la continuidad en dos cambios de celda y la repetibilidad al regresar. Go 1.24.1 recompiló Sur40.exe. Se verificó la inclusión de la textura y de los tres módulos del motor en el ZIP integrado.
- Pendientes la apertura nativa en Windows y medir el rendimiento en GPU real. El ejecutable no está firmado. El paisaje todavía muestra superficies planas y fachadas repetidas a distancia. La cabina frontal y el interior lateral 3D siguen utilizando materiales distintos.
