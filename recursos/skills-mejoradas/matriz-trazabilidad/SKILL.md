---
name: matriz-trazabilidad
description: Construye la matriz de trazabilidad regla ERS → criterio → casos → PR/commit → resultado QA, señala reglas sin evidencia completa y genera las notas de versión. Úsala al cerrar un requisito o preparar el PR a producción.
---

# Matriz de trazabilidad y notas de versión

## Pasos
1. Reúne los artefactos de `recursos/` (historia, ERS, casos, reporte QA) y, en los repos `Hackathon-*`, PR y commits (solo lectura: `git log` o las herramientas de repos de Azure DevOps). Verifica que la **versión del ERS** coincida en todos los documentos; si no, repórtalo.
2. Una fila por regla: **Regla | Criterio (CA-n) | Casos (todos, y cuáles son de la suite de demo) | PR/Commit | Resultado QA | Tipo de evidencia**. PR/commit solo con evidencia real (mención del RF o del work item); no adivines.
3. **Brechas:** qué reglas carecen de evidencia y de qué tipo (criterio, caso, código, resultado). Una regla sin evidencia completa **no** se da por cumplida. Los resultados `Bloqueado` o `No ejecutado` aparecen como pendientes, no como aprobados.
4. Resumen de cobertura: n reglas, n con evidencia completa, n con brechas, bugs abiertos.
5. **Notas de versión** para usuario final: versión y fecha; nuevas funcionalidades por RF; correcciones (bugs cerrados); problemas conocidos (bugs abiertos, reglas pendientes); **pasos de despliegue** (p. ej. script SQL a ejecutar en la BD de cada empresa).
6. Guarda `recursos/NN-matriz-RF-XXX-<slug>.md` y `recursos/NN-notas-version-<version>.md`; muestra y espera confirmación.
7. Para el PR a producción: el borrador del PR incluye matriz, reporte, notas y reservas; la aprobación es de Soporte. Antes de crear o completar el PR, **detente y pide confirmación** (AGENTS.md, regla 4).
8. Solo datos ficticios.
