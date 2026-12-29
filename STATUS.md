# Sur 40 · Centro histórico de Tandil · 28 de diciembre de 2026

Base 73ad8b5 de main. Versiones web y Windows x64.

- Se alinearon la Municipalidad y la parroquia con Belgrano a ambos lados de Fuerte Independencia. Se retiraron construcciones genéricas superpuestas. Las fachadas, la balconada del Palacio, la bandera, los campanarios y el rosetón se generan en src/render/centro.js.
- Plaza Independencia incorpora una pirámide con placas, farolas de tres globos, dos fuentes, caminos y arbolado. Las medidas y el diseño del jardín son aproximaciones visuales. Se conservan los accesos del GPS y la conducción libre.
- Se compararon cuatro vistas fijas antes y después y se inspeccionó la fuente este con Chromium y SwiftShader. Referencias y cámaras en tests/SCENERY.md. Pasaron node repo.mjs check, scenery, frontage, lighting y la prueba offline de tests/portable.py con el ejecutable regenerado por Go 1.24.1.
- Pendientes la medición en Windows nativo y GPU física, contrastar dimensiones con levantamientos y modelar más frentes específicos de Pinto y Rodríguez. La mayor parte de la ciudad conserva edificios ilustrativos.
