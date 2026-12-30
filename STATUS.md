# Sur 40 · Plaza, veredas y espacios verdes · 30 de diciembre de 2026

- Base 2b067f1. Doce áreas de descanso en el perímetro de Plaza Independencia, cada una con banco, farol doble, cesto y base embaldosada. Veredas con variaciones por lote y luminarias de calle con brazos inclinados. El mobiliario es una interpretación visual, sin relevamiento de cada ubicación.
- Pasto tridimensional con viento y sombra en calidad alta y ultra. Se reutiliza un único conjunto de instancias cerca del vehículo. La altura sigue los triángulos del suelo y la distribución usa la textura de cada sector. Las pendientes reciben luz según su orientación.
- Se compararon seis tomas a 960 × 540 en Chromium 133 y SwiftShader con reloj y semilla fijos, renderizadas a pedido. General Pinto desde la cabina y desde atrás, Dique del Fuerte, Parque Independencia, Cristo de las Sierras y RN 226.
- node repo.mjs check verificó 90 rutas e incluyó la máscara de pasto, los límites entre sectores, el cambio de calidad y las colisiones de la plaza. tests/road_surface.py comprobó la continuidad del detalle en Pinto y la ruta. Go 1.24.3 y Zopfli para JavaScript. Se cotejaron los 84 recursos del servidor en Linux con el ZIP del ejecutable y los scripts con la versión web.
- Pendientes de validación en Windows nativo y de medición de FPS con GPU física.
