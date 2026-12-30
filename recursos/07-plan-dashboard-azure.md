# 07 · Plan: publicar el dashboard de trazabilidad en Azure

**Estado:** preparado, **sin desplegar**. Nada se crea hasta el OK de Alexander.
**Fecha:** 30/12/2026 · Datos de demostración ([DEMO], etiqueta `hackathon-ia`).

## Objetivo

Que el gerente vea el avance del proyecto y el estado de los requerimientos en un **enlace propio, siempre disponible**, sin depender de la PC de QA. Hoy el dashboard (`agente-ciclo-vida\dashboard\index.html`, pestañas principal y `#calidad`) solo existe en la PC donde corre el worker.

## Solución propuesta

| Pieza | Qué es | Dónde |
|---|---|---|
| **Static Web App `hktraz-dashboard`** (plan **Free**) | Sitio web que sirve el `index.html` del dashboard | `rg-hackathon-trazabilidad`, eastus2 |
| **Acceso con cuenta Microsoft (Entra ID)** | Solo entran las personas **invitadas** al rol `gerencia`; el resto ve «Sin acceso» | `dashboard\staticwebapp.config.json` |
| **Token de despliegue** | Secreto `DASHBOARD-SWA-TOKEN` en el Key Vault `hktraz-kv-dcp26` (nunca en archivos ni en el repo) | Key Vault existente |
| **Publicación automática** | Tras regenerar el dashboard, el worker lo sube con `infra\publicar-dashboard.ps1` (como máximo cada 10 min) | PC del worker |

Flujo: evento en Azure DevOps → Function → cola → **worker** (revisa, comenta, regenera el dashboard) → **sube el HTML** a la Static Web App → el gerente abre `https://<nombre>.azurestaticapps.net` e inicia sesión con su cuenta de DCP.

## Qué ve el gerente

- **Calidad (`#calidad`):** por requerimiento, veredicto APTO / NO APTO / PENDIENTE, reglas con prueba, casos pasados/fallidos/sin ejecutar, bugs abiertos y reabiertos, tiempos de QA, alertas y resumen semanal con IA.
- **Principal:** trazabilidad regla → criterio → caso → PR → resultado, quién aprobó, costo de IA por PR, runs y actividad.
- Se actualiza solo, minutos después de cada PR y cada día a las 07:00 (Lima).

## What-if (ejecutado en solo lectura el 30/12/2026)

| Recurso | Acción |
|---|---|
| `Microsoft.Web/staticSites/hktraz-dashboard` | **Crear** |
| 8 recursos existentes del grupo (Function, Storage, Key Vault, App Insights, plan, identidad, Log Analytics, alerta) | Ignorar (sin cambios) |

**Confirmación:** 1 recurso a crear, **0 recursos modificados o eliminados**, y **0 cambios fuera de `rg-hackathon-trazabilidad`**. Despliegue en modo **Incremental**. Sin cambios a nivel de suscripción, sin políticas y sin asignaciones de roles nuevas.

## Pasos (al recibir el OK)

1. **Desplegar** (con PIM activo):
   `az deployment group create -g rg-hackathon-trazabilidad -f infra\dashboard.bicep -p responsable=<correo> --mode Incremental -n hktraz-dashboard-1`
2. **Guardar el token en Key Vault** sin mostrarlo: leerlo con `az staticwebapp secrets list` y escribirlo directo en `DASHBOARD-SWA-TOKEN` (en una sola tubería, sin imprimirlo).
3. **Primera publicación:** `powershell -File infra\publicar-dashboard.ps1` (sube `index.html`, `staticwebapp.config.json` y `sin-acceso.html`; no sube `datos.json`).
4. **Invitar al gerente** (lo hace Alexander en el portal): `hktraz-dashboard` → **Administración de roles** → **Invitar** → proveedor **Azure Active Directory**, su correo, rol `gerencia`. Él recibe un enlace de invitación y entra con su cuenta.
5. **Publicación automática:** en `estado.ts → actualizarDashboard()`, tras regenerar, llamar a `publicar-dashboard.ps1` con un tope de una publicación cada 10 minutos (variable `DASHBOARD_PUBLICAR=true` para activarla; apagado por defecto).
6. **Prueba:** abrir la URL en una ventana privada → debe pedir inicio de sesión; con una cuenta no invitada → «Sin acceso»; con la invitada → dashboard.

## Seguridad y datos

- El dashboard solo tiene datos **[DEMO]** y nombres de personas del equipo; **no** tiene secretos, correos ni cadenas de conexión (verificado: 0 correos en `index.html`).
- Acceso solo por invitación (rol `gerencia`); GitHub y Twitter deshabilitados; `noindex` para buscadores; sin caché.
- El token de despliegue vive solo en Key Vault y en memoria durante la publicación.
- El agente sigue sin aprobar ni completar PR: esto solo publica una página de lectura.

## Costo

- Static Web App **Free**: USD 0. Publicación: sin costo adicional. Entra dentro del presupuesto de USD 50 del grupo.

## Limitaciones conocidas

- Con el plan Free el inicio de sesión de Entra acepta cuentas Microsoft de cualquier organización; por eso se restringe con **invitaciones** (rol `gerencia`). Para limitarlo por dominio de DCP sin invitaciones haría falta el plan **Standard** (~USD 9/mes).
- Si la PC del worker está apagada, el dashboard en Azure muestra la última versión publicada (con su fecha), no datos nuevos.

## Después del evento

Se borra junto con todo el grupo `rg-hackathon-trazabilidad` (etiqueta `borrar-despues=2027-01-15`).

## Archivos preparados

- `agente-ciclo-vida\infra\dashboard.bicep` (compila; no desplegado)
- `agente-ciclo-vida\dashboard\staticwebapp.config.json` (acceso por rol `gerencia`)
- `agente-ciclo-vida\infra\publicar-dashboard.ps1` (no ejecutado)
