# Contexto — Hackathon IA (DCP Perú)

## Proyecto
- Hackathon interna de IA en DCP Perú. Se presenta a gerencia cómo la IA apoya cada fase del
  ciclo de vida del software, usando el Punto de Venta (.NET 10 + Angular) y Azure DevOps.
- Equipo y roles:
  - Andrea (ChatGPT + Codex): requisitos, ERS y diseño.
  - Frank (Cursor): construcción y pruebas unitarias.
  - Alexander (Claude + Claude Code): QA y pase a producción. **Rol de esta sesión.**
- Flujo de ramas: feature -> desarrollo -> certificacion (QA prueba aquí) -> produccion.
  El release a certificación lo aprueba QA y el de producción lo aprueba Soporte.

## Caso de la demo: RF-VTA-12 "Favoritos en Nueva Venta"
- Acta simulada 012-2026 (cliente ficticio Minimarket Demo S.A.C.).
- Reglas:
  - Barra de favoritos en Nueva Venta del módulo Ventas.
  - Máximo 5 por usuario, con el mensaje "Máximo 5 favoritos. Quita uno para agregar otro."
  - Por usuario, persistentes y comunes a todas las sucursales.
  - Clic agrega 1 o suma en la misma línea.
  - Producto desactivado se quita de favoritos y al reactivarse no vuelve.
  - Solo en Nueva Venta (no en Pedidos, Restaurantes ni POS).
  - Sin permiso nuevo (CrearFactura o CrearBoleta).
- ERS: RF-VTA-12 con reglas RF-VTA-12.1 a 12.8 (versión 1.8 del ERS).

## Lo que ya está hecho
- Azure DevOps, proyecto "DCP - Punto de Venta Comercial ERPSCOP" (proceso Scrum),
  todo con "[DEMO]" y etiqueta `hackathon-ia`:
  - PBI 13963 con la historia y 8 criterios (CA-1 a CA-8).
  - Tareas 13964 (Base de datos), 13965 (Backend), 13966 (Frontend).
  - Test Plan 13975 "[DEMO] Hackathon IA", suite 13977 con 8 Test Case (todos en "Active"):

    | Test Case | ID caso | Regla ERS |
    |---|---|---|
    | 13967 | CP-001 | RF-VTA-12.1 |
    | 13968 | CP-004 | RF-VTA-12.2 |
    | 13969 | CP-012 | RF-VTA-12.3 |
    | 13970 | CP-016 | RF-VTA-12.4 |
    | 13971 | CP-022 | RF-VTA-12.5 |
    | 13972 | CP-028 | RF-VTA-12.6 |
    | 13973 | CP-032 | RF-VTA-12.7 |
    | 13974 | CP-037 | RF-VTA-12.8 |

- Repos de prueba (copias de los reales, sin pipelines): Hackathon-Back-PV y
  Hackathon-Front-PV, con ramas desarrollo, certificacion y produccion.
  - Back: commit f5e1fe6 (#13964 #13965), PR 11314 fusionado en desarrollo.
    Tabla dbo.UsuarioArticuloFavorito, endpoints GET/POST/DELETE api/v1/ventas/favoritos,
    insert atómico para el máximo de 5.
  - Front: commit f79a9f7 (#13966), PR 11315 fusionado en desarrollo.
    Componente ventas-favoritos-bar, estrella en el buscador de VentasFormDialog,
    19 pruebas Vitest en ventas-favoritos.spec.ts.
- Pruebas ya hechas en la PC anterior (26/11/2026, contra BD de desarrollo dbscopDC):
  API 26/26, concurrencia OK, interfaz 15/15, npm test 565/565.
  Bug encontrado y corregido: ids 0 y -1 devolvían 404 en vez de 400.
- Esos documentos y capturas quedaron en la PC anterior (esta es una PC nueva).

## Situación actual (PC nueva)
- Carpeta de trabajo: D:\Hackaton (Hackathon-Back-PV, Hackathon-Front-PV, recursos\).
- MCP azure-devops conectado.
- Sin VPN: no hay acceso a la base de datos.

## Reglas para toda la sesión
- Repos reales Back_Punto-venta, Front_Punto-venta y qa-e2e-test-puntoventacomercial: no se tocan nunca.
- No modificar código ni hacer commit/push sin que Alexander lo pida.
- Solo datos ficticios; nada de credenciales en archivos, capturas o documentos.
- Antes de crear o cambiar algo en Azure DevOps, mostrar el borrador y esperar su OK.

## Estado al 27/11/2026 (actualizado para la otra máquina)
- Suite 13977: 6 Passed (CP-001, 004, 012, 016, 022, 032) · 2 Blocked (CP-028, CP-037: requieren BD).
- Bug 13978 "[DEMO] Permiso PuntoDeVenta bloquea favoritos…" (severidad Media), vinculado a PBI 13963 y TC 13974.
- PR 11316/11317 (certificación) y 11324/11325 (producción) completados. PBI 13963 en Done.
- Entregables: Hackathon_IA_DCP.pptx (25 diapositivas), Guia_QA_RF-VTA-12 (24 págs.), Guion_Exposicion_Alexander (34 págs.), Catalogo_Casos_RF-VTA-12 (39 casos).
- Cómo regenerar todo y correr la demo: ver LEEME.md.
