# PLAN — Trazabilidad Viva (Hackathon DataConsulting Dic 2026)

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
- Para correrlo hacen falta 2 ventanas: `func.cmd start` en agente-ciclo-vida y `devtunnel host agente-hackathon`.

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
- [ ] **F7. Despliegue** en "SUSCRIPCIÓN PRUEBAS HACKATON" (rol Owner por PIM; Alexander lo activa cada día por 8 h). Un solo grupo de recursos `rg-hackathon-trazabilidad`, infraestructura como código (Bicep): Azure Functions, Key Vault + Managed Identity, Application Insights, Container Apps Job para Playwright, Static Web App para el dashboard y el modelo vía Microsoft Foundry. Presupuesto con alerta de USD 50. Cambiar el Service Hook a la URL de la Function.
  - **Listo para desplegar (29/12/2026), sin desplegar nada.** Bicep (`infra\main.bicep`), código adaptado (Function `MODO_TRABAJO=encolar`, jobs `dist/src/worker.js`, estado en Blob, identidad administrada, run de Test Plans en TypeScript), Dockerfiles (`infra\docker\`) probados en local (worker con Claude Code 2.1.358; E2E 9/9 con Chromium en Linux), scripts `infra\preparar-imagenes.ps1` y `infra\desplegar.ps1`, guía `infra\LEEME-F7.md`. Respaldo del código anterior: `agente-ciclo-vida\.respaldo-antes-F7\`. Falta: PIM + recurso de Foundry con Claude Sonnet + alta de la identidad en Azure DevOps.
- [x] **F8. Material final** (hecha el 29/12/2026). Presentación con 6 diapositivas nuevas (27–32: agente, 3 hilos reales 37476/37482/37483, dashboard, antes/después y costos) y diapositivas 5, 19, 21, 23–26 y 34 corregidas; guion Word y guía QA Word (sección 11) actualizados; `recursos\guion-demo-agente.md` actualizado. Respaldos `*_RESPALDO-antes-F8.*`. Tiempos re-medidos: Vitest 565/565 ~74 s, Playwright 9/9 ~40 s. «Antes» = estimación del equipo. Aclarado en todo el material: el 8/8 es con API simulada; CP-037 con BD real pendiente → 12.8 AMARILLO. Mejora: la revisión de PR lee la rama destino y el Test Plan → VERDE en el PR 11715 (borrador, hilo 37484), 25 min y USD 0,47. Decisión 5 y CP-040/041: pendientes de confirmar con Andrea. Texto original:
- [ ] **F8 (texto original). Material final:** actualizar la presentación y el guion de la demo, con métricas (tiempo por fase antes/después, costo por requerimiento, cobertura de reglas).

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
