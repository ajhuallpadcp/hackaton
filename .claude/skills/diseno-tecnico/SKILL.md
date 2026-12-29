---
name: diseno-tecnico
description: Analiza el código existente de Hackathon-Back-PV y Hackathon-Front-PV y propone el diseño técnico (tabla, endpoints, componentes) según los patrones del proyecto a partir de un requisito ERS. No escribe código. Úsala antes de implementar una funcionalidad.
---

# Diseño técnico (solo propuesta, sin código)

## Pasos
1. Lee el requisito (`recursos/NN-ers-*.md`) y AGENTS.md. Para el detalle de patrones consulta `Hackathon-Back-PV/Patrones.md` y los CLAUDE.md de cada repo.
2. **Explora el código existente** (solo lectura): busca el módulo más parecido en Back y Front y reutiliza sus convenciones, entidades, errores y componentes. Cita rutas de archivo reales.
3. Propón, siguiendo los patrones:
   - **Tabla / script SQL** (database-first, sin migraciones): columnas, tipos, claves, índices, impacto en tablas legacy. Solo describe el script, no lo escribas.
   - **Backend:** entidad y `{Aggregate}Errors`, interfaz de repositorio, commands/queries con carpeta por operación (handler + validator), configuración EF, controller y endpoints (método, ruta versionada, request/response, permiso `EPoliticaPOS`, códigos HTTP y errores).
   - **Frontend:** modelo, servicio, página y diálogos, ruta con guards, enlace en sidebar, `*appPermiso`, manejo de errores vía interceptor, enum de permiso sincronizado.
4. Traza: cada regla `RF-XXX.n` → elemento del diseño que la cumple.
5. Riesgos, supuestos y alternativas descartadas (con un recomendado).
6. **No escribas ni modifiques código ni scripts.** Solo el documento de diseño.
7. Guarda en `recursos/NN-diseno-RF-XXX-<slug>.md`, muestra y espera confirmación.

## Formato de salida
Secciones: Resumen · Hallazgos en el código existente · Modelo de datos · Backend · Frontend · Trazabilidad regla→diseño · Riesgos y supuestos.
