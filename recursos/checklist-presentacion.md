# Checklist de la presentación — Trazabilidad Viva · Agente de IA para el ciclo de vida del software

Hackathon IA · Data Consulting · `Hackathon_IA_DCP_final.pptx` (40 diapositivas) · Solo datos ficticios.

**Enlaces** (proyecto `https://dev.azure.com/dcpperu/DCP%20-%20Punto%20de%20Venta%20Comercial%20ERPSCOP`, abreviado `{P}`):

| Pestaña | Enlace |
|---|---|
| 1. PR de la demo (gate) | `{P}/_git/Hackathon-Back-PV/pullrequest/11729` |
| 2. App Insights (búsqueda) | `https://portal.azure.com/#@dcp.pe/resource/subscriptions/823e3949-7c5f-4e45-9d8c-9ee06090b0a6/resourceGroups/rg-hackathon-trazabilidad/providers/microsoft.insights/components/hktraz-appi/searchV1` |
| 3. Dashboard (Calidad) | `file:///D:/Hackaton/agente-ciclo-vida/dashboard/index.html#calidad` |
| 4. Último run (Test Plans) | `{P}/_testManagement/runs?_a=runCharts&runId=1000753` |
| Gerente · Wiki Calidad (F12) | `{P}/_wiki/wikis/DCP---Punto-de-Venta-Comercial-ERPSCOP.wiki?pagePath=%2F%5BDEMO%5D%20Hackathon%20IA%20-%20Trazabilidad%20Viva%2FCalidad%20del%20proyecto` |
| Gerente · Dashboard (F12) | `{P}/_dashboards/dashboard/259b9347-3ce0-438d-95bf-b96d84429450` |
| 5. PPT | `D:\Hackaton\Hackathon_IA_DCP_final.pptx` |
| Extra: crear PR / Test Plan | `{P}/_git/Hackathon-Back-PV/pullrequests` · `{P}/_testPlans/execute?planId=13975&suiteId=13977` |

## a) La noche anterior
- [ ] Desde F11 el agente corre **100 % en Azure**: el worker del PC queda **cerrado** (es el plan B). Comprobar en App Insights que `hktraz-job-barrido` corre cada 5 min y que el PAT `ADO-PAT` no venció (vence el 06/01/2027).
- [ ] Regenerar el dashboard: `node dashboard\generar.js`. Abrir `index.html#calidad` y ver la banda «Datos de demostración».
- [ ] Repasar el PPT completo con el guion Word (`Guion_Presentacion_Hackathon_IA_Alexander.docx`).
- [ ] Copiar `D:\Hackaton\recursos\capturas-reales\` (19 PNG) a un USB o al escritorio: son el plan B.
- [ ] Preparar la rama de la Demo 1 en Hackathon-Back-PV: `demo/en-vivo-<hora>` desde `desarrollo`, con un cambio pequeño (por ejemplo, el README) y ya subida. El PR se crea en vivo.
- [ ] El PR 11729 sigue **activo y sin completar** (hilo 37516 activo). Los PR 11714 y 11728 también siguen activos.
- [ ] Cargar la laptop y probar el proyector o HDMI con el PPT en modo presentador.

## b) 30 minutos antes (en este orden)
- [ ] Activar PIM (Owner, 8 h) en «SUSCRIPCIÓN PRUEBAS HACKATON».
- [ ] En PowerShell: `az login` (si hace falta) y luego `az account show --query id -o tsv`. Debe responder `823e3949-7c5f-4e45-9d8c-9ee06090b0a6`.
- [ ] **No** abrir el worker del PC. En App Insights → Logs: `AppRequests | where AppRoleName startswith "hktraz-job" | top 5 by TimeGenerated` → debe haber un `job barrido` de los últimos 5 min.
- [ ] Abrir las pestañas 1 a 5 en ese orden (tabla de enlaces). En App Insights, rango «Last 30 minutes».
- [ ] Prueba rápida de que la Function responde (no usa el secreto):
  `Invoke-WebRequest -UseBasicParsing -Method Post -Uri https://hktraz-func-dcp26.azurewebsites.net/api/devops-evento -Body '{}'`
  Resultado esperado: error **401**, que es correcto. A los 1–2 min debe verse una solicitud `devops-evento` con 401 en App Insights.
- [ ] Cerrar Teams, Outlook y las notificaciones. No mostrar terminales con tokens, `local.settings.json` ni Key Vault.

## c) Durante la presentación
| Diapositivas | Quién | Tiempo aprox. | Qué mostrar |
|---|---|---|---|
| 1–6 | Alexander | 22 min | Portada, agenda, problema, ciclo con IA, ramas, caso RF-VTA-12 |
| 7–10 | Andrea | según su guion | Acta → historia → ERS v1.1 → diseño → registro en Azure DevOps |
| 11–17 | Frank | según su guion | Arquitectura, tareas, Cursor, pruebas unitarias 565/565, PR |
| 18–26 | Alexander | 24 min | Stack QA, diseño de pruebas, Test Plans, Playwright, 7/8 y bug, matriz, entrega |
| 27–33 | Alexander | 11 min | 5 agentes, revisión, pruebas (8/8 **con API simulada**), gate, calidad, **32 Lo que ve el gerente**, arquitectura |
| **34–36** | **Alexander** | **4,5 min** | **▶ DEMO EN VIVO** (sección d). Cada diapositiva tiene la captura de respaldo |
| 37–39 | Alexander | 8 min | Antes/después («antes» = estimación), skills y seguridad, resultados y siguientes pasos |
| 40 | Los tres | 12 min | Preguntas (sección f) |

## d) Demo en vivo, paso a paso
1. **Diapositiva 34 · Un PR nuevo.** Crear el PR `[DEMO] …` de `demo/en-vivo-<hora>` → `desarrollo` con la etiqueta `hackathon-ia`. En App Insights, buscar el número del PR.
   **Esperado:** evento «Encolado: PR <n>» en segundos; el hilo del agente con semáforo en el PR en **~40 s**.
2. **Diapositiva 35 · Quality gate.** En el PR 11729: «1 of 2 required checks failed» → «Complete».
   **Esperado:** Azure DevOps pide un override explícito. **No marcar el override; pulsar Cancel.**
3. **Diapositiva 36 · ¿Apto?** Dashboard, pestaña Calidad.
   **Esperado:** 1 de 4 apto; cada NO APTO dice por qué (sin casos, casos fallidos, bug reabierto).

**Frase de relleno (~30 s):** «Mientras el agente trabaja: la Function de Azure ya validó el evento y lo encoló. Un job de Container Apps toma la cola, lee el ERS, el PBI, el Test Plan y el diff, se los pasa a Azure OpenAI y escribe un solo comentario con un semáforo por regla. Todo corre en Azure, sin mi PC. Cuesta unos 30 centavos, tiene un tope de 1 dólar y 5 minutos, y no aprueba nada: decide una persona.»

## e) Plan B
| Falla | Qué hago | Captura real (`D:\Hackaton\recursos\capturas-reales\`) |
|---|---|---|
| Sin internet | Sigo con el PPT; cada demo ya tiene su captura. Dashboard local sin red. | `04`, `11`, `07`, `18`, `19`, `14` |
| Un job falla (App Insights muestra error) | **Plan B con mi PC:** `MODO_TRABAJO=pc` y `MODO_IA=claude` en `local.settings.json`, `az login` y `npm.cmd start` en `D:\Hackaton\agente-ciclo-vida`. La cola guarda el evento. Mientras tanto, muestro la captura. Pasos en `recursos\F7-despliegue.md`. | `04-pr-11728-hilo-revision-azure.png` |
| Azure lento (> 2 min) | Sigo con la Demo 2 y vuelvo al PR al final. | `11-app-insights-evento-pr-11728.png` |
| El comentario no llega | Reviso App Insights y la ventana del worker; muestro hilos reales. | `01`, `02`, `03`, `04` (hilos 37476 / 37482 / 37483 / 37515) |
| Azure DevOps pide login | Inicio sesión yo (nunca en pantalla compartida con la contraseña visible) o uso capturas. | `05-pr-11729-gate-politicas.png`, `07-pr-11729-completar-exige-override.png`, `08-run-1000753-8-de-8.png` |

## f) Preguntas probables del jurado
1. **¿Cuánto cuesta?** Unos USD 0,5 de IA por requerimiento (revisión + matriz). Tope de USD 1 por revisión y presupuesto de Azure de USD 50 con alertas.
2. **¿Es seguro?** Secreto en Key Vault con identidad administrada, Storage sin claves, datos ficticios, MCP con mi cuenta y permisos mínimos. Sin secretos en capturas.
3. **¿La IA decide?** No. Comenta y publica un estado; el bloqueo es una política de Azure DevOps. Una persona resuelve o hace override. Nunca aprueba, completa ni despliega.
4. **¿Mide a las personas?** No. Mide la calidad por requerimiento: reglas con prueba, casos y bugs. Por autor no hay ranking.
5. **¿Los datos son reales?** La pestaña Calidad usa datos de demostración (work items [DEMO]) y lo dice. El caso RF-VTA-12 es una corrida real con datos ficticios.
6. **¿API simulada? ¿Y CP-037?** El 8/8 es con API simulada. CP-037 con la BD real sigue pendiente: por eso la regla 12.8 queda en AMARILLO y el Bug 13978 sigue abierto.
7. **¿Depende de tu PC?** No. Desde F11 corre 100 % en Azure: Function → colas → Container Apps Jobs con Azure OpenAI (sin claves, identidad administrada), todo cobrado en la suscripción. Mi PC con Claude Code es solo el plan B. Se comparó la calidad: coincide en lo que bloquea y es algo más permisivo en un AMARILLO.
8. **¿Qué sigue?** Mutation testing, diagnóstico de causa raíz y E2E contra una API real de certificación.

## g) Después del evento
- [ ] Abandonar los PR 11714, 11715, 11728, 11729, 11749, 11750, 11751 y el de la Demo 1 (sin completarlos).
- [ ] Revocar el PAT `hktraz-agente` (Azure DevOps → User settings → Personal access tokens).
- [ ] Repos Hackathon-Back-PV y Hackathon-Front-PV: se borran (decisión del 29/12). Antes, quitar las políticas 426–437 si se conservan.
- [ ] Work items [DEMO] (PBI 13963, 14227–14230, bugs, casos, Test Plan 13975): decidir si se cierran o se borran.
- [ ] Borrar los Service Hooks que apuntan a `hktraz-func-dcp26`.
- [ ] Con PIM activo: `az group delete -n rg-hackathon-trazabilidad`. Revisar el Key Vault en borrado suave y el presupuesto.
- [ ] Tabla `dbo.UsuarioArticuloFavorito` en la BD de desarrollo: decidir si se elimina (lo hace el equipo con su script).
- [ ] Rotar la contraseña de SQL de desarrollo (equipo) y pasar la cadena a user-secrets.
