# Bitácora de la sesión del 30/12/2026 — Trazabilidad Viva

Hackathon IA · Data Consulting · solo datos ficticios · sin secretos.
En la sesión no se completó ningún PR y no se hizo commit ni push en `D:\Hackaton`.

## Resumen
| Bloque | Resultado |
|---|---|
| F9 · Calidad para gerencia + quality gate | Hecha: pestaña «Calidad», datos de demostración [DEMO], resumen semanal con IA y políticas obligatorias en las ramas de los repos Hackathon-*. Probada en el PR 11729. |
| Capturas reales | 19 capturas en `recursos\capturas-reales\`, todas revisadas y sin datos sensibles |
| PPT profesional | `Hackathon_IA_DCP_final.pptx` con 39 diapositivas: 5 agentes, 3 puentes de demo y siguientes pasos. Exportada a imagen y revisada una por una. |
| Guion | El guion Word y `guion-demo-agente.md` siguen la nueva numeración |
| Checklist | `recursos\checklist-presentacion.md` + `Checklist_Presentacion.docx` (2 páginas) |
| Costo de IA del día | USD 0,43 (F9) |

---

## 1. F9 · Calidad para gerencia y quality gate

**Enfoque acordado con Alexander:** calidad de QA, no productividad. No hay ranking de personas.

### Pestaña «Calidad» del dashboard
- **Código:** `agente-ciclo-vida\dashboard\calidad.js` (reemplaza a `gerencia.js`) y `calidad.config.json` (personas, roles y umbrales: 5 días en QA, 3 días con un bug abierto).
- **Integración:** `generar.js` llama a `calidad.calcular(...)` y escribe `estado\calidad\metricas.json`. La plantilla tiene las pestañas Trazabilidad y Calidad (`index.html#calidad`).
- **Qué muestra:**
  - Banda «Datos de demostración».
  - Veredicto por requerimiento: APTO, NO APTO o PENDIENTE.
  - Reglas con prueba; casos pasados, fallidos y sin ejecutar; bugs abiertos y reabiertos.
  - Tiempos de QA: de llegada a certificación hasta certificado, 6,8 d; de bug abierto a cerrado, 11,2 d.
  - Alertas, línea de tiempo y tarjetas por autor.
- **Estado hoy:** 1 de 4 requerimientos aptos, 15 de 18 reglas con prueba, 14 casos pasados, 2 fallidos y 3 bugs abiertos.
- **Ajuste en `generar.js`:** el recuadro «Último run» ya no toma los runs de demostración (1000756 y 1000757) y muestra el 1000753.

### Datos de demostración (`scripts\f9-datos-demo.js`, etiqueta `datos-demo`)
- **PBI:**
  - 14227–14230.
  - RF-VTA-14 está apto.
  - RF-VTA-13 tiene casos fallidos y un bug reabierto.
  - RF-CAJ-04 está en QA sin pruebas.
  - RF-INV-07 está pendiente.
- **Bugs:** 14233, 14236 y 14237.
- **Casos:** 14241–14250.
- **Suites:** 14251–14253, en el plan 13975.

### Resumen semanal con IA
- **Código:** `src\lib\calidad.ts` resume el estado de calidad, qué falta probar y los riesgos. Tiene un tope de USD 0,30 y guarda el resultado en `estado\calidad\resumen-AAAA-Sxx.json`.
- **Primera corrida:** semana 2026-S53, USD 0,03.
- **Cuándo corre:**
  - El timer `calidad-diaria` (`src\functions\calidadDiaria.ts`) corre todos los días a las 12:00 UTC.
  - También se regenera tras cada evento de PR.
  - Manual: `npm.cmd run calidad [-- --forzar]`.

### Quality gate
- **Código:** `scripts\f9-politicas.js` y `src\lib\estadoPr.ts`. `revisarPr.ts` y `generarMatriz.ts` publican el estado `trazabilidad/revision`.
- **Políticas 426–437:**
  - Ramas `desarrollo`, `certificacion` y `produccion` de Hackathon-Back-PV y Hackathon-Front-PV.
  - Son dos políticas obligatorias: resolución de comentarios y estado `trazabilidad/revision`.
  - El permiso de override lo tiene solo Alexander, y solo en esos dos repos.
- **Prueba en el PR 11729 (hilo 37516):**

  | Commit | Cambio | Resultado del agente | Al intentar completar |
  |---|---|---|---|
  | 8f81da1 | Máximo de favoritos de 5 a 6 | ROJO en RF-VTA-12.3, estado `failed` (21 s, USD 0,20) | HTTP 403 «requires an explicit override» |
  | d6914bb | Vuelve a 5 | AMARILLO, estado `succeeded` (23 s, USD 0,20) | Sigue bloqueado por el hilo activo |

  **El PR 11729 no se completó.**
- **Efectos secundarios:**
  - Las ramas protegidas ya no aceptan push directo.
  - Los PR activos 11326, 11714, 11715, 11728 y 11729 quedan sujetos a las políticas.

### Material actualizado en F9
- **PPT:** diapositivas «Vista de calidad para gerencia» y «Quality gate» (respaldo `Hackathon_IA_DCP_RESPALDO-antes-F9.pptx`).
- **Guion Word:** preguntas nuevas (respaldo `Guion_RESPALDO-antes-F9.docx`).
- **Otros:** `guion-demo-agente.md` (bloques 5a, 5b y 5c), `PLAN.md` (fase F9 marcada como hecha) y capturas `recursos\capturas-agente\img-calidad*.png`.

---

## 2. Capturas reales

Las tomé con Playwright y Edge visible, usando el perfil persistente `D:\Hackaton\.perfil-capturas` (agregado a `.gitignore`). Alexander inició sesión y pasó el MFA; el asistente nunca escribió credenciales.

| Archivo | Contenido |
|---|---|
| `01-pr-11712-hilo-revision.png` | Hilo del agente de revisión (F2–F3) |
| `02-pr-11713-hilo-pruebas-e2e.png` | Hilo de pruebas E2E (F4) |
| `03-pr-11714-hilo-matriz.png` | Matriz y notas de versión (F5) |
| `04-pr-11728-hilo-revision-azure.png` | Revisión vía la Function de Azure (F7) |
| `05-pr-11729-gate-politicas.png` | «1 of 2 required checks failed» |
| `05b-pr-11729-hilo-agente.png` | Hilo del agente en el PR 11729 (AMARILLO) |
| `06-pr-11729-checks-estado-trazabilidad.png` | Checks: estado `trazabilidad/revision` en Succeeded y resolución de comentarios en Failed |
| `07-pr-11729-completar-exige-override.png` | Diálogo Completar que exige override. No se marcó y se cerró con Cancel |
| `08-run-1000753-8-de-8.png` | Run 1000753, 8/8 (API simulada) |
| `09-bug-13978-comentario-agente.png` | Comentario del agente en el Bug 13978 |
| `10-bug-13978-ficha.png` | Ficha del Bug 13978 |
| `11-app-insights-evento-pr-11728.png` | App Insights: «Encolado: PR 11728». Recortada sin la cabecera del portal ni el correo |
| `12-service-hooks-function-azure.png` | Service Hooks hacia `hktraz-func-dcp26`. Solo la lista, sin abrir la edición |
| `13-dashboard-trazabilidad.png` | Dashboard, vista principal |
| `14-dashboard-calidad.png` | Dashboard, pestaña Calidad |
| `15-run-1000752-7-de-8.png` | Run 1000752, 7/8 con CP-037 Failed |
| `16-test-plan-13975-suite-13977.png` | Test Plan 13975 / suite 13977 |
| `17-pr-11324-pase-produccion.png` | PR 11324 de pase a producción |
| `18-dashboard-calidad-veredictos.png` | Tabla de veredictos por requerimiento |
| `19-dashboard-calidad-indicadores.png` | Indicadores de calidad |

**No se pudo capturar:** el PR 11729 en ROJO / `failed`. El estado actual es `succeeded` y el agente actualizó su mismo comentario a AMARILLO; volver a verlo exige subir un commit, lo que no estaba permitido. Esta captura queda como opcional para Alexander.

---

## 3. PPT profesional

- **Archivo:** `D:\Hackaton\Hackathon_IA_DCP_final.pptx`.
- **Respaldo:** `Hackathon_IA_DCP_RESPALDO-antes-pulido.pptx`.
- **Script:** `ppt_pulido.py` (en el scratchpad de la sesión). Parte siempre del respaldo, así que se puede volver a correr.
- **Imágenes reemplazadas** (antes eran «reproducción»): diapositivas 21 (capturas 16 y 15), 24 (captura 10) y 26 (captura 17).
- **Orden final (39 diapositivas):**

  | # | Diapositiva |
  |---|---|
  | 1–26 | Contenido anterior. Andrea (7–10) y Frank (11–17) sin cambios de contenido; solo se alinearon los títulos de 13–16 |
  | 27 | Trazabilidad Viva: cinco agentes en el ciclo de vida |
  | 28 | Agente de revisión: el PR contra el ERS |
  | 29 | Agente de pruebas: E2E al llegar a certificación. Aviso: 8/8 con API simulada y CP-037 con la BD real pendiente |
  | 30 | Agente de trazabilidad y quality gate |
  | 31 | Vista de calidad para gerencia |
  | 32 | Arquitectura en Azure (F7): híbrida y segura |
  | 33 | Demo 1 · Un PR nuevo y el agente responde (capturas 04 + 11) |
  | 34 | Demo 2 · El quality gate bloquea el PR (captura 07) |
  | 35 | Demo 3 · ¿Está apto para producción? (capturas 19 + 18) |
  | 36 | Antes y después: tiempo y costo por requerimiento |
  | 37 | Skills, AGENTS.md y seguridad |
  | 38 | Resultados y siguientes pasos: Foundry, mutation testing, diagnóstico de causa raíz |
  | 39 | Gracias · ¿Preguntas? |

- **Diseño:**
  - Paleta del PPT actual: azul marino 1B1464, azul 0D3B8E, morado 6A1B9A y rojo E31B3B.
  - Tarjetas con sombra, chips de etiqueta e iconos blancos.
  - Títulos uniformes: Segoe UI 30 en negrita, misma posición y anclaje inferior.
  - Notas del orador en cada diapositiva nueva.
- **Revisión visual** (39 PNG exportados):
  - Nombres que se superponían a sus chips (27).
  - Cifra que no cabía (38).
  - Título cortado (21).
  - Saltos de línea sobrantes en los títulos de 13–16.
  - Recorte de la imagen de la 26.
- **Guion Word actualizado:** `Guion_Presentacion_Hackathon_IA_Alexander.docx`, con secciones 27–39, los 3 puentes de demo y siguientes pasos. Respaldo `Guion_RESPALDO-antes-pulido.docx`.
- **`guion-demo-agente.md`:** referencias de diapositiva corregidas, y el plan B ahora apunta a las capturas reales.

---

## 4. Checklist de la presentación

- `D:\Hackaton\recursos\checklist-presentacion.md`
- `D:\Hackaton\Checklist_Presentacion.docx` (2 páginas, colores del PPT, casillas)

| Sección | Contenido |
|---|---|
| a) La noche anterior | Reiniciar el worker, regenerar el dashboard, repasar PPT y guion, tener las capturas de plan B a mano, rama de la Demo 1 lista, PR 11729 sin completar |
| b) 30 minutos antes | PIM, `az login` y revisión de la suscripción, `npm.cmd start`, pestañas en orden con enlaces exactos, prueba rápida de la Function |
| c) Durante | Tabla de diapositivas, quién presenta, tiempo y qué mostrar. La demo en vivo va en 33–35 |
| d) Demo en vivo | 3 pasos con resultado esperado y frase de relleno de ~30 s |
| e) Plan B | Qué hacer y qué captura mostrar en cada falla |
| f) Preguntas del jurado | Las 8 preguntas probables con respuesta corta |
| g) Después del evento | Abandonar PR, decidir sobre repos y work items, borrar el grupo de recursos, decidir sobre la tabla de favoritos, rotar la contraseña de SQL |

**Prueba rápida, verificada hoy:** un POST a `https://hktraz-func-dcp26.azurewebsites.net/api/devops-evento` sin el secreto devolvió **HTTP 401**. Es el resultado esperado y confirma que la Function responde.

---

## 5. Pendientes
- [ ] Cerrar el Edge de capturas (proceso en segundo plano con el perfil `D:\Hackaton\.perfil-capturas`).
- [ ] Reiniciar el worker antes del evento para que cargue el timer `calidad-diaria`.
- [ ] No completar el PR 11729: se usa en la Demo 2.
- [ ] Opcional: tomar la captura del PR 11729 en ROJO (requiere un commit nuevo).
- [ ] Confirmar con Andrea la decisión 5 del diseño y los casos CP-040 y CP-041.
- [ ] Después del evento: la limpieza de la sección g) del checklist.
