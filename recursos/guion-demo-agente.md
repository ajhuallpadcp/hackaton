# Guion de la demo — Trazabilidad Viva · Agente de IA para el ciclo de vida del software (RF-VTA-12)

Duración objetivo: **8 minutos** en vivo, más 2 minutos de preguntas. Datos 100 % ficticios. Proyecto de demo: Azure DevOps `dcpperu` / "DCP - Punto de Venta Comercial ERPSCOP", repo `Hackathon-Back-PV`.

## Mensaje central (decirlo al inicio y al cierre)
> "El agente reacciona solo a lo que pasa en Azure DevOps, hace el trabajo de trazabilidad y lo deja registrado ahí mismo. Nunca aprueba, nunca fusiona, nunca despliega: **una persona decide**."

## Antes de empezar (10 min antes)
1. VPN no hace falta (las pruebas usan una API simulada).
2. **Desde F11 no hace falta el PC:** la Function `hktraz-func-dcp26` recibe los eventos y los Container Apps Jobs (`hktraz-job-revision`, `-e2e`, `-matriz`, `-calidad`, `-barrido`) hacen el trabajo con Azure OpenAI (`hktraz-aoai-dcp26`). El worker del PC queda **cerrado**: es el plan B.
3. En App Insights (`hktraz-appi` → Logs) comprobar que `hktraz-job-barrido` corrió en los últimos 5 min: `AppRequests | where AppRoleName startswith "hktraz-job" | top 5 by TimeGenerated`.
4. Pestañas abiertas en el navegador:
   - PR 11712 (revisión de PR con IA, hilo actualizado en 3 commits)
   - PR 11713 (pruebas E2E, run 1000753)
   - PR 11714 (matriz y notas de versión; **sigue activo**)
   - Test Plan 13975 → Suite 13977 → pestaña de runs (1000723 → 1000752 → 1000753)
   - Bug 13978 (comentario de verificación automática)
   - Dashboard: `D:\Hackaton\agente-ciclo-vida\dashboard\index.html` (regenerarlo con `node dashboard\generar.js` justo antes; en la nube, el job de Calidad lo deja en Blob `estado/dashboard/index.html`), pestañas **Trazabilidad** y **Calidad** (`index.html#calidad`)
   - PR 11749/11750/11751 (prueba F11 sin el PC: revisión VERDE, E2E 8/8 run 1000762, matriz AMARILLO)
   - PR 11729 (quality gate: hilo 37516 activo, estado `trazabilidad/revision`; **no completarlo**)
5. Rama nueva preparada para el "en vivo" (opcional, ver bloque 2): `demo/en-vivo-<hora>` desde `desarrollo` con un cambio pequeño ya commiteado y **sin push**.

## Bloque 1 — El problema (1 min)
- La trazabilidad (regla del ERS → criterio → caso → PR → resultado QA) se arma a mano al final, tarde y con huecos.
- En RF-VTA-12 un hueco real llegó hasta QA: el **Bug 13978** (un cajero con solo CrearFactura no podía usar favoritos). Lo encontró CP-037 en el run 1000752 (7/8).

## Bloque 2 — Revisión de PR con IA (2,5 min) · F2 y F3
1. Mostrar el PR 11712 → hilo "Revisión automática de trazabilidad (generada con IA). Una persona decide."
   - Semáforo por regla del ERS, impacto en BD/Back/Front, alertas y preguntas para quien aprueba.
   - Primer commit (504ae68): solo un comentario de código → el agente avisa que el buscador exige `PuntoDeVenta` (el Bug 13978) **antes** de que llegue a QA.
   - Commit da7f0e7 (la corrección) → **el mismo comentario se actualiza**, de 5 a 4 alertas; detecta que la descripción del PR decía "sin cambios de comportamiento" y no era cierto.
   - Pie del comentario: ~30 s y ~USD 0,20 por revisión, con tope de USD 1.
   - Mejora de F8: ahora la revisión lee también el código de la rama destino y el Test Plan; en el PR 11715 (borrador) llegó a **VERDE** (hilo 37484, USD 0,26).
2. (Opcional, en vivo) `git push` de la rama preparada y crear el PR hacia `desarrollo` → en ~45 s aparece el comentario. Si tarda, seguir con el bloque 3 y volver al final.
3. Idempotencia: reenviar el mismo evento responde "commit ya revisado o en cola" (sin costo extra).

## Bloque 3 — Pruebas automáticas al pasar a certificación (2 min) · F4
1. PR 11713 (desarrollo → certificacion) completado → el agente, sin intervención:
   - compila el Front de `certificacion`, levanta la suite Playwright (8 casos de la suite 13977) contra una API simulada que **aplica la regla de permisos que tiene el Back en ese commit**;
   - registra el **run 1000753: 8/8 Passed** con las capturas adjuntas a cada resultado. **Decirlo explícitamente: el 8/8 es con la API simulada; CP-037 contra la BD real sigue pendiente, por eso RF-VTA-12.8 queda en AMARILLO;**
   - comenta el resultado en el PR y avisa en el Bug 13978 que CP-037 ya pasa (**no lo cierra**).
2. Mostrar una tarjeta de evidencia (CP-037 PASA) y contar que con el código anterior la misma suite da 7/8 y CP-037 FALLA: reproduce el bug sola.
3. Tiempo: ~3 min (181 s, incluye compilar el Front; la suite sola tarda ~40 s), costo de IA USD 0 (no usa IA).

## Bloque 4 — Pase a producción: matriz y notas de versión (1,5 min) · F5
1. PR 11714 (certificacion → produccion) → hilo con la matriz: 8 reglas, 🟢 4 · 🟡 4 · 🔴 0.
   - Explicar los criterios: ROJO = falta evidencia (sin caso ejecutado, sin código o último resultado Failed); AMARILLO = evidencia parcial (solo API simulada, casos sin ejecutar, decisión del diseño que el ERS aún no recoge).
   - Ejemplo RF-VTA-12.8: pasa en certificación, pero el reporte con BD real tenía Failed → AMARILLO con "repetir CP-037 contra la API real".
2. Notas de versión en lenguaje de usuario final.
3. **El PR sigue activo**: el agente no aprueba ni completa el pase.
4. Decisión 5 del diseño (permiso del buscador) y casos CP-040/CP-041: **pendientes de confirmar con Andrea**.

## Bloque 5 — Dashboard (1 min) · F6
- Fila por regla: criterio → casos con su último resultado → PR/commit → resultado → estado.
- PR: quién aprobó y quién completó, 1.ª respuesta del agente (~50 s) y costo de IA por PR.
- Totales: costo de IA de toda la cadena ≈ USD 1,9 registrado (≈ USD 2,6 contando las pruebas de puesta a punto y la mejora de F8).

## Bloque 5a — Pestaña Calidad (1,5 min) · F9 · diapositivas 31 y 36 (Demo 3)
- Banda «Datos de demostración»: requerimientos, bugs y casos [DEMO] ficticios; solo items y PR [DEMO].
- Pregunta por requerimiento: **¿está apto para producción?** Hoy 1/4 apto (RF-VTA-14). RF-CAJ-04 en QA sin casos; RF-VTA-13 con 2 casos fallidos y el bug 14236 reabierto; RF-VTA-12 con 8/8 casos pero Bug 13978 abierto; RF-INV-07 pendiente (aún no llega a QA).
- Tiempos de QA: llegada a certificación → certificado 6,8 d (promedio); bug abierto → cerrado 11,2 d (mediana).
- Por autor: bugs que QA encontró, reaperturas, tiempo de corrección y alertas del agente resueltas antes de QA. **No mide productividad.**
- Resumen semanal con IA (estado de calidad, qué falta probar, riesgos): USD 0,03, tope 0,30. Se regenera con el timer diario del worker y tras cada evento de PR. Manual: `npm.cmd run calidad` (agregar `-- --forzar` para rehacer el resumen).

## Bloque 5b — Quality gate (1,5 min) · F9 · diapositivas 30 y 35 (Demo 2)
- Políticas obligatorias en `desarrollo`, `certificacion` y `produccion` de Hackathon-Back-PV y Hackathon-Front-PV (IDs 426–437): **resolución de comentarios** + **estado `trazabilidad/revision`**.
- PR 11729: commit 8f81da1 (máximo 5 → 6) → agente ROJO en RF-VTA-12.3, estado `failed` (21 s, USD 0,20) → completar = **HTTP 403** «requires an explicit override».
- Commit d6914bb (vuelve a 5) → AMARILLO, estado `succeeded` (23 s, USD 0,20) → sigue bloqueado porque el hilo del agente está activo: lo resuelve una persona.
- Mensaje: **la IA no aprueba; bloquea por falta de evidencia. Una persona puede hacer un override justificado.**

## Bloque 5c — Antes y después (1 min) · diapositiva 37
| Tarea | Antes (estimación del equipo) | Con el agente (medido 29/12/2026) | Costo IA |
|---|---|---|---|
| Revisar un PR contra el ERS | 45–60 min | ~30 s | USD 0,20 |
| Ejecutar y registrar la suite de 8 casos | 60–90 min | ~3 min | USD 0 |
| Armar la matriz de trazabilidad | ~2 h | 46 s | USD 0,27 |
| **Total por requerimiento** | **3 h 45 – 4 h 30** | **~4,5 min** | **~USD 0,5** |

Aclarar que el «antes» es estimación, no medición, y que la persona sigue revisando y decidiendo.

## Cierre (30 s)
- Antes: la trazabilidad se armaba a mano al final. Ahora: se arma sola en cada evento y queda en Azure DevOps.
- Hoy corre **100 % en Azure** (F11): Function → colas → Container Apps Jobs con Azure OpenAI, Key Vault, identidad administrada y presupuesto de USD 50, todo cobrado en la suscripción. Funciona 24/7 sin el PC; el PC con Claude Code queda como plan B.
- Con F9 el agente ya no solo comenta: es un control de calidad (gate) y da a gerencia una vista de qué está apto para producción.

## Plan B (si algo falla en vivo)
| Falla | Qué hacer |
|---|---|
| No llega el evento | Revisar App Insights (`hktraz-appi`) y el historial del Service Hook; si falla, mostrar los hilos ya publicados (PR 11712/11713/11714/11728), que son evidencia real. |
| La revisión en vivo tarda > 2 min | Seguir con el bloque 3; volver al PR al final. |
| Un job falla (imagen, PAT vencido, cuota de Azure OpenAI) | **Plan B con el PC:** `MODO_TRABAJO=pc` y `MODO_IA=claude` en `local.settings.json`, `az login` y `npm.cmd start` en `agente-ciclo-vida`. La cola conserva lo pendiente. Opcional: pausar los jobs (`az containerapp job update … --max-executions 0`). Pasos en `recursos\F7-despliegue.md`. |
| El gate no cambia de estado | Mostrar los estados ya publicados en el PR 11729 (failed en 8f81da1 → succeeded en d6914bb) y las capturas reales `recursos\capturas-reales\05-pr-11729-gate-politicas.png` y `07-pr-11729-completar-exige-override.png`. |
| Sin Internet | Dashboard local (`index.html` ya generado) + capturas en `estado\e2e\PR11713-277fa36\capturas`. |

## Preguntas probables
- **¿Y si la IA se equivoca?** Solo comenta; el semáforo es una ayuda. Una persona aprueba. Cada comentario muestra en qué archivo y línea se basa.
- **¿Por qué Azure OpenAI y no Claude?** Para que todo se cobre en la suscripción, sin Marketplace. Se comparó en los PR 11712 y 11729: coincide en lo que bloquea (ROJO) y es algo más permisivo en un AMARILLO (`recursos\08`). Claude Code sigue en el plan B del PC.
- **¿Cuánto cuesta?** En la nube con Azure OpenAI: ~USD 0,30–0,55 por revisión y ~USD 0,33 por matriz; las pruebas E2E no usan IA. Tope de USD 1 por ejecución. Infraestructura ~USD 9–20/mes; presupuesto de USD 50 con alertas.
- **¿Datos reales?** No: todo es ficticio y la API de las pruebas es simulada. La confirmación con BD real queda marcada como pendiente en la matriz.
- **¿El agente puede bloquear un PR?** Sí, solo por falta de evidencia (regla en ROJO → estado failed). Nunca aprueba ni completa; una persona hace override justificado.
- **¿La vista de calidad mide personas?** No: no hay ranking ni productividad; por autor solo bugs encontrados, reaperturas y tiempo de corrección. Datos ficticios.
- **¿Seguridad?** El receptor valida un secreto en la cabecera; la IA corre en solo lectura (Read/Grep/Glob, sin MCP ni comandos); en Azure, identidad administrada para Storage, Key Vault y Azure OpenAI (sin claves) y un PAT de 7 días con scopes mínimos guardado en Key Vault para Azure DevOps.
