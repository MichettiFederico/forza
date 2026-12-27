# Sur 40 · Exterior de la Amarok · 26 de diciembre de 2026

Base fda456ef. Se conserva la partida en General Pinto con la caja manual de seis marchas, cabina panorámica, joystick, teclado y mapa.

## Cambios visibles

- Se eliminó la parrilla superpuesta al portón, las ópticas invertidas y los espejos duplicados. Se remodelaron capó, paragolpes, ópticas, guardabarros, laterales, caja, llantas y neumáticos. El tránsito comparte las piezas por instancias.
- La posición de los ejes y el radio de rodadura se comparten entre la representación y la simulación. Referencias de la Highline argentina en README.md.
- Inspección centrada con I o L3. Arrastrar para girar y usar la rueda del mouse para el zoom.

## Verificación y límites

- node repo.mjs check y git diff --check. Se añadieron controles de batalla, radio y ancho.
- Chromium 133 con SwiftShader y Playwright en servidor local. keyboard verificó arranque con Enter, cabina manual, marcha adelante, mapa, reversa y cámara. exterior comparó frente, perfil, parte trasera y tránsito en General Pinto con las mismas poses antes y después. El tránsito de la prueba usa una unidad colocada en una posición fija.
- Las superficies y la trocha son aproximadas. El tránsito usa vidrios oscuros y menor detalle. Pendiente contrastar los radios de las esquinas y la curvatura de los cristales con vistas calibradas. No se midió rendimiento con GPU física.
