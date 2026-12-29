---
name: historia-de-usuario
description: Convierte un acta de reunión en una historia de usuario (Como/Quiero/Para), criterios de aceptación Dado/Cuando/Entonces numerados CA-1..n y una lista de dudas. Úsala cuando el usuario entregue un acta o pida una historia de usuario.
---

# Historia de usuario desde un acta

## Pasos
1. Lee el acta completa (`recursos/` o la ruta indicada; `.docx`/`.pdf` incluidos). Identifica: problema, actores, decisiones, acuerdos y pendientes.
2. Redacta la historia:
   - **Como** <rol/actor> **quiero** <capacidad> **para** <beneficio>.
   - Una historia = un objetivo. Si el acta trae varios, sepáralas y pregunta cuál desarrollar.
3. Escribe los criterios de aceptación, numerados `CA-1`, `CA-2`, … `CA-n`, en formato:
   - **Dado** <contexto> **Cuando** <acción> **Entonces** <resultado observable>.
   - Cada criterio es verificable y cubre un solo comportamiento. Incluye casos negativos y de borde.
4. Lista de **Dudas**: todo lo ambiguo, ausente o contradictorio en el acta (nunca lo inventes). Cada duda indica qué criterio afecta.
5. Cita el origen (acta, fecha, número) en el encabezado.
6. Guarda en `recursos/NN-historia-<slug>.md` (NN = siguiente número libre).
7. Muestra el resultado y espera confirmación. Si luego se crea en Azure DevOps, sigue las reglas de AGENTS.md (borrador primero, `[DEMO]`, etiqueta `hackathon-ia`).

## Formato de salida
```
# HU: <título>
Origen: <acta>
**Como** … **quiero** … **para** …
## Criterios de aceptación
- CA-1 Dado … Cuando … Entonces …
## Dudas
- D-1 … (afecta CA-x)
```
Solo datos ficticios.
