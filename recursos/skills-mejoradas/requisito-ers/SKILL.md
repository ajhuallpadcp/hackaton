---
name: requisito-ers
description: Convierte una historia de usuario en un requisito funcional del ERS (RF-XXX o código del módulo, p. ej. RF-VTA-12) con descripción, módulo, prioridad, origen, reglas numeradas RF-XXX.1..n, trazabilidad CA→regla y control de cambios. Úsala tras la historia de usuario o cuando pidan redactar o versionar un requisito ERS.
---

# Requisito ERS desde una historia

## Antes de empezar (pregunta si no lo dijeron)
- **Código** del requisito (el usuario puede imponer uno, p. ej. `RF-VTA-12`), **módulo**, **autor** y **versión del ERS** que se registra en el control de cambios. No asumas "1.0": usa la versión que indique el usuario.
- Revisa `recursos/` y los adjuntos del PBI: si ya existe un ERS borrador con otra numeración, **no lo ignores** (ver paso 6).

## Pasos
1. Lee la historia (`recursos/NN-historia-*.md`) y sus criterios `CA-n`. Verifica que no queden dudas abiertas que bloqueen reglas.
2. Código: el indicado por el usuario; si no, el siguiente libre sin chocar con los existentes.
3. Campos: **Descripción** (tercera persona, con "debe"), **Módulo**, **Prioridad** (Alta/Media/Baja + justificación de una frase), **Origen** (historia, versión, acta y fecha).
4. Reglas `RF-XXX.1 … .n`: **una regla por criterio** (o por escenario si el criterio mezcla obligaciones). Cada regla es atómica, no ambigua y verificable, con los **textos literales** y los límites numéricos exactos.
5. Tabla de trazabilidad `CA → regla` y la frase de cobertura (todos los CA cubiertos). Sin reglas huérfanas.
6. **Equivalencia con borradores previos:** si existe un ERS anterior (otra numeración), agrega una tabla `ERS previo → RF nuevo → qué cambió` y avisa los choques de nombres (p. ej. `CA-02` antiguo ≠ `CA-2` nuevo).
7. **Control de cambios:** una fila por versión (versión, fecha, autor, cambio). Conserva las filas anteriores.
8. Dudas abiertas, fuera de alcance explícito y supuestos.
9. Guarda en `recursos/NN-ers-RF-XXX-<slug>.md`, muestra y espera confirmación. **La versión que figure aquí debe ser la misma que se cite en Azure DevOps, el PPT y los demás documentos.**

## Formato de salida
```
# RF-XXX — <título>
| Campo | Valor |  (Código, Descripción, Módulo, Prioridad, Origen)
## Reglas
- **RF-XXX.1 <título>.** El sistema debe …
## Trazabilidad a la historia
| Criterio | Regla |
## Fuera de alcance · Dudas abiertas · Equivalencia con borrador previo (si aplica)
## Control de cambios
| Versión | Fecha | Autor | Cambio |
```
Solo datos ficticios.
