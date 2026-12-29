---
name: casos-de-prueba
description: Genera casos de prueba desde un requisito ERS aplicando valores límite y partición de equivalencia, en tabla con ID, precondición, pasos, datos, resultado esperado, prioridad y regla del ERS, y verifica que ninguna regla quede sin caso. Úsala para diseñar pruebas de un RF.
---

# Casos de prueba desde el ERS

## Pasos
1. Lee el requisito (`recursos/NN-ers-*.md`) y sus reglas `RF-XXX.n`. Si existe diseño técnico, úsalo para endpoints y datos.
2. Por cada regla, identifica las variables de entrada y aplica:
   - **Partición de equivalencia:** clases válidas e inválidas.
   - **Valores límite:** mínimo, máximo, justo debajo/encima (longitudes, montos, fechas, cantidades).
3. Redacta los casos `CP-001…`: positivos, negativos y de borde. Un caso verifica un solo comportamiento.
4. Tabla con columnas: **ID | Precondición | Pasos | Datos | Resultado esperado | Prioridad (Alta/Media/Baja) | Regla ERS**. Datos siempre ficticios.
5. **Verificación de cobertura:** tabla regla → casos. Toda regla `RF-XXX.n` debe tener ≥ 1 caso; si alguna queda sin cubrir, agrega casos o márcala como "sin caso" con motivo. Reporta el resultado de la verificación explícitamente.
6. Guarda en `recursos/NN-casos-RF-XXX-<slug>.md`, muestra y espera confirmación. Crear los casos en Azure DevOps requiere borrador previo y `[DEMO]` + `hackathon-ia` (AGENTS.md).

## Formato de salida
```
# Casos de prueba — RF-XXX
| ID | Precondición | Pasos | Datos | Resultado esperado | Prioridad | Regla ERS |
## Cobertura
| Regla | Casos | Estado |
```
