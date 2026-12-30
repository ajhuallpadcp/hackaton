# F7 — Despliegue del agente en Azure

## F11. Agente 100 % en Azure, sin el PC (30/12/2026)

Desde F11 el agente **no depende del PC**. La Function sigue recibiendo los eventos y los jobs de Container Apps hacen el trabajo. La IA es **Azure OpenAI** y se cobra en la suscripción `823e3949-…`, sin Marketplace ni Foundry con Claude.

```
PR creado / commit ─► Service Hook (x-hook-secret) ─► Function hktraz-func-dcp26 (MODO_TRABAJO=encolar)
                                                        · valida el secreto (Key Vault) · deduplica por commit · encola
                                                                    │  colas de hktrazstdcp26: revisiones | pruebas | matrices
                                                                    ▼  (KEDA, identidad administrada hktraz-id)
Entorno hktraz-cae (Container Apps, Consumption) ── imágenes de hktrazacrdcp26 (ACR Basic)
   ├─ hktraz-job-revision  (cola revisiones, 0,5 vCPU)  ─► Azure OpenAI hktraz-aoai-dcp26 / gpt-5-5 ─► hilo + estado en el PR
   ├─ hktraz-job-e2e       (cola pruebas, 2 vCPU, Chromium/Playwright) ─► run en Test Plans + hilo en el PR
   ├─ hktraz-job-matriz    (cola matrices, 0,5 vCPU) ─► Azure OpenAI ─► matriz y notas de versión en el PR a produccion
   ├─ hktraz-job-calidad   (programado 12:00 UTC) ─► métricas, resumen semanal y dashboard en Blob estado/dashboard/
   └─ hktraz-job-barrido   (programado cada 5 min) ─► respaldo de los Service Hooks: encola commits sin revisión
Azure DevOps: los jobs usan el PAT ADO-PAT de Key Vault (secreto de Container Apps con referencia a Key Vault; nunca en archivos).
Trazas: cada job envía a hktraz-appi un request «job <cola>» y sus líneas de log como traces (AppRoleName = nombre del job).
```

| Recurso nuevo (todo en `rg-hackathon-trazabilidad`) | Nombre | Nota |
|---|---|---|
| Azure OpenAI (S0, sin claves: `disableLocalAuth`) | `hktraz-aoai-dcp26` | Despliegue `gpt-5-5` = gpt-5.5 2026-04-24, **Global Standard** (pago por uso, no PTU), 100 K TPM, sin auto-actualización. |
| Roles | — | *Cognitive Services OpenAI User* para `hktraz-id` y para el usuario de Alexander (comparación desde el PC). *AcrPull* para `hktraz-id`. Alcance: solo cada recurso. |
| Container Registry Basic | `hktrazacrdcp26` | Sin admin. Imágenes `agente-worker:v2` (Node 22, sin Claude Code) y `agente-e2e:v1` (Playwright de Microsoft, Chromium). Se construyen con ACR Tasks: `infra\preparar-imagenes.ps1 -Acr hktrazacrdcp26 -Tag vN`. |
| Entorno de Container Apps | `hktraz-cae` | Perfil Consumption, logs en `hktraz-log`. |
| 5 Container Apps Jobs | `hktraz-job-revision`, `-e2e`, `-matriz`, `-calidad`, `-barrido` | Un mensaje por ejecución, sin reintentos automáticos. Topes: USD 1 por revisión y 5 min de IA. |
| Secreto | `ADO-PAT` en `hktraz-kv-dcp26` | PAT `hktraz-agente` creado por API con la sesión de Alexander. Vence el **06/01/2027**. Scopes: Code read & write + status, Work Items read & write, Test Management read & write. |

- **IaC:** `agente-ciclo-vida\infra\nube.bicep`. Solo crea recursos; los existentes se referencian con `existing`. Se aplicó en 3 despliegues Incremental:
  - `hktraz-nube-1` (Azure OpenAI): what-if de **4 Create**.
  - `hktraz-nube-2a` (ACR, entorno y AcrPull): **3 Create**.
  - `hktraz-nube-2b` (jobs): **5 Create**.
  - En los tres: **0 Modify/Delete** y 0 cambios fuera del grupo.
  - Parámetros: `crearIa`, `crearWorker` y `crearJobs`. Por ejemplo, para actualizar solo los jobs: `crearIa=false crearWorker=false crearJobs=true`.
- **Código:**
  - `MODO_IA=claude|azure-openai` (`src\lib\azureOpenai.ts`): misma skill, mismo JSON validado y mismo tope de costo. El contexto va en el mensaje, recortado según el presupuesto.
  - `ADO_PAT` (`src\lib\devops.ts`) para la API y el `git clone`.
  - `COLA=calidad|barrido` en `src\worker.ts`.
  - Telemetría de los jobs en `src\lib\telemetria.ts`.
  - **En la nube siempre `MODO_IA=azure-openai`**; `claude` queda solo para el plan B en el PC.
- **Comparación de calidad:** `recursos\08-comparacion-ia-claude-vs-azure-openai.md`. No es claramente peor: coincide en el ROJO del PR 11729 y es algo más permisiva en un AMARILLO.
- **Costo mensual estimado:** USD 9–20. Detalle:
  - ACR Basic: ~USD 5.
  - Container Apps: < USD 2, porque cobra por segundo de uso y la capa gratuita cubre casi todo.
  - Azure OpenAI: ~USD 0,30–0,55 por revisión o matriz. Con 20–30 al mes, unos USD 6–15.
  - Lo demás (Function, Storage, Key Vault, logs): < USD 2.
  - El presupuesto `hktraz-presupuesto` de USD 50 sigue activo.

### Prueba de punta a punta sin el PC (30/12/2026, worker local cerrado)

Rama `demo/f11-nube-202612302244` (commit 9b10423, desde `desarrollo`). PR creados a las 22:44:30 UTC. **Ninguno se completó.**

| PR | Qué disparó | Resultado | Tiempo (desde el evento) | Costo |
|---|---|---|---|---|
| 11749 → `desarrollo` | Revisión (`hktraz-job-revision`) | 🟢 VERDE, estado `succeeded`, hilo 37581 | 37,6 s de IA. Esperó en cola a que terminara la revisión de 11750 (un job a la vez); listo a las 22:47:57, **3 min 27 s** | USD 0,30 |
| 11750 → `certificacion` | Revisión | 🟡 AMARILLO, hilo 37579 | 71,3 s de IA; listo a las 22:46:30, **2 min** | USD 0,56 |
| 11750 → `certificacion` | E2E (`hktraz-job-e2e`): mensaje puesto a mano en la cola `pruebas` (ver nota) | **8/8 Passed, run 1000762**, hilo 37580 | Clonar + `npm ci` + compilar + suite: **71 s**; job iniciado ~50 s después de encolar | USD 0 |
| 11751 → `produccion` | Matriz (`hktraz-job-matriz`) | 🟡 AMARILLO (regenerada, ver nota), hilo 37578 | 50,1 s de IA | USD 0,33 (+ USD 0,28 de la 1.ª versión) |
| — | `hktraz-job-calidad` (arrancado a mano) | Dashboard subido a Blob `estado/dashboard/index.html`: 8 reglas, 23 PR, 1 apto | 8,2 s | USD 0 (resumen S53 ya existía) |
| — | `hktraz-job-barrido` (cada 5 min) | Corre solo. El de las 22:35 encoló un PR **antes** que el Service Hook | ~2 s | USD 0 |

Notas:
- **E2E sin completar PR:** la Function dispara las E2E solo cuando un PR hacia `certificacion` se **completa**, y la regla es no completar PR. Por eso se puso en la cola `pruebas` el mismo mensaje que pondría la Function (PR 11750, commit 9b10423). En un pase real, la Function lo encola sola.
- **Primera prueba inválida (PR 11746–11748, abandonados):**
  - El script creó la rama sin commit padre (commit huérfano db4d685, sin el resto del repo). Por eso la E2E dio 7/8 (run **1000761**, marcado como «NO válido» en su comentario).
  - La matriz del PR 11751 corrió antes de que terminara el run válido y leyó el 1000761. Se regeneró y quedó AMARILLO.
  - El script ya está corregido (`parents`).
- **Trazas en App Insights:**
  - Logs → `union AppRequests, AppTraces | where AppRoleName startswith "hktraz-job"`.
  - También se puede usar `node agente-ciclo-vida\scripts\consultar-logs.js "<KQL>"`.
  - Se ven el evento en la Function («Evento recibido… Encolado…») y luego, en cada job, «Inicio …», el estado `pending/succeeded` del PR y el resultado con tiempo y costo.

### Plan B: volver a correr el trabajo en el PC (MODO_TRABAJO=pc)

Usarlo si los jobs fallan (imagen, PAT vencido, cuota de Azure OpenAI). La Function y las colas no cambian.

1. En el PC, en `agente-ciclo-vida\local.settings.json`:
   - `MODO_TRABAJO=pc`;
   - `MODO_IA=claude` (o no poner la variable: `claude` es el valor por defecto);
   - `DRY_RUN=false`;
   - `STORAGE_ACCOUNT` y `AzureWebJobsStorage__accountName` = `hktrazstdcp26`;
   - `AZURE_TOKEN_CREDENTIALS=dev`;
   - sin secretos.
2. `az login` (suscripción `823e3949-…`) y luego `cd D:\Hackaton\agente-ciclo-vida; npm.cmd run build; npm.cmd start`.
3. Deben aparecer `revisar-pr`, `ejecutar-e2e`, `generar-matriz`, `calidad-diaria` y `barrido-pr`. El PC toma los mensajes pendientes de la cola.
4. (Opcional, para que los jobs no compitan por la cola) pausar los 3 jobs por cola:
   `foreach ($j in 'revision','e2e','matriz') { az containerapp job update -g rg-hackathon-trazabilidad -n "hktraz-job-$j" --max-executions 0 }`.
   Para volver a la nube, repetir con `--max-executions 1` y cerrar el worker del PC. Si no se pausan, no pasa nada grave: cada mensaje lo procesa uno solo (el que lo toma primero).
5. Para volver a la nube sin pausar nada: cerrar el worker del PC (`Ctrl+C`).

---

## 0. Arquitectura HÍBRIDA (30/12/2026, antes de F11)

Se eligió un despliegue híbrido en lugar del completo de las secciones 1–5, que quedan como **siguiente etapa** (`infra\main.bicep`). El despliegue híbrido no tiene Container Apps, ACR, Static Web App ni Foundry, y no hay compras en Marketplace.

```
PR creado / commit ─► Service Hook (x-hook-secret) ─► Function hktraz-func-dcp26 (Flex Consumption, MODO_TRABAJO=encolar)
                                                       · valida el secreto (referencia a Key Vault)
                                                       · deduplica por commit (blob estado/claves/, creación atómica)
                                                       · encola en Storage: revisiones | pruebas | matrices
                                                                   │
PC de Alexander: worker `npm.cmd start` (func, MODO_TRABAJO=pc) ◄──┘  escucha las colas con su az login (Entra ID)
   └─ Claude Code local (skill revision-pr / matriz-release) · Playwright con Edge ─► comentario en el PR / run en Test Plans
```

| Recurso (grupo `rg-hackathon-trazabilidad`, eastus2) | Nombre | Nota |
|---|---|---|
| Function App + plan Flex Consumption (Node 24) | `hktraz-func-dcp26` / `hktraz-plan` | Solo la función HTTP `devops-evento`. |
| Storage Account (Standard LRS, sin claves) | `hktrazstdcp26` | Colas `revisiones`, `pruebas`, `matrices`; contenedores `estado` y `paquete-funcion`. |
| Key Vault (RBAC) | `hktraz-kv-dcp26` | `HOOK-SECRET`. Se rotó el 30/12 tras quedar expuesto en una captura, y las versiones anteriores están deshabilitadas. |
| Identidad administrada | `hktraz-id` | Usada por la Function para Storage, Key Vault y App Insights. |
| Log Analytics + Application Insights | `hktraz-log` / `hktraz-appi` | Retención de 30 días y tope de ingesta de 1 GB/día. |
| Presupuesto del grupo | `hktraz-presupuesto` | USD 50/mes, alertas al 50, 80 y 100 %. |

- **Roles:** cada rol tiene como alcance un recurso concreto del grupo, nunca la suscripción ni el grupo entero. La identidad tiene Queue Data Contributor, **Blob Data Contributor** (en lugar de Owner), Key Vault Secrets User y Monitoring Metrics Publisher. El usuario de Alexander tiene Queue Data Contributor, Blob Data Contributor y Key Vault Secrets Officer.
- **Despliegue:** `az deployment group create --mode Incremental -g rg-hackathon-trazabilidad -f infra/hibrido.bicep`, como despliegue `hktraz-hibrido-1`. El what-if dio 22 Create y 0 Modify/Delete. Etiquetas: `proyecto`, `responsable`, `equipo` y `borrar-despues=2027-01-15`.
- **PC (`agente-ciclo-vida\local.settings.json`, fuera de git):** `MODO_TRABAJO=pc`, `DRY_RUN=false`, `STORAGE_ACCOUNT=hktrazstdcp26` y `AzureWebJobsStorage__accountName` con la credencial `azurecli`. Este archivo **no guarda ningún secreto**: el HOOK-SECRET solo lo necesita la Function.
- **Prueba de punta a punta (30/12/2026):** PR **11728** (`demo/f7-prueba-azure` → `desarrollo`).
  - App Insights registró `Evento recibido … 11728` y `Encolado: PR 11728 @ afa2a4d` a las 05:07:51 UTC.
  - El worker local publicó el comentario AMARILLO en el hilo **37515** a las 05:08:30, unos **38 s** después del evento, en 26,9 s de IA y con un costo de **USD 0,23**.
  - Quedó registrado en `estado/revisiones.jsonl` del Storage.
- **Operación:** solo hace falta una ventana, con `cd D:\Hackaton\agente-ciclo-vida` y `npm.cmd start`, y una sesión de `az login` vigente. Si el PC está apagado, los eventos esperan en la cola.
- **Para rotar el secreto:** crear una versión nueva en Key Vault, deshabilitar las anteriores, refrescar las referencias (`config/configreferences/appsettings/refresh`) y **detener y arrancar** la Function. En Flex Consumption, un reinicio simple no basta. Después, pegar el valor en los dos Service Hooks.
- **Limpieza tras el evento:** `az group delete -n rg-hackathon-trazabilidad`, con el OK de Alexander. Al tener soft-delete de 7 días, el Key Vault queda recuperable durante ese tiempo.

---

*Lo que sigue es la propuesta original del despliegue completo (siguiente etapa).*

- **Suscripción:** SUSCRIPCIÓN PRUEBAS HACKATON · `823e3949-7c5f-4e45-9d8c-9ee06090b0a6` (rol Owner por PIM, 8 h por activación). Usar **solo** esta suscripción.
- **Grupo de recursos único:** `rg-hackathon-trazabilidad` · región sugerida **East US 2** (disponibilidad de Flex Consumption, Container Apps y modelos de Foundry; confirmar antes de crear).
- **Infraestructura como código:** Bicep en `agente-ciclo-vida\infra\` (`main.bicep` + `main.bicepparam`), despliegue con `az deployment group create`. Nada se crea a mano.
- Este documento es el plan: **no se ha creado ningún recurso**. Requiere el OK de Alexander antes de ejecutar.
- **Listo para desplegar (29/12/2026):** código adaptado (Function solo encola con `MODO_TRABAJO=encolar`; jobs con `dist/src/worker.js`; estado en Blob; token por identidad administrada; run de Test Plans sin PowerShell), Dockerfiles en `agente-ciclo-vida\infra\docker\`, scripts `infra\preparar-imagenes.ps1` y `infra\desplegar.ps1`, guía de comandos en `agente-ciclo-vida\infra\LEEME-F7.md`.

## 1. Por qué no basta con una Function App
En local, la revisión de PR ejecuta `claude -p` (CLI), y las pruebas E2E compilan Angular y abren Edge headless. Eso no corre en el plan de consumo de Functions (sin binarios propios ni navegador, tiempo limitado). Por eso el diseño separa:
- **Function App** = recibe eventos, valida el secreto, deduplica y encola (rápido, barato).
- **Container Apps Jobs** = hacen el trabajo pesado (revisión con IA, Playwright, matriz), disparados por la cola (escalado por eventos con KEDA), y se apagan al terminar.

## 2. Recursos a crear

| # | Recurso | Nombre sugerido | SKU / plan | Para qué |
|---|---|---|---|---|
| 1 | Storage Account | `sthacktrazab<sufijo>` | Standard LRS | Colas `revisiones`, `pruebas`, `matrices`; tabla/blob para `estado` (revisados, revisiones, actividad, matrices, capturas). Reemplaza Azurite y la carpeta `estado\`. |
| 2 | Function App | `func-hack-trazabilidad` | **Flex Consumption** (Node 20) | `devops-evento` (HTTP) → filtros y deduplicación → cola. |
| 3 | Container Apps Environment | `cae-hack-trazabilidad` | Consumption | Entorno de los jobs. |
| 4 | Container Apps Job | `job-revision-pr` | Event-driven (cola `revisiones`), 0.5 vCPU / 1 GiB, timeout 10 min | Prepara contexto + IA (skill `revision-pr`) + comentario en el PR. |
| 5 | Container Apps Job | `job-e2e` | Event-driven (cola `pruebas`), 2 vCPU / 4 GiB, timeout 15 min | Build del Front de `certificacion` + Playwright (imagen `mcr.microsoft.com/playwright`) + `registrar-run` + comentario. |
| 6 | Container Apps Job | `job-matriz` | Event-driven (cola `matrices`), 0.5 vCPU / 1 GiB | Matriz de trazabilidad y notas de versión (skill `matriz-release`). |
| 7 | Container Registry | `crhacktrazab<sufijo>` | Basic | Imágenes de los 3 jobs. |
| 8 | Key Vault | `kv-hack-trazab-<sufijo>` | Standard, RBAC | `HOOK_SECRET` y la clave/endpoint del modelo. Nada de secretos en código ni en App Settings planos. |
| 9 | Managed Identity (user-assigned) | `id-hack-trazabilidad` | — | Una sola identidad para Function y jobs: lee Key Vault, usa Storage y llama a Azure DevOps (reemplaza el token de `az login`). |
| 10 | Log Analytics + Application Insights | `log-…` / `appi-hack-trazabilidad` | Pago por GB, retención 30 días | Logs, tiempos y errores de cada evento. |
| 11 | Static Web App | `stapp-hack-trazabilidad` | **Free** | Dashboard (F6): `index.html` + `datos.json` publicados por los jobs. Acceso restringido (autenticación de SWA) o, si no, solo datos ficticios como hoy. |
| 12 | Microsoft Foundry (proyecto + despliegue del modelo) | `aif-hack-trazabilidad` | Pago por tokens | Modelo de Claude para las revisiones y la matriz. Configurar el CLI/SDK para usar el endpoint de Foundry con la identidad administrada o la clave en Key Vault (ver la documentación vigente de Claude en Microsoft Foundry). |
| 13 | Budget (Cost Management) | `budget-hack-trazabilidad` | — | Presupuesto mensual del grupo de recursos con alertas al 50 %, 80 % y 100 % de **USD 50** al correo de Alexander. |

### Permisos (mínimo privilegio)
- Managed Identity → `Storage Queue Data Contributor` y `Storage Blob Data Contributor` (solo esa cuenta), `Key Vault Secrets User` (solo ese vault), `AcrPull` (solo ese registro).
- Azure DevOps: agregar la Managed Identity como usuario (licencia Basic) **solo** al proyecto de demo, con permisos para: leer repos `Hackathon-*`, comentar PR, comentar work items y crear test runs. Sin permisos para aprobar, completar PR ni cambiar ramas protegidas.
- Service Hook: cambiar la URL del túnel por `https://func-hack-trazabilidad.azurewebsites.net/api/devops-evento` manteniendo la cabecera `x-hook-secret` (este cambio lo hace Alexander o se hace con su OK).

## 3. Estimación de costo mensual (uso de demo)

Supuestos: ~60 revisiones de PR, ~10 ejecuciones E2E y ~5 matrices al mes; costos medidos en local: revisión ≈ USD 0,20, matriz ≈ USD 0,27, E2E ≈ 3 min sin IA. **Precios aproximados: confirmar con la calculadora de precios de Azure antes de crear.**

| Recurso | Estimado USD/mes | Comentario |
|---|---|---|
| Function App (Flex Consumption) | 0 – 2 | Pocas ejecuciones cortas; casi todo dentro de la capa gratuita. |
| Container Apps Jobs | 0 – 5 | Consumo por vCPU-s/GiB-s; la capa gratuita mensual cubre gran parte. E2E es el más caro (2 vCPU × 3 min × 10). |
| Container Registry Basic | ~5 | Costo fijo diario. |
| Storage Account | < 1 | Colas, tablas y capturas (pocos MB). |
| Key Vault | < 1 | Por operaciones. |
| Log Analytics / App Insights | 0 – 3 | Poco volumen; fijar límite diario de ingesta. |
| Static Web App Free | 0 | |
| Modelo en Foundry | 12 – 20 | 60 × 0,20 + 5 × 0,27 ≈ USD 13, con margen. |
| **Total** | **≈ 20 – 35** | Por debajo del presupuesto de USD 50 (alerta al 80 % = USD 40). |

Controles de costo que ya trae el agente: tope de USD 1 por ejecución de IA (`--max-budget-usd`), tiempo máximo de 5 min, deduplicación por commit (no repite revisiones), cola con un mensaje a la vez y sin reintentos automáticos de la IA.

## 4. Pasos (orden propuesto, cada uno con OK previo)
1. Alexander activa PIM (Owner, 8 h) y confirma `az account show` → suscripción `823e3949-…`.
2. `az group create -n rg-hackathon-trazabilidad -l eastus2` + presupuesto con alerta (primero, para cubrir lo demás).
3. `az deployment group create -g rg-hackathon-trazabilidad -f infra/main.bicep -p infra/main.bicepparam` (Storage, Key Vault, identidad, App Insights, ACR, entorno y jobs, Function App, Static Web App).
4. Cargar secretos en Key Vault (`HOOK_SECRET` nuevo, distinto del local; credenciales del modelo).
5. Desplegar el modelo en Foundry y probar una revisión con un PR de demo (`DRY_RUN=true` primero).
6. Construir y subir las 3 imágenes (`az acr build`), publicar la Function (`func azure functionapp publish`).
7. Dar de alta la Managed Identity en Azure DevOps con los permisos mínimos.
8. Cambiar la URL del Service Hook al endpoint de la Function y repetir F2 → F5 con un PR nuevo `[DEMO]`.
9. Apagar el túnel y la ejecución local.

## 5. Riesgos
- **PIM vence a las 8 h**: desplegar en una sola sesión; si falla por permisos, reactivar y continuar (el Bicep es idempotente).
- **Modelo no disponible en la región**: elegir la región según la disponibilidad del modelo en Foundry y dejar el resto igual.
- **Build de Angular en el job E2E**: alternativa más barata y rápida = publicar el Front de certificación ya compilado como artefacto y que el job solo lo sirva.
- **Dashboard público**: con SWA Free y sin autenticación cualquiera con la URL lo vería; aceptable solo porque los datos son ficticios. Preferible activar autenticación.
