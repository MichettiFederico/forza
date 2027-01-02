# Sur 40 · Plano de Tandil · 2 de enero de 2027

- Base 706132e. M o Esc abre el mapa. Buscá una calle o una esquina como San Martín y Rodríguez. El botón Cuadras muestra nombres y manos de circulación cerca del destino. GPS marca el recorrido y Viajar lleva a la Amarok al punto elegido.
- Se usaron los 782 nombres y 15.499 segmentos de la red local. La búsqueda prioriza coincidencias exactas y selecciona el nodo más cercano de la calle encontrada. Sin numeración domiciliaria. No se modificaron los edificios ni el relieve.
- Pasaron node repo.mjs check y tests/portable.py en Linux con Go 1.24.1 y Chromium sin interfaz. Se comparó el mapa desde la posición inicial y se verificaron la búsqueda, GPS, reapertura con M y Viajar. Falta validar en Windows.
- El ejecutable se recompiló y entregó por separado. La transferencia del binario a GitHub falló. Actualizar download/Sur40.exe en la próxima compilación.
