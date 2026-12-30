# Guía paso a paso de la presentación · parte QA (Alexander)

Basada en `PLAN.md`, `Hackathon_IA_DCP_final.pptx` (39 diapositivas), `recursos\guion-demo-agente.md` y `recursos\checklist-presentacion.md`.

**Verificación del 30/12/2026 (solo lectura):**
- Los 14 enlaces de Azure DevOps abren (HTTP 200).
- Los datos coinciden con lo que muestra cada paso.
- El enlace de App Insights es del portal de Azure. Necesita **PIM activo** (sin PIM responde «sin autorización»).

Datos ficticios. Sin secretos.

---

## Antes de empezar (30 min antes)

1. **PIM y sesión de Azure:**
   - Activa PIM (Owner, 8 h) en «SUSCRIPCIÓN PRUEBAS HACKATON».
   - Corre `az account show --query id -o tsv`. Debe responder `823e3949-7c5f-4e45-9d8c-9ee06090b0a6`.
2. **Worker:** solo en esta PC, ventana minimizada:
   ```powershell
   cd D:\Hackaton\agente-ciclo-vida
   npm.cmd start
   ```
   Deben aparecer `revisar-pr`, `ejecutar-e2e`, `generar-matriz`, `calidad-diaria` y «Host lock lease acquired».
3. **Rama de la Demo 1, desde la interfaz de Azure DevOps** (mejor la noche anterior; tarda unos 3 min). Así en vivo solo creas el PR.
   1. Abre https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_git/Hackathon-Back-PV/branches
   2. Arriba a la derecha, pulsa **New branch**.
   3. **Name:** `demo/en-vivo-3001` (cambia el número si ya existe). **Based on:** `desarrollo`. Deja vacío **Work items to link**. Pulsa **Create**.
   4. En la lista, pulsa el nombre de la rama nueva. Se abre **Files** con esa rama seleccionada.
   5. **Verifica que el selector de rama (arriba, a la izquierda de la ruta) dice `demo/en-vivo-3001` y no `desarrollo`.** `desarrollo` tiene políticas y no acepta commits directos.
   6. Junto al nombre del repo, en el árbol de la izquierda, pulsa **⋮** (More actions) → **New** → **File**.
   7. **New file name:** `docs/demo-en-vivo/demo-en-vivo.md`. La barra crea las carpetas. Pulsa **Create**.
   8. En el editor, escribe:
      `Nota de la demostración de la Hackathon IA (proyecto de demo, datos ficticios). No cambia código.`
   9. Pulsa **Commit…** (arriba a la derecha).
      - **Comment:** `[DEMO] Demo en vivo: nota de la demostración`.
      - **Branch name:** debe decir `demo/en-vivo-3001`.
      - **No marques** «Create a pull request»: el PR se crea en vivo.
      - Pulsa **Commit**.
   10. Listo. Como es un archivo nuevo, no toca el README ni ningún archivo existente, y no hay cambio de fines de línea.

   *Respaldo por comandos, si la interfaz falla:* `.\scripts\demo1-pr-en-vivo.ps1 -Paso Preparar`.
4. **Dashboard:** `cd D:\Hackaton\agente-ciclo-vida; node dashboard\generar.js`.
5. **Pestañas abiertas en este orden:** Test Plan, run 1000752, Bug 13978, run 1000753, PR 11714, App Insights, PR 11729 y dashboard (enlaces en la tabla final).
6. **Plan B a mano:** la carpeta `D:\Hackaton\recursos\capturas-reales\`, con 20 PNG.

### Orden real según el PPT
| Momento | Diapositiva | Paso de esta guía |
|---|---|---|
| Diseño de pruebas | 20–21 | Paso 1 |
| Resultados de QA | 21 y 24 | Paso 2 |
| Matriz (la del 27/11) | 25 | Paso 6 (parte A) |
| Agente de revisión | 28 | Contexto del Paso 3 |
| Agente de pruebas | 29 | Paso 4 |
| Agente de trazabilidad y gate | 30 | Paso 6 (parte B) y contexto del Paso 5 |
| Calidad para gerencia | 31 | Contexto del Paso 7 |
| **Demo 1 en vivo** | **33** | Paso 3 |
| **Demo 2 en vivo** | **34** | Paso 5 |
| **Demo 3 en vivo** | **35** | Paso 7 |

---

## Paso 1 · Casos de prueba diseñados desde el ERS

- **Diapositiva:** 20 («Diseño de pruebas: del ERS al caso») y luego 21 («Test Plans en Azure DevOps»).
- **Qué abro:** https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_testPlans/define?planId=13975&suiteId=13977
- **Qué hago:**
  1. En el árbol de la izquierda, deja seleccionada la suite **«[DEMO] PBI 13963 · Favoritos en Nueva Venta»** (13977).
  2. Pestaña **Define**: muestra la lista de los 8 casos.
  3. Doble clic en **CP-012 · Sexto favorito muestra el mensaje de máximo (RF-VTA-12.3)**. Muestra los pasos y el resultado esperado, y ciérralo.
  4. Opcional: abre el PBI 13963 (enlace en la tabla final), pestaña **Related Work → Tested By**, para enseñar los casos vinculados.
- **Qué debe verse:**
  - Plan «[DEMO] Hackathon IA» (13975, Active).
  - 8 casos, uno por regla: CP-001, CP-004, CP-012, CP-016, CP-022, CP-028, CP-032 y CP-037 (RF-VTA-12.1 a 12.8).
  - Cada caso nombra su regla del ERS.
- **IA:** no en vivo. Los casos se diseñaron antes con **Claude vía Claude Code** (skill `casos-de-prueba`: valores límite y partición) y se registraron con el MCP de Azure DevOps.
- **Qué digo:** «Cada caso nace de una regla del ERS: 39 casos para 8 reglas y ninguna sin caso. En Test Plans dejé uno por regla, ligado al PBI con Tested By.»
- **Plan B:** `16-test-plan-13975-suite-13977.png`.

## Paso 2 · Ejecución de QA: run 1000752 (7/8) y Bug 13978

- **Diapositiva:** 21 y luego 24 («Resultados de QA»).
- **Qué abro:**
  - Run: https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_testManagement/runs?_a=runCharts&runId=1000752
  - Bug: https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_workitems/edit/13978
- **Qué hago:**
  1. En el run, muestra el resumen («[DEMO] Ejecución RF-VTA-12»: 8 pruebas, 7 Passed, 1 Failed).
  2. Pestaña **Test results**. Filtra o señala **CP-037 · Failed** y abre el resultado para enseñar el bug asociado.
  3. Abre el **Bug 13978**: título, estado **New** y la sección Discussion con la reproducción.
- **Qué debe verse:**
  - 7/8 Passed y CP-037 Failed, con el Bug 13978 vinculado.
  - El bug está en **New**: sigue abierto a propósito hasta probar CP-037 con la BD real.
- **IA:** no en vivo. El bug se encontró revisando el código del Back con **Claude vía Claude Code**, y el run se registró con Claude Code + MCP.
- **Qué digo:** «Con la base de datos real, 7 de 8. CP-037 falló porque el buscador exigía el permiso PuntoDeVenta: un cajero con solo CrearFactura no podía usar favoritos. Es el Bug 13978.»
- **Plan B:** `15-run-1000752-7-de-8.png` y `10-bug-13978-ficha.png`.

## Paso 3 · Demo 1 en vivo: PR nuevo → App Insights → comentario del agente

- **Diapositiva:** 33 («Demo 1 · Un PR nuevo y el agente responde»). El contexto está en la 28.
- **Qué abro:**
  - Azure DevOps, lista de PR del Back (enlace en el paso 1 de «Qué hago»).
  - App Insights (búsqueda de transacciones): https://portal.azure.com/#@dcp.pe/resource/subscriptions/823e3949-7c5f-4e45-9d8c-9ee06090b0a6/resourceGroups/rg-hackathon-trazabilidad/providers/microsoft.insights/components/hktraz-appi/searchV1
- **El cambio trivial:**
  - Un archivo **nuevo**, `docs/demo-en-vivo/demo-en-vivo.md`, con una nota de texto, creado desde la interfaz web.
  - No toca el README ni ningún archivo existente, así que no puede cambiar fines de línea.
  - La rama `demo/en-vivo-3001` sale de `desarrollo` y ya tiene ese archivo, todavía sin PR (paso 3 de «Antes de empezar»).
- **Qué hago (todo en la interfaz):**
  1. **Crear el PR (~40 s):**
     1. Abre https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_git/Hackathon-Back-PV/pullrequests?_a=active
     2. Arriba a la derecha, pulsa **New pull request**.
     3. En la barra superior, elige la rama de origen **`demo/en-vivo-3001`** → **into** → rama destino **`desarrollo`**.
     4. **Title:** `[DEMO] Demo en vivo: revisión automática de un PR nuevo`.
     5. **Description:** `PR de la demostración en vivo. Solo agrega una nota; no cambia código. Datos ficticios. No se completará.`
     6. En **Work items to link**, escribe `13963` y elige «[DEMO] RF-VTA-12 · Favoritos en Nueva Venta».
     7. En **Tags**, escribe `hackathon-ia` y pulsa Enter.
     8. Deja vacío **Reviewers**. Pulsa **Create**, no «Create as draft», porque un borrador no dispara al agente.
     9. Anota el número del PR que aparece arriba (`!117xx`).
  2. **Ver el evento en App Insights (portal de Azure):**
     1. En la pestaña https://portal.azure.com, escribe `hktraz-appi` en el buscador superior y abre el recurso **hktraz-appi** (Application Insights).
     2. En el menú izquierdo, entra a **Investigar** → **Búsqueda de transacciones**. Si el portal sale en inglés: **Investigate** → **Transaction search**.
     3. En el cuadro de búsqueda, escribe el número del PR. Rango: **Last 30 minutes** → **Actualizar**.
  3. **Ver la respuesta del agente:**
     1. Vuelve a la pestaña del PR.
     2. A los ~40 s aparece el hilo **«Revisión automática de trazabilidad (generada con IA). Una persona decide.»**. Si no lo ves, recarga con F5.
     3. Baja por el hilo: señala la tabla de reglas con su semáforo y el pie con el tiempo y el costo.
     4. Arriba, en el recuadro de checks, señala el estado `trazabilidad/revision`.
- **Si la interfaz falla:** respaldo por comandos, `.\scripts\demo1-pr-en-vivo.ps1 -Paso Crear`.
- **Qué debe verse:**
  - En App Insights, una traza `devops-evento` con el mensaje «Encolado: PR <n> @ <commit>». Puede tardar 1–2 min en aparecer en la búsqueda.
  - En el PR, el hilo del agente con un semáforo por regla. Como no cambia código, lo esperable es N/A o AMARILLO.
  - El estado `trazabilidad/revision` aparece en los checks.
- **IA:**
  - La Function de Azure solo valida y encola, sin IA.
  - El worker de mi PC ejecuta **Claude (Sonnet) vía Claude Code** (`claude -p`, skill `revision-pr`, solo lectura, tope USD 1 y 5 min). ~USD 0,20–0,26.
- **Qué digo (mientras espera):** «La Function de Azure validó el evento y lo encoló. Mi PC toma la cola, lee el ERS, el PBI, el Test Plan y el diff, y deja un solo comentario con un semáforo por regla. Cuesta unos 20 centavos y no aprueba nada: decide una persona.»
- **Plan B:**
  - `04-pr-11728-hilo-revision-azure.png` (hilo real 37515) y `11-app-insights-evento-pr-11728.png`.
  - Si tarda más de 2 min, sigue con la Demo 2 y vuelve al PR al final.
- **Después del evento:** abandona este PR (no lo completes).

## Paso 4 · Pruebas automáticas al pasar a certificación: run 1000753 (8/8) y Bug 13978

- **Diapositiva:** 29 («Agente de pruebas: E2E al llegar a certificación»).
- **Qué abro:**
  - Run: https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_testManagement/runs?_a=runCharts&runId=1000753
  - Bug: https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_workitems/edit/13978
  - Opcional: el PR 11713, hilo 37482 (tabla final).
- **Qué hago:**
  1. En el run, muestra «[DEMO] E2E certificación RF-VTA-12 · PR 11713 @ 277fa36»: 8/8 Passed.
  2. Pestaña **Test results** → abre **CP-037** → **Attachments**: la captura de evidencia.
  3. En el Bug 13978 → **Discussion**: el comentario «Verificación automática (agente de trazabilidad). CP-037 (Test Case 13974) pasó en el run 1000753…».
- **Qué debe verse:**
  - 8/8 con capturas adjuntas.
  - El bug sigue en **New**: el agente avisa, pero no lo cierra.
- **IA:** **ninguna**. Es Playwright: compila el Front de `certificacion`, corre la suite y registra el run. Tardó 181 s y costó USD 0. El comentario en el bug es una plantilla.
- **Qué digo:** «Al fusionar a certificación, el agente compila el Front real y corre la suite solo: 8 de 8, sin costo de IA. Ojo: es con API simulada. CP-037 con la base de datos real sigue pendiente; por eso la regla 12.8 queda en amarillo y el bug no se cierra solo.»
- **Plan B:** `08-run-1000753-8-de-8.png`, `09-bug-13978-comentario-agente.png` y `02-pr-11713-hilo-pruebas-e2e.png`.

## Paso 5 · Demo 2 en vivo: PR 11729 en ROJO → Completar → override → Cancelar

- **Diapositiva:** 34 («Demo 2 · El quality gate bloquea el PR»). El contexto está en la 30.
- **Qué abro:** https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_git/Hackathon-Back-PV/pullrequest/11729
- **Qué hago:**
  1. En **Overview**, señala el recuadro **«2 required checks failed»**:
     - «1 regla(s) en ROJO sin evidencia: RF-VTA-12.3», que es la política externa del agente;
     - «Comments must be resolved».
  2. Baja al hilo del agente (37516): **RF-VTA-12.3 🔴 ROJO**. El último commit, `4c162fe`, sube el máximo de favoritos de 5 a 6 y contradice el ERS.
  3. Arriba a la derecha, pulsa **Complete**. Si no aparece, abre el menú de la flecha junto a **Set auto-complete** → **Complete**.
  4. En el diálogo, señala que Azure DevOps exige marcar **«Override branch policies and enable merge»** con un motivo.
  5. **No marques el override.** Pulsa **Cancel**.
- **Qué debe verse:** el PR sigue **Active**, con el estado `trazabilidad/revision = failed`. Si alguien intenta completar sin override, la API responde 403 «requires an explicit override».
- **IA:**
  - El ROJO y el estado `failed` los publicó **Claude vía Claude Code** (revisión del commit 4c162fe: 36 s, USD 0,26).
  - El bloqueo **no es IA**: es una política obligatoria de Azure DevOps (políticas 426–437).
- **Qué digo:** «La IA no aprueba: bloquea por falta de evidencia. El bloqueo es una política de Azure DevOps; una persona resuelve el hilo o hace un override justificado. Yo no lo marco.»
- **Plan B:** `20-pr-11729-rojo-failed.png` (ROJO actual, ya en la diapositiva 34), `07-pr-11729-completar-exige-override.png` (diálogo) y `05-pr-11729-gate-politicas.png`.
- **Nunca completar el PR 11729.**

## Paso 6 · Matriz de trazabilidad en el PR 11714

- **Diapositiva:**
  - **Parte A**, diapositiva 25 («Matriz de trazabilidad»): la matriz del 27/11, armada con Claude Code.
  - **Parte B**, diapositiva 30: la matriz que hizo el agente sola en el PR 11714.
- **Qué abro:** https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_git/Hackathon-Back-PV/pullrequest/11714?_a=overview&discussionId=37483
- **Qué hago:**
  1. El enlace abre el PR (certificacion → produccion, **Active**) en el hilo 37483.
  2. Muestra el encabezado del semáforo (AMARILLO: 8 reglas = 4 VERDE · 4 AMARILLO · 0 ROJO).
  3. Baja por la tabla regla → criterio → caso → PR/commit → resultado. Detente en **RF-VTA-12.8 (AMARILLO: «repetir CP-037 contra la API real»)**.
  4. Baja hasta las **notas de versión**.
- **Qué debe verse:** la matriz completa, ninguna regla sin evidencia, y el PR sin completar.
- **IA:** **Claude vía Claude Code** (skill `matriz-release`). Reunió 13 work items y 10 PR en 46 s, por USD 0,27.
- **Qué digo:** «Al abrir el pase a producción, el agente arma la matriz y las notas de versión. Lo que no tiene evidencia sale en rojo; lo parcial, en amarillo. El pase lo decide Soporte, no la IA: este PR sigue abierto.»
- **Plan B:** `03-pr-11714-hilo-matriz.png` y `17-pr-11324-pase-produccion.png` (el flujo de pase del 27/11).

## Paso 7 · Demo 3: dashboard, pestaña Calidad (apto / no apto)

- **Diapositiva:** 35 («Demo 3 · ¿Está apto para producción?»). El contexto está en la 31.
- **Qué abro:** `file:///D:/Hackaton/agente-ciclo-vida/dashboard/index.html#calidad`
- **Qué hago:**
  1. Señala la banda **«Datos de demostración»** arriba.
  2. Muestra los indicadores: 1/4 aptos, reglas con prueba, casos pasados/fallidos y bugs abiertos.
  3. Recorre la tabla de veredictos:
     - **RF-VTA-14:** APTO.
     - **RF-VTA-13:** NO APTO (casos fallidos y bug reabierto).
     - **RF-CAJ-04:** NO APTO (en QA sin casos).
     - **RF-VTA-12:** NO APTO (Bug 13978 abierto).
     - **RF-INV-07:** PENDIENTE.
  4. Opcional: pestaña **Trazabilidad**, con la matriz y el costo de IA por PR.
- **Qué debe verse:** 1 de 4 apto, y cada NO APTO con su motivo.
- **IA:**
  - El dashboard lo genera un script (`generar.js`), sin IA.
  - El **resumen semanal** (qué falta probar y riesgos) es de **Claude vía Claude Code**: USD 0,03 por semana, tope 0,30.
- **Qué digo:** «Para gerencia, una sola pregunta por requerimiento: ¿está apto para producción? El veredicto resume la evidencia; aprueba una persona. No medimos productividad y estos son datos de demostración.»
- **Plan B:** `18-dashboard-calidad-veredictos.png`, `19-dashboard-calidad-indicadores.png`, `14-dashboard-calidad.png` y `13-dashboard-trazabilidad.png`.

---

## Dónde está cada cosa en Azure DevOps

Proyecto: https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP

| Qué | Enlace exacto | Estado verificado (30/12) |
|---|---|---|
| PBI 13963 | https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_workitems/edit/13963 | Done · hackathon-ia |
| Test Plan 13975 / suite 13977 (definir) | https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_testPlans/define?planId=13975&suiteId=13977 | 8 casos (13967–13974) |
| Test Plan (ejecutar) | https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_testPlans/execute?planId=13975&suiteId=13977 | Último resultado: 8 passed |
| Run 1000752 (QA, BD real) | https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_testManagement/runs?_a=runCharts&runId=1000752 | 7/8 · CP-037 Failed |
| Run 1000753 (agente, API simulada) | https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_testManagement/runs?_a=runCharts&runId=1000753 | 8/8 Passed |
| Bug 13978 | https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_workitems/edit/13978 | New (abierto a propósito) |
| PR 11712 · revisión (hilo 37476) | https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_git/Hackathon-Back-PV/pullrequest/11712?_a=overview&discussionId=37476 | Completed · AMARILLO |
| PR 11713 · E2E (hilo 37482) | https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_git/Hackathon-Back-PV/pullrequest/11713?_a=overview&discussionId=37482 | Completed |
| PR 11714 · matriz (hilo 37483) | https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_git/Hackathon-Back-PV/pullrequest/11714?_a=overview&discussionId=37483 | Active · AMARILLO · no completar |
| PR 11728 · prueba en Azure (hilo 37515) | https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_git/Hackathon-Back-PV/pullrequest/11728?_a=overview&discussionId=37515 | Active · AMARILLO |
| PR 11729 · quality gate (hilo 37516) | https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_git/Hackathon-Back-PV/pullrequest/11729 | Active · ROJO · `failed` · no completar |
| PR activos del Back (crear PR) | https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_git/Hackathon-Back-PV/pullrequests?_a=active | — |
| Políticas de rama del Back (desarrollo) | https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_settings/repositories?repo=ee721347-651b-4afc-85b5-a5565b8f12c2&_a=policiesMid&refs=refs/heads/desarrollo | 426 comentarios + 427 estado (obligatorias) |
| Políticas (certificacion / produccion) | El mismo enlace con `refs=refs/heads/certificacion` o `refs=refs/heads/produccion` | 428–429 / 430–431 |
| Service Hooks | https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_settings/serviceHooks | PR created y PR updated → `hktraz-func-dcp26` |
| App Insights hktraz-appi (búsqueda) | https://portal.azure.com/#@dcp.pe/resource/subscriptions/823e3949-7c5f-4e45-9d8c-9ee06090b0a6/resourceGroups/rg-hackathon-trazabilidad/providers/microsoft.insights/components/hktraz-appi/searchV1 | Requiere PIM activo |
| Dashboard (local) | `file:///D:/Hackaton/agente-ciclo-vida/dashboard/index.html` (y `#calidad`) | Regenerado el 30/12 a las 09:40 |

---

## El flujo completo en Azure DevOps (quién hace qué y dónde entra la IA)

| # | Qué pasa | Quién lo hace | IA |
|---|---|---|---|
| 1 | Acta → historia (PBI) → ERS → diseño → registro en Azure DevOps | Andrea (persona) | Asistida con Claude Code; **la persona redacta y aprueba** |
| 2 | Casos de prueba desde el ERS y registro en Test Plans | Alexander (persona) | Asistida con Claude Code (skill `casos-de-prueba` + MCP); **la persona revisa** |
| 3 | Código en una rama y creación del PR hacia `desarrollo` | Frank (persona) | Cursor asiste el código; **la persona crea el PR** |
| 4 | El Service Hook envía el evento; la Function valida el secreto, evita duplicados y encola | Azure (automático) | **Ninguna** |
| 5 | Revisión del PR contra el ERS, el PBI y el Test Plan → comentario con semáforo + estado `trazabilidad/revision` | Agente (worker en mi PC) | **Claude vía Claude Code** (`revision-pr`, solo lectura) |
| 6 | Si hay regla en ROJO → `failed` → la política impide completar | Azure DevOps (política) | **Ninguna**: es una regla de rama |
| 7 | Aprobar, resolver el hilo y completar el PR a `desarrollo` | Revisor (persona) | **Ninguna**: **aprueba una persona** (override solo con motivo y permiso) |
| 8 | PR `desarrollo` → `certificacion`: aprobar y completar | QA (persona) | **Ninguna**: **aprueba una persona** |
| 9 | Al completarse: compila el Front, corre Playwright, registra el run y avisa en el bug | Agente | **Ninguna** (Playwright) |
| 10 | Verificar el bug, probar con la BD real y cerrar el bug | QA (persona) | **Ninguna**: **decide una persona** |
| 11 | PR `certificacion` → `produccion`: matriz de trazabilidad y notas de versión | Agente | **Claude vía Claude Code** (`matriz-release`) |
| 12 | Aprobar y completar el pase a producción | Soporte (persona) | **Ninguna**: **aprueba una persona** |
| 13 | Dashboard (trazabilidad y calidad) tras cada evento | Agente (script) | Ninguna; el **resumen semanal** sí usa Claude vía Claude Code |

**Regla de oro:** el agente comenta, registra y publica un estado. **Nunca aprueba, completa ni despliega.** Todas las aprobaciones las hace una persona.

---

## Dónde ve hoy el gerente el dashboard y qué faltaría para verlo sin mi PC

**Hoy:**
- Es un HTML autocontenido en mi PC (`D:\Hackaton\agente-ciclo-vida\dashboard\index.html`). El worker lo regenera tras cada evento.
- El gerente lo ve si se lo muestro en pantalla o si le envío ese archivo, que es una foto del momento.
- No hay URL compartida.

**Para que lo vea sin mi PC:**
1. **Dónde publicarlo:** una Static Web App (Free) en `rg-hackathon-trazabilidad`, que ya está prevista en `infra\main.bicep` con `crearDashboard=true`. Hay que protegerla con inicio de sesión de Entra ID (solo personas de DCP), porque el dashboard tiene datos internos. Un blob público no sirve por eso mismo.
2. **Quién lo regenera:** hoy `generar.js` corre en mi PC con mi `az login`. Para no depender de la PC, debe correr en Azure con la identidad administrada `hktraz-id`. Puede ser un timer en la Function o el worker en Container Apps (siguiente etapa de F7, con Microsoft Foundry). Esa identidad debe darse de alta en Azure DevOps con permiso de solo lectura en el proyecto de demo.
3. **Publicación automática:** tras cada regeneración, subir `index.html` a la Static Web App.
4. **Intermedio sin infraestructura nueva:** seguir generándolo en mi PC y subirlo a la Static Web App tras cada evento. Funciona mientras el worker esté encendido.

Todo esto requiere PIM y tu OK, porque crea recursos en el grupo de recursos.
