# Sur 40 · Cabina panorámica · 28 de diciembre de 2026

Base 7dafd52 en main. Se conserva la versión Three.js para PC y la rama Unreal por separado.

- Nueva textura frontal de la Amarok manual derivada del recurso previo, con cuero, costuras, reflejos y luz cálida. Los pilares superiores usan una sección de la tela. La sombra sobre las superficies cálidas varía con el rumbo y la lluvia. El aro gira junto con los mandos. Se actualizaron los relojes, el vidrio del navegador y la palanca.
- La iluminación lateral está parcialmente incorporada a la textura. Las sombras no se proyectan desde los edificios. El giro de cámara a los lados sigue mostrando el interior 3D anterior. Pendiente igualar sus materiales con la vista frontal.
- Pruebas en Linux con Chromium y SwiftShader. Comparación desde General Pinto, giro en Zarini, caja manual, teclado y funcionamiento sin conexión. Node verificó 83 rutas. Se recompiló Sur40.exe con Go 1.24.1. tests/panorama.py prueba los recursos integrados sin WebGL. Pendientes Windows nativo, mando físico y GPU real. El ejecutable no está firmado.
