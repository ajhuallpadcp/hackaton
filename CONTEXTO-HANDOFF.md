# CONTEXTO-HANDOFF — Trazabilidad Viva · Agente de IA para el ciclo de vida del software (31/12/2026)

> ⚠️ **El código de F11/F12 y el PPT de 40 diapositivas están en la PC del trabajo (DCPLAPDEV08) sin subir. No modificar el código del agente ni el PPT en esta PC hasta sincronizar.**
>
> Último commit en GitHub: `e04fdb3` «cambios v3» (30/12, 18:12 h de Lima). Trae F11 y una parte de F12. Lo que falta está en la sección 3.

## 1. Objetivo y equipo
- **Objetivo:** ganar la Hackathon DataConsulting Dic 2026 con «Trazabilidad Viva», un agente de IA que acompaña el ciclo de vida del software en Azure DevOps.
  - Reacciona a eventos: PR creado, commit nuevo, pase a certificación y pase a producción.
  - Deja todo registrado en Azure DevOps.
  - **Nunca aprueba, completa PR ni despliega: decide una persona.**
- **Equipo:**
  - Alexander (líder): QA, pase a producción, seguridad e integración.
  - Andrea Faucheux: requisitos, ERS y diseño.
  - Frank Paz: construcción e infraestructura.
- **Caso demo:** RF-VTA-12 «Favoritos en Nueva Venta».
  - PBI 13963 y Test Plan 13975 / Suite 13977.
  - Bug 13978, todavía abierto.
  - El 8/8 es con API simulada; CP-037 con la BD real sigue pendiente.

## 2. Qué se hizo en la PC del trabajo (30/12, 08:30–18:32)
- **Sincronización:** desde GitHub `65b4cad`. Se quitó el HOOK_SECRET viejo de los archivos locales. El repo de GitHub `ajhuallpadcp/hackaton` se pasó a **privado**; se revisaron 446 archivos y no hay secretos.
- **Demo 2:** commit `4c162fe` (MaxFavoritos 5 → 6) en `demo/f9-quality-gate`.
  - El PR 11729 quedó en **ROJO/failed** a los 36 s: «2 required checks failed».
  - **No se completó.** Se actualizó la diapositiva 34.
- **F11 · Agente 100 % en Azure:**
  - Azure OpenAI `hktraz-aoai-dcp26`, despliegue `gpt-5-5` (gpt-5.5, Global Standard, pago por uso, sin claves).
  - `MODO_IA=claude|azure-openai`: en la nube siempre `azure-openai`; `claude` solo para el plan B en el PC.
  - Comparación en `recursos\08-comparacion-ia-claude-vs-azure-openai.md`: los dos dan ROJO en el 11729, pero Azure OpenAI es algo más permisivo.
  - ACR `hktrazacrdcp26`, entorno `hktraz-cae` y 5 jobs: revisión, E2E (Chromium), matriz, calidad (diario a las 12:00 UTC) y barrido (cada 5 min, respaldo de los Service Hooks).
  - **Prueba sin el PC:**
    - PR 11749: revisión VERDE.
    - PR 11750: revisión AMARILLO + E2E 8/8 (run 1000762).
    - PR 11751: matriz AMARILLO.
    - PR 11746–11748 abandonados y run 1000761 marcado «NO válido» (prueba fallida).
  - Gasto estimado: ~USD 3,5.
- **F12 · Vista para el gerente:**
  - Se creó la Wiki del proyecto (no existía), solo con páginas [DEMO]: «[DEMO] Hackathon IA - Trazabilidad Viva» › «Calidad del proyecto». La reescriben el job de calidad y cada job tras un evento de PR.
  - Dashboard «[DEMO] Calidad Trazabilidad Viva» con widgets nativos y consultas nuevas en «Shared Queries/[DEMO] Hackathon IA».
  - Token de acceso personal (PAT) `hktraz-agente-2` (incluye Wiki) guardado en Key Vault como `ADO-PAT`; vence el 06/01/2027. El anterior, `hktraz-agente`, está revocado.
  - Imágenes `agente-worker:v3` y `agente-e2e:v3` en ACR. Confirmado el 31/12: `hktraz-job-e2e` usa v3.
  - PPT de 40 diapositivas: la 32 nueva es «Lo que ve el gerente». Capturas 20, 21 y 22.

## 3. Qué hay en esta PC (31/12)
- **`git pull`:** trajo `3ed941a` y `e04fdb3` (de `65b4cad` a `e04fdb3`, 54 archivos).
  - **Sí llegó:** código F11 (`infra\nube.bicep`, `azureOpenai.ts`, `barridoPr.ts`, `telemetria.ts`) y parte de F12 (`src\lib\wiki.ts`, `actualizarVistaCalidad` en `worker.ts`, `scripts\f12-wiki-inicial.js`).
  - **Sí llegó:** `recursos\guia-demo-paso-a-paso.md`, `07-plan-dashboard-azure.md`, `08-comparacion-…`, diagramas en `recursos\diagramas\` y la captura 20.
  - **Sí llegó:** `PLAN.md` con F11 y «Estado al 30/12».
- **NO llegó** (sigue solo en la PC del trabajo):
  - `scripts\f12-dashboard.js`.
  - Los cambios F12 en `infra\nube.bicep` (`DASHBOARD_DEVOPS_URL`) y en `infra\docker\Dockerfile.e2e`.
  - La fase F12 en `PLAN.md`.
  - El **PPT de 40 diapositivas**: aquí `Hackathon_IA_DCP_final.pptx` tiene 39.
  - El respaldo `Hackathon_IA_DCP_RESPALDO-antes-F12.pptx`.
- **`Hackathon-Back-PV`:** puesto en `4c162fe` (rama `demo/f9-quality-gate`).
- **Capturas rehechas el 31/12** en esta PC, con el perfil `D:\Hackaton\.perfil-capturas`. Revisadas: sin secretos.
  - `recursos\capturas-reales\20-pr-11729-rojo-failed.png` (+ `_completa.png`): «2 required checks failed», RF-VTA-12.3 en ROJO.
  - `21-dashboard-devops-calidad.png`: 3 bugs abiertos, 1 reabierto, Test Plan con 8 Passed y lista de PR [DEMO].
  - `22-wiki-calidad-gerente.png`: veredictos 1 de 4 aptos, última actualización el 30/12 a las 18:31.

- **Diagramas rehechos el 31/12** en esta PC, con el MCP de draw.io (`@next-ai-drawio/mcp-server` 0.4.17, instalado a nivel de usuario). Reflejan la arquitectura actual F11/F12: todo en Azure con Azure OpenAI.
  - `recursos\diagramas\09-arquitectura-agente-ejecutivo.drawio` + `.png`: 1 página para el jurado, de izquierda a derecha (Azure DevOps → Function → colas → 5 jobs → Azure OpenAI → resultados). Incluye las franjas «Dónde entra la IA» y «Decide una persona» y el plan B punteado.
  - `recursos\diagramas\08-arquitectura-agente-trazabilidad.drawio` + `-p1/-p2/-p3.png`, técnico:
    - p1: arquitectura completa con los nombres reales de los recursos.
    - p2: flujo por evento (PR creado, commit nuevo, PR a certificacion, PR a produccion, barrido, calidad diaria).
    - p3: secuencia de un PR con tiempos reales (revisión ~40–70 s, E2E 71 s, matriz ~50 s).
  - Ya no aparecen el túnel, Azurite ni el PC como camino principal. Foundry solo figura como «siguiente paso», fuera del flujo.
  - Respaldos de las versiones anteriores: los mismos nombres con el sufijo `-antes-aoai`.
  - **El PPT de 39 de esta PC no usa estos diagramas.** No se sabe si el de 40 los usa. Al sincronizar, decidir si se ponen en la diapositiva de arquitectura (el ejecutivo) o como respaldo técnico (p2/p3).

## 4. Arquitectura actual (F11 + F12)
```
Azure DevOps (PR / commit) ──Service Hook──► Function hktraz-func-dcp26 (valida HOOK-SECRET, deduplica, encola)
                                                     │
                                   Storage hktrazstdcp26 (colas revisiones · pruebas · matrices + contenedor «estado»)
                                                     │  KEDA (identidad hktraz-id)
              Container Apps Jobs en hktraz-cae: hktraz-job-revision · -e2e · -matriz (por cola)
                                                 hktraz-job-calidad (12:00 UTC) · hktraz-job-barrido (cada 5 min)
                                                     │  IA: Azure OpenAI hktraz-aoai-dcp26 (gpt-5-5)
                                                     ▼
Azure DevOps: comentario con semáforo · estado trazabilidad/revision (quality gate) · run de Test Plans · Wiki «Calidad del proyecto»
Telemetría: App Insights hktraz-appi + Log Analytics hktraz-log · Presupuesto hktraz-presupuesto (USD 50)
```
- **Recursos** (grupo `rg-hackathon-trazabilidad`, eastus2, suscripción «SUSCRIPCIÓN PRUEBAS HACKATON» `823e3949-7c5f-4e45-9d8c-9ee06090b0a6`):

  | Tipo | Nombre |
  |---|---|
  | Function (Flex Consumption) | `hktraz-func-dcp26` (plan `hktraz-plan`) |
  | Storage | `hktrazstdcp26` |
  | Key Vault | `hktraz-kv-dcp26` |
  | Identidad administrada | `hktraz-id` |
  | Azure OpenAI | `hktraz-aoai-dcp26` |
  | Registro de contenedores (ACR) | `hktrazacrdcp26` |
  | Entorno de Container Apps | `hktraz-cae` |
  | Jobs | `hktraz-job-revision`, `hktraz-job-e2e`, `hktraz-job-matriz`, `hktraz-job-calidad`, `hktraz-job-barrido` |
  | Telemetría | App Insights `hktraz-appi`, Log Analytics `hktraz-log` |
  | Presupuesto | `hktraz-presupuesto` |

- **IaC:**
  - `agente-ciclo-vida\infra\hibrido.bicep` (F7) e `infra\nube.bicep` (F11/F12).
  - Despliegues: `hktraz-hibrido-1`, `hktraz-nube-1`, `-2a`, `-2b` y `-3` (F12, imágenes v3).
  - Siempre Incremental.
- **Worker del PC: CERRADO.** Solo es el plan B.

## 5. Verificación del 31/12 (solo lectura)
- **Azure DevOps** (no necesita PIM):
  - Wiki `DCP---Punto-de-Venta-Comercial-ERPSCOP.wiki`: la página «Calidad del proyecto» responde 200. Última actualización: 30/12 a las 18:31 (Lima).
  - Dashboard `259b9347-…`: responde 200, con 5 widgets (bugs abiertos, bugs reabiertos, Vista de Calidad, PR [DEMO] y Test Plan 13975).
  - PR activos de Hackathon-*: 11751, 11750, 11749, 11729, 11728, 11715, 11714 y 11326.
- **Azure** (31/12, con PIM, ~10:00 UTC):
  - Los **5 jobs ya usan v3**: `hktraz-job-e2e` en `agente-e2e:v3` y los otros cuatro en `agente-worker:v3`. No hizo falta actualizar nada.
  - `hktraz-job-barrido` corre cada 5 min: 100 ejecuciones registradas y **0 fallidas** (la última a las 10:00 UTC).
  - `hktraz-job-calidad` tuvo dos ejecuciones el 30/12, a las 22:55 y 23:30 UTC, ambas correctas. La próxima automática es a las 12:00 UTC del 31/12.
  - Últimas ejecuciones por cola, todas correctas el 30/12: revisión 22:46, E2E 22:44 y matriz 22:51 UTC.
  - Function `hktraz-func-dcp26`: Running.

## 6. Enlaces
Proyecto: `https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP` (abreviado `{P}`).

| Qué | Enlace |
|---|---|
| **Gerente · Wiki Calidad** | `{P}/_wiki/wikis/DCP---Punto-de-Venta-Comercial-ERPSCOP.wiki?pagePath=%2F%5BDEMO%5D%20Hackathon%20IA%20-%20Trazabilidad%20Viva%2FCalidad%20del%20proyecto` |
| **Gerente · Dashboard** | `{P}/_dashboards/dashboard/259b9347-3ce0-438d-95bf-b96d84429450` |
| PR Demo 2 (gate, ROJO) | `{P}/_git/Hackathon-Back-PV/pullrequest/11729` |
| PR F11 (sin PC) | `{P}/_git/Hackathon-Back-PV/pullrequest/11749` · `…/11750` · `…/11751` |
| Test Plan | `{P}/_testPlans/execute?planId=13975&suiteId=13977` |
| Runs | `{P}/_testManagement/runs?_a=runCharts&runId=1000753` (8/8 en el PC) · `runId=1000762` (8/8 en la nube) |
| Service Hooks | `{P}/_settings/serviceHooks` |
| App Insights | `https://portal.azure.com/#@dcp.pe/resource/subscriptions/823e3949-7c5f-4e45-9d8c-9ee06090b0a6/resourceGroups/rg-hackathon-trazabilidad/providers/microsoft.insights/components/hktraz-appi/searchV1` |

Para que el gerente abra la Wiki y el dashboard, necesita acceso al proyecto en Azure DevOps.

## 7. Plan B
- **Si fallan los jobs de la nube:** volver al worker del PC con `MODO_TRABAJO=pc` y `MODO_IA=claude` (pasos en `recursos\F7-despliegue.md`).
  - **Antes, pausar los jobs por cola**; si no, compiten por los mensajes.
  - `local.settings.json` lleva `MODO_TRABAJO=pc`, `DRY_RUN=false`, `STORAGE_ACCOUNT` y `AzureWebJobsStorage__accountName` = `hktrazstdcp26` y `AZURE_TOKEN_CREDENTIALS=dev`. Sin secretos.
  - Luego `az login` y `npm.cmd start`.
- **Si un Service Hook se pierde:** `hktraz-job-barrido` encola cada 5 min los commits sin revisión. No cubre las E2E al completar hacia certificación.
- **En la presentación:** capturas reales en `recursos\capturas-reales\` (01–22) y el checklist `recursos\checklist-presentacion.md`.

## 8. Secretos (solo nombre y ubicación; nunca el valor)

| Secreto | Dónde | Quién lo usa |
|---|---|---|
| `HOOK-SECRET` | Key Vault `hktraz-kv-dcp26` (rotado el 30/12; versiones anteriores deshabilitadas) | Function (referencia de Key Vault) y la cabecera de los Service Hooks |
| `ADO-PAT` (PAT `hktraz-agente-2`, vence el **06/01/2027**) | Key Vault `hktraz-kv-dcp26` | Jobs de Container Apps (`secretRef`, con la identidad) |
| Contraseña de SQL de desarrollo | Variable de entorno `SQL_PASSWORD_DEV` del equipo (sigue en el historial del Back) | **La rota el equipo** |

Storage y Azure OpenAI no usan claves (identidad administrada o `az login`).

## 9. Costos
- **IA:**
  - Claude, en la etapa del PC: ~USD 0,5 por requerimiento (revisión + matriz); total F2–F8 ≈ USD 2,6; F9 USD 0,43.
  - Azure OpenAI: ~30 % más caro que Claude. Revisiones de USD 0,30–0,56 en la prueba F11.
- **Azure:** F11 + F12 ≈ USD 3,5 estimado. Presupuesto de USD 50 con alertas al 50, 80 y 100 %.

## 10. Reglas
- **Suscripción compartida:**
  - Trabajar solo en `rg-hackathon-trazabilidad`, en modo Incremental.
  - Nada a nivel de suscripción ni de Marketplace.
  - No tocar recursos de otros equipos ni producción.
- **Repos e ítems:**
  - Solo repos `Hackathon-Back-PV` y `Hackathon-Front-PV` y work items [DEMO] con la etiqueta `hackathon-ia`.
  - Nunca tocar Back_Punto-venta, Front_Punto-venta ni qa-e2e-test-puntoventacomercial.
- **Prohibido:** completar PR, modificar ninguna BD y correr el worker local mientras los jobs de la nube estén activos.
- **Secretos:** nunca en archivos, chat, capturas ni commits.
- **Antes de escribir o desplegar:** mostrar el borrador o el what-if y esperar el OK de Alexander, salvo que él dé libertad explícita.
- **Git:**
  - Sin commit ni push hasta que Alexander lo diga.
  - Nunca agregar firma ni atribución de Claude.

## 11. Pendientes
- [ ] **Sincronizar desde la PC del trabajo:** subir a GitHub el código F12 que falta, el PPT de 40, `PLAN.md` (F12) y los respaldos. Después, `git pull` aquí.
- [x] Verificado con PIM (31/12): los 5 jobs en v3, el barrido sin fallos y la Function en Running.
- [ ] Confirmar que la Wiki se actualiza sola a las 12:00 UTC del 31/12 y tras el próximo evento de PR.
- [ ] Renovar el PAT antes del **06/01/2027** si el agente sigue en uso: crear uno nuevo y guardarlo como nueva versión de `ADO-PAT`.
- [ ] Documentación que Alexander dijo que haría él:
  - el guion Word con la diapositiva 32 nueva;
  - el checklist con la numeración de 40 diapositivas.
- [ ] Al sincronizar: decidir en qué diapositivas del PPT de 40 van los diagramas nuevos 08 y 09 (en `recursos\diagramas\`).
- [ ] Confirmar con Andrea la decisión 5 y los casos CP-040 y CP-041.
- [ ] No completar el PR 11729 (Demo 2).

## 12. Limpieza después del evento
- [ ] Abandonar los PR 11714, 11715, 11728, 11729, 11749, 11750 y 11751, y el de la Demo 1, sin completarlos.
- [ ] Borrar la Wiki del proyecto (solo tiene páginas [DEMO]), el dashboard «[DEMO] Calidad Trazabilidad Viva» y la carpeta «Shared Queries/[DEMO] Hackathon IA».
- [ ] Borrar los Service Hooks hacia `hktraz-func-dcp26` y las políticas 426–437 si los repos se conservan.
- [ ] Borrar los repos `Hackathon-Back-PV` y `Hackathon-Front-PV` (decisión del 29/12).
- [ ] Decidir qué hacer con los work items [DEMO]: cerrarlos o borrarlos.
- [ ] Con PIM: `az group delete -n rg-hackathon-trazabilidad` (etiqueta `borrar-despues=2027-01-15`). Incluye Azure OpenAI, ACR y jobs. Revisar el Key Vault en borrado suave.
- [ ] Revocar el PAT `hktraz-agente-2`.
- [ ] Tabla `dbo.UsuarioArticuloFavorito`: decidir si se elimina (lo hace el equipo).
- [ ] Rotar la contraseña de SQL de desarrollo y pasar la cadena a user-secrets.
