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
