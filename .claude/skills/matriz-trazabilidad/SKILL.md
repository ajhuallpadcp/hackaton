---
name: matriz-trazabilidad
description: Construye la matriz de trazabilidad regla ERS → criterio → caso → PR/commit → resultado QA, señala qué reglas no tienen evidencia y genera las notas de versión. Úsala al cerrar un requisito o preparar un release.
---

# Matriz de trazabilidad y notas de versión

## Pasos
1. Reúne los artefactos de `recursos/` (historia, ERS, casos, reporte QA) y, en los repos `Hackathon-*`, los PR y commits relacionados (solo lectura, p. ej. `git log` o herramientas de repos de Azure DevOps).
2. Matriz, una fila por regla: **Regla ERS | Criterio (CA-n) | Casos (CP-xxx) | PR/Commit | Resultado QA**. Los PR/commit se enlazan solo si hay evidencia real (mención del RF o del work item); no los adivines.
3. **Brechas:** lista qué reglas no tienen evidencia y de qué tipo falta (criterio, caso, código o resultado QA). Una regla sin evidencia completa NO se da por cumplida.
4. Resumen de cobertura: n reglas, n con evidencia completa, n con brechas.
5. **Notas de versión:** versión y fecha; nuevas funcionalidades (por RF), correcciones (bugs cerrados), problemas conocidos (bugs abiertos y reglas sin evidencia). Lenguaje claro para usuario final.
6. Guarda la matriz en `recursos/NN-matriz-RF-XXX-<slug>.md` y las notas en `recursos/NN-notas-version-<version>.md`; muestra y espera confirmación.
7. Solo datos ficticios.
