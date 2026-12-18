# Radar oficial verificado

Página del Radar de SubsidiosLatam / Apoyos Hoy México.

- `index.html`: la página que usa el equipo (GitHub Pages).
- Al tocar **Buscar**, la página lanza el flujo `.github/workflows/radar.yml`.
- El flujo corre `scripts/buscar.mjs`, que lee los comunicados oficiales de gob.mx (Bienestar, Becas Benito Juárez, CONAVI, Presidencia, SEP, Mujeres, Sedatu y STPS), abre cada uno, aplica las reglas y guarda `data/radar.json`.
- Reglas: apoyos y programas recientes, vigentes o por venir; excluye créditos, préstamos, financiamiento, INFONAVIT, FOVISSSTE e INSUS (se muestran como descartados, no se ocultan). Montos solo si el comunicado los dice.
- El informe de Meta se carga en la página (queda en el navegador de cada quien) y se usa para ordenar el top y marcar ángulos ya usados.

Medio informativo independiente, sin vínculo con dependencias de gobierno.
