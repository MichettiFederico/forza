# Tandil visual regression

Run `node tests/scenery.mjs` and `node tests/frontage.mjs` with Node 24 from the project root. Tests exercise geometry, material injection, wind, height alignment and wave reproducibility without a DOM or GPU.

## Repeatable camera positions

Use the local east/north coordinate system, eye height 1.64 m above height(x,s), vertical field of view 55°, 16:9. Aim 1.2 m above eye level at the given horizontal offset. Set trafficTime to 3 seconds.

| View | East | North | Aim east | Aim north |
| --- | ---: | ---: | ---: | ---: |
| General Pinto | 125 | 72 | 25 | 12 |
| Dique from Av. Zarini | 821 | -1873 | -27 | 1 |

The reference views were inspected with a separate Mesa OpenGL ES 3.2 harness using project geometry, texture assets and shader code with simplified base lighting. Parked cars and tree materials were also linked against expanded Three r160 basic shader chunks. Geometry extraction for an additional camera at (110,66), aiming (24,16), went from 16,260,028 to 4,296,468 bytes when switching parked cars from expanded to shared geometry. These are diagnostic buffer sizes before adding distant points, not estimates of VRAM or FPS.

Still pending in Chrome: compare the same frames against licensed location photos, check mirror and cockpit views, and measure frame times crossing tile boundaries. Inspect shoreline transitions, flat tree clusters, repeated storefronts, contact shadows and car silhouettes. The shop identities and woodland distribution are illustrative.

## Local lighting and Dique reflection

Run `node tests/lighting.mjs` for the oblique near plane, rear-view target exclusion, quality switches, rate limit, simulated renderer exception, road clearance and shadow cache invalidation. The test uses a renderer double. For a water-level inspection use east 416, north -1764, aim (+20,+20), with the same camera settings above. This is a diagnostic viewpoint, not a vehicle spawn.

The reflection pass targets 512 × 288 only at quality 2 or 3, at most 9 or 15 refreshes per second while driving and 4 with a stationary camera. Local shadows reuse a snapped 96 m canvas and only redraw after moving to a different 12 m cell. See THIRD_PARTY_WATER.md for the Three.js adaptation. The cache strategy also draws on the frame-limited approach in [Drei ContactShadows](https://github.com/pmndrs/drei/blob/master/src/core/ContactShadows.tsx). No React dependencies are required.

Mesa inspection used two separate passes with the project mirror camera, water shaders and simplified scene lighting. Check the full nested WebGL render in Chrome, especially the cockpit mirror and frame times. Compare projected shadows on slopes and inspect the opposite shore beyond local mesh range.

## Autos estacionados

Con Playwright y Chromium, ejecutar `python tests/parked.py`. Captura el compacto y el sedán aislados en un plano gris, usando los mismos materiales de la escena de Tandil. Comprueba la óptica trasera roja y el fondo claro de la patente sobre los píxeles que WebGL dibuja. Para verificar las sombras en la calzada usar `python tests/run.py roads`. Las dos pruebas usan CHROMIUM para elegir el ejecutable.

El archivo optics.webp contiene dos ruedas y dos ópticas generadas para el juego. La carga conserva las patentes y actualiza una sola textura compartida. Si la imagen no se decodifica, se conserva el dibujo procedural. Las llantas y los discos son texturas sobre la geometría de las cubiertas. Las imágenes de los vidrios aproximan la calle a partir de la panorámica y las fachadas, sin una cámara por vehículo.
