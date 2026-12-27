# Sur 40 para Windows x64

Descargar Sur40.exe y abrirlo con doble clic. Requiere Edge o Chrome con WebGL, sin instalar otro motor. La aplicación no está firmada. El lanzador abre una ventana de aplicación con el navegador instalado. Si no encuentra ninguno de los dos en las ubicaciones habituales, intenta el navegador predeterminado.

El juego está incluido en el ejecutable. No requiere un servidor externo ni una conexión a Internet. El lanzador sirve los recursos únicamente en 127.0.0.1 con puerto y ruta aleatorios. Cierra el servidor ocho segundos después de recibir el aviso de cierre de la ventana o tras tres minutos sin señal. El almacenamiento del navegador depende del puerto y puede cambiar entre sesiones. Las referencias al modelo se conservan en [amarok.md](../docs/amarok.md).

## Recompilar

Desde la raíz con Python 3 y Go 1.24 o superior, ejecutar `python pc/build.py`. La variable GO permite elegir el binario de Go. El script regenera pc/game.zip y download/Sur40.exe sin descargar dependencias. Incluir en cada actualización el ejecutable regenerado. Para repetir la compilación original usar Go 1.24.1 y Python 3 con la misma versión de zlib.

## Verificación

Ejecutar `node repo.mjs check` y `python tests/run.py roads`. En Linux, con Playwright y Chromium, `python tests/portable.py` verifica que el ZIP del juego esté dentro del ejecutable, compila el mismo servidor para pruebas, bloquea las solicitudes ajenas al paquete, prueba el teclado y verifica que el proceso se cierre. La variable CHROMIUM selecciona el navegador. Queda por comprobar en una PC con Windows la apertura de la ventana nativa del navegador y el rendimiento de la GPU.
