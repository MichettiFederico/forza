# Sur 40
- Para «continuá» leé STATUS.md. Para un pedido específico ejecutá `node repo.mjs tema` (ejemplo `node repo.mjs dique`). Sin argumentos lista temas. Abrí solo los módulos pertinentes y seguí sus dependencias si hace falta.
- Usá rg en src/ y git diff --stat. Evitá volcar datos geográficos, imágenes, Three.js, logs o el historial completo.
- Sitio estático. Ejecutá `node repo.mjs check` y la prueba de navegador pertinente de tests/README.md. En cambios gráficos compará la misma toma antes y después.
- Mantené ARCHITECTURE.md al mover archivos y reemplazá el resumen de STATUS.md al cambiar de objetivo. Resumí resultado, pruebas y pendientes en español.
