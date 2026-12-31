# PLAN — Trazabilidad Viva · Agente de IA para el ciclo de vida del software (Hackathon DataConsulting Dic 2026)

> **Retomar aquí (31/12/2026):** @CONTEXTO-HANDOFF.md. El código de F11/F12 y el PPT de 40 diapositivas están en la PC del trabajo sin subir: no modificar el código del agente ni el PPT en esta PC hasta sincronizar.

## OBJETIVO
Ganar la Hackathon DataConsulting Dic 2026 con "Trazabilidad Viva": un agente de IA que acompaña el ciclo de vida del software en Azure DevOps. El agente reacciona solo a eventos (PR creado, commit nuevo, pase a QA o a producción), hace el trabajo y lo deja registrado en Azure DevOps. Una persona siempre aprueba. Primero todo funciona en el PC de Alexander; al final se despliega en la suscripción de Azure de la Hackathon para que corra 24/7.

## EQUIPO
- Alexander (líder): QA, pase a producción, seguridad e integración.
- Andrea Faucheux: requisitos, ERS y diseño.
- Frank Paz: construcción e infraestructura.

## LO QUE YA EXISTE
- Azure DevOps: org dcpperu, proyecto "DCP - Punto de Venta Comercial ERPSCOP" (Scrum). Todo lo de la demo lleva "[DEMO]" y la etiqueta hackathon-ia.
- Caso demo RF-VTA-12 "Favoritos en Nueva Venta": PBI 13963, tareas 13964-13966, Test Plan 13975 / Suite 13977 con los casos 13967-13974, Bug 13978 (permiso PuntoDeVenta bloquea favoritos a usuarios con solo CrearFactura/CrearBoleta).
- Repos de demo sin CI/CD: Hackathon-Back-PV y Hackathon-Front-PV. Nunca tocar Back_Punto-venta, Front_Punto-venta ni qa-e2e-test-puntoventacomercial.
- Documentos en recursos\ (acta, historia, ERS, diseño, casos, reporte) y skills en .claude\skills\.
- Resultado QA actual: 7 de 8 Passed, CP-037 Failed (Bug 13978 reproducido).
- Receptor de eventos: D:\Hackaton\agente-ciclo-vida (Azure Functions, Node/TypeScript), POST /api/devops-evento con la cabecera x-hook-secret.
  - Túnel: devtunnel "agente-hackathon" -> https://4m7dvbj1-7071.brs.devtunnels.ms
  - Service Hooks creados: PR created y PR updated, solo Hackathon-Back-PV.
  - Probado: recibe eventos reales. Todavía no tiene IA.
- Desde la F7 (30/12/2026) basta 1 ventana: `npm.cmd start` en agente-ciclo-vida (worker en modo PC); la entrada de eventos es la Function de Azure. El túnel y Azurite ya no se usan.

## FASES (avanzar en orden y marcar lo terminado)

- [x] **F1. Cerrar el Bug 13978** (hecha el 29/12/2026: 9 comentarios publicados, Bug 13978 vinculado al caso 13974, run 1000752 "[DEMO] Ejecución RF-VTA-12" con 7 Passed y CP-037 Failed + bug, comentario de corrección en los PR 11324/11325 porque no admiten edición, `recursos/05`, guion Word y presentación actualizados a 7/8; script reutilizable `agente-ciclo-vida\scripts\registrar-run.ps1` para F4). Texto original de la fase: publicar los comentarios de los 8 casos y del bug (con borrador y OK de Alexander); decirle qué marcar a mano en Test Plans (7 Pass, CP-037 Fail con el bug vinculado). Actualizar recursos/05, la guía Word y la presentación con 7/8 y el bug.
- [x] **F2. Revisión de PR con IA** (hecha el 29/12/2026). Evidencia: PR 11712 (Hackathon-Back-PV → desarrollo), comentario del agente publicado solo vía Service Hook en el hilo 37476 (AMARILLO, 31,5 s, USD 0,19); reenvío del mismo evento → "commit ya revisado o en cola", sin revisión nueva. Cola con Azurite, `estado\revisados.json`, `estado\revisiones.jsonl`, skill `revision-pr` con la regla de brecha aprobada. Texto original:
- [ ] **F2 (texto original). Revisión de PR con IA:** evento PR -> responder 200 al instante y procesar en segundo plano -> deduplicar por commit (estado\revisados.json) -> `claude -p` con la skill revision-pr (lee el diff, el PBI vinculado y el ERS) -> un solo comentario en el PR con el semáforo por regla e impacto en BD/back/front (lo actualiza si ya existe). Registrar en estado\revisiones.jsonl. Tope de `--max-budget-usd 1` y 5 minutos. Instalar Azurite para quitar los avisos de AzureWebJobsStorage.
- [x] **F3** (hecha el 29/12/2026). Evidencia: PR 11712, commits 504ae68 → da7f0e7 (corrige Bug 13978: el buscador acepta CrearFactura/CrearBoleta) → bc7f0c5; el mismo hilo 37476 se actualizó en cada commit (5 → 4 alertas, sin contradicciones). Se registró la decisión 5 en `recursos/03` y los casos CP-040/CP-041 en `recursos/04`. Sigue AMARILLO porque la IA solo ve los archivos del PR (no el código ya existente en la rama destino): mejora pendiente. Texto original:
- [ ] **F3 (texto original).** Commit nuevo en el PR -> revisión de nuevo, el semáforo pasa de AMARILLO a VERDE.
- [x] **F4** (hecha el 29/12/2026). Evidencia: PR 11713 (desarrollo → certificacion) completado → el agente compiló el Front de certificacion (bf8e50c), corrió la suite (8 casos, API simulada; la regla de permiso del buscador se toma del Back en el commit 277fa36) y registró con `registrar-run.ps1` el run **1000753**: 8/8 Passed, con las 9 capturas adjuntas a los resultados. Comentario en el PR 11713 (hilo 37482) y aviso en el Bug 13978 (no lo cierra). 181 s, USD 0. Prueba previa sobre el certificacion anterior: 7/8 con CP-037 Failed (reproduce el bug). Texto original:
- [ ] **F4 (texto original).** PR fusionado a certificacion -> ejecutar Playwright de la suite 13977 y dejar resultados y capturas.
- [x] **F5** (hecha el 29/12/2026). Evidencia: PR 11714 (certificacion → produccion, **activo, no completado**) → el agente publicó la matriz y las notas de versión en el hilo 37483 (skill `matriz-release`): AMARILLO, 8 reglas = 4 VERDE · 4 AMARILLO · 0 ROJO (ninguna regla sin evidencia; las AMARILLO tienen solo evidencia con API simulada, casos sin ejecutar o decisiones de diseño que el ERS no recoge). 46 s, USD 0,27. Reunió 13 work items y 10 PR. Texto original:
- [ ] **F5 (texto original).** PR certificacion -> produccion -> matriz de trazabilidad y notas de versión como comentario; marcar en rojo las reglas sin evidencia.
- [x] **F6** (hecha el 29/12/2026). `agente-ciclo-vida\dashboard\`: `generar.js` lee `estado\` (revisiones, actividad, matrices), `recursos\` (ERS, casos) y Azure DevOps (Test Plan, runs, PR, aprobadores) y escribe `index.html` autocontenido (modo claro/oscuro): matriz regla → criterio → caso → PR → resultado, PR con quién aprobó/completó, 1.ª respuesta del agente, costo de IA por PR, runs y actividad. El agente lo regenera tras cada evento. Abrir: `start D:\Hackaton\agente-ciclo-vida\dashboard\index.html`. Texto original:
- [ ] **F6 (texto original).** Dashboard de trazabilidad (página web) con regla -> criterio -> caso -> PR -> resultado, quién aprobó, tiempos y costo.
- [x] **F7. Despliegue HÍBRIDO** (hecha el 30/12/2026). En Azure (`rg-hackathon-trazabilidad`, eastus2, etiquetas, despliegue Incremental `hktraz-hibrido-1` con `infra\hibrido.bicep`, 22 recursos): Function `hktraz-func-dcp26` (Flex Consumption, `MODO_TRABAJO=encolar`) + Storage `hktrazstdcp26` (colas y contenedor `estado`, sin claves) + Key Vault `hktraz-kv-dcp26` (HOOK-SECRET, rotado el 30/12; versiones anteriores deshabilitadas) + identidad administrada + App Insights + presupuesto USD 50 (alertas 50/80/100 %). En el PC: worker `npm.cmd start` con `MODO_TRABAJO=pc` y Claude Code local; ya no hacen falta túnel ni Azurite. Service Hooks → `https://hktraz-func-dcp26.azurewebsites.net/api/devops-evento`. Evidencia: PR 11728 (Hackathon-Back-PV → desarrollo): evento 05:07:51 UTC en App Insights → cola → worker → comentario AMARILLO en el hilo 37515 a los ~38 s, USD 0,23. Material: diapositiva 32 nueva (PPT de 36), guion actualizado, `recursos\F7-despliegue.md`. Sin Container Apps, ACR, Static Web App ni Foundry (quedan como siguiente etapa en `infra\main.bicep`). Incidente: el 30/12 la Function quedó detenida 10 min por un reinicio a medias del asistente; se volvió a arrancar. Texto original:
- [ ] **F7 (texto original). Despliegue** en "SUSCRIPCIÓN PRUEBAS HACKATON" (rol Owner por PIM; Alexander lo activa cada día por 8 h). Un solo grupo de recursos `rg-hackathon-trazabilidad`, infraestructura como código (Bicep): Azure Functions, Key Vault + Managed Identity, Application Insights, Container Apps Job para Playwright, Static Web App para el dashboard y el modelo vía Microsoft Foundry. Presupuesto con alerta de USD 50. Cambiar el Service Hook a la URL de la Function.
  - **Listo para desplegar (29/12/2026), sin desplegar nada.** Bicep (`infra\main.bicep`), código adaptado (Function `MODO_TRABAJO=encolar`, jobs `dist/src/worker.js`, estado en Blob, identidad administrada, run de Test Plans en TypeScript), Dockerfiles (`infra\docker\`) probados en local (worker con Claude Code 2.1.358; E2E 9/9 con Chromium en Linux), scripts `infra\preparar-imagenes.ps1` y `infra\desplegar.ps1`, guía `infra\LEEME-F7.md`. Respaldo del código anterior: `agente-ciclo-vida\.respaldo-antes-F7\`. Falta: PIM + recurso de Foundry con Claude Sonnet + alta de la identidad en Azure DevOps.
- [x] **F8. Material final** (hecha el 29/12/2026). Presentación con 6 diapositivas nuevas (27–32: agente, 3 hilos reales 37476/37482/37483, dashboard, antes/después y costos) y diapositivas 5, 19, 21, 23–26 y 34 corregidas; guion Word y guía QA Word (sección 11) actualizados; `recursos\guion-demo-agente.md` actualizado. Respaldos `*_RESPALDO-antes-F8.*`. Tiempos re-medidos: Vitest 565/565 ~74 s, Playwright 9/9 ~40 s. «Antes» = estimación del equipo. Aclarado en todo el material: el 8/8 es con API simulada; CP-037 con BD real pendiente → 12.8 AMARILLO. Mejora: la revisión de PR lee la rama destino y el Test Plan → VERDE en el PR 11715 (borrador, hilo 37484), 25 min y USD 0,47. Decisión 5 y CP-040/041: pendientes de confirmar con Andrea. Texto original:
- [ ] **F8 (texto original). Material final:** actualizar la presentación y el guion de la demo, con métricas (tiempo por fase antes/después, costo por requerimiento, cobertura de reglas).

- [x] **F9. Calidad para gerencia + Quality Gate** (hecha el 30/12/2026). Enfoque QA, sin métricas de productividad.
  - **Pestaña «Calidad»** en el dashboard (`dashboard\calidad.js` + `calidad.config.json`; `index.html#calidad`), con la banda «Datos de demostración» y solo work items y PR [DEMO]. Por requerimiento: reglas con prueba, casos pasados/fallidos/sin ejecutar, bugs abiertos/reabiertos y veredicto APTO / NO APTO / PENDIENTE. Tiempos de QA (llegada a certificación → certificado 6,8 d; bug abierto → cerrado 11,2 d). Por autor: bugs que QA encontró, reaperturas, tiempo de corrección y alertas del agente resueltas antes de QA. Alertas de calidad y línea de tiempo. Hoy: 1/4 aptos, 15/18 reglas con prueba, 14 casos pasados, 2 fallidos, 3 bugs abiertos.
  - **Datos ficticios** (`scripts\f9-datos-demo.js`): PBI 14227–14230 (RF-VTA-14 apto, RF-VTA-13 con casos fallidos y bug reabierto, RF-CAJ-04 en QA sin pruebas, RF-INV-07 pendiente), tareas, bugs 14233/14236/14237, casos 14241–14250 y suites 14251–14253 en el plan 13975. Etiqueta `datos-demo`.
  - **Resumen semanal con IA** (`src\lib\calidad.ts`): estado de calidad, qué falta probar y riesgos; tope USD 0,30; se guarda en `estado\calidad\resumen-AAAA-Sxx.json`. Semana 2026-S53: USD 0,03. Timer `calidad-diaria` en el worker (12:00 UTC) y regeneración tras cada evento de PR. Manual: `npm.cmd run calidad [-- --forzar]`.
  - **Quality gate** (`scripts\f9-politicas.js`, `src\lib\estadoPr.ts`): políticas 426–437 en `desarrollo`, `certificacion` y `produccion` de Hackathon-Back-PV y Hackathon-Front-PV (resolución de comentarios + estado `trazabilidad/revision`, obligatorias). Permiso de override solo para Alexander en esos dos repos. Evidencia en el PR 11729 (hilo 37516): commit 8f81da1 (máx. 5 → 6) → ROJO en RF-VTA-12.3 y estado `failed` (21 s, USD 0,20) → completar = HTTP 403 «requires an explicit override». Commit d6914bb (vuelve a 5) → AMARILLO y `succeeded` (23 s, USD 0,20), pero sigue bloqueado por el hilo activo. **No se completó.**
  - **Material:** diapositivas 32 «Agente 5 · Vista de calidad para gerencia» y 33 «Quality gate» (PPT de 38; respaldo `Hackathon_IA_DCP_RESPALDO-antes-F9.pptx`), guion Word con preguntas nuevas (respaldo `Guion_RESPALDO-antes-F9.docx`), `recursos\guion-demo-agente.md` y capturas `recursos\capturas-agente\img-calidad*.png`. Costo de IA de F9: USD 0,43.
  - **Efectos secundarios:** las ramas protegidas ya no aceptan push directo, y los PR activos 11326, 11714, 11715, 11728 y 11729 quedan sujetos a las políticas.
  - *Nota: tras F10, esas diapositivas son la 30 (trazabilidad y quality gate), la 31 (calidad) y las demos 34–35, en un PPT de 39.*

- [x] **F10. Material pulido para la presentación** (hecho el 30/12/2026). Bitácora completa en `recursos\06-bitacora-sesion-2026-12-30.md`.
  - **Capturas reales:** 19 PNG en `recursos\capturas-reales\`, tomadas con Playwright y Edge visible (perfil `D:\Hackaton\.perfil-capturas`, en `.gitignore`). El login y el MFA los hizo Alexander. Todas revisadas: sin encabezados HTTP, Key Vault, tokens ni correo.
    - Hilos del agente en los PR 11712, 11713, 11714 y 11728.
    - Gate del PR 11729: checks y diálogo Completar con override. No se marcó el override; se cerró con Cancel.
    - Runs 1000752 y 1000753, Bug 13978, evento del PR 11728 en App Insights, Service Hooks (solo la lista) y dashboard (vista principal y Calidad).
    - **Falta (opcional):** el PR 11729 en ROJO/`failed`. Ya no se ve porque el estado actual es `succeeded`, y volver a verlo exige un commit.
  - **PPT** `Hackathon_IA_DCP_final.pptx`, ahora de **39 diapositivas** (respaldo `Hackathon_IA_DCP_RESPALDO-antes-pulido.pptx`):
    - Imágenes de «reproducción» cambiadas por capturas reales (diapositivas 21, 24 y 26).
    - Nuevas: 27 cinco agentes · 28 revisión · 29 pruebas (8/8 con API simulada, CP-037 con BD real pendiente) · 30 trazabilidad y quality gate · 31 calidad · 32 arquitectura · 33–35 puentes de demo con captura de respaldo · 38 resultados y siguientes pasos (Foundry, mutation testing, causa raíz).
    - Las diapositivas de Andrea y Frank no cambian de contenido; solo se alinearon los títulos de 13–16.
    - Exportada a imagen y revisada una por una.
  - **Guion:** el Word sigue la nueva numeración 27–39 (respaldo `Guion_RESPALDO-antes-pulido.docx`); `recursos\guion-demo-agente.md` tiene las referencias y el plan B con capturas reales.
  - **Checklist:** `recursos\checklist-presentacion.md` + `Checklist_Presentacion.docx` (2 páginas): noche anterior, 30 min antes con enlaces, tabla por diapositiva y presentador, demo en vivo en 3 pasos, plan B, 8 preguntas del jurado y limpieza después del evento.
    - Prueba rápida verificada: un POST sin secreto a la Function devuelve 401.
  - **Respaldos del PPT borrados** (30/12/2026, a pedido de Alexander): `Hackathon_IA_DCP_RESPALDO-antes-7de8/F7/F8/F9/pulido.pptx`. Solo queda `Hackathon_IA_DCP_final.pptx`.
  - **Pendiente:**
    - Cerrar el Edge de capturas.
    - Reiniciar el worker antes del evento (timer `calidad-diaria`).
    - No completar el PR 11729 (Demo 2).
    - Confirmar con Andrea la decisión 5 y CP-040/041.

- [x] **F11. Agente 100 % en Azure, sin el PC** (hecho el 30/12/2026). Detalle completo en `recursos\F7-despliegue.md` (sección F11) y la comparación de IA en `recursos\08-comparacion-ia-claude-vs-azure-openai.md`.
  - **IA en Azure OpenAI:** `hktraz-aoai-dcp26`, despliegue `gpt-5-5` (gpt-5.5, Global Standard, 100 K TPM, sin claves). `MODO_IA=claude|azure-openai`: **en la nube siempre `azure-openai`**; `claude` solo para el plan B en el PC.
    - Comparación en DRY_RUN: PR 11729 ROJO en los dos; PR 11712 AMARILLO (Claude) vs VERDE (Azure OpenAI).
    - Azure OpenAI no es claramente peor: algo más permisivo, menos alertas, ~30 % más caro.
  - **Worker en la nube:** ACR `hktrazacrdcp26` + entorno `hktraz-cae` + jobs `hktraz-job-revision`, `-e2e`, `-matriz` (por cola, KEDA con `hktraz-id`), `-calidad` (12:00 UTC) y `-barrido` (cada 5 min).
    - Azure DevOps se accede con el PAT `hktraz-agente`, guardado como `ADO-PAT` en Key Vault. **Vence el 06/01/2027.**
    - IaC: `infra\nube.bicep`, desplegado como `hktraz-nube-1`, `-2a` y `-2b`. Todo Create, 0 Modify/Delete.
  - **Prueba sin el PC** (worker local cerrado), sin completar ningún PR:
    - PR 11749 → desarrollo: VERDE, 37,6 s, USD 0,30.
    - PR 11750 → certificacion: AMARILLO, USD 0,56; E2E **8/8, run 1000762**, 71 s. La E2E se encoló a mano porque la Function solo la dispara al completar.
    - PR 11751 → produccion: matriz AMARILLO, USD 0,33.
    - Job de Calidad: dashboard en Blob `estado/dashboard/`.
    - Trazas en App Insights (`AppRoleName startswith "hktraz-job"`).
  - **Prueba inválida:** PR 11746–11748, abandonados (rama sin commit padre). El run 1000761 quedó marcado como «NO válido».
  - **Plan B:** volver a `MODO_TRABAJO=pc` en el PC (pasos en `F7-despliegue.md`).

- [x] **F12. Vista de calidad para el gerente, sin PC ni descargas** (hecha el 30/12/2026).
  - **Wiki del proyecto** (no existía; se creó solo con páginas [DEMO]): «[DEMO] Hackathon IA - Trazabilidad Viva» → «Calidad del proyecto». Markdown nativo con banda de datos de demostración, veredicto APTO/NO APTO con motivo, tiempos de QA, calidad por autor (sin ranking), resumen semanal con IA, últimos runs y enlaces a PR [DEMO], Test Plan 13975 y bugs.
    - La reescribe el job `hktraz-job-calidad` (12:00 UTC) y los jobs de revisión, E2E y matriz tras cada evento de PR (`src\lib\wiki.ts`, `actualizarVistaCalidad` en `src\worker.ts`; `CALIDAD_TRAS_EVENTO=false` lo apaga). Imágenes `agente-worker:v3` y `agente-e2e:v3`; variable `DASHBOARD_DEVOPS_URL` en `infra\nube.bicep`.
    - PAT: `hktraz-agente-2` (scopes anteriores + Wiki read & write, vence el 06/01/2027) como versión nueva de `ADO-PAT`; `hktraz-agente` revocado.
  - **Dashboard** «[DEMO] Calidad Trazabilidad Viva» (`scripts\f12-dashboard.js`; «Overview» no se tocó), solo widgets nativos: Markdown con enlace a la Wiki, Query Tile de bugs [DEMO] abiertos (3) y reabiertos (1), Chart for Test Plans (8 Passed) y Markdown con los PR [DEMO]. Consultas nuevas en «Shared Queries/[DEMO] Hackathon IA».
    - El widget nativo de PR solo filtra por revisor o creador, así que no listaba nada al gerente. Se reemplazó por un Markdown con enlaces vivos.
  - **Enlaces para el gerente:**
    - Wiki: https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_wiki/wikis/DCP---Punto-de-Venta-Comercial-ERPSCOP.wiki?pagePath=%2F%5BDEMO%5D%20Hackathon%20IA%20-%20Trazabilidad%20Viva%2FCalidad%20del%20proyecto
    - Dashboard: https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP/_dashboards/dashboard/259b9347-3ce0-438d-95bf-b96d84429450
  - **Material:** capturas `recursos\capturas-reales\21-dashboard-devops-calidad.png` y `22-wiki-calidad-gerente.png`; diapositiva **32 «Lo que ve el gerente»** (el PPT pasa a **40**; desde la antigua 32 todo sube +1). Respaldo `Hackathon_IA_DCP_RESPALDO-antes-F12.pptx`.
  - **Después del evento:** borrar también la Wiki del proyecto (solo tiene páginas [DEMO]), el dashboard y la carpeta de consultas [DEMO].

## ESTADO AL 30/12/2026 (para retomar en cualquier PC)

**Hecho:** F1–F11. **El agente corre 100 % en Azure** (F11). El PC ya no hace falta:
- **Azure (`rg-hackathon-trazabilidad`):**
  - Function `hktraz-func-dcp26` (recibe y encola).
  - Colas en `hktrazstdcp26`.
  - Container Apps Jobs `hktraz-job-*` (revisión, E2E, matriz, calidad, barrido).
  - Azure OpenAI `hktraz-aoai-dcp26`.
  - Key Vault (`HOOK-SECRET`, `ADO-PAT`), App Insights y presupuesto de USD 50.
- **Worker del PC (DCPLAPDEV08): CERRADO.** Solo es el plan B (`MODO_TRABAJO=pc`, `MODO_IA=claude`). Si se abre, pausar antes los jobs por cola o aceptar que compitan por los mensajes.
- **Renovar el PAT antes del 06/01/2027** si el agente sigue en uso. Pasos:
  1. Crear un PAT nuevo con los mismos scopes.
  2. Guardarlo en Key Vault como una versión nueva de `ADO-PAT`.
  3. Los jobs lo leen en la siguiente ejecución.
- **Para cambiar el código de los jobs:**
  1. `infra\preparar-imagenes.ps1 -Acr hktrazacrdcp26 -Tag vN`.
  2. Desplegar `infra\nube.bicep` con `crearIa=false crearWorker=false crearJobs=true imagenWorker=…:vN`. Este paso es un **Modify** de los jobs: hacer antes el what-if.
- **Demo 2 lista:** PR 11729 en **ROJO/failed**.
  - Commit `4c162fe` (MaxFavoritos 5 → 6) subido el 30/12 a las 14:39 UTC.
  - El agente respondió en 36 s, por USD 0,26 (hilo 37516): «2 required checks failed».
  - Captura real `recursos\capturas-reales\20-pr-11729-rojo-failed.png` (y `_completa.png`), puesta en la **diapositiva 34** junto con el texto y las notas. Respaldo: `Hackathon_IA_DCP_final-antes-sync.pptx`.
  - **No completar el PR 11729.**
- **Sincronización de esta PC:**
  - GitHub `65b4cad` traído.
  - Repos clonados en los mismos commits que la otra PC: Back `demo/f9-quality-gate`, Front `desarrollo`, `_wt-back` 277fa36 y `_wt-front` bf8e50c. El Back está ahora en `4c162fe`.
  - `.gitignore` raíz corregido (Hackathon-*, _wt-*, local.settings.json, estado, eventos, node_modules, .perfil-capturas). Sin commit; respaldo `.gitignore-antes-sync`.
  - `local.settings.json` sin HOOK_SECRET; el modo PC no lo necesita.

**Cómo dejar una PC lista (solo para el plan B desde F11):**
1. `git pull` en `D:\Hackaton`.
2. Poner los repos Hackathon-* en los commits de arriba.
3. `npm.cmd install` y `npm.cmd run build` en `agente-ciclo-vida`.
4. En `local.settings.json`: `MODO_TRABAJO=pc`, `DRY_RUN=false`, `AzureWebJobsStorage__accountName` y `STORAGE_ACCOUNT` = `hktrazstdcp26`, `AZURE_TOKEN_CREDENTIALS=dev`, sin secretos.
5. `az login` en la suscripción `823e3949-…`.
6. `npm.cmd start`.

PIM solo hace falta para administrar recursos de Azure, no para el worker.

**Falta:**
- **El repo de GitHub `ajhuallpadcp/hackaton` es PÚBLICO.** No tiene secretos: se revisaron 446 archivos de los 2 commits y no aparece el HOOK-SECRET vigente, la contraseña de SQL ni patrones de claves. Sí expone datos internos:
  - el ID de suscripción;
  - la org `dcpperu`;
  - la URL de la Function;
  - 2 correos reales en `scripts\f9-datos-demo.js`;
  - nombres en las capturas;
  - actas y guiones.

  Recomendado: pasarlo a **privado** (Settings → General → Danger Zone). Es una decisión de Alexander.
- Service Hooks: el 30/12 los dos quedaron en «Enabled (restricted)» (`onProbation`) por los fallos de la madrugada (Function detenida), y Azure DevOps retuvo el evento del PR 11736. Alexander los deshabilitó y volvió a habilitar. **Arreglo permanente (30/12):** timer `barrido-pr` en el worker (`src\functions\barridoPr.ts`): al arrancar y cada 2 min lista los PR activos de Hackathon-* y encola los commits de las últimas 6 h sin revisión (o sin matriz si van a produccion). Usa la misma deduplicación que la Function y encola como máximo 3 por pasada. Variables: `BARRIDO_CRON`, `BARRIDO_HORAS`, `BARRIDO_MAX`, `BARRIDO_ACTIVO=false` para apagarlo. No cubre las E2E al completar hacia certificacion (siguen dependiendo del hook).
- Confirmar con Andrea la decisión 5 y CP-040/041.
- Antes del evento: ya no hay que reiniciar el worker del PC (F11). Basta con revisar en App Insights que `hktraz-job-barrido` corre cada 5 min.
- Después del evento: borrar `rg-hackathon-trazabilidad` (etiqueta borrar-despues=2027-01-15; incluye Azure OpenAI, ACR y jobs), revocar el PAT `hktraz-agente` y borrar los repos Hackathon-*. Rotar la contraseña de SQL.
### Notas de seguridad (29/12/2026)
- Contraseña de SQL quitada del `CLAUDE.md` del Back en `desarrollo` (PR 11716, ahora `$env:SQL_PASSWORD_DEV`). Sigue en el historial (6 commits) y en `appsettings.Development.json` de todas las ramas del Back; no se reescribió historial (requiere OK de Alexander). Recomendado: rotarla y pasar la cadena a user-secrets.
- HOOK_SECRET y contraseña: 0 apariciones en capturas, evidencias, PPT, guion, guía y dashboard.
- PR 11621 ya estaba completado (no se puede abandonar); rama `prueba-hook` borrada.
- **Decisión de Alexander (29/12/2026): no se reescribe el historial.** La contraseña de SQL la **rota el equipo**. Los repos `Hackathon-Back-PV` y `Hackathon-Front-PV` **se borran tras el evento**.

### Notas de F7 (suscripción de Azure)
- El rol Owner está activo en "SUSCRIPCIÓN PRUEBAS HACKATON", ID `823e3949-7c5f-4e45-9d8c-9ee06090b0a6`, y Azure CLI ya apunta a ella (anotado el 29/12/2026).
- Usar SOLO esa suscripción para recursos de Azure.
- La activación por PIM dura 8 h: si algo falla por permisos, avisar a Alexander.

## REGLAS
- Solo datos ficticios. Nada de credenciales en archivos, prompts, capturas ni comentarios.
- El agente solo comenta y registra: nunca aprueba, fusiona ni despliega a producción.
- Antes de escribir en Azure DevOps, crear recursos en Azure, hacer commit o push: mostrar el borrador o el plan y esperar el OK de Alexander.
- Mínimo privilegio y todo con [DEMO] / hackathon-ia.
- Si el rol de la suscripción no está activo o ya venció (era hasta el 25/12), avisar antes de F7 para pedir la extensión.

## CÓMO TRABAJAMOS
- Al empezar cada sesión: leer PLAN.md, decir en qué fase vamos, qué sigue y qué se necesita de Alexander (por ejemplo, levantar el túnel o activar PIM).
- Explicar cada paso en simple: qué se va a hacer y qué resultado esperar, con comandos exactos para PowerShell en Windows (usar npm.cmd y func.cmd).
- Si algo falla, diagnosticar y proponer la solución antes de pedir ayuda.
