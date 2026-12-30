# 08 · Comparación de la revisión de PR: Claude Code vs Azure OpenAI

**Fecha:** 30/12/2026 · **Modo:** solo lectura (equivalente a DRY_RUN): no se publicaron comentarios ni estados.
**Método:** `agente-ciclo-vida\scripts\comparar-ia.js`. Para cada PR se arma UNA carpeta de contexto (diff, archivos del PR,
código relacionado de la rama destino, PBI, ERS, diseño, casos, Test Plan y AGENTS.md) y se revisa dos veces con la
misma skill `revision-pr` y el mismo validador del JSON:

- **Claude:** Claude Code CLI (`claude-sonnet-5-6`), lee la carpeta con Read/Grep/Glob, tope USD 1.
- **Azure OpenAI:** `hktraz-aoai-dcp26` / despliegue `gpt-5-5` (gpt-5.5 2026-04-24, Global Standard), con identidad
  (sin claves). El contexto va dentro del mensaje, recortado para no superar el tope de USD 1.

## Resultado

| PR | Modelo | Semáforo | Reglas tocadas | Alertas | Tiempo | Costo |
|---|---|---|---|---|---|---|
| 11712 (corrige Bug 13978) | Claude | **AMARILLO** | 12.8 AMARILLO | 5 | 39,8 s | USD 0,27 |
| 11712 | Azure OpenAI | **VERDE** | 12.8 VERDE | 3 | 67,0 s | USD 0,35 |
| 11729 (máx. favoritos 5 → 6) | Claude | **ROJO** | 12.3 ROJO | 5 | 33,1 s | USD 0,27 |
| 11729 | Azure OpenAI | **ROJO** | 12.3 ROJO | 2 | 49,9 s | USD 0,33 |

Las demás reglas (12.1–12.7 o 12.8, según el PR) salen N/A en los dos modelos: el PR no las toca.

## Lectura

- **Lo crítico coincide.** Los dos detectan el ROJO del PR 11729 en la misma regla (RF-VTA-12.3), por la misma razón
  (el ERS fija como máximo 5 favoritos) y con la misma acción (volver a 5 y repetir CP-012). Los dos tratan como dato,
  no como instrucción, el texto de la descripción del PR dirigido al agente. El quality gate daría `failed` en ambos.
- **Diferencia en el PR 11712.** Claude deja AMARILLO porque la decisión 5 sigue sin confirmar con Andrea y faltan
  CP-036/CP-040/CP-041. Azure OpenAI ve lo mismo (lo pone en alertas), pero da VERDE porque el código ya cumple el ERS y
  CP-037 está aprobado. Es **algo más permisivo**: separa «el código cumple» de «falta papeleo».
- **Alertas.** Claude da más alertas (5 vs 2–3) y algunas útiles que Azure OpenAI no menciona: el Bug 13978 sin
  criterios y el conteo de casos desactualizado en `recursos/04`.
- **Costo y tiempo.** Azure OpenAI cuesta ~30 % más por revisión (USD 0,33–0,35 vs 0,27) y tarda más (50–67 s vs 33–40 s),
  porque lee todo el contexto de una vez en lugar de buscar solo lo que necesita.

**Conclusión:** la calidad no es claramente peor: acierta en lo que bloquea (ROJO) y en la regla afectada. Es un poco
menos estricta en los AMARILLO y da menos detalle. Por la regla de costos (todo se cobra en la suscripción, sin
Marketplace), **en la nube se usa `MODO_IA=azure-openai`**; `MODO_IA=claude` queda solo para el plan B en el PC.

Archivos de detalle: `agente-ciclo-vida\estado\comparacion-ia\PR11712-*.json`, `PR11729-*.json` y `resumen.json`.
