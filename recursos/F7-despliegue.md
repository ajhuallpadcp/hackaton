# F7 — Despliegue del agente en Azure (propuesta)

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
