---
name: requisito-ers
description: Convierte una historia de usuario en un requisito funcional del ERS (RF-XXX) con descripción, módulo, prioridad, origen, reglas numeradas RF-XXX.1..n y fila de control de cambios. Úsala tras la historia de usuario o cuando pidan redactar un requisito ERS.
---

# Requisito ERS desde una historia

## Pasos
1. Lee la historia (`recursos/NN-historia-*.md`) y sus criterios CA-n. Revisa requisitos RF existentes en `recursos/` para no repetir ni chocar el número.
2. Asigna el siguiente `RF-XXX` libre (tres dígitos).
3. Completa los campos:
   - **Descripción:** qué debe hacer el sistema, en tercera persona y con "debe".
   - **Módulo:** según el sistema (ej. Ventas, Pedidos, Clientes, Dashboard, Restaurante, Seguridad).
   - **Prioridad:** Alta/Media/Baja, con una frase de justificación.
   - **Origen:** historia y acta de la que sale.
4. Reglas numeradas `RF-XXX.1 … RF-XXX.n`: cada una es una sola obligación, atómica, no ambigua y verificable. Cada CA de la historia debe quedar cubierto por al menos una regla; indica la correspondencia (`CA-2 → RF-XXX.3`).
5. Agrega la fila de **control de cambios**: versión, fecha, autor, descripción del cambio (versión inicial 1.0).
6. Anota dudas abiertas que bloqueen alguna regla.
7. Guarda en `recursos/NN-ers-RF-XXX-<slug>.md`, muestra y espera confirmación.

## Formato de salida
```
# RF-XXX — <título>
| Campo | Valor |
|---|---|
| Descripción | … |
| Módulo | … |
| Prioridad | … |
| Origen | … |
## Reglas
- RF-XXX.1 …
## Trazabilidad a la historia
- CA-1 → RF-XXX.1
## Control de cambios
| Versión | Fecha | Autor | Cambio |
|---|---|---|---|
| 1.0 | <hoy> | <autor> | Versión inicial |
```
Solo datos ficticios.
