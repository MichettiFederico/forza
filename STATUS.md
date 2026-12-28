# Sur 40 · Autos estacionados · 28 de diciembre de 2026

Base 520b1b7 en main. Se conserva la versión jugable para PC de Three.js y la rama Unreal separada.

- Se revisaron la silueta de los compactos y sedanes, el perfil de las ventanillas, el techo, los paragolpes, los reflejos y las sombras bajo las cubiertas. Las llantas, los discos y las ópticas usan una textura generada compartida. Las patentes ficticias se conservan. Las dimensiones máximas y las colisiones se mantienen.
- Chromium con SwiftShader permitió comparar tomas fijas de los autos y General Pinto desde la Amarok. tests/parked.py verifica que no se mezcle la textura de las ruedas con las luces y la patente. tests/scenery.mjs comprueba las coordenadas de las ópticas, la geometría y la reutilización de recursos. Se probaron sobrepasos y colisiones con tests/contact.mjs.
- Dos carrocerías compartidas con 2416 y 2374 triángulos por compacto y sedán respectivamente. El vidrio aproxima los reflejos y el interior con un shader. Aún se distinguen aristas y faltan modelos adicionales. No se midió el rendimiento en una GPU física. Pendiente probar Windows nativo. El ejecutable no está firmado.
