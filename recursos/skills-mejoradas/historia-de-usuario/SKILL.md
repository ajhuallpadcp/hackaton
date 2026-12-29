---
name: historia-de-usuario
description: Convierte un acta de reunión (.pdf/.docx/.md) en una historia de usuario (Como/Quiero/Para), criterios de aceptación Dado/Cuando/Entonces numerados CA-1..n (máximo 8, con escenarios a/b/c) y una lista de dudas con opciones y recomendación. Úsala cuando el usuario entregue un acta, pida una historia de usuario o responda las dudas de una historia existente.
---

# Historia de usuario desde un acta

## Antes de empezar
- Revisa `recursos/` por si ya existe una historia de la misma acta: si existe, **actualiza su versión** (no crees otra).
- Si el acta parece contener datos reales (RUC, correos, nombres de clientes reales), avisa y reemplázalos por datos inventados (AGENTS.md, regla 1).

## Pasos
1. Lee el acta completa. Identifica: problema, actores, decisiones/acuerdos (A-n), pendientes (P-n) y restricciones.
2. Redacta la historia: **Como** <rol> **quiero** <capacidad> **para** <beneficio>. Una historia = un objetivo; si el acta trae varios, sepáralos y pregunta cuál desarrollar.
3. Criterios `CA-1…CA-8` (máximo 8): **una regla de negocio por criterio**; los casos distintos de la misma regla van como escenarios `a, b, c` dentro del criterio. Formato **Dado / Cuando / Entonces**, verificable, con casos negativos y de borde.
4. **Textos literales:** todo mensaje que verá el usuario se copia tal cual del acta o de la respuesta del cliente, entre comillas.
5. **Dudas** (`D-n`), nunca las inventes ni las resuelvas tú. Cada una lleva: qué criterio afecta, 2–3 opciones y una recomendación. Preséntalas numeradas para que el usuario responda en bloque.
6. Cuando el usuario responda: marca cada duda como **Resuelta** (con la decisión), ajusta los criterios afectados y sube la versión (1.0 borrador → 1.1 dudas resueltas → 1.2 agrupación/ajustes). Registra la versión en un control de cambios al final.
7. Autoverificación antes de mostrar: ¿cada acuerdo del acta quedó en algún CA? ¿algún CA mezcla dos reglas? ¿hay dudas sin opción/recomendación? ¿texto literal entre comillas?
8. Guarda en `recursos/NN-historia-<slug>.md` (NN = siguiente número libre), muestra y espera confirmación. Si luego se crea en Azure DevOps (PBI): borrador completo primero, título `[DEMO]`, etiqueta `hackathon-ia` (AGENTS.md).

## Formato de salida
```
# HU: <título>          Versión: 1.x
Origen: <acta, fecha, número>
**Como** … **quiero** … **para** …
## Criterios de aceptación
- CA-1 (a) Dado … Cuando … Entonces …
## Dudas
- D-1 (afecta CA-x) Opciones: A… B… · Recomendación: … · Estado: Abierta | Resuelta: <decisión>
## Control de cambios
| Versión | Fecha | Cambio |
```
Solo datos ficticios.
