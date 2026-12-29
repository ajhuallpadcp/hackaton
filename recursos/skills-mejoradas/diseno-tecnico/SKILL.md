---
name: diseno-tecnico
description: Analiza el código existente de Hackathon-Back-PV y Hackathon-Front-PV y propone el diseño técnico (tabla, endpoints, componentes) según los patrones del proyecto a partir de un requisito ERS, con decisiones pendientes y riesgos. No escribe código. Úsala antes de implementar una funcionalidad.
---

# Diseño técnico (solo propuesta, sin código)

## Pasos
1. Lee el requisito (`recursos/NN-ers-*.md`), AGENTS.md y, para patrones, `Hackathon-Back-PV/Patrones.md` y los CLAUDE.md de cada repo.
2. **Explora el código existente** (solo lectura): el módulo más parecido en Back y Front. Cita rutas reales. Verifica en el código —no asumas— cosas que ya mordieron en este proyecto:
   - **Decoradores registrados:** comprueba cuáles `LoggingDecorator`/`ValidationDecorator` están activos para cada tipo de handler (p. ej. si el de `ICommand` simple está comentado, usa `ICommand<T>` para que corran los validadores).
   - **Tablas legacy:** triggers (`UseSqlOutputClause(false)`), columnas shadow, IDs calculados con `MaxAsync()`.
   - **Permisos de cada endpoint existente que la feature consume** (p. ej. el buscador de artículos). Si exigen un permiso que el requisito dice que no debe hacer falta, **regístralo como riesgo** (así apareció el Bug 13978).
3. Propón siguiendo los patrones:
   - **SQL** (database-first, sin migraciones; script idempotente en `scripts/`): columnas, tipos, claves, índices, concurrencia (p. ej. alta atómica con `UPDLOCK/HOLDLOCK`). Solo descríbelo.
   - **Backend:** entidad, `{Aggregate}Errors`, interfaz de repo, commands/queries (carpeta por operación: handler + validator), configuración EF, controller, endpoints (método, ruta versionada, request/response, permiso `EPoliticaPOS`, códigos HTTP).
   - **Frontend:** modelo, servicio, componentes, ruta con guards, `*appPermiso`, errores solo vía interceptor, enum de permiso sincronizado.
4. **Trazabilidad:** cada regla `RF-XXX.n` → elemento del diseño que la cumple. Ninguna regla sin elemento.
5. **Decisiones pendientes:** lista numerada, cada una con 2–3 alternativas y **una recomendada** (con motivo). Espera la respuesta del usuario y regístrala en el documento.
6. **Riesgos y supuestos**, y alternativas descartadas.
7. **No escribas ni modifiques código ni scripts.**
8. Guarda en `recursos/NN-diseno-RF-XXX-<slug>.md`, muestra y espera confirmación.

## Formato de salida
Resumen · Hallazgos en el código existente (con rutas) · Modelo de datos · Backend · Frontend · Trazabilidad regla→diseño · Decisiones (con la elegida) · Riesgos y supuestos.
