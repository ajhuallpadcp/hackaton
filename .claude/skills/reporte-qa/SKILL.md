---
name: reporte-qa
description: Convierte resultados de ejecución de pruebas en un reporte QA (casos que pasaron y fallaron) y registra los bugs con pasos, resultado esperado, obtenido y severidad. Úsala cuando haya resultados de pruebas por reportar.
---

# Reporte QA

## Pasos
1. Reúne los resultados (texto, tabla, salida de pruebas) y los casos `CP-xxx` de `recursos/NN-casos-*.md`. Si falta el resultado de algún caso, márcalo "No ejecutado"; no lo asumas.
2. Resumen: total de casos, pasaron, fallaron, no ejecutados, % de éxito; fecha, versión/build y entorno.
3. Tabla de resultados: **ID caso | Regla ERS | Resultado (Pasó/Falló/No ejecutado) | Observación**.
4. Por cada falla, un bug `BUG-001…` con: título, caso y regla relacionados, **pasos para reproducir**, **resultado esperado**, **resultado obtenido**, **severidad** (Crítica/Alta/Media/Baja con criterio) y evidencia si existe.
5. Conclusión: recomendación (aprobar / aprobar con reservas / rechazar) con base en los bugs abiertos.
6. Guarda en `recursos/NN-reporte-qa-<slug>.md`, muestra y espera confirmación. Crear bugs en Azure DevOps solo con borrador previo, `[DEMO]` y etiqueta `hackathon-ia`.
7. Solo datos ficticios; sin credenciales en las evidencias.
