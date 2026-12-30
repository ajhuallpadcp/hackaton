# F7 · Despliegue del agente — guía de ejecución

> **30/12/2026: se desplegó la variante HÍBRIDA** (`infra\hibrido.bicep`: Function + Storage + Key Vault + App Insights + presupuesto; el worker corre en el PC con `MODO_TRABAJO=pc`). Detalle y prueba de punta a punta: sección 0 de `D:\Hackaton\recursos\F7-despliegue.md`. Lo que sigue (Container Apps, ACR, Foundry) **no se ha ejecutado**: es la siguiente etapa.

Plan, costos y riesgos: `D:\Hackaton\recursos\F7-despliegue.md`. Aquí van los comandos del despliegue completo.

## Arquitectura en Azure
```
Service Hook (PR) ──► Function App (MODO_TRABAJO=encolar)
                       · valida x-hook-secret (Key Vault)
                       · deduplica (blob estado/claves/<hash>.json, creación atómica)
                       · encola: revisiones | pruebas | matrices
                                   │ KEDA (identidad administrada)
           ┌───────────────────────┼──────────────────────────┐
     job-revision-pr          job-e2e                    job-matriz
     (agente-worker)          (agente-e2e: Playwright)   (agente-worker)
     claude -p → Foundry      clona Front, ng build,     claude -p → Foundry
                              suite, run en Test Plans
           └──────── comentario en el PR · estado en Blob (revisiones.jsonl, actividad.jsonl, comentarios/, matrices/) ┘
```
Mismo código que en local: `MODO_TRABAJO` decide si la Function procesa las colas (`todo`, local) o solo encola (`encolar`, Azure); los jobs corren `dist/src/worker.js` (`worker`). Con `STORAGE_ACCOUNT` el estado va a Blob y el token de Azure DevOps sale de la identidad administrada; sin él, todo sigue como en local (archivos en `estado\`, `az` CLI, PowerShell).

## Antes de empezar (Alexander)
1. Activar PIM (Owner, 8 h) en **SUSCRIPCIÓN PRUEBAS HACKATON** y `az account set -s 823e3949-7c5f-4e45-9d8c-9ee06090b0a6`.
2. Decidir el modelo: recurso de **Microsoft Foundry** con un despliegue de Claude Sonnet (catálogo de Foundry, región con disponibilidad). Anotar el **nombre del recurso** y el **nombre del despliegue**.

## Pasos
```powershell
cd D:\Hackaton\agente-ciclo-vida
$c = @{ CorreoAlertas = '<tu-correo>'; FoundryRecurso = '<recurso>'; FoundryModeloSonnet = '<despliegue>' }
.\infra\desplegar.ps1 -Paso Validar  @c   # what-if (no crea nada)
.\infra\desplegar.ps1 -Paso Infra    @c   # grupo + recursos (jobs con imagen de ejemplo, DRY_RUN=true)
.\infra\desplegar.ps1 -Paso Secreto  @c   # HOOK-SECRET nuevo en Key Vault (queda en el portapapeles)
.\infra\desplegar.ps1 -Paso Imagenes @c   # az acr build (worker y e2e) + asigna las imágenes a los jobs
.\infra\desplegar.ps1 -Paso Funcion  @c   # publica la Function y muestra la URL del Service Hook
```

## Pasos manuales (con OK de Alexander)
1. **Foundry:** dar a la identidad `id-hack-trazabilidad` el rol **Cognitive Services User** (o *Foundry User*) sobre el recurso de Foundry (si se creó con `crearFoundry=true`, el Bicep ya lo asigna).
   `az role assignment create --assignee <identidadPrincipalId> --role "Cognitive Services User" --scope <id-del-recurso-foundry>`
2. **Azure DevOps:** agregar la identidad administrada (service principal `id-hack-trazabilidad`) como usuario de la organización (Basic) y **solo** al proyecto de demo, con: leer repos `Hackathon-*`, contribuir a PR (comentar), editar work items (comentar) y gestionar test runs. Sin aprobar ni completar PR.
3. **Service Hook:** cambiar la URL del túnel por la que imprime `-Paso Funcion` y la cabecera `x-hook-secret` por el secreto nuevo (portapapeles).
4. **Prueba en DRY_RUN:** crear un PR `[DEMO]` hacia `desarrollo`; revisar en el contenedor `estado` del Storage: `comentarios/PR<id>-<commit>.md` y `revisiones.jsonl`. Logs: Application Insights / `az containerapp job execution list -g rg-hackathon-trazabilidad -n job-revision-pr`.
5. Si todo está bien: `.\infra\desplegar.ps1 -Paso Infra @c -DryRun false`, apagar el túnel y la Function local.

## Dashboard
En Azure el dashboard no se regenera dentro de los jobs (el generador usa `az` CLI). Para verlo con los datos de la nube:
```powershell
az storage blob download-batch --account-name sthacktrazabdcp26 -s estado -d .\estado --auth-mode login --pattern "*.jsonl"
az storage blob download-batch --account-name sthacktrazabdcp26 -s estado -d .\estado --auth-mode login --pattern "matrices/*"
node dashboard\generar.js
```
Opcional: `crearDashboard=true` crea una Static Web App Free para publicarlo.

## Qué se validó sin desplegar
- `az bicep build` sin errores ni avisos.
- `npm run build` (TypeScript) sin errores; modo local sin cambios (deduplicación y registros probados; suite E2E 9/9 con Edge).
- Las dos imágenes se construyen con Docker local (ver resultado en el resumen de F7).
- Contexto de build armado con lista blanca y revisado: 0 secretos.

## Pendiente de probar en Azure (no se puede en local)
- KEDA `azure-queue` con identidad administrada y el binding de salida de la Function con identidad.
- Claude Code contra Foundry con la identidad administrada (cadena de credenciales de Azure; si fallara, alternativa: clave `ANTHROPIC_FOUNDRY_API_KEY` como secreto de Key Vault en los jobs).
- Clonado del Front con el token de la identidad (requiere el alta en Azure DevOps del paso 2).
