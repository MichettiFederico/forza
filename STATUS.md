# Sur 40 · Maniobras y paisaje de Tandil · 30 de diciembre de 2026

- Base ad8446e. Dirección con velocidad limitada y ángulos de Ackermann en las ruedas delanteras. Maniobras con apoyo trasero, reversa cinemática, entrega gradual de torque y presión de freno progresiva. Los tramos fuera del mapa urbano también muestrean ambos lados de cada eje.
- Césped con variación de humedad aparente y detalle continuo entre sectores. Raíces, iluminación de copas y sombras de ramas con los materiales existentes. Comparación en Chromium 133 y SwiftShader de General Pinto y RN 226 a 960 × 540 con semilla y reloj fijos. La vegetación y las construcciones siguen siendo aproximaciones.
- node repo.mjs check verificó 90 rutas y las pruebas de física, incluidas maniobras en ambos sentidos, pedal, frenada y banquinas. El paquete se armó con Go 1.24.3 y compresión Zopfli en JavaScript. Se cotejaron los 84 archivos servidos en Linux con el ZIP del ejecutable y se comprobó el cierre automático.
- Pendientes de validación en Windows nativo, GPU física, mando físico y comparación de la dinámica con mediciones de una Amarok real.
