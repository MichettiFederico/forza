# Sur 40 · Circulación libre en Tandil · 28 de diciembre de 2026

Base 8a7fd44 en main. Web y portátil de Windows x64.

- Se retiraron el rebote lateral por distancia a la calle y la reubicación automática lejos de la red vial. R conserva la recuperación voluntaria. El GPS mantiene el destino al circular por terreno abierto. Se limita el recorrido a la grilla de elevación.
- La física toma cuatro muestras de suelo, reparte el agarre y la resistencia entre ejes y aplica un momento de giro durante la frenada con adherencia desigual. El cordón sigue la franja de hormigón de 14 cm y deja libres los cruces. La suspensión, las ruedas y la cámara comparten los datos de contacto. Los sectores cargados aportan volúmenes de choque para fachadas, troncos, postes, bancos y edificios destacados. Se delimitan las orillas con excepciones en caminos.
- Pasaron node repo.mjs check y node tests/contact.mjs. En Chromium con SwiftShader se probó la salida desde General Pinto y RN 226 al pasto. Se recompiló Sur40.exe con Go 1.24.1 y se probó el paquete sin conexión con tests/portable.py en Linux.
- Las dimensiones de choque y las superficies son aproximadas. La respuesta de los neumáticos no se calibró con mediciones de una Amarok. Falta revisar puntualmente las orillas y los cruces de caminos, y probar Windows nativo y GPU física.
