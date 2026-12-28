# Sur 40 · Exterior de la Amarok · 28 de diciembre de 2026

Base 5d6b3dc en main. Se conserva la edición web y portátil en Three.js y el trabajo separado en Unreal.

- Referencia visual argentina V6 MY25 en docs/amarok.md. Se corrigieron sombras diagonales en la chapa, se modelaron las puertas y la caída del guardabarros delantero, se ajustaron parrilla, ópticas, emblemas, llantas y neumáticos. La pintura y los vidrios comparten un panorama con recursos del juego y las fachadas se agregan solo en mapas urbanos. Se mantienen las medidas de ruedas, los ejes y la transmisión.
- Pruebas con node repo.mjs check (87 rutas), inspección exterior en Chromium con SwiftShader y comparación de vistas fijas. Ejecutable recompilado con Go 1.24.1. Se comprobó el código del ZIP integrado, el arranque local sin red, el teclado, el mapa, las cámaras, la marcha atrás y el cierre con tests/portable.py en Linux.
- El panorama aproxima reflejos y no captura objetos vecinos en tiempo real. Faltan afinar las uniones del frente y la forma de los pasos de rueda, medir en GPU física y validar el ejecutable sin firma en Windows.
