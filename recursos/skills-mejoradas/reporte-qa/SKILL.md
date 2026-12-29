---
name: reporte-qa
description: Convierte resultados de ejecución de pruebas (API, pantalla, unitarias, revisión de código) en un reporte QA honesto, con tipo de evidencia por caso, bugs con pasos/esperado/obtenido/severidad y recomendación. Úsala cuando haya resultados de pruebas por reportar.
---

# Reporte QA

## Reglas de honestidad (no negociables)
- Un caso sin resultado es **No ejecutado**; nunca lo asumas aprobado. Si no se pudo ejecutar por falta de BD/usuarios, es **Bloqueado**, no "Pasó".
- Cada resultado dice **con qué evidencia** se obtuvo: `API real`, `Pantalla con API simulada`, `Unitaria`, `Revisión de código`. Una prueba con API simulada valida la pantalla, **no** la base de datos ni el backend.
- Un hallazgo por revisión de código y no reproducido se reporta como **"no reproducido"**.
- El % de éxito se calcula **sobre los casos ejecutados o sobre la suite indicada**, y se escribe cuál (p. ej. «6 de 8 de la suite de demo», no «6 de 39»).

## Pasos
1. Reúne resultados y casos `CP-xxx` de `recursos/NN-casos-*.md`.
2. Resumen: total, pasaron, fallaron, bloqueados, no ejecutados, % (con su base); fecha, rama/commit, entorno, y **tiempos medidos** (anótalos al correr, no de memoria).
3. Tabla: **ID | Regla | Resultado | Evidencia | Observación**.
4. Por cada falla o hallazgo, `BUG-001…`: título, caso y regla, **pasos para reproducir**, **esperado**, **obtenido**, **severidad** (Crítica/Alta/Media/Baja con criterio), evidencia. Distingue defecto **corregido** de **abierto**.
5. Observaciones que **no** son del requisito (p. ej. un subtotal en 0 preexistente) van aparte, sin llamarlas bug de la feature.
6. Conclusión: aprobar / aprobar con reservas / rechazar, **con las reservas listadas** (casos bloqueados, bugs abiertos, scripts SQL por ejecutar en cada BD).
7. Guarda en `recursos/NN-reporte-qa-<slug>.md`, muestra y espera confirmación. Crear bugs o resultados en Azure DevOps solo con borrador previo, `[DEMO]` y etiqueta `hackathon-ia`.
8. Sin credenciales en evidencias. Si una captura muestra datos reales, no se adjunta ni se proyecta; usa tarjetas con datos ficticios.
