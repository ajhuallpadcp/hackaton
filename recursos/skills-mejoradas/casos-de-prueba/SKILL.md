---
name: casos-de-prueba
description: Genera casos de prueba desde un requisito ERS aplicando valores límite y partición de equivalencia, con ID, precondición, pasos, datos, resultado esperado, prioridad, regla del ERS y nivel de ejecución (API/Pantalla/BD/Manual), marca una suite de demo y verifica que ninguna regla quede sin caso. Úsala para diseñar pruebas de un RF.
---

# Casos de prueba desde el ERS

## Pasos
1. Lee el requisito (`recursos/NN-ers-*.md`) y sus reglas `RF-XXX.n`. Si existe diseño técnico, úsalo para endpoints y datos.
2. Por cada regla identifica las variables de entrada y aplica:
   - **Partición de equivalencia:** clases válidas e inválidas.
   - **Valores límite:** mínimo, máximo, justo debajo y justo encima (cantidades, longitudes, montos, fechas). Incluye entradas inválidas de API (ids 0 y -1, vacíos, nulos).
3. Casos `CP-001…`: positivos, negativos y de borde. **Un caso = un comportamiento.** Datos siempre ficticios.
4. Tabla: **ID | Precondición | Pasos | Datos | Resultado esperado | Prioridad | Regla ERS | Nivel**. El *Nivel* indica con qué se puede ejecutar: `API` (HTTP real), `Pantalla` (Playwright), `BD` (requiere base), `Multiusuario` o `Manual`. Esto evita luego marcar como aprobado lo que no se pudo probar.
5. **Verificación de cobertura:** tabla regla → casos; toda regla con ≥ 1 caso, o "sin caso" con motivo. Reporta el resultado explícitamente.
6. **Suite de demo** (si el usuario la pide): marca con ★ un caso representativo por regla, priorizando los ejecutables sin BD y dejando al menos uno que dependa de BD.
7. Guarda en `recursos/NN-casos-RF-XXX-<slug>.md`, muestra y espera confirmación.
8. Para Azure DevOps: borrador previo, título `[DEMO]`, etiqueta `hackathon-ia`, pasos en texto plano (comillas tipográficas «» “” para evitar doble escape), vínculo **Tested By** al PBI, y suite basada en el PBI dentro de un plan `[DEMO]`.

## Formato de salida
```
# Casos de prueba — RF-XXX
| ID | Precondición | Pasos | Datos | Resultado esperado | Prioridad | Regla ERS | Nivel |
## Cobertura
| Regla | Casos | Estado |
## Suite de demo (★)
```
