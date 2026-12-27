# Sur 40 · PC y estacionamiento · 26 de diciembre de 2026

Base 3d90f44. Se conservan la caja manual, el joystick, el teclado, la cabina, el GPS y la red vial de Tandil.

- Se sumaron sedanes y compactos estacionados con siluetas, colores y luces distintas, sombras de contacto y colisión orientada. Las posiciones son sintéticas, con separación de esquinas y sin estacionamiento en rutas. Un conjunto de geometría por sector.
- El README contiene solo la descarga de Sur40.exe. Referencias previas en docs/amarok.md. Para actualizar el juego de PC hay que recompilar siguiendo pc/BUILD.md. El binario PE32+ x64 necesita Edge o Chrome y WebGL. No está firmado. La aplicación web se conserva como base del juego.
- Pruebas locales con Node y Chromium usando SwiftShader. Se compararon General Pinto y RN 226 con roads. Se verificaron repetibilidad, separación de cruces, impacto frontal y lateral y carril libre. portable.py comprobó el paquete integrado, arranque en M1, aceleración, mapa, reversa, cambio de cámara y cierre automático en Linux con solicitudes externas bloqueadas.
- No se pudo validar Windows nativo. Wine 10 abortó al inicializarse también con cmd /c ver. Pendientes probar el doble clic en Windows, un joystick físico y el rendimiento con GPU real.
